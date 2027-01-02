// SPDX-License-Identifier: MPL-2.0
import {structuredData} from '../scripts/inspector-practice.ts';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
import {parseFragment} from 'parse5';
import {createHash} from 'node:crypto';
import {unzipSync, strFromU8} from 'fflate';
import {readCourse, lessonManifest, sectionIds, combineCourse} from '../scripts/lesson-dsl.ts';
import {isolatePractice, lessonWorkspace} from '../scripts/build-dsl-lessons.ts';
import {staleAppVersionLabels, withAppVersion} from '@kubohiroya/turbowarp-plus-guides-template/src/app-version-labels.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const {course, lessons} = await readCourse(root);
// Omit Space to inherit play/pause from the App. A null binding disables the shortcut.
const navigation = {ArrowLeft: 'history.previousAction', ArrowRight: 'navigation.nextAction',
            ArrowUp: 'history.previousScene', ArrowDown: 'navigation.nextScene'};
// Fast-forward skips broadcasts, including the actual exercises.
const layoutUnit = (id: string) => /^chapter_11(_(?:[2-9]|1[0-6]))?$/.test(id);
const shortcuts = (id: string) => layoutUnit(id) || id === 'chapter_16_2' ? {...navigation, ArrowRight: null, ArrowDown: null} : navigation;
const sha = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
const readJSON = async (file: string) => JSON.parse(await readFile(path.join(root, file), 'utf8'));

test('both indexes present the same GIFs and captions as the help dialog', async () => {
    const items = (await readJSON('docs/talk-lessons/index.json')).lessons;
    const units = await Promise.all(items.map((item: any) => readJSON('docs/talk-lessons/' + item.file)));
    for (const prefix of ['talk-lessons/', '']) {
        const file = prefix ? 'docs/index.html' : 'docs/talk-lessons/index.html';
        const html = await readFile(path.join(root, file), 'utf8');
        const data = JSON.parse(html.match(/<script type="application\/json">(.+?)<\/script>/)![1]!);
        assert.equal(data.length, units.length);
        assert.doesNotMatch(html, /di-play|di-bar|di-cycle|data-frame=|GIF保存/);
        const launches = Array.from(html.matchAll(/class="di-unit" href="([^"]+)"/g), m => m[1].replaceAll('&amp;', '&'));
        for (const [i, unit] of units.entries()) {
            const anchor = '#chapter-' + String(items[i].number ?? i + 1).padStart(2, '0');
            assert.ok(html.includes('class="di-details" href="' + (prefix ? prefix + 'index.html' : '') + anchor + '"'));
            const url = new URL(launches[i]);
            assert.equal(url.pathname, '/turbowarp-plus-editor/editor.html');
            assert.equal(url.searchParams.get('autoplay'), '1');
            assert.equal(url.searchParams.get('project_url'),
                'https://kubohiroya.github.io/turbowarp-plus-guides-editor/work/' + items[i].id + '-4.0.sb3');
            assert.deepEqual(data[i], unit.diagrams.map((d: any) => ({
                ...d, src: prefix + d.src
            })));
        }
    }
});

test('the same visual cues reach the conversation without replacing the search operation', () => {
    const cues = (id: string) => lessons.find(l => l.entry.id === id)!.manifest.sections
        .flatMap(section => section.steps).filter(step => step.point).map(step => [step.id, step.point]);
    assert.deepEqual(cues('keyword-search'), [['open-search', 'project.search'], ['enter-keyword', 'project.search'],
        ['verify-code', {block: 'change'}], ['related', 'code.find']]);
    assert.deepEqual(cues('chapter_01'), [['prepare', 'editor.stage'], ['entry', 'sprite.list'],
        ['try', 'editor.stage'], ['check', 'editor.fileMenu']]);
    assert.deepEqual(cues('chapter_55'), [['capability', 'editor.logo'], ['prepare', {block: 'key'}],
        ['entry', {block: 'call', input: 'count'}], ['try', {block: 'key'}]]);
    const known = new Set(['editor.fileMenu', 'editor.pair', 'editor.account', 'editor.greenFlag',
        'sprite.list', 'project.search', 'code.find', 'code.workspace', 'editor.editMenu', 'editor.stage',
        'editor.logo', 'editor.sourceTab', 'editor.runView', 'editor.runMenu', 'editor.displayMenu', 'panel.layout',
        'sprite.search', 'panel.code', 'panel.functions', 'panel.calls', 'panel.messages', 'panel.variables',
        'panel.sounds', 'panel.costumes', 'palette.categories', 'palette.menu', 'palette.events', 'palette.variables',
        'code.zoom', 'palette.guide', 'editor.projectTitle', 'drawer.projectFolder', 'drawer.gitHistory', 'tutorial.references',
        'tutorial.notes', 'tutorial.toggle']);
    for (const {entry} of lessons) {
        const points = cues(entry.id);
        assert.ok(points.length, entry.id + ': missing guide point');
        for (const [, point] of points) {
            if (typeof point === 'string') assert.ok(known.has(point), entry.id + ': unknown guide target ' + point);
        }
    }
    const {practice} = lessons.find(l => l.entry.id === 'keyword-search')!.document.scenes;
    const open = practice.findIndex(step => step['Pura.say']?.anchor === 'open-search');
    assert.ok(open >= 0);
    assert.equal(practice[open + 1].broadcastMessageAndWait, '検索欄のクリックを待つ');
    assert.equal(practice[open + 2]['Moko.say'].anchor, 'enter-keyword');
});

