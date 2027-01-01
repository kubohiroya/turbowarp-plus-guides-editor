import {isDeepStrictEqual} from 'node:util';
import {statSync} from 'node:fs';
import {basename, join} from 'node:path';
import {parseFragment, type DefaultTreeAdapterMap} from 'parse5';
import {guideOutline} from '../guide-structure.ts';
import {digest, json, requireIds, sha, unique} from './lib.ts';

export function same(actual: unknown, expected: unknown, label: string) {
    if (!isDeepStrictEqual(actual, expected)) throw new Error('Mismatch: ' + label);
}

// Compare structural units, not sentence boundaries or translated UI terms.
const contentTags = ['h2', 'h3', 'h4', 'p', 'ol', 'ul', 'li', 'dt', 'dd', 'tr', 'th', 'td', 'details', 'summary', 'figcaption', 'pre'];

function contentCounts(body: string) {
    const counts = new Map<string, number>();
    function visit(node: DefaultTreeAdapterMap['node']) {
        if ('attrs' in node) {
            // Generated lesson links and download options are Japanese-only.
            if (node.attrs.some(a => a.name === 'class' && a.value.split(/\s+/).includes('guide-lesson'))) return;
            if (contentTags.includes(node.tagName)) counts.set(node.tagName, (counts.get(node.tagName) ?? 0) + 1);
        }
        if ('childNodes' in node) node.childNodes.forEach(visit);
    }
    visit(parseFragment(body));
    return counts;
}

