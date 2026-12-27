import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {EventEmitter} from 'node:events';
import {runInNewContext} from 'node:vm';
import {parse} from 'yaml';
import {checkLinks} from '../scripts/check-guide-links.ts';
import {checkBuild, checkIndexes, comparedImages, comparePages, githubDiffCapture, impact, parsePage} from '../scripts/audit/checks.ts';
import {courseUnits, guideRefs, json, matrixDir, read, sha, siteBuildReferences, snapshot} from '../scripts/audit/lib.ts';

test('Pages uses the reviewed Node 24 actions and only deploys main in workflow mode', () => {
    const workflow = parse(read('.github/workflows/pages.yml'));
    const {build, deploy} = workflow.jobs;
    const action = (job, name) => job.steps.find(step => step.uses?.startsWith('actions/' + name + '@'));
    assert.deepEqual(workflow.on.push.branches, ['main']);
    assert.equal(build.if, "github.ref == 'refs/heads/main'");
    assert.deepEqual(build.permissions, {contents:'read', pages:'read'});
    assert.deepEqual(action(build, 'jekyll-build-pages').with, {source:'./docs', destination:'./docs/_site'});
    const upload = action(build, 'upload-pages-artifact');
    // Review the nested upload-artifact runtime before updating this pin.
    assert.equal(upload.uses, 'actions/upload-pages-artifact@184611a949513b20f61dfa428290541c8711cfdf');
    assert.equal(upload.with.path, './docs/_site');
    assert.equal(deploy.needs, 'build');
    assert.equal(deploy.if, "github.ref == 'refs/heads/main' && needs.build.outputs.source == 'workflow'");
    assert.equal(deploy.environment.name, 'github-pages');
    assert.deepEqual(deploy.permissions, {pages:'write', 'id-token':'write'});
    assert.equal(upload.id, 'upload');
    assert.equal(build.outputs.artifact_id, '${{ steps.upload.outputs.artifact_id }}');
    const deployment = action(deploy, 'github-script');
    assert.equal(deployment.uses, 'actions/github-script@3a2844b7e9c422d3c10d287c895573f7108da1b3');
    assert.equal(deployment.env.PAGES_ARTIFACT_ID, '${{ needs.build.outputs.artifact_id }}');
    assert.equal(action(deploy, 'deploy-pages'), undefined);
    assert.equal(deploy.environment.url, '${{ steps.deployment.outputs.page_url }}');
});

// Exercise the script embedded in the workflow with no runner credentials or network.
function pagesRun(statuses: (string | number)[], artifact = '12345678900') {
    const {deploy} = parse(read('.github/workflows/pages.yml')).jobs;
    const script = deploy.steps.find(step => step.id === 'deployment').with.script;
    const runner = Object.assign(new EventEmitter(), {env:{PAGES_ARTIFACT_ID:artifact}});
    const calls: string[] = [];
    const outputs = {};
    let elapsed = 0;
    const route = '/repos/{owner}/{repo}/pages/deployments';
    const context = {repo:{owner:'example', repo:'guide'}, sha:'a'.repeat(40)};
    const core = {
        getIDToken: async () => 'mock-oidc',
        setOutput: (name, value) => { outputs[name] = value; }
    };
    const github = {request: async (method, params) => {
        calls.push(method);
        assert.equal(params.owner, context.repo.owner);
        assert.equal(params.repo, context.repo.repo);
        if (method === 'POST ' + route) {
            assert.equal(params.artifact_id, 12345678900);
            assert.equal(params.oidc_token, 'mock-oidc');
            assert.equal(params.pages_build_version, context.sha);
            return {data:{id:42, page_url:'https://example.test/guide/'}};
        }
        assert.equal(params.pages_deployment_id, 42);
        if (method === 'POST ' + route + '/{pages_deployment_id}/cancel') return {};
        assert.equal(method, 'GET ' + route + '/{pages_deployment_id}');
        const status = statuses.shift() ?? 'deploying';
        if (typeof status === 'number') throw Object.assign(new Error('HTTP ' + status), {status});
        return {data:{status}};
    }};
    const result = runInNewContext('(async () => {' + script + '})()', {
        github, context, core, process:runner, AbortSignal,
        Date:{now: () => elapsed},
        setTimeout: (resume, ms) => { elapsed += ms; resume(); }
    });
    return {result, calls, outputs, runner};
}