test('each utterance restores the speaking, listening and explicit costume choices', () => {
    const lesson = lessons.find(item => item.entry.id === 'keyword-search')!;
    const poses = (manifest: any) => Object.fromEntries(manifest.sections.flatMap((section: any) =>
        section.steps.map((step: any) => [step.id, step.costumes])));
    const data = poses(lesson.manifest);
    assert.deepEqual(data.want, {pura: 'PuraIdle', moko: 'MokoThink'});
    assert.deepEqual(data.clarify, {pura: 'PuraExplain', moko: 'MokoIdle'});
    assert.deepEqual(data.how, {pura: 'PuraIdle', moko: 'MokoCelebrate'});
    assert.deepEqual(data['open-search'], {pura: 'PuraExplain', moko: 'MokoIdle'});
    const document = structuredClone(lesson.document);
    const actions = document.scenes.motivation;
    actions.splice(actions.findIndex((action: any) => action['Moko.say']), 0, {'Pura.setSkin': 'PuraSurprise'});
    assert.equal(poses(lessonManifest(document, lesson.presentation)).want.pura, 'PuraSurprise');
});

test('all unit conversations are generated from the editable DSL', async () => {
    assert.equal(lessons.length, course.id === 'intro' ? 76 : 6);
    const page = await readFile(path.join(root, 'docs/talk-lessons/index.html'), 'utf8');
    assert.doesNotMatch(page, /twPlusStandardLayout/);
    assert.equal(page.match(/autoplay=1&amp;screen=editor&amp;project_url=/g)?.length, lessons.length * 2);
    for (const {entry, document, manifest} of lessons) {
        const {diagrams, ...conversation} = await readJSON('docs/talk-lessons/' + entry.file);
        assert.deepEqual(conversation, manifest);
        assert.deepEqual(diagrams.map((d: any) => d.category), ['仕組み', '用語', 'Plus Editorの操作', 'FAQ']);
        for (const [mode, diagram] of diagrams.entries()) {
            assert.equal(diagram.src, 'assets/diagram-' + entry.id + '-' + mode + '.gif');
            assert.equal(diagram.captions.length, 3);
            assert.ok(diagram.title && diagram.description && diagram.captions.every((line: string) => line.trim()));
        }
        assert.deepEqual(document.controls.keymaps.tutorial, shortcuts(entry.id));
        assert.deepEqual(Object.keys(document.actors), ['Pura', 'Moko', 'Heading']);
        for (const id of sectionIds) {
            const actions = document.scenes[id];
            assert.deepEqual(actions[1]['Pura.show'], {skin: 'PuraExplain', x: -85, y: -95, scale: 22});
            assert.deepEqual(actions[2]['Moko.show'], {skin: 'MokoThink', x: 85, y: -95, scale: 22});
            assert.ok(actions.filter((a: any) => a['Pura.show'] || a['Moko.show']).length === 2);
            assert.equal(actions[0].stage, 'board');
            const heading = actions.find((a: any) => a['Heading.setText'])['Heading.setText'];
            assert.deepEqual(heading.text.interpolate.join[1].join[1], {variable: id + '_title'});
        }
    }
});

test('authors can insert and edit a speech without a duplicate conversation source', () => {
    const lesson = lessons[0], document = structuredClone(lesson.document);
    document.scenes.motivation.splice(6, 0, {'Moko.say': {anchor: 'new-question', text: '別の方法も試せる？', styles: ['moko'], waitFor: 'advance'}});
    const manifest = lessonManifest(document, lesson.presentation);
    assert.equal(manifest.sections[0].steps[1].text, '別の方法も試せる？');
    assert.deepEqual(manifest.sections[0].steps[1].placement, lesson.presentation.placement);
    document.scenes.motivation[6]['Moko.say'].text = '自分で編集した質問だよ。';
    assert.equal(lessonManifest(document, lesson.presentation).sections[0].steps[1].text, '自分で編集した質問だよ。');
});

test('each speaker keeps its own bubble colour', () => {
    for (const {document} of lessons) {
        assert.deepEqual(document.bubbleStyles, {pura: {fillColor: '#cfe2ff'}, moko: {fillColor: '#d3f1c8'}});
    }
    const lesson = lessons[0], document = structuredClone(lesson.document);
    document.scenes.motivation.splice(6, 0, {'Pura.say': {anchor: 'uncoloured', text: '色がないよ。', waitFor: 'advance'}});
    assert.throws(() => lessonManifest(document, lesson.presentation), /needs styles: \[pura\]/);
});

test('broken transitions, duplicate speech IDs and removed operation waits are rejected', () => {
    const lesson = lessons[0], transition = structuredClone(lesson.document), duplicate = structuredClone(lesson.document);
    transition.scenes.motivation.pop();
    assert.throws(() => lessonManifest(transition, lesson.presentation), /missing section transition/);
    duplicate.scenes.motivation.splice(6, 0, duplicate.scenes.motivation[5]);
    assert.throws(() => lessonManifest(duplicate, lesson.presentation), /Duplicate utterance/);
    for (const lesson of lessons.filter(l => Object.keys(l.presentation.operationWaits).length)) {
        const document = structuredClone(lesson.document);
        for (const id of sectionIds) document.scenes[id] = document.scenes[id].filter((a: any) => !a.broadcastMessageAndWait);
        assert.throws(() => lessonManifest(document, lesson.presentation), /Lost real operation wait/);
    }
});

