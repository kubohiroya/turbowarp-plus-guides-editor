// SPDX-License-Identifier: MPL-2.0
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGitAccountConnections} from '@kubohiroya/turbowarp-plus-editor-auth';
import {createPairConnectionSettings, PairController, roles} from '@kubohiroya/turbowarp-plus-editor-pair-programming';
import {createAiAgents} from '@kubohiroya/turbowarp-plus-editor-workbench/ai-agents';
import React from 'react';
import renderer from 'react-test-renderer';

const remote = 'https://github.com/example/guide-fixture.git';
const people = ['pura', 'moko'].map((name, i) => ({
    id: name, login: name, githubUserId: i + 1, name, email: name + '@example.invalid'
}));

test('host tests use the pinned releases for the audited editor snapshot', () => {
    const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
    const {packages} = json('../data/guide-sources.json');
    const {devDependencies} = json('../package.json');
    const lock = json('../package-lock.json');
    // Keep the historical editor snapshot intact while testing the classroom releases.
    const upgrades = {
        auth: {audited: '0.5.6', installed: '0.5.8'},
        workbench: {audited: '0.106.1', installed: '0.112.10'}
    };
    for (const suffix of ['auth', 'pair-programming', 'workbench']) {
        const repo = 'turbowarp-plus-editor-' + suffix;
        const audited = packages.find(p => p.repo === repo).version;
        const name = '@kubohiroya/' + repo;
        const upgrade = upgrades[suffix];
        if (upgrade) assert.equal(audited, upgrade.audited, name + ' snapshot');
        const expected = upgrade?.installed ?? audited;
        assert.equal(devDependencies[name], expected, name);
        assert.equal(lock.packages['node_modules/' + name].version, expected, name);
        assert.equal(json('../node_modules/' + name + '/package.json').version, expected, name);
    }
});

// Replace only the host ports. No Git process, browser login or actual push.
async function desktopPair() {
    const sessions = new Map();
    let nextSlot = 0;
    const desktop = {
        async create() { return 'slot-' + ++nextSlot; },
        async begin() {
            return {userCode: 'MOCK-ONLY', verificationUri: 'https://github.com/login/device', expiresAt: Date.now() + 60000};
        },
        async finish() {},
        async authorizeRepository(slot, target) {
            assert.equal(target, remote);
            return sessions.get(slot);
        },
        async getSession(slot) { return sessions.get(slot); },
        async disconnect(slot) { sessions.delete(slot); }
    };
    const accounts = createGitAccountConnections({desktop});
    async function connect(person, write = false) {
        const {id} = await accounts.begin(remote, 'desktop', write);
        sessions.set(id, {
            connection: {mode: 'desktop', proxyOrigin: 'http://127.0.0.1:12345'},
            account: {id: person.githubUserId, login: person.login},
            bearer: 'x'.repeat(43), expiresAt: Date.now() + 60000
        });
        const view = await accounts.refresh(id);
        assert.equal(view.state.status, 'connected');
        return view.id;
    }
    const workspace = {id: 'practice', remote, point: {branch: 'lesson', head: 'a'.repeat(40)}};
    let saved;
    let clock = 0;
    const controller = new PairController({
        // The editor inspects the repository afresh on each call.
        accounts, now: () => ++clock, workspace: async () => structuredClone(workspace),
        store: {
            async save(session) { saved = structuredClone(session); },
            async list() { return saved ? [saved] : []; }
        }
    });
    const pura = await connect(people[0]);
    const moko = await connect(people[1], true);
    await controller.start(people, 'pura', 'moko', 'driver');
    await controller.selectAccount(pura);
    return {accounts, controller, connect, pura, moko, workspace, history: () => saved};
}

test('15.2–3: a new login with the same ID can reconnect, a namesake cannot', async () => {
    const {accounts, controller, connect, pura, moko} = await desktopPair();
    await controller.signOut(pura);
    assert.equal(roles(controller.session).representative, null);
    assert.equal((await accounts.bind(moko)(remote, true)).account.id, 2);
    const other = await connect({...people[0], githubUserId: 3}, true);
    await assert.rejects(controller.linkParticipant('pura', other), {code: 'identity'});
    const renamed = await connect({...people[0], login: 'pura-renamed'}, true);
    await controller.linkParticipant('pura', renamed);
    await controller.selectAccount(renamed);
    assert.equal(controller.selectedAccount().state.account.id, 1);
    await controller.signOut();
    assert.ok(accounts.list().every(a => a.state.status === 'disconnected'));
    assert.equal(controller.session.events[0].kind, 'start');
});

test('15.2: Git can read but cannot silently switch writers when the representative signs out', async () => {
    const {accounts, controller, pura, moko} = await desktopPair();
    const git = createPairConnectionSettings({}, () => controller, accounts);
    await controller.signOut(pura);
    assert.equal((await git.getSession(remote, false)).account.id, 2);
    assert.equal(await git.getSession(remote, true), null);
    await controller.selectAccount(moko);
    assert.equal((await git.getSession(remote, true)).account.id, 2);
});