test('Pages retries a temporary status error without creating a second deployment', async () => {
    const {result, calls, outputs, runner} = pagesRun([503, 'deploying', 'succeed']);
    await result;
    assert.deepEqual(calls.map(call => call.split(' ')[0]), ['POST', 'GET', 'GET', 'GET']);
    assert.deepEqual(outputs, {page_url:'https://example.test/guide/'});
    assert.deepEqual(runner.eventNames(), []);
});

test('Pages rejects missing artifacts, permanent errors and failed deployments', async () => {
    const invalid = pagesRun([], '');
    await assert.rejects(invalid.result, /Invalid Pages artifact ID/);
    assert.deepEqual(invalid.calls, []);
    for (const status of [403, 'deployment_failed', 'deployment_content_failed', 'deployment_cancelled', 'deployment_lost']) {
        const {result, outputs, calls} = pagesRun([status]);
        await assert.rejects(result, new RegExp(String(status)));
        assert.deepEqual(outputs, {});
        assert.equal(calls.length, 2);
    }
});

test('Pages cancels a deployment that does not finish before the deadline', async () => {
    const {result, outputs, calls} = pagesRun([]);
    await assert.rejects(result, /timed out/);
    assert.match(calls.at(-1), /^POST .*\/cancel$/);
    assert.deepEqual(outputs, {});
});

test('build evidence includes generated imports and optional entries, separately from site imports', () => {
    const files = ['site/client.ts', 'scripts/site/options.cts', 'scripts/site/notes.md'];
    const code = [
        'const code = "import Button from \'@kubohiroya/fonts/button\';";',
        "const entry = optional('@kubohiroya/git/queue');",
        "// import '@kubohiroya/unused';",
        "const other = require.resolve('@kubohiroya/git/queue');"
    ].join('\n');
    assert.deepEqual(siteBuildReferences(files, () => code), {
        'fonts/button': ['scripts/site/options.cts#L1'],
        'git/queue': ['scripts/site/options.cts#L2', 'scripts/site/options.cts#L4']
    });
});