export function parsePage(html: string, path: string, chapter = false) {
    const {anchors, entries, toc} = guideOutline(html);
    requireIds(anchors, path);
    if (chapter) same(toc, entries.map(entry => entry.id), path + ' section navigation');
    const sections = entries.map(({id, start, end}) => {
        const body = html.slice(start, end);
        const title = body.match(/<h[234]\b[^>]*>([\s\S]*?)<\/h[234]>/)?.[1]?.replace(/<[^>]+>/g, '').trim();
        if (!title) throw new Error('Missing heading: ' + path + '#' + id);
        const images = Array.from(body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g), x => x[1].replace(/^\.\.\/images\//, ''));
        const links = Array.from(body.matchAll(/\shref="([^"]+)"/g), x => x[1])
            .filter(x => !x.includes('://') && !x.startsWith('../../') && !x.startsWith('../images/'))
            .map(x => x.replace(/index\.en\.html/g, 'index.html').replace(/(^|\/)index\.html/g, '$1'));
        return {id, title, images, links: unique(links), counts: contentCounts(body)};
    });
    return {anchors, sections};
}

export function comparePages(ja: ReturnType<typeof parsePage>, en: ReturnType<typeof parsePage>, path: string) {
    same(ja.sections.map(s => s.id), en.sections.map(s => s.id), path + ' ja/en sections');
    return ja.sections.flatMap((section, i) => {
        const other = en.sections[i];
        const issues = [];
        if (!isDeepStrictEqual(section.links, other.links)) issues.push('links');
        if (!isDeepStrictEqual(section.images, other.images.map(x => x.replace(/^en\//, '')))) issues.push('images');
        for (const tag of contentTags) {
            const jaCount = section.counts.get(tag) ?? 0;
            const enCount = other.counts.get(tag) ?? 0;
            if (jaCount !== enCount) issues.push(`${tag} ja=${jaCount} en=${enCount}`);
        }
        return issues.map(issue => path + '/#' + section.id + ' ' + issue);
    });
}

export function checkIndexes(html: string, sources: any, file: string) {
    // Later paragraphs can cite the same sources from earlier reviews.
    const sourceSection = html.match(/<section id="sources">[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1] ?? '';
    for (const [repo, rev] of [[sources.editor.repo, sources.editor.revision], ['scratch-gui', sources.editor.guiRevision]]) {
        if (!sourceSection.includes('href="https://github.com/kubohiroya/' + repo + '/tree/' + rev + '"><code>' + rev.slice(0, 8) + '</code>'))
            throw new Error('Stale source revision: ' + file + ' ' + repo);
    }
    const addons = Array.from(html.matchAll(/\bid="addon-([^"]+)"/g), m => m[1]);
    requireIds(addons, file + ' addon');
    same(addons.sort(), sources.addons, file + ' GUI inventory');
    const defaults = Array.from(html.matchAll(/<tr id="addon-([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g))
        .filter(m => /<td>(?:On|有効)/.test(m[2])).map(m => m[1]).sort();
    same(defaults, sources.defaultAddons, file + ' GUI defaults');
    const revisions = unique(Array.from(html.matchAll(/scratch-gui\/blob\/([a-f0-9]{40})\/src\/addons/g), m => m[1]));
    same(revisions, [sources.editor.guiRevision], file + ' GUI links');
    const catalog = html.match(/<section id="catalog">([\s\S]*?)<\/section>/)?.[1] ?? '';
    if (!catalog.includes(sources.catalog.generatedAt) || !sourceSection.includes('href="' + sources.catalog.url + '"'))
        throw new Error('Stale catalog source: ' + file);
    const rows = [...catalog.matchAll(/<tr id="extension-([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g)];
    requireIds(rows.map(m => m[1]), file + ' extension');
    same(rows.length, sources.catalog.extensions.length, 'catalog size');
    for (const [, id, row] of rows) {
        const entry = sources.catalog.extensions.find(item => item.id === id);
        const repo = entry?.repository.split('/').pop();
        if (!entry || !row.includes('<code>' + id + '</code> · ' + entry.version + '</small>') ||
            // 専用ページがまだない拡張は、カタログのページの該当箇所につなぐ。
            !['"https://kubohiroya.github.io/' + repo + '/', '"https://kubohiroya.github.io/turbowarp-plus-packages/extensions.html#package-' + repo + '"'].some(url => row.includes(url)))
            throw new Error('Stale catalog entry: ' + file + ' ' + id);
    }
}

export function checkBuild(root = '.') {
    const work = join(root, 'docs/work');
    const talk = join(root, 'docs/talk-lessons');
    const course = json(join(root, 'story/course.json'));
    const manifest = json(join(work, 'build-manifest.json'));
    const dsl = json(join(work, 'dsl-build-manifest.json'));
    const conversation = json(join(talk, 'build-manifest.json'));
    const app = json(join(root, 'package.json')).dependencies['@kubohiroya/turbowarp-kamishibai-app'];
    same([manifest.app.version, dsl.app.version, dsl.course, conversation.course, conversation.lessons],
        [app, app, course.id, course.id, course.lessons.length], 'course or app pin');
    for (const [base, entries] of [[root, manifest.sources], [root, conversation.sources], [talk, conversation.files]]) {
        for (const [path, expected] of Object.entries(entries)) same(digest(join(base, path)), expected, path);
    }
    same(dsl.artifacts, manifest.artifacts, 'SB3 manifests');
    same(manifest.runtime, dsl.app, 'runtime manifest');
    const expected = course.lessons.map(item => 'story/' + item.source).concat('story/' + course.legacyName + '.k4.yml');
    same(dsl.artifacts.map(a => a.source).sort(), expected.sort(), 'lesson scripts');
    requireIds(dsl.artifacts.map(a => a.filename), 'SB3');
    for (const unit of course.lessons) {
        if (!conversation.sources['story/' + unit.presentation] || !conversation.files[unit.file])
            throw new Error('Missing lesson record: ' + unit.id);
    }
    for (const item of dsl.artifacts) {
        const file = join(work, item.filename);
        same(statSync(file).size, item.bytes, item.filename + ' size');
        same(digest(file), item.sha256, item.filename);
        same(digest(join(root, item.source)), item.sourceSha256, item.source);
        const download = join(work, basename(item.source));
        same(digest(download), item.sourceSha256, download);
    }
    return {app, artifacts: dsl.artifacts.length};
}

// A GitHub diff identifies a PR head, independent of the editor release.
export function githubDiffCapture(record: {source?:string, githubHead?:string, date?:string, sha256?:string}, hash:string) {
    return record.sha256 === hash && /^[0-9a-f]{64}$/.test(hash) &&
        /^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/pull\/[1-9]\d*\/files$/.test(record.source ?? '') &&
        /^[0-9a-f]{40}$/.test(record.githubHead ?? '') && /^\d{4}-\d{2}-\d{2}$/.test(record.date ?? '');
}

// A source comparison never changes the recorded capture revision or the exact match count.
export function comparedImages(images: {file:string, sha256:string, revision:string | null, status:string}[],
    target: string, comparisons: {from:string, to:string, imagesSha256:string}[]) {
    const files = new Set<string>();
    for (const {from, to, imagesSha256} of comparisons) {
        if (target !== to || from === to) continue;
        const batch = images.filter(image => image.status === 'review' && image.revision === from)
            .map(image => [image.file, image.sha256]).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
        if (sha(JSON.stringify(batch)) === imagesSha256) {
            for (const [file] of batch) files.add(file);
        }
    }
    return files;
}

export function impact(previous: any, current: any, matrix: any) {
    const changes = [];
    const names = unique([...previous.packages, ...current.packages].map(pkg => pkg.repo));
    for (const repo of names) {
        const pin = data => data.packages.find(pkg => pkg.repo === repo);
        if (isDeepStrictEqual(pin(previous), pin(current))) continue;
        // A review destination alone is not evidence of a runtime connection.
        const inventory = matrix.inventories.find(item => item.repo === repo);
        const candidates = new Set(inventory?.review.map(item => item.destination));
        const hasTests = (row: any) => row.evidence.some(e => e.package === repo);
        const rows = matrix.sections.filter(row => hasTests(row) || candidates.has(row.key));
        const reviewOnly = rows.filter(row => !hasTests(row)).map(row => row.key);
        changes.push({repo, before: pin(previous)?.version ?? null, after: pin(current)?.version ?? null,
            sections: rows.map(r => r.key), reviewOnly, lessons: unique(rows.flatMap(r => r.lessons)),
            images: unique(rows.flatMap(r => r.images)),
            tests: unique(rows.flatMap(r => r.evidence.filter(e => e.package === repo).flatMap(e => e.tests)))});
    }
    return {packages: changes, sourceChanges: ['editor','published','catalog','addons','defaultAddons','courses','dashboardCourses']
        .filter(key => !isDeepStrictEqual(previous[key], current[key]))};
}