test('free layout pairs each practice line with its own screen and guide target', () => {
    const units = lessons.filter(l => layoutUnit(l.entry.id));
    assert.equal(units.length, 16);
    for (const {entry, manifest} of units) {
        const lines = manifest.sections.filter(s => ['practice', 'more'].includes(s.id)).flatMap(s => s.steps);
        assert.deepEqual(lines.map(l => l.id), ['prepare', 'entry', 'try', 'check', 'review']);
        for (const line of lines) {
            const key = entry.id + '_' + line.id;
            assert.ok(line.point, key);
            assert.equal(line.figure?.src, 'assets/result_' + key + '.svg');
            assert.ok(line.figure.alt && line.figure.caption, key);
        }
    }
});

test('the lock lesson describes disabled cut and the two cut exercises keep their original chain', async () => {
    const lock = await readJSON('docs/talk-lessons/chapter_11_9.json');
    const text = lock.sections.flatMap((s: any) => s.steps.map((step: any) => step.text)).join(' ');
    assert.match(text, /「ブロックを切り取り」は選べない.*コピーはできる/);
    for (const unit of [9, 13, 14]) {
        const file = 'docs/work/chapter_11_' + unit + '-4.0.sb3';
        const files = unzipSync(await readFile(path.join(root, file)));
        const {blocks} = JSON.parse(strFromU8(files['project.json'])).targets[1];
        const chain = ['key', 'position', 'call', 'send'];
        for (const [i, id] of chain.entries()) {
            assert.equal(blocks[id].parent, chain[i - 1] ?? null, file + ':' + id);
            assert.equal(blocks[id].next, chain[i + 1] ?? null, file + ':' + id);
            assert.equal(blocks[id].topLevel, i === 0, file + ':' + id);
        }
    }
});

test('all sixteen free layout units wait for the expected gestures in script order', () => {
    const units = lessons.filter(l => layoutUnit(l.entry.id));
    const gestures = units.map(({document, presentation}) => sectionIds.flatMap(section =>
        document.scenes[section].flatMap((step: any) => {
            if (!step.broadcastMessageAndWait) return [];
            const wait = presentation.operationWaits[step.broadcastMessageAndWait];
            assert.equal(wait.target, 'code.layout');
            assert.ok(wait.message.trim());
            return [wait.action.split('.')[0].slice('event:'.length)];
        })).join(' '));
    assert.deepEqual(gestures, [
        'toggle toggle toggle toggle clear marquee exclude escape toggle',
        'hover toggle move restore clear toggle toggle copy',
        'back jump jump jump jump jumpAcross',
        'toggle add addAll clear add clear addAll clear add clear addAll',
        'toggle neighbors start pin unpin pause resume apply restore start pin pin unpinAll cancel',
        'arrowsOff arrowsOn arrowsOff arrowsOn',
        'copyBelow copyWhole copyBelow copyWhole',
        'toggle toggle delete restore toggle toggle delete restore',
        'lock unlock lock unlock',
        'toggle arrowsOff arrowsOn toggle',
        'toggle toggle deleteBlocked toggle toggle delete restore',
        'toggle add addAll start pin apply restore',
        'cut restoreCut cut restoreCut',
        'lock copyLocked unlock cut restoreCut',
        'toggle toggle detach rejoin toggle toggle moveFrom restore',
        'lock toggle toggle deleteUnlocked restoreUnlocked'
    ]);
});