test('only actual local links count and a legacy reference stays separate', () => {
    const links = [
        {url:'../features/git/#local-git'}, {url:'../features/git/#local-git'},
        {url:'https://kubohiroya.github.io/turbowarp-plus-editor/features/git/#legacy'},
        {url:'https://elsewhere.invalid/turbowarp-plus-guides-editor/features/git/#other'}
    ];
    assert.deepEqual(guideRefs({links}, 'intro'), ['git/#local-git']);
    assert.deepEqual(guideRefs(links, 'intro', '/turbowarp-plus-editor/features/'), ['git/#legacy']);
});
test('old and current specialist references identify the same feature', () => {
    const links = ['intro', 'editor'].map(id => ({url: 'https://kubohiroya.github.io/turbowarp-plus-guides-' + id + '/features/git/#local-git'}));
    for (const link of links) assert.deepEqual(guideRefs(link, 'git'), ['git/#local-git']);
    assert.deepEqual(guideRefs(links, 'git'), ['git/#local-git']);
});
test('the DSL and presentation must describe the same unit', () => {
    const source = path => ({
        'story/course.json': '{"id":"test","lessons":[{"id":"one","source":"a","presentation":"b"}]}',
        'story/a': 'variables:\n  title: Example',
        'story/b': '{"id":"two"}'
    })[path];
    assert.throws(() => courseUnits('test', source), /Invalid unit/);
});
test('reject duplicate headings, mismatched IDs and missing image structure', () => {
    const a = '<section id="one"><h2>Heading</h2><img src="../images/photo.png"></section>';
    assert.throws(() => parsePage(a + a, 'fixture'), /duplicate/);
    const ja = parsePage(a,'ja');
    assert.throws(() => comparePages(ja, parsePage(a.replace('one','two'),'en'), 'test'), /Mismatch/);
    assert.deepEqual(comparePages(ja, parsePage(a.replace('/photo','/en/photo'),'en'), 'test'), []);
    assert.deepEqual(comparePages(ja, parsePage(a.replace('/photo','/other'),'en'), 'test'), ['test/#one images']);
});
test('compare guide content per topic without counting Japanese lesson widgets or inline markup', () => {
    const page = (first: string, second: string) =>
        parsePage(`<section id="one"><h2>Title</h2>${first}<h3 id="two">Next</h3>${second}</section>`, 'fixture');
    const lesson = '<div class="guide-lesson"><p>教材</p><details><summary>教材の利用</summary></details></div>';
    const ja = page('<p>説明</p>' + lesson, '<details><summary>補足</summary><p>設定</p></details>');
    const en = page('<p><strong>Explanation</strong></p>', '<details><summary>More</summary><p>Settings</p></details>');
    assert.deepEqual(comparePages(ja, en, 'test'), []);
    const moved = page('<!-- <p>Explanation</p> -->', '<p>Explanation</p><p>Settings</p>');
    assert.deepEqual(comparePages(ja, moved, 'test'), [
        'test/#one p ja=1 en=0', 'test/#two p ja=1 en=2',
        'test/#two details ja=1 en=0', 'test/#two summary ja=1 en=0'
    ]);
    const missing = page('<ul><li>Step</li></ul>', '<table><tr><td>Cell</td></tr></table>');
    assert.deepEqual(comparePages(missing, page('<ul></ul>', '<table></table>'), 'test'), [
        'test/#one li ja=1 en=0', 'test/#two tr ja=1 en=0', 'test/#two td ja=1 en=0'
    ]);
});
test('the chapter pager visits all headings in reading order, including nested topics', () => {
    const toc = '<nav class="page-toc"><a href="#one">One</a><a href="#two">Two</a></nav>';
    const main = '<section id="one"><h2>One</h2><!-- <h3 id="ignored"> --><h3 id="two">Two</h3></section>';
    const result = parsePage(toc + main, 'fixture', true);
    assert.deepEqual(result.anchors, ['one','two']);
    assert.deepEqual(result.sections.map(s => s.title), ['One','Two']);
    const reversed = '<nav class="page-toc"><a href="#two">Two</a><a href="#one">One</a></nav>';
    for (const invalid of ['', toc.replace('#two', '#one'), reversed])
        assert.throws(() => parsePage(invalid + main, 'fixture', true), /section navigation/);
});
test('check anchors, escaped fragments and missing assets without loading external sites', t => {
    const root = mkdtempSync(join(tmpdir(), 'guide-link-test-'));
    t.after(() => rmSync(root, {recursive:true, force:true}));
    const dir = join(root, 'docs/features');
    mkdirSync(dir, {recursive:true});
    writeFileSync(join(dir,'index.html'), '<h1 id="あ">A</h1><a href="#%E3%81%82">ok</a><a href="https://example.org">external</a>' +
        '<!-- <img src="ignore.png"> --><img src="missing.png"><a href="#missing">broken</a>');
    const report = checkLinks(root);
    assert.equal(report.checked, 1);
    assert.equal(report.errors.length, 2);
});
test('report malformed attribute quotes even when alt text is nonempty', t => {
    const root = mkdtempSync(join(tmpdir(), 'guide-alt-test-'));
    t.after(() => rmSync(root, {recursive:true, force:true}));
    const dir = join(root, 'docs/features');
    mkdirSync(dir, {recursive:true});
    const file = join(dir, 'index.en.html');
    writeFileSync(file, '<img alt="Search for "B" in the list">');
    assert.ok(checkLinks(root).errors.some(message => message.includes('missing-whitespace-between-attributes')));
    writeFileSync(file, '<img alt="Search for &quot;B&quot; in the list">');
    assert.deepEqual(checkLinks(root).errors, []);
});
test('compare the catalog, add-on defaults and pinned GUI using fixed input', () => {
    const s = json(snapshot);
    const html = read(matrixDir + 'index.html');
    checkIndexes(html, s, 'ja');
    assert.throws(() => checkIndexes(html.replaceAll(s.editor.revision, '0'.repeat(40)), s, 'ja'), /source revision/);
    assert.throws(() => checkIndexes(html.replaceAll('github.com/kubohiroya/scratch-gui/tree/', 'example.invalid/scratch-gui/tree/'), s, 'ja'), /source revision/);
    assert.throws(() => checkIndexes(html, {...s, defaultAddons: []}, 'ja'), /defaults/);
    assert.throws(() => checkIndexes(html.replace(s.catalog.generatedAt, '2000-01-01'), s, 'ja'), /catalog source/);
    assert.throws(() => checkIndexes(html.replace(s.catalog.url, 'https://example.invalid/'), s, 'ja'), /catalog source/);
    const bad = structuredClone(s);
    bad.catalog.extensions[0].version = '0-bad';
    assert.throws(() => checkIndexes(html, bad, 'ja'), /catalog entry/);
});
test('stale source, missing conversation and same-size SB3 replacement are rejected', t => {
    const root = mkdtempSync(join(tmpdir(), 'guide-build-test-'));
    t.after(() => rmSync(root, {recursive:true, force:true}));
    for (const dir of ['story','docs/work','docs/talk-lessons']) mkdirSync(join(root,dir), {recursive:true});
    const put = (path, data) => writeFileSync(join(root,path), typeof data === 'string' ? data : JSON.stringify(data));
    const version = '1.0.0';
    put('package.json', {dependencies:{'@kubohiroya/turbowarp-kamishibai-app':version}});
    const lessons = [{source:'a.yml', presentation:'a.meta', file:'a.json'}];
    put('story/course.json', {id:'demo', legacyName:'all', lessons});
    put('story/a.meta', 'metadata');
    put('docs/talk-lessons/a.json', 'talk');
    const artifacts = ['a','all'].map(id => {
        put('story/' + id + (id === 'a' ? '.yml' : '.k4.yml'), 'source');
        put('docs/work/' + id + (id === 'a' ? '.yml' : '.k4.yml'), 'source');
        put('docs/work/' + id + '.sb3', 'data');
        return {filename:id + '.sb3', bytes:4, sha256:sha('data'), sourceSha256:sha('source'),
            source:id === 'a' ? 'story/a.yml' : 'story/all.k4.yml'};
    });
    const manifest = {app:{version}, runtime:{version}, course:'demo', sources:{}, artifacts};
    put('docs/work/build-manifest.json', manifest);
    put('docs/work/dsl-build-manifest.json', manifest);
    put('docs/talk-lessons/build-manifest.json', {course:'demo', lessons:1,
        sources:{'story/a.meta':sha('metadata')}, files:{'a.json':sha('talk')}});
    assert.equal(checkBuild(root).artifacts, 2);
    put('docs/work/all.k4.yml', 'stale');
    assert.throws(() => checkBuild(root), /all.k4.yml/);
    put('docs/work/all.k4.yml', 'source');
    put('docs/work/build-manifest.json', {...manifest, runtime: {version:'old'}});
    assert.throws(() => checkBuild(root), /runtime manifest/);
    put('docs/work/build-manifest.json', manifest);
    put('story/a.yml','edited');
    assert.throws(() => checkBuild(root), /story\/a.yml/);
    put('story/a.yml','source');
    put('docs/work/a.sb3','bad!');
    assert.throws(() => checkBuild(root), /a.sb3/);
    rmSync(join(root,'docs/talk-lessons/a.json'));
    assert.throws(() => checkBuild(root), /a.json/);
});
test('only a changed dependency contributes its affected pages, tests, images and lessons', () => {
    const before = {packages:[{repo:'pair',version:'1'}, {repo:'guide',version:'1'}]};
    const after = structuredClone(before);
    after.packages[0].version = '2';
    const matrix = {inventories:[], sections:[{key:'pair/#start', images:['pair.png'], lessons:['intro/one'],
        evidence:[{package:'pair', tests:['roles.test.js']}, {package:'guide', tests:['other.test.js']}]}]};
    assert.deepEqual(impact(before, before, matrix).packages, []);
    assert.deepEqual(impact(before, after, matrix).packages, [{repo:'pair', before:'1', after:'2',
        sections:['pair/#start'], reviewOnly:[], lessons:['intro/one'], images:['pair.png'], tests:['roles.test.js']}]);
});