test('15.7–11: changing the sender preserves prior authorship and keeps credentials out of history', async () => {
    const {controller, history} = await desktopPair();
    const commit = await controller.prepareCommit('Update score', async () => 'pura');
    assert.equal(commit.author.email, people[0].email);
    assert.match(commit.message, /Co-authored-by: moko <moko@example\.invalid>/);
    const oid = 'b'.repeat(40);
    await controller.recordCommit(oid, commit.collaboration);
    const recorded = structuredClone(history().events.find(e => e.kind === 'commit'));
    assert.equal(recorded.representative, 'pura');
    const sender = await controller.runPush([oid], async () => 'moko', async getSession =>
        (await getSession(remote, true)).account.id);
    assert.equal(sender, 2);
    await controller.signOut();
    assert.deepEqual(history().events.find(e => e.kind === 'commit'), recorded);
    const json = JSON.stringify(history());
    assert.ok(json.includes(people[0].email));
    assert.ok(!json.includes('x'.repeat(43)) && !json.includes('MOCK-ONLY'));
});

test('15.8: read access cannot push and push access does not grant reviews or another repository', async () => {
    const {accounts, controller, pura, moko} = await desktopPair();
    assert.equal((await accounts.bind(pura)(remote, false)).account.id, 1);
    assert.equal(await accounts.bind(pura)(remote, true), null);
    assert.equal(await accounts.bind(moko)(remote, false, true), null);
    assert.equal(await accounts.bind(moko)(remote + '-other', true), null);
    const push = id => controller.runPush([], async () => id, async getSession =>
        (await getSession(remote, true)).account.id);
    await assert.rejects(push('pura'), {code: 'identity'});
    assert.equal(await push('moko'), 2);
    assert.equal(roles(controller.session).representative, 'moko');
});

test('15.8: changing the branch during confirmation stops the send', async () => {
    const {controller, workspace} = await desktopPair();
    let sent = false;
    await assert.rejects(controller.runPush([], async () => {
        workspace.point = {...workspace.point, branch: 'other'};
        return 'moko';
    }, async () => { sent = true; }), {code: 'changed'});
    assert.equal(sent, false);
});

test('15.11: signing out during a push interrupts access without switching users', async () => {
    const {controller, accounts, moko, pura} = await desktopPair();
    await assert.rejects(controller.runPush([], async () => 'moko', async getSession => {
        assert.equal((await getSession(remote, true)).account.id, 2);
        await controller.signOut(moko);
        return getSession(remote, true);
    }), {code: 'representative'});
    assert.equal(controller.pushInterrupted, true);
    assert.equal(roles(controller.session).representative, null);
    assert.equal((await accounts.bind(pura)(remote, false)).account.id, 1);
});

// The synthetic authorization URL is returned as data and is never opened.
async function webAccount() {
    const origin = 'https://mock-auth.invalid';
    const proxyOrigin = 'https://mock-proxy.invalid';
    const ticket = 'a'.repeat(43) + '.' + 'b'.repeat(43);
    const bearer = 'c'.repeat(43) + '.' + 'd'.repeat(43);
    const replies = [];
    let stored = '';
    const accounts = createGitAccountConnections({
        signOutStorage: {getItem: () => stored || null, setItem: (_, value) => { stored = value; }},
        cloudflare: {
            bffOrigin: origin, proxyOrigin,
            async fetch(url, init) {
                if (url === origin + '/v1/git-auth/start' && init.method === 'POST') {
                    assert.deepEqual(JSON.parse(init.body), {remote, write: false});
                    return Response.json({ticket, authorizationUrl:
                        'https://github.com/login/oauth/authorize?state=' + ticket.split('.')[0]});
                }
                assert.equal(url, origin + '/v1/git-auth/session');
                assert.equal(init.headers.Authorization, 'Bearer ' + ticket);
                const reply = replies.shift();
                assert.equal(init.method, reply.method);
                return reply.response;
            }
        }
    });
    const pending = await accounts.begin(remote, 'cloudflare');
    assert.equal(new URL(pending.authorization.url).searchParams.get('prompt'), 'select_account');
    replies.push({method: 'GET', response: Response.json({
        connection: {mode: 'cloudflare', proxyOrigin}, account: {id: 1, login: 'pura'},
        bearer, expiresAt: Date.now() + 60000
    })});
    const {id} = await accounts.refresh(pending.id);
    const bound = accounts.bind(id);
    const receipt = () => {
        assert.ok(stored && !stored.includes(ticket) && !stored.includes(bearer));
        return accounts.list().find(a => a.id === id).signOut;
    };
    return {accounts, id, replies, bound, receipt};
}

test('15.3: an expired web session requires a new sign-in', async () => {
    const {accounts, id, replies, bound} = await webAccount();
    replies.push({method: 'GET', response: new Response(null, {status: 401})});
    assert.equal((await accounts.refresh(id)).state.status, 'reauth-required');
    assert.equal(await bound(remote, false), null);
});