test('free layout help explains the navigation exception, retries and restart at each entry point', async () => {
    if (course.id !== 'intro') return;
    const html = await readFile(path.join(root, 'docs/talk-lessons/index.html'), 'utf8');
    const help = html.split('<section id="layout-practice">')[1].split('</section>')[0];
    for (const text of ['基本練習', '応用練習', '練習相手', '右矢印', '下矢印', 'やってみよう', 'もう一度試そう', '×', 'もう一度開いて']) {
        assert.ok(help.includes(text), text);
    }
    assert.equal(html.match(/href="#layout-practice"/g)?.length, 16);
    for (const [i, {entry}] of lessons.entries()) {
        const number = String(entry.number ?? i + 1).padStart(2, '0');
        const article = html.split('<article id="chapter-' + number + '">')[1].split('</article>')[0];
        assert.equal(article.includes('href="#layout-practice"'), layoutUnit(entry.id));
    }
    for (const file of ['practice-guide.html', 'features/blocks/index.html', 'features/blocks/index.en.html']) {
        assert.match(await readFile(path.join(root, 'docs', file), 'utf8'), /talk-lessons\/index\.html#layout-practice/);
    }
    const lesson = await readFile(path.join(root, 'docs/work/chapter_18.k4.yml'), 'utf8');
    assert.match(lesson, /「行順で縦に表示（Z）」と「列順で縦に表示（N）」/);
});

test('the whole course preserves every scene and connects units in order', () => {
    const {document, waits} = combineCourse(course, lessons);
    assert.equal(Object.keys(document.scenes).length, lessons.length * 4);
    for (const [i, lesson] of lessons.entries()) {
        const last = document.scenes[lesson.entry.id + '__more'].at(-1);
        if (i < lessons.length - 1) assert.equal(last.goto, lessons[i + 1].entry.id + '__motivation');
        else assert.ok(!last.goto);
    }
    const heading = document.scenes[lessons[0].entry.id + '__feature'].find((a: any) => a['Heading.setText'])['Heading.setText'];
    assert.equal(heading.text, `${lessons[0].document.variables.title}\n2 ${lessons[0].document.variables.feature_title}`);
    for (const lesson of lessons) {
        const prefix = lesson.entry.id + '__';
        assert.equal(document.variables[prefix + 'title'], lesson.document.variables.title);
        for (const id of sectionIds) assert.equal(document.variables[prefix + id + '_title'], lesson.document.variables[id + '_title']);
    }
    assert.equal(Object.keys(waits).length, lessons.reduce((sum, l) => sum + Object.keys(l.presentation.operationWaits).length, 0));
});

test('shared practice blocks and broadcast receivers retain matching references after isolation', () => {
    const fixture = {blocks: {hat: {next: 'send', fields: {BROADCAST_OPTION: ['go', 'msg']}},
        send: {parent: 'hat', inputs: {BROADCAST_INPUT: [1, [11, 'go', 'msg']]}}},
        broadcasts: {msg: 'go'}, variables: {score: ['得点', 0]}, lists: {}, comments: {}};
    const first = isolatePractice(fixture, 'first:'), second = isolatePractice(fixture, 'second:');
    assert.equal(first.blocks['first:hat'].next, 'first:send');
    assert.deepEqual(first.blocks['first:hat'].fields.BROADCAST_OPTION, ['first:go', 'first:msg']);
    assert.deepEqual(first.blocks['first:send'].inputs.BROADCAST_INPUT[1], [11, 'first:go', 'first:msg']);
    assert.equal(first.broadcasts['first:msg'], 'first:go');
    assert.notEqual(first.broadcasts['first:msg'], second.broadcasts['second:msg']);
    assert.equal(fixture.blocks.hat.next, 'send');
});

test('the intro URL ends after the first unit and the full catalog stays available', async () => {
    if (course.id !== 'intro') return;
    const {artifacts} = await readJSON('docs/work/dsl-build-manifest.json');
    const launch = artifacts.at(-1);
    assert.equal(launch.filename, 'plus-library-4.0.sb3');
    assert.equal(launch.speeches, artifacts[0].speeches);
    assert.equal(launch.sections, 4);
    assert.equal(launch.operationWaits, 0);
    const script = YAML.parse(await readFile(path.join(root, launch.source), 'utf8'));
    assert.deepEqual(Object.keys(script.scenes), sectionIds.map(section => 'chapter_01__' + section));
    assert.ok(script.scenes.chapter_01__more.at(-1)['Moko.say']);
    assert.equal(script.variables.summary, lessons[0].manifest.summary);
    const index = await readFile(path.join(root, 'docs/work/plus-library-index.html'), 'utf8');
    assert.doesNotMatch(index, /全単元を続けて/);
    for (const {entry} of lessons) assert.ok(index.includes(`data-project="${entry.id}-4.0.sb3"`));
    assert.ok(!lessons[0].manifest.sections.at(-1).steps.at(-1).links.some(link => link.url === 'index.html#chapter-02'));
});

test('every SB3 starts on practice blocks beside the stage and keeps its editable source', async () => {
    const build = await readJSON('docs/work/dsl-build-manifest.json');
    assert.equal(build.artifacts.length, lessons.length + 1);
    const headings = new Set<string>();
    for (const artifact of build.artifacts) {
        const source = await readFile(path.join(root, artifact.source), 'utf8');
        const bytes = await readFile(path.join(root, 'docs/work', artifact.filename));
        assert.equal(sha(bytes), artifact.sha256); assert.equal(bytes.length, artifact.bytes);
        assert.equal(sha(source), artifact.sourceSha256);
        const files = unzipSync(bytes), project = JSON.parse(strFromU8(files['project.json']));
        // The Editor refuses these keys, so a script using one could not switch to its block view.
        for (const target of project.targets) for (const id of ['__proto__', 'constructor', 'prototype'])
            assert.equal(Object.hasOwn(target.blocks, id), false, `${artifact.filename} ${target.name} ${id}`);
        const component = project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
        const sourceName = path.basename(artifact.source);
        assert.equal(component.application.startup, 'story');
        assert.equal(component.artifact.controlProfile, 'tutorial');
        assert.equal(component.artifact.historyNavigationEnabled, true);
        const keys = shortcuts(sourceName.replace('.k4.yml', ''));
        assert.deepEqual(component.artifact.resolvedKeymap, Object.fromEntries(Object.entries(keys).filter(([, v]) => v !== null)));
        assert.deepEqual(YAML.parse(component.source.text).controls.keymaps.tutorial, keys);
        const board = project.targets[0].costumes.find((costume: any) => costume.name === 'board');
        assert.match(strFromU8(files[board.md5ext]), /ステージをクリックして進む　Space で一時停止・再生/);
        assert.equal(component.sourceDocuments.entryPath, sourceName);
        assert.equal(component.sourceDocuments.files[sourceName].source, source);
        const author = YAML.parse(source);
        assert.equal(author.stage.mode, 'short');
        assert.equal(author.presentation.layout, 'chat');
        const marker = ' // _twconfig_';
        const config = Object.values(project.targets[0].comments).flatMap((comment: any) =>
            comment.text.split('\n')).find(line => line.endsWith(marker));
        assert.ok(config, artifact.filename);
        const options = JSON.parse(config.slice(0, -marker.length));
        assert.deepEqual(options.plusStage, {backdrop: 'original', ...author.stage});
        const {guidePractices, guideAutoPopout, lessonNavigation, ...chat} = options.plusPresentation;
        assert.deepEqual(chat, {layout: 'chat', history: true, chatTitle: 'プラとモコ',
            speakers: [{target: 'Pura', name: 'プラ', side: 'left'}, {target: 'Moko', name: 'モコ', side: 'right'}]});
        const combined = sourceName === course.legacyName + '.k4.yml';
        if (course.id === 'intro') {
            assert.equal(guideAutoPopout, true, artifact.filename);
            const index = combined ? 0 : course.lessons.findIndex(item => item.source === artifact.source.slice('story/'.length));
            assert.ok(index >= 0);
            const next = course.lessons[index + 1]?.id ?? null;
            assert.deepEqual(lessonNavigation, {course: 'editor', next}, artifact.filename);
            if (next) assert.ok(build.artifacts.some(item => item.filename === next + '-4.0.sb3'));
        }
        const expected = {};
        const included = lessons.filter(({entry}) => combined ?
            Object.hasOwn(author.scenes, entry.id + '__motivation') : entry.id + '.k4.yml' === sourceName);
        for (const {entry, manifest} of included) {
            const points = manifest.sections.flatMap(section => section.steps).map(step => step.point).filter(Boolean);
            if (!points.length) continue;
            const first = included.find(other => other.manifest.sprite === manifest.sprite);
            const prefix = combined ? first.entry.id + ':' : '';
            const raw = unzipSync(await readFile(path.join(root, 'docs/talk-lessons', manifest.sprite)));
            const name = JSON.parse(strFromU8(raw['sprite.json'])).name;
            expected[entry.id] = {name, prefix};
            for (const point of points) if (typeof point !== 'string') {
                const block = project.targets.find(t => t.name === name).blocks[prefix + point.block];
                assert.ok(block);
                if (point.input) assert.ok(Object.hasOwn(block.inputs, point.input));
            }
        }
        assert.deepEqual(guidePractices, Object.keys(expected).length ? expected : undefined);
        assert.deepEqual(project.targets.map((t: any) => t.name), artifact.targets);
        assert.ok(!project.targets.some((t: any) => /LibrarySlot|AdvanceCue|Answer[AB]|^Unit\d+$/.test(t.name)));
        assert.deepEqual(project.targets[0].costumes.map((c: any) => c.name).filter((n: string) => n !== 'Backdrop'), ['board']);
        for (const actor of ['Pura', 'Moko', 'Heading']) {
            const target = project.targets.find((t: any) => t.name === actor);
            assert.ok(target); assert.deepEqual(target.blocks, {});
        }
        const heading = project.targets.find((t: any) => t.name === 'Heading').costumes[0].assetId;
        assert.ok(!headings.has(heading), artifact.filename + ' must have a distinct saved layout');
        headings.add(heading);
        const workspace = JSON.parse(strFromU8(files['tw-plus/workspace.json']));
        assert.deepEqual(workspace, lessonWorkspace(project, 'kamishibai-dsl4', 'file:' + sourceName, project.targets[1].name));
        const layout = workspace.slices.workspace;
        const [code, stageView] = layout.grid.root.data.map((leaf: any) => leaf.data);
        assert.equal(layout.activeGroup, code.id);
        assert.deepEqual(code.views, ['lesson-source', 'lesson-practice']);
        assert.equal(code.activeView, 'lesson-practice', artifact.filename);
        assert.equal(layout.editingView, code.activeView);
        assert.deepEqual(layout.panels[code.activeView], {
            kind: 'sprite', name: project.targets[1].name, stage: false, section: 0,
            pane: {code: {scale: 0.675, x: 0, y: 50}}
        });
        assert.ok(Object.values(project.targets[1].blocks).some((block: any) => block.topLevel));
        assert.equal(stageView.activeView, 'tw-plus-stage-display');
        const stage = project.targets[0];
        assert.equal(stage.blocks.titleFlagShow.opcode, 'kubohiroyakamishibai4_kubohiroyakamishibairuntime4__startStory');
        const waits = Object.values(stage.blocks).filter((b: any) => b.opcode === 'kubohiroyaeditorguide_showAndWait');
        assert.equal(waits.length, artifact.operationWaits);
        const specs = included.flatMap(l => Object.values(l.presentation.operationWaits));
        assert.deepEqual(waits.map((w: any) => ({target: w.inputs.TARGET[1][1], action: w.inputs.ACTION[1][1],
            message: w.inputs.MESSAGE[1][1]})), specs);
        for (const {action, target} of specs as any[]) {
            if (target === 'data.inspector') {
                assert.match(action, /^event:(record|stop|previous|latest|history|metrics|data)\.Lab\.numbers(\.[0-9-]+)?$/);
                assert.equal(sourceName, 'chapter_16_2.k4.yml');
                continue;
            }
            if (target !== 'code.layout') {
                assert.ok(['click', 'event:workspace.changed'].includes(action));
                continue;
            }
            const [operation, ...ids] = action.split('.');
            assert.match(operation, /^event:(toggle|clear|marquee|exclude|hover|move|restore|back|jump|add|addAll|neighbors|start|pin|unpin|pause|resume|apply|cancel|escape|copy|jumpAcross|unpinAll|arrowsOn|arrowsOff|copyBelow|copyWhole|delete|deleteBlocked|lock|unlock|cut|restoreCut|copyLocked|detach|rejoin|moveFrom|deleteUnlocked|restoreUnlocked)$/);
            if (operation === 'event:arrowsOn' || operation === 'event:arrowsOff') {
                assert.equal(ids.length, 1);
                assert.ok(['function', 'message', 'reference'].includes(ids[0]));
                continue;
            }
            if (operation === 'event:copyWhole' || operation === 'event:copyBelow') {
                const blocks = project.targets[1].blocks;
                const clicked = operation === 'event:copyWhole' ? ids.shift() : ids[0];
                assert.ok(ids.includes(clicked) && blocks[clicked].parent && blocks[clicked].next, action);
                if (operation === 'event:copyWhole') assert.ok(blocks[ids[0]].topLevel);
                for (const [i, id] of ids.entries()) assert.equal(blocks[id].next, ids[i + 1] ?? null);
                continue;
            }
            if (operation === 'event:copy') {
                const sprite = ids.shift();
                assert.ok(project.targets.slice(2).some((t: any) => t.name === sprite), action);
            }
            if (operation === 'event:jumpAcross') {
                const receiver = ids.pop();
                assert.ok(project.targets.slice(2).some((t: any) => t.blocks[receiver]?.topLevel), action);
            }
            for (const id of ids) assert.ok(project.targets[1].blocks[id], action);
        }
        assert.equal(project.extensionURLs?.kubohiroyakamishibai4, undefined);
        const url = `https://cdn.jsdelivr.net/npm/@kubohiroya/turbowarp-kamishibai-app@${build.app.version}/dist/builder/generated/dsl4-playback-runtime-extension.js`;
        assert.equal(build.app.runtimeUrl, url);
        assert.deepEqual(project.turboWarpPlus.extensions, [{id: 'kubohiroyakamishibai4',
            source: {type: 'remote-cacheable', url}, execution: 'unsandboxed', sha256: build.app.runtimeSha256}, ...(sourceName === 'chapter_16_2.k4.yml' ? [structuredData] : [])]);
        for (const target of project.targets) for (const asset of [...target.costumes, ...target.sounds]) assert.ok(files[asset.md5ext]);
    }
});

test('pages name the App release the SB3 is built from', async () => {
    assert.deepEqual(await staleAppVersionLabels(root), [], 'run npm run build to update the App version labels');
    const {version} = await readJSON('app-release.json');
    assert.equal(
        withAppVersion('[Kamishibai App 4.0.39](https://github.com/kubohiroya/turbowarp-kamishibai-app/releases/tag/v4.0.39) · Kamishibai App 4.0.0-rc.12', version),
        `[Kamishibai App ${version}](https://github.com/kubohiroya/turbowarp-kamishibai-app/releases/tag/v${version}) · Kamishibai App ${version}`,
    );
});

test('intro dialogue uses specific questions and takeaways rather than template text', () => {
    if (course.id !== 'intro') return;
    for (const lesson of lessons) {
        for (const step of lesson.manifest.sections.flatMap(section => section.steps)) {
            assert.doesNotMatch(step.text, /の操作方法を教えて。自分でもエディターを操作して確かめたいな。|操作した場所と結果を、自分で確かめてみるね。うまくいかなかったら|この教材には、練習用の「関数練習」とプラ・モコが入っているよ。/);
        }
    }
    const unit = lessons.find(lesson => lesson.entry.id === 'chapter_03')!;
    assert.equal(unit.manifest.title, 'エディターの画面構成を知る');
    const explanation = unit.manifest.sections[1].steps.find(step => step.id === 'capability')!;
    assert.equal(explanation.actor, 'pura');
    assert.equal(explanation.stamp.src, 'assets/editor-screen-annotated.svg');
    assert.ok(explanation.links.some(link => link.url === explanation.stamp.src));
});

test('inline figures and emphasis preserve all 76 lesson sources against the recorded baseline', async () => {
    if (course.id !== 'intro') return;
    const baseline = await readJSON('verification/editorial-baseline-glossary.json');
    const {document: combined} = combineCourse(course, lessons);
    assert.equal(Object.keys(baseline.hashes).length, 76);
    let figures = 0, spans = 0;
    for (const {entry, document, manifest} of lessons) {
        const plain = structuredClone(document);
        delete plain.inlineStyles;
        for (const [id, asset] of Object.entries(plain.assets) as [string, any][]) {
            if (asset.kind === 'image') delete plain.assets[id];
        }
        for (const [scene, actions] of Object.entries(plain.scenes) as [string, any[]][]) {
            for (const action of actions) {
                const say = action['Pura.say'] ?? action['Moko.say'];
                if (!say) continue;
                // A point only moves the popout guide's arrow; the reviewed wording stays the same.
                delete say.point;
                const step = manifest.sections.find(s => s.id === scene)!.steps.find(s => s.id === say.anchor)!;
                if (Array.isArray(say.text)) {
                    spans += say.text.filter(run => run.span).length;
                    say.text = say.text.map(run => typeof run === 'string' ? run : run.span?.text ?? run.ruby.base).join('');
                    assert.equal(step.text, say.text);
                }
                if (say.figure) {
                    figures++;
                    const asset = document.assets[say.figure.asset];
                    const bytes = await readFile(path.join(root, 'story', path.dirname(entry.source), asset.file));
                    assert.deepEqual(await readFile(path.join(root, 'docs/talk-lessons', step.figure.src)), bytes);
                    assert.equal(combined.assets[say.figure.asset].file, path.posix.join(path.posix.dirname(entry.source), asset.file));
                    // Interactive figures must be self-contained safe SVGs, unlike
                    // the separate feature-guide screenshot (which embeds a PNG).
                    const svg = bytes.toString('utf8');
                    assert.ok(bytes.length <= 1024 * 1024);
                    assert.doesNotMatch(svg, /<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i);
                    const nodes: any[] = parseFragment(svg).childNodes.filter((n: any) => n.tagName);
                    assert.equal(nodes.length, 1);
                    assert.equal(nodes[0].tagName, 'svg');
                    while (nodes.length) {
                        const node = nodes.pop();
                        assert.ok(!['script','foreignobject','iframe','object','embed','link','style','animate','set','animatetransform','animatemotion'].includes(node.tagName?.toLowerCase()), entry.id);
                        for (const attr of node.attrs ?? []) {
                            const name = attr.name.toLowerCase(), value = attr.value.trim();
                            assert.ok(!name.startsWith('on') && name !== 'src' &&
                                (name !== 'href' || value.startsWith('#')) &&
                                !/@import|url\(\s*['"]?(?!#)/i.test(value), `${entry.id}: unsafe ${name}`);
                        }
                        nodes.push(...(node.childNodes ?? []));
                    }
                    if (say.figure.asset === 'figure_chapter_03') {
                        assert.match(svg, /Plus標準配置の模式図/);
                        assert.equal(step.stamp.src, 'assets/editor-screen-annotated.svg');
                    }
                    delete say.figure;
                }
            }
        }
        assert.equal(sha(JSON.stringify(plain)), baseline.hashes[entry.id], entry.id + ': editorial text or operation changed');
    }
    assert.equal(figures, 181);
    assert.equal(spans, 108);
});

test('block figures show the practice scripts as static SVG beside the lines that read or edit them', async () => {
    // Drawn from the real Plus Editor by npm run figures:blocks; no raster screenshots.
    const dir = path.join(root, 'story/lessons');
    const spec = YAML.parse(await readFile(path.join(dir, 'block-figures.yml'), 'utf8'));
    const {readdir} = await import('node:fs/promises');
    const sources = (await readdir(dir)).filter(name => name.endsWith('.k4.yml'));
    const listed = new Set<string>();
    for (const [unit, figures] of Object.entries<any[]>(spec.figures)) {
        const source = sources.find(name => name.endsWith('-' + unit + '.k4.yml') || name === unit + '.k4.yml');
        assert.ok(source, unit);
        const document = YAML.parse(await readFile(path.join(dir, source!), 'utf8'));
        const says = Object.values<any[]>(document.scenes).flat().map(action => Object.values(action)[0] as any);
        for (const figure of figures) {
            const asset = 'blocks_' + figure.file.replace(/\.svg$/, '').replaceAll('-', '_');
            assert.deepEqual(document.assets[asset], {kind: 'image', file: `${spec.output}/${figure.file}`,
                delivery: 'embedded', loading: 'eager', retention: 'story'}, asset);
            for (const anchor of figure.anchors) {
                const say = says.find(item => item?.anchor === anchor);
                assert.deepEqual(say?.figure, {asset, alt: figure.alt, caption: figure.caption}, `${unit} ${anchor}`);
            }
            assert.ok(figure.alt && figure.caption && figure.highlight.length, figure.file);
            const svg = await readFile(path.join(dir, spec.output, figure.file), 'utf8');
            listed.add(figure.file);
            assert.ok(svg.length < 1_000_000, figure.file);
            assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="[^"]+" role="img">/);
            // The App's figure viewer refuses these.
            assert.doesNotMatch(svg, /<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<(script|style|image|foreignObject|iframe|object|embed|link|animate|set)\b|\son\w+=|href="(?!#)|url\(\s*['"]?(?!#)/i, figure.file);
            assert.equal(svg.match(/stroke="#e5243b"/g)?.length ?? 0, figure.highlight.length, figure.file);
        }
    }
    assert.deepEqual((await readdir(path.join(dir, spec.output))).filter(name => name.startsWith('block-')).sort(), [...listed].sort());
});

test('transfer tasks and observations belong to the intended lesson', async () => {
    const tasks = await readJSON('story/transfer-checks.json');
    const html = await readFile(path.join(root,'docs/talk-lessons/index.html'),'utf8');
    assert.equal(Object.keys(tasks).length,42);
    assert.equal(html.split('id="transfer-').length-1,42);
    for (const [i, lesson] of lessons.entries()) {
        const id = lesson.entry.id;
        if (!tasks[id]) continue;
        const card = html.split('<article id="chapter-'+String(lesson.entry.number ?? i+1).padStart(2,'0')+'">')[1].split('</article>')[0];
        assert.ok(card.includes('id="transfer-'+id+'"') && card.includes(tasks[id].task) && card.includes(tasks[id].record),id);
    }
});

test('free layout practice preserves existing chapter links and the scripts used in the demos', async () => {
    if (course.id !== 'intro') return;
    const index = (await readJSON('docs/talk-lessons/index.json')).lessons;
    const numbers = index.map((item: any, i: number) => String(item.number ?? i + 1));
    assert.equal(new Set(numbers).size, numbers.length);
    assert.deepEqual(numbers.slice(10, 27), ['11', '11-2', '11-3', '11-4', '11-5', '11-6', '11-7', '11-8', '11-9', '11-10', '11-11', '11-12', '11-13', '11-14', '11-15', '11-16', '12']);
    assert.equal(index[numbers.indexOf('16')].id, 'chapter_16');
    const guide = await readFile(path.join(root, 'docs/features/blocks/index.html'), 'utf8');
    const clips = ['select', 'move', 'jump', 'related', 'arrange'];
    const extra = ['arrows', 'scope', 'delete'];
    for (const [i, clip] of [...clips, ...extra].entries()) {
        const number = numbers[10 + i];
        const id = index[10 + i].id;
        assert.equal(id, 'chapter_' + number.replace('-', '_'));
        const caption = guide.split('id="demo-' + clip + '">')[1].split('</figcaption>')[0];
        assert.ok(caption.includes('href="../../talk-lessons/index.html#chapter-' + number + '"'));
        const files = unzipSync(await readFile(path.join(root, 'docs/work', id + '-4.0.sb3')));
        const {targets} = JSON.parse(strFromU8(files['project.json']));
        const {blocks} = targets[1];
        const partner = targets.find((sprite: any) => sprite.name === '練習相手');
        if (number === '11-2') assert.deepEqual(partner.blocks, {});
        else if (number === '11-3') {
            assert.deepEqual(partner.blocks.partner.fields, blocks.receiver.fields);
            assert.equal(partner.blocks['partner-hide'].parent, 'partner');
        } else assert.equal(partner, undefined);
        const roots = ['cloned', 'def', 'key', 'receiver'];
        if (number === '11-4') {
            roots.push('second');
            assert.equal(blocks.second.next, 'second-call');
            assert.notEqual(blocks.second.fields.KEY_OPTION[0], blocks.key.fields.KEY_OPTION[0]);
            assert.equal(blocks['second-call'].mutation.proccode, blocks.call.mutation.proccode);
            assert.equal(blocks['second-call'].next, 'second-send');
            assert.deepEqual(blocks['second-send'].inputs, blocks.send.inputs);
        }
        assert.deepEqual(Object.keys(blocks).filter(key => blocks[key].topLevel).sort(), roots);
        if (number === '11') {
            const waits = lessons[10].presentation.operationWaits;
            const key = blocks.key.fields.KEY_OPTION[0].toUpperCase();
            assert.ok(waits['左上の選択を待つ'].message.includes('「' + key + 'キー」'));
        }
        assert.equal(blocks.key.next, 'position');
        assert.equal(blocks.position.next, 'call');
        assert.equal(blocks.call.next, 'send');
        assert.equal(blocks.call.mutation.proccode, blocks['def-prototype'].mutation.proccode);
        assert.deepEqual(blocks.send.inputs.BROADCAST_INPUT[1].slice(1), blocks.receiver.fields.BROADCAST_OPTION);
        assert.ok(blocks.key.x < blocks.def.x && blocks.key.y < blocks.cloned.y && blocks.def.y < blocks.receiver.y);
    }
    clips.push('hat', 'copy', 'reverse', 'sources', 'unlock', ...extra);
    for (const lang of ['', 'en']) {
        const file = lang ? 'index.en.html' : 'index.html';
        const html = await readFile(path.join(root, 'docs/features/blocks', file), 'utf8');
        const videos = [...html.split('<div class="layout-demos">')[1].split('</section>')[0].matchAll(/<video\b[^>]*>/g)].map(match => match[0]);
        for (const n of [9, 10, 11, 12, 13, 14, 15, 16]) assert.ok(html.includes('#chapter-11-' + n + '"'));
        const selection = html.split('<section id="script-selection">')[1].split('</section>')[0];
        const conditions = lang ? [
            'Drag the top block', 'detach just that block and everything below it',
            'Delete 1 selected script', 'while any call to it remains'
        ] : [
            '先頭をつかむと', 'そこから下だけが外れます',
            '選択した1本を削除', '呼び出しが一つでも残ると'
        ];
        for (const condition of conditions) assert.ok(selection.includes(condition), file + ' ' + condition);
        assert.equal(videos.length, clips.length);
        for (const [i, tag] of videos.entries()) {
            assert.match(tag, /\bcontrols\b/);
            assert.doesNotMatch(tag, /\bautoplay\b/);
            for (const [attr, ext] of [['src', 'mp4'], ['poster', 'jpg']]) {
                const asset = path.posix.join('../images', lang, 'free-layout-' + clips[i] + '.' + ext);
                assert.ok(tag.includes(attr + '="' + asset + '"'));
                assert.ok((await readFile(path.join(root, 'docs/features/blocks', asset))).length > 0);
            }
        }
    }
    const text = await readFile(path.join(root, 'story/lessons/chapter_16.k4.yml'), 'utf8');
    assert.doesNotMatch(text, /きれいにする|コードブロックの再配置|スクリプトを意味に応じて再配置/);
    for (const label of ['スクリプトを列にそろえる', 'スクリプトを一列に並べる…', '呼び出しやメッセージに沿って並べる…']) {
        assert.ok(text.includes(label), label);
    }
});
