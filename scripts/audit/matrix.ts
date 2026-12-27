import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {checkBuild, checkIndexes, comparedImages, comparePages, githubDiffCapture, impact, parsePage, same} from './checks.ts';
import {courseUnits, digest, features, format, indexFiles, json, matrixDir, prefix, read, requireIds, save, snapshot, unique} from './lib.ts';

const args = process.argv.slice(2);
const sources = json(snapshot);
const previous = matrixDir + 'matrix.json';
if (args[0] === '--against') {
    const result = impact(sources, json(args[1]), json(previous));
    console.log(format(result));
    process.exit(0);
}
const preview = args[0] === '--preview' ? args[1] : null;
if (args.length && args[0] !== '--check' && !preview) throw new Error('Use --check, --preview COURSE_PATH or --against SNAPSHOT');
const specialist = sources.courses;
requireIds(specialist.map(c => c.id), 'specialists');
const baseline = json('story/specialist-courses.json');
same(specialist.map(c => [c.id, c.units.length]), baseline.map(c => [c.id, c.units]), 'specialist list');
if (preview) {
    const course = json(join(preview, 'story/course.json'));
    const target = specialist.find(c => c.id === course.id);
    if (!target) throw new Error('Unknown specialist: ' + course.id);
    target.units = courseUnits(course.id, path => read(join(preview, path)));
    same(target.units.length, baseline.find(c => c.id === course.id).units, 'pilot size');
    target.localBuild = checkBuild(preview);
}
const topics = indexFiles.map(file => Array.from(read(features + file).matchAll(/class="topic-card" id="topic-([^"]+)"/g), m => m[1]));
same(topics[0], topics[1], 'guide topics');
const chapters = topics[0];
requireIds(chapters, 'guide topics');
const warnings: string[] = [];
const byKey = new Map();
const pages = new Map();
const imageSet = new Set<string>();
for (const chapter of ['', ...chapters, 'feature-map']) {
    const path = features + (chapter ? chapter + '/' : '');
    const [ja, en] = indexFiles.map(file => parsePage(read(path + file), path + file, chapters.includes(chapter)));
    pages.set(chapter, [ja, en]);
    if (!chapters.includes(chapter)) continue;
    warnings.push(...comparePages(ja, en, chapter));
    for (const [n, section] of ja.sections.entries()) {
        const key = chapter + '/#' + section.id;
        const images = unique([...section.images, ...en.sections[n].images]);
        images.forEach(file => imageSet.add(file));
        byKey.set(key, {key, ja: section.title, en: en.sections[n].title, images,
            lessons: [], evidence: [], connections: []});
    }
}
for (const file of indexFiles) checkIndexes(read(matrixDir + file), sources, file);
const packages = sources.packages;
requireIds(packages.map(p => p.repo), 'packages');
const shortName = (repo: string) => repo.replace(/^turbowarp-(plus-editor-)?/, '');
const mapping = read('data/section-tests.txt').split(/\r?\n/).filter(line => line && !line.startsWith('#'));
for (const line of mapping) {
    const [chapter, anchors, name, selectors] = line.split(/\s+/);
    const pkg = packages.find(p => shortName(p.repo) === name);
    if (!pkg) throw new Error('Missing package: ' + name);
    const tests = selectors.split(',').flatMap(test => {
        const files = pkg.tests.filter(path => path.split('/').at(-1).split('.')[0] === test);
        if (!files.length) throw new Error('Missing test candidate: ' + name + '/' + test);
        return files;
    });
    for (const anchor of anchors.split(',')) {
        const key = chapter + '/#' + anchor;
        if (!byKey.has(key)) throw new Error('Stale mapping: ' + key);
        byKey.get(key).evidence.push({package: pkg.repo, tests});
    }
}
const connections = json('data/implementation-map.json');
for (const entry of connections) {
    const row = byKey.get(entry.section);
    const pkg = packages.find(p => p.repo === entry.package);
    const path = entry.entrypoint ? './' + entry.entrypoint : '.';
    if (!row?.evidence.some(e => e.package === entry.package) ||
        !pkg?.imports.some(i => i.file === entry.integration && i.entry === path) ||
        !pkg.exports.includes(path) || !sources.editor.symbols.includes(entry.symbol))
        throw new Error('Stale integration: ' + entry.symbol + ' ' + entry.section);
    row.connections.push(entry.symbol);
}
const introduction = courseUnits('intro', read);
const units = [{id:'intro', units:introduction}, ...specialist].flatMap(c => c.units.map(unit => {
    const key = c.id + '/' + unit.id;
    for (const ref of unit.references) {
        const [chapter, fragment] = ref.split('/#');
        const target = pages.get(chapter.replace(/\/$/, ''));
        if (!target || (fragment && !target.every(p => p.anchors.includes(fragment)))) throw new Error(key + ' -> ' + ref);
        byKey.get(ref)?.lessons.push(key);
    }
    return {key, title: unit.title, references: unit.references, ...(unit.legacy ? {legacy: unit.legacy} : {})};
}));
requireIds(units.map(unit => unit.key), 'units');
const sections = [...byKey.values()];
const destinations = new Map<string, string>();
const categories = {build:'ビルド・開発用', library:'ライブラリ・拡張用', integration:'ホスト連携用'};
for (const line of read('data/api-review.txt').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [name, destination, paths] = line.split(/\s+/);
    if (!byKey.has(destination) && !Object.hasOwn(categories, destination))
        throw new Error('Unknown API review destination: ' + destination);
    const pkg = packages.find(p => shortName(p.repo) === name);
    for (const path of paths.split(',')) {
        const api = path === '.' ? path : './' + path;
        const key = name + ':' + api;
        if (!pkg?.exports.includes(api) || destinations.has(key)) throw new Error('Review exported API: ' + key);
        destinations.set(key, destination);
    }
}
for (const section of sections) {
    if (!section.evidence.length) warnings.push('実装候補なし ' + section.key);
    if (!section.lessons.length) warnings.push('節への直接参照なし ' + section.key);
}
const inventories = packages.map(pkg => {
    const rows = sections.filter(s => s.evidence.some(e => e.package === pkg.repo));
    if (!rows.length) warnings.push('節未対応 ' + pkg.repo);
    const imports = unique(pkg.imports.map(i => i.entry));
    const missing = pkg.exports.filter(api => !imports.includes(api));
    const indirect = missing.flatMap(entry => {
        const specifier = pkg.repo + entry.slice(1);
        const via = packages.filter(p => p.references.some(ref => ref.specifier === specifier)).map(p => p.repo);
        return via.length ? [{entry, via}] : [];
    });
    const unlinked = missing.filter(api => !indirect.some(item => item.entry === api));
    const excluded = unlinked.filter(api => /\.(?:css|svg|json)$/.test(api));
    const review = unlinked.filter(api => !excluded.includes(api)).map(entry => {
        const destination = destinations.get(shortName(pkg.repo) + ':' + entry);
        if (!destination) warnings.push('要分類 ' + pkg.repo + ' ' + entry);
        const buildReferences = sources.editor.buildReferences[pkg.repo + entry.slice(1)];
        return {entry, destination:destination ?? null, buildReferences};
    });
    return {repo: pkg.repo, revision: pkg.revision, version: pkg.version, listedInBuild: pkg.listedInBuild,
        sections: rows.map(s => s.key), imports, noDirectImport: missing, indirect, excluded, review, tests: pkg.tests.length};
});
const capture = json(features + 'images/capture.json');
const images = [...imageSet].sort().map(file => {
    const hash = digest(features + 'images/' + file);
    const extra = capture.additionalCaptures?.[file] ??
        Object.values(capture.additionalCaptures).find(entry => entry.english === file);
    if (extra?.sha256) same(hash, extra.sha256, 'image ' + file);
    const retake = capture.retakes.findLast(record => record.images?.includes(file));
    const original = capture.english.images.includes(file.replace(/^en\//, '')) && file.startsWith('en/') ?
        capture.english : capture.images[file] ? capture : null;
    const record = extra ?? retake ?? original;
    const revision = record?.siteRevision ?? record?.editorRevision ?? null;
    if (!revision && extra && githubDiffCapture(extra, hash)) {
        return {file, sha256: hash, revision, status:'external', source:extra.source, githubHead:extra.githubHead};
    }
    const status = !revision ? 'unknown' :
        revision === sources.published.siteRevision && extra?.sha256 === hash ? 'matched' : 'review';
    return {file, sha256: hash, revision, status};
});
const {editor, published, catalog} = sources;
const compared = comparedImages(images, published.siteRevision, capture.revisionComparisons ?? []);
for (const image of images) if (compared.has(image.file)) image.status = 'compared';
if (published.siteRevision !== editor.revision || published.guiRevision !== editor.guiRevision)
    warnings.push('固定版と公開版の差分を確認');
if (catalog.extensions.some(e => !e.onDashboard)) warnings.push('カタログとダッシュボードに差分');
if (format(sources.dashboardCourses) !== format(specialist.map(c => prefix + c.id).sort()))
    warnings.push('専門講座一覧とダッシュボードに差分');
const build = checkBuild();
const summary = {
    sections: sections.length, introduction: introduction.length, specialists: specialist.length,
    specialistUnits: units.length - introduction.length, introLinked: sections.filter(s => s.lessons.some(u => u.startsWith('intro/'))).length,
    legacyUnits: units.filter(u => u.legacy).length, packages: packages.length, integrations: connections.length,
    addons: sources.addons.length, extensions: catalog.extensions.length, images: images.length,
    currentImages: images.filter(x => x.status === 'matched').length, comparedImages: compared.size,
    externalImages: images.filter(x => x.status === 'external').length,
    reviewImages: images.filter(x => x.status === 'review').length, unknownImages: images.filter(x => x.status === 'unknown').length,
    build, warnings
};
const matrix = {summary, sourcesDigest: digest(snapshot), editorRevision: editor.revision, publishedRevision: published.siteRevision,
    specialistRevisions: specialist.map(c => ({id:c.id, revision:c.revision, ...(c.localBuild ? {localBuild:c.localBuild} : {})})),
    inventories, sections, units, images};
const report = [
    '# 機能ガイドと教材の監査', '',
    'この表は npm の固定版、接続コード、テスト名、教材からの直接参照を照合したものです。各機能の動作、翻訳の意味、公開完了は別に確認します。',
    '', '- [機械可読の対応表](matrix.json) ・ [固定入力と更新手順](https://github.com/kubohiroya/turbowarp-plus-guides-editor/blob/main/docs/guide-audit.md)',
    '- Plus Editor 固定版 ' + editor.revision + ' ・ 公開版 ' + published.siteRevision,
    '- 固定 GUI ' + editor.guiRevision + ' ・ アドオン ' + summary.addons + ' 件 ・ カタログ ' + summary.extensions + ' 件（' + catalog.generatedAt + '）',
    '- 入門 ' + summary.introduction + ' 単元から ' + summary.sections + ' 節中 ' + summary.introLinked + ' 節に直接参照あり。専門 ' + summary.specialists + ' 講座 ' + summary.specialistUnits + ' 単元を収録。',
    '- 旧ガイド参照 ' + summary.legacyUnits + ' 単元。章全体へのリンクと旧ガイドへのリンクは個別の節への参照に数えません。',
    '- 本編の掲載画像 ' + summary.images + ' 件。撮影版と画像ハッシュの一致 ' + summary.currentImages +
        ' 件、固定版と照合済み ' + summary.comparedImages + ' 件、外部サイトの撮影記録を確認 ' + summary.externalImages +
        ' 件、別版の例など要確認 ' + summary.reviewImages +
        ' 件、版不明 ' + summary.unknownImages + ' 件。[撮影・比較記録](../images/capture.json)',
    '', '## 再確認する箇所', '', ...(warnings.length ? warnings.map(w => '- ' + w) : ['構造上の警告はありません。']),
    '', '## 固定パッケージからの逆引き', '',
    '公開口を Plus Editor からの直接参照、別パッケージからの参照、対象外の画像・スタイル・JSON、要確認に分けます。型の参照も含みます。',
    '', '| パッケージと固定版 | 関連節 | 直接参照 | 別パッケージ | 対象外 | 要確認 | テスト候補 |', '|---|---:|---:|---:|---:|---:|---:|',
    ...inventories.map(p => '| [' + shortName(p.repo) + ' ' + p.version + '](https://github.com/kubohiroya/' + p.repo + '/tree/' + p.revision + ') | ' +
        [p.sections.length, p.imports.length, p.indirect.length, p.excluded.length, p.review.length, p.tests].join(' | ') + ' |'),
    '', '## 接続の要確認リスト', '',
    'site の直接参照と別パッケージからの参照が見つからなかった候補です。「ビルド」は scripts/site で同じ名前を記載した行を開きます。別名の登録や条件付きの読み込みも含むため、対応する節の説明と利用条件を確認してください。',
    '', ...inventories.filter(p => p.review.length).map(p => '- ' + shortName(p.repo) + ' — ' + p.review.map(({entry,destination,buildReferences = []}) => {
        const section = byKey.get(destination);
        const label = section ? '[' + section.ja + '](../' + destination + ')' : categories[destination] ?? '未分類';
        const links = buildReferences.map((path, i) => '[ビルド' + (i + 1) + '](https://github.com/kubohiroya/' +
            editor.repo + '/blob/' + editor.revision + '/' + path + ')');
        return '`' + entry + '`（' + [label, ...links].join('、') + '）';
    }).join('、')),
    '', '## 各節からの逆引き', '', '| 日英の節 | 関連パッケージとテスト候補 | 直接参照の単元数 |', '|---|---|---:|',
    ...sections.map(s => '| [' + s.ja.replaceAll('|','\\|') + '](../' + s.key + ') ・ [EN](../' + s.key.replace('/#','/index.en.html#') + ') | ' +
        s.evidence.map(e => shortName(e.package) + ' ' + e.tests.map(path => {
            const rev = packages.find(p => p.repo === e.package).revision;
            return '[' + path.split('/').at(-1).split('.')[0] + '](https://github.com/kubohiroya/' + e.package + '/blob/' + rev + '/' + path + ')';
        }).join(', ')).join(' / ') + ' | ' + s.lessons.length + ' |'),
    '', '## 専門講座の固定版', '',
    ...specialist.map(c => '- [' + c.id + '](https://github.com/kubohiroya/' + prefix + c.id + '/tree/' + c.revision + ') ・ ' +
        c.units.length + ' 単元' + (c.localBuild ? '（ローカル原稿を使用）' : '')), ''
].join('\n');
for (const [file, body] of [[previous, format(matrix)], [matrixDir + 'matrix-audit.md', report]]) {
    if (args[0] === '--check') {
        if (!existsSync(file) || read(file) !== body) throw new Error('Run npm run matrix:generate: ' + file);
    } else save(preview ? '.tmp/preview/' + file : file, body);
}
console.log(format(summary));