test('15.11: local stop, proxy revocation and GitHub revocation are separate results', async () => {
    const {accounts, id, replies, bound, receipt} = await webAccount();
    replies.push({method: 'DELETE', response: new Response(null, {status: 202})});
    await assert.rejects(accounts.disconnect(id), {code: 'REVOCATION_PENDING'});
    assert.equal(await bound(remote, false), null);
    assert.equal(receipt().local, 'stopped');
    assert.equal(receipt().session, 'revoked');
    assert.equal(receipt().github, 'pending');
    assert.equal(receipt().retryable, true);
    replies.push({method: 'DELETE', response: new Response(null, {
        status: 204, headers: {'X-GitHub-Revocation': 'authorization'}
    })});
    await accounts.disconnect(id);
    assert.equal(receipt().github, 'authorization-revoked');
    assert.equal(receipt().retryable, false);
});

test('15.11: no upstream confirmation must not be reported as GitHub revocation', async () => {
    const {accounts, id, replies, receipt} = await webAccount();
    replies.push({method: 'DELETE', response: new Response(null, {status: 204})});
    await accounts.disconnect(id);
    assert.equal(receipt().session, 'revoked');
    assert.equal(receipt().github, 'unconfirmed');
});

test('15.11: a failed proxy disconnect stops local use and allows a retry', async () => {
    const {accounts, id, replies, bound, receipt} = await webAccount();
    replies.push({method: 'DELETE', response: new Response(null, {status: 503})});
    await assert.rejects(accounts.disconnect(id), {code: 'REQUEST_FAILED'});
    assert.equal(await bound(remote, false), null);
    assert.equal(receipt().local, 'stopped');
    assert.equal(receipt().session, 'pending');
    assert.equal(receipt().retryable, true);
    replies.push({method: 'DELETE', response: new Response(null, {
        status: 204, headers: {'X-GitHub-Revocation': 'token'}
    })});
    await accounts.disconnect(id);
    assert.equal(receipt().session, 'revoked');
    assert.equal(receipt().github, 'token-revoked');
    assert.equal(receipt().retryable, false);
});

async function renderAgents(t, desktop) {
    const opened = [];
    const storage = {getItem: () => JSON.stringify({version: 1, services: [
        {preset: 'chatgpt', enabled: false}, {preset: 'claude', enabled: false},
        {name: 'Tutor', target: {kind: 'url', url: 'https://tutor.invalid/chat'}},
        {name: 'Insecure', target: {kind: 'url', url: 'http://tutor.invalid/chat'}}
    ]})};
    const agents = createAiAgents(React, {desktop, storage, open: (...args) => opened.push(args)});
    let panel;
    await renderer.act(async () => {
        panel = renderer.create(agents.renderPanel({locale: 'en'}));
    });
    t.after(() => renderer.act(() => panel.unmount()));
    const buttons = () => panel.root.findAllByType('button');
    const label = button => button.findByType('span').children.join('');
    const click = async name => {
        const button = buttons().find(b => label(b) === name);
        assert.ok(button, 'missing button: ' + name);
        await renderer.act(async () => { button.props.onClick(); });
    };
    return {opened, click, labels: () => buttons().map(label), alerts: () => panel.root.findAllByProps({role: 'alert'})};
}

test('AI agents: Web offers enabled HTTPS services and opens only the configured URL in an isolated tab', async t => {
    const {click, labels, opened} = await renderAgents(t);
    assert.deepEqual(labels(), ['Tutor', 'AI agent settings…']);
    assert.deepEqual(opened, []);
    await click('Tutor');
    assert.deepEqual(opened, [['https://tutor.invalid/chat', '_blank', 'noopener,noreferrer']]);
});

test('AI agents: Desktop delegates by ID and requires an explicit click to open the fallback website', async t => {
    const launches = [];
    const app = {id: 'app-1', name: 'Desktop tutor', url: 'https://tutor.invalid/help'};
    const {click, opened, labels, alerts} = await renderAgents(t, {
        async list() { return {ok: true, value: {entries: [app]}}; },
        async launch(...args) {
            launches.push(args);
            return launches.length === 1 ? {ok: true, value: null} : {ok: false, code: 'app-missing'};
        }
    });
    assert.deepEqual(launches, []);
    await click(app.name);
    assert.deepEqual(launches, [[app.id]]);
    assert.equal(alerts().length, 0);
    assert.ok(!labels().includes('Open the website'));
    await click(app.name);
    assert.equal(alerts().length, 1);
    assert.deepEqual(opened, []);
    await click('Open the website');
    assert.deepEqual(opened, [[app.url, '_blank', 'noopener,noreferrer']]);
});

test('AI agents: a missing Desktop app without a valid HTTPS fallback never opens a tab', async t => {
    const app = {id: 'local', name: 'Local tutor', url: 'file:///example'};
    const {click, opened, labels, alerts} = await renderAgents(t, {
        async list() { return {ok: true, value: {entries: [app]}}; },
        async launch() { return {ok: false, code: 'app-missing'}; }
    });
    await click(app.name);
    assert.equal(alerts().length, 1);
    assert.ok(!labels().includes('Open the website'));
    assert.deepEqual(opened, []);
});
