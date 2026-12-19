// Check the upstream heads separately. This must never rewrite the reviewed snapshot.
import {execFileSync} from 'node:child_process';
import {impact} from './checks.ts';
import {familyPins, format, json, matrixDir, prefix, sha, snapshot} from './lib.ts';

const data = json(snapshot);
const matrix = json(matrixDir + 'matrix.json');
const changed = [];
const unavailable = [];
const get = async (url: string) => {
    const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(url + ' HTTP ' + response.status);
    return Buffer.from(await response.arrayBuffer());
};
const head = (repo: string) => {
    if (!/^[a-z0-9-]+$/.test(repo)) throw new Error('Invalid repository');
    const url = 'https://github.com/kubohiroya/' + repo + '.git';
    const ref = execFileSync('git', ['ls-remote', '--exit-code', url, 'HEAD'],
        {encoding:'utf8', timeout:30000, env:{...process.env, GIT_TERMINAL_PROMPT:'0'}}).split(/\s/)[0];
    if (!/^[a-f0-9]{40}$/.test(ref)) throw new Error('Missing HEAD for ' + repo);
    return ref;
};
const targets = [
    {repo: data.editor.repo, revision: data.editor.revision},
    {repo: 'turbowarp-plus-packages', revision: data.catalog.dashboardRevision},
    ...data.courses.map(course => ({repo: prefix + course.id, revision: course.revision}))
];
for (const {repo, revision} of targets) {
    try {
        const current = head(repo);
        if (current === revision) continue;
        const change: Record<string, unknown> = {repo, revision, current};
        changed.push(change);
        if (repo === data.editor.repo) {
            const url = 'https://raw.githubusercontent.com/kubohiroya/' + repo + '/' + current + '/';
            const pins = familyPins(JSON.parse((await get(url + 'package-lock.json')).toString()));
            const packages = Object.keys(pins).filter(name => name.startsWith('@kubohiroya/')).map(name => {
                const repo = name.split('/')[1];
                return {...data.packages.find(pkg => pkg.repo === repo), repo, version: pins[name]};
            });
            change.dependencies = impact(data, {...data, packages}, matrix).packages;
            change.guiRevision = JSON.parse((await get(url + 'site/source.json')).toString()).guiRevision;
        }
    } catch (error) { unavailable.push({repo, error:String(error)}); }
}
for (const source of [data.published, data.catalog]) {
    try {
        const url = new URL(source.url);
        if (url.origin !== 'https://kubohiroya.github.io') throw new Error('Unexpected Pages host');
        const hash = sha(await get(url.href));
        if (source.sha256 !== hash) changed.push({url:url.href, before:source.sha256, after:hash});
    } catch (error) { unavailable.push({url:source.url, error:String(error)}); }
}
console.log(format({changed, unavailable}));
if (changed.length) console.log('::warning::上流の更新があります。差分を確認してから固定入力を更新してください。');
if (unavailable.length) process.exitCode = 1;