test('API review destinations affect lessons and images without borrowing another package’s tests', () => {
    const before = {packages:[{repo:'views',version:'1'}]};
    const other = {package:'other', tests:['unrelated.test.ts']};
    const matrix = {
        inventories:[{repo:'views',review:[{destination:'library'}, {destination:'sprites/#tabs'},
            {destination:'sprites/#tabs'}, {destination:'sprites/#code'}]}],
        sections:[
            {key:'sprites/#code', evidence:[{package:'views', tests:['code.test.ts']}], lessons:['intro/1'], images:[]},
            {key:'sprites/#tabs', evidence:[other], lessons:['intro/1','intro/2'], images:['tabs.png']},
            {key:'sprites/#other', evidence:[other], lessons:['intro/3'], images:['other.png']}
        ]
    };
    assert.deepEqual(impact(before, {packages:[]}, matrix).packages, [{
        repo:'views', before:'1', after:null, sections:['sprites/#code','sprites/#tabs'], reviewOnly:['sprites/#tabs'],
        lessons:['intro/1','intro/2'], images:['tabs.png'], tests:['code.test.ts']
    }]);
});

test('GitHub diff captures need a dated PR source, full head SHA and matching image', () => {
    const hash = sha('capture');
    const record = {source:'https://github.com/owner/repo/pull/219/files', date:'2026-12-27',
        githubHead:'a'.repeat(40), sha256:hash};
    assert.ok(githubDiffCapture(record, hash));
    assert.equal(githubDiffCapture(record, sha('edited')), false);
    for (const change of [{githubHead:'main'}, {date:undefined}, {sha256:undefined},
        {source:'https://github.com/owner/repo'}, {source:'https://example.org/owner/repo/pull/219/files'}]) {
        assert.equal(githubDiffCapture({...record, ...change}, hash), false);
    }
});

test('source comparisons only cover the reviewed revision pair and exact image batch', () => {
    const a = {file:'a.png', sha256:sha('a'), revision:'old', status:'review'};
    const b = {...a, file:'b.png', sha256:sha('b')};
    const reviews = [{from:'old', to:'new', imagesSha256:sha(JSON.stringify([[a.file,a.sha256],[b.file,b.sha256]]))}];
    assert.deepEqual([...comparedImages([b,a], 'new', reviews)], ['a.png','b.png']);
    assert.equal(comparedImages([a,b], 'later', reviews).size, 0);
    assert.equal(comparedImages([a,{...b, sha256:sha('edited')}], 'new', reviews).size, 0);
    assert.equal(comparedImages([a,{...b, revision:'another'}], 'new', reviews).size, 0);
    assert.equal(comparedImages([a], 'new', reviews).size, 0);
    assert.equal(comparedImages([a,{...b, status:'matched'}], 'new', reviews).size, 0);
});
