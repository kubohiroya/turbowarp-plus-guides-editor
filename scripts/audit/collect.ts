// Read tracked files at immutable revisions. This command never fetches or follows a working tree.
import {execFileSync, spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {parse} from 'yaml';
import {courseUnits, digest, familyPins, format, json, prefix, requireIds, save, siteBuildReferences, snapshot, unique} from './lib.ts';

const [base, buildFile, catalogFile, output = snapshot] = process.argv.slice(2);
if (!base || !buildFile || !catalogFile) throw new Error('Expected CHECKOUTS BUILD_INFO EXTENSIONS [OUTPUT]');
const git = (repo: string, ...args: string[]) => execFileSync('git', ['-C', resolve(base, repo), ...args],
    {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}).trimEnd();
const revision = (repo: string, ref = 'HEAD') => git(repo, 'rev-parse', '--verify', ref + '^{commit}');
const source = (repo: string, rev: string, path: string) => git(repo, 'show', rev + ':' + path);
const tree = (repo: string, rev: string, path = '') => git(repo, 'ls-tree', '-r', '--name-only', rev, '--', ...(path ? [path] : [])).split('\n');
const tests = (files: string[]) => files.filter(s => /\.(?:spec|test|browser)\.[cm]?[jt]sx?$/.test(s));
function familyReferences(repo: string, commit: string) {
    // Cross-package references include type imports. Never execute a package or its build scripts.
    const results = spawnSync('git', ['-C', resolve(base, repo), 'grep', '-I', '-F', '@kubohiroya/', commit, '--', 'src/'],
        {encoding:'utf8', maxBuffer:32 * 1024 * 1024});
    if (results.status === 1) return [];
    if (results.status !== 0) throw new Error('Could not inspect imports in ' + repo + ': ' + results.stderr);
    const refs = new Map<string, Set<string>>();
    for (const line of results.stdout.split('\n')) {
        const file = line.match(/^[a-f0-9]+:(src\/[^:]+\.[mc]?[jt]sx?):/)?.[1];
        if (!file || /(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\./.test(file)) continue;
        for (const match of line.matchAll(/['"]@kubohiroya\/([a-z0-9_-]+)(\/[a-zA-Z0-9_./-]+)?['"]/g)) {
            if (match[1] === repo) continue;
            const specifier = match[1] + (match[2] ?? '');
            if (!refs.has(specifier)) refs.set(specifier, new Set());
            refs.get(specifier)!.add(file);
        }
    }
    return [...refs.keys()].sort().map(specifier => ({specifier, files:[...refs.get(specifier)!].sort()}));
}
const editor = 'turbowarp-plus-editor';
const siteRevision = revision(editor);
const site = (path: string) => source(editor, siteRevision, path);
const manifest = JSON.parse(site('package.json'));
const {guiRevision, guiRepository, vmRevision, vmRepository} = JSON.parse(site('site/source.json'));
const editorFiles = tree(editor, siteRevision);
const connections = json('data/implementation-map.json');
const symbols = connections.filter(entry => site(entry.integration).includes(entry.symbol)).map(entry => entry.symbol);
const integrations = editorFiles.filter(p => /^site\/.*\.[mc]?[jt]sx?$/.test(p)).flatMap(file => {
    const imports = unique(Array.from(site(file).matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]@kubohiroya\/([^'"]+)['"]/g), m => m[1]));
    return imports.map(path => ({file, path}));
});
const build = json(buildFile);
const direct = {...manifest.dependencies, ...manifest.devDependencies};
const pins = familyPins(JSON.parse(site('package-lock.json')));
const packages = Object.keys(pins).filter(name => name.startsWith('@kubohiroya/')).sort().map(name => {
    const repo = name.split('/')[1];
    const version = pins[name];
    const commit = revision(repo, 'v' + version);
    const pkg = JSON.parse(source(repo, commit, 'package.json'));
    if (pkg.name !== name || pkg.version !== version) throw new Error('Incorrect tag for ' + name);
    const paths = tree(repo, commit);
    const exports = Object.keys(pkg.exports ?? {}).filter(x => x.startsWith('.'));
    const imports = integrations.filter(row => row.path.split('/')[0] === repo)
        .map(({file, path}) => ({file, entry: '.' + path.slice(repo.length)}));
    if (direct[name] && direct[name] !== version) throw new Error('Review direct dependency: ' + name);
    return {repo, version, revision: commit, direct: Boolean(direct[name]),
        listedInBuild: build.familyNotices.packages.includes(name + '@' + version),
        exports: exports.length ? exports.sort() : pkg.main || pkg.exports ? ['.'] : [],
        imports, references: familyReferences(repo, commit), tests: tests(paths)};
});
requireIds(packages.map(p => p.repo), 'package pins');
const addons = tree(guiRepository.split('/')[1], guiRevision, 'src/addons/addons')
    .flatMap(p => p.match(/^src\/addons\/addons\/([^/]+)\/_manifest_entry\.js$/)?.slice(1) ?? []).sort();
requireIds(addons, 'GUI addons');
const defaultAddons = addons.filter(id => {
    const file = source(guiRepository.split('/')[1], guiRevision, 'src/addons/addons/' + id + '/_manifest_entry.js');
    const literal = file.match(/const manifest = (\{[\s\S]*?\n\});/);
    if (!literal) throw new Error('Review GUI manifest format: ' + id);
    return JSON.parse(literal[1]).enabledByDefault === true;
});
const dashboard = 'turbowarp-plus-packages';
const catalogRevision = revision(dashboard);
const dashboardData = parse(source(dashboard, catalogRevision, 'catalog.yaml'));
const repos = new Set(dashboardData.categories.flatMap(category => category.packages));
const catalog = json(catalogFile);
const catalogUrl = site('site/plus-catalog.ts').match(/const CATALOG_URL = '([^']+)'/)?.[1];
if (catalog.schemaVersion !== 1 || !catalogUrl) throw new Error('Missing catalog URL or unsupported schema');
const extensions = catalog.extensions.map(({id, version, repository}) => ({
    id, version, repository, onDashboard: repos.has(repository.split('/').pop())
}));
requireIds(extensions.map(item => item.id), 'catalog');
const courses = json('story/specialist-courses.json').map(({id, units}) => {
    const repo = prefix + id;
    const commit = revision(repo);
    const lessons = courseUnits(id, path => source(repo, commit, path));
    if (lessons.length !== units) throw new Error('Reconcile course listing: ' + id);
    return {id, revision: commit, units: lessons};
});
requireIds(courses.map(c => c.id), 'specialists');
const results = {
    editor: {repo: editor, revision: siteRevision, version: manifest.version, guiRepository, guiRevision, vmRepository, vmRevision,
        tests: tests(editorFiles), symbols, buildReferences: siteBuildReferences(editorFiles, site)},
    published: {url: 'https://kubohiroya.github.io/turbowarp-plus-editor/build-info.json',
        sha256: digest(buildFile), siteRevision: build.siteRevision, guiRevision: build.revision},
    packages, addons, defaultAddons,
    catalog: {url: catalogUrl, sha256: digest(catalogFile), dashboardRevision: catalogRevision,
        generatedAt: catalog.generatedAt, extensions},
    // The introductory courses are not specialist courses.
    dashboardCourses: [...repos].filter(id => id.startsWith(prefix) && !['intro', 'editor', 'programming-basics'].includes(id.slice(prefix.length))).sort(),
    courses
};
save(output, format(results));
console.log(packages.length, 'packages,', addons.length, 'addons,', extensions.length, 'extensions,', courses.length, 'courses');
