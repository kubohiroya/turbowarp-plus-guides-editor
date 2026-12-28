// SPDX-License-Identifier: MPL-2.0
import {structuredData, triggerSample} from './inspector-practice.ts';
import {drawingSize} from './cast-art.ts';
import assert from 'node:assert/strict';
import {installPopout} from '@kubohiroya/turbowarp-plus-guides-template/src/popout.mjs';
import {bindRuntime, runtimeReference} from './kamishibai-loader.ts';
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {strToU8, strFromU8, unzipSync, zipSync} from 'fflate';
import YAML from 'yaml';
import {translator} from '@kubohiroya/turbowarp-plus-guides-template/src/ui.mjs';
import {localeArgument, wording} from './locale.mjs';
import {readTranslation} from './locale-lessons.mjs';
import {appBasePath, readAppRelease} from './app-dependency.ts';
import {readCourse, combineCourse} from './lesson-dsl.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const sha = (data: string | Uint8Array, algorithm = 'sha256') => createHash(algorithm).update(data).digest('hex');
const zip = (files: any) => zipSync(files, {mtime: new Date(1980, 0, 1)});
const literal = (value: string) => [1, [10, value]];
const block = (opcode: string, next: string | null, parent: string | null, inputs = {}, fields = {}, topLevel = false) =>
    ({opcode, next, parent, inputs, fields, shadow: false, topLevel, ...(topLevel ? {x: 40, y: 240} : {})});
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function lessonWorkspace(project: any, providerId: string, documentId: string, practiceName: string) {
    const signature = JSON.stringify(project.targets.map((target: any) =>
        JSON.stringify([target.isStage, target.isStage ? 'Stage' : target.name, target.costumes[0]?.assetId ?? ''])).sort());
    return {version: 1, savedAt: Date.UTC(2026, 11, 13), slices: {workspace: {
        version: 1, project: signature,
        grid: {root: {type: 'branch', data: [{type: 'leaf', data: {
            id: 'lesson-group', views: ['lesson-source', 'lesson-practice'], activeView: 'lesson-practice'
        }, size: 660}, {type: 'leaf', data: {id: 'lesson-stage', views: ['tw-plus-stage-display'],
            activeView: 'tw-plus-stage-display'}, size: 340}], size: 700}, width: 1000, height: 700, orientation: 'HORIZONTAL'},
        activeGroup: 'lesson-group', editingView: 'lesson-practice',
        panels: {'lesson-source': {kind: 'document', providerId, documentId},
            'lesson-practice': {
                kind: 'sprite', name: practiceName, stage: false, section: 0,
                // Keep the first stack below the category bar and fit the practice area on a laptop.
                pane: {code: {scale: 0.675, x: 0, y: 50}}
            },
            'tw-plus-stage-display': {kind: 'stage'}},
        stageDrawer: {open: false, selected: false, pinned: false, width: 490}
    }}};
}

/** Only a real Editor action may finish the bridge; cancellation stops this story. */
function installWait(stage: any, message: string, spec: any, index: number, label: string) {
    const prefix = 'guide' + index, variable = prefix + 'Result';
    const b = (name: string) => prefix + name;
    stage.broadcasts[prefix] = message;
    stage.variables[variable] = [label + index, ''];
    Object.assign(stage.blocks, {
        [b('Hat')]: block('event_whenbroadcastreceived', b('Result'), null, {}, {BROADCAST_OPTION: [message, prefix]}, true),
        [b('Result')]: block('data_setvariableto', b('Guard'), b('Hat'), {VALUE: [3, b('Wait'), [10, '']]},
            {VARIABLE: [label + index, variable]}),
        [b('Wait')]: block('kubohiroyaeditorguide_showAndWait', null, b('Result'), {
            TARGET: literal(spec.target), MESSAGE: literal(spec.message), ACTION: literal(spec.action)}),
        [b('Guard')]: block('control_if', null, b('Result'), {CONDITION: [2, b('Not')], SUBSTACK: [2, b('Stop')]}),
        [b('Not')]: block('operator_not', null, b('Guard'), {OPERAND: [2, b('Completed')]}),
        [b('Completed')]: block('operator_equals', null, b('Not'), {OPERAND1: [3, b('Value'), [10, '']], OPERAND2: literal('completed')}),
        [b('Value')]: block('data_variable', null, b('Completed'), {}, {VARIABLE: [label + index, variable]}),
        [b('Stop')]: {...block('control_stop', null, b('Guard'), {}, {STOP_OPTION: ['all', null]}),
            mutation: {tagName: 'mutation', children: [], hasnext: 'false'}}
    });
}

/** One backdrop for every section: the heading text is drawn by Heading.setText from the script. */
function board(hint: string) {
    return strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#eef2fb"/><rect width="480" height="68" fill="#343c78"/><text x="18" y="340" font-family="sans-serif" font-size="12" fill="#343c78">' + hint + '</text></svg>');
}

// Plus Editor identifies saved layouts by the first costumes. A non-rendered SVG title
// keeps units with the same practice sprite from restoring one another's tabs.
function headingCostume(id: string) {
    return strToU8(`<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><title>${encodeURIComponent(id)}</title></svg>`);
}

/** Keep broadcast identities separate when several practice sprites share a course. */
export function isolatePractice(target: any, prefix: string) {
    const ids = new Map<string, string>();
    for (const group of ['blocks', 'variables', 'lists', 'broadcasts', 'comments']) {
        for (const id of Object.keys(target[group] ?? {})) ids.set(id, prefix + id);
    }
    const messages = new Map(Object.values(target.broadcasts).map((name: any) => [name, prefix + name]));
    const rewrite = (value: any): any => {
        if (typeof value === 'string') return ids.get(value) ?? messages.get(value) ?? value;
        if (Array.isArray(value)) return value.map(rewrite);
        if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [ids.get(key) ?? key, rewrite(child)]));
        return value;
    };
    return rewrite(target);
}

// The basic exercises keep their four familiar stacks. Only the reverse lookup
// lesson needs a second caller of the same procedure and sender of the same message.
function addSecondCaller(sprite: any) {
    const {key, call, send} = sprite.blocks;
    Object.assign(sprite.blocks, {
        second: {...key, fields: {KEY_OPTION: ['h', null]}, y: 590, next: 'second-call'},
        'second-call': {...structuredClone(call), parent: 'second', next: 'second-send'},
        'second-send': {...structuredClone(send), parent: 'second-call'}
    });
}

function practicePartner(sprite: any, name: string, receives: boolean) {
    const {receiver, 'hide-star': hide} = sprite.blocks;
    const blocks = receives ? {
        partner: {...structuredClone(receiver), next: 'partner-hide', x: 60, y: 80},
        'partner-hide': {...structuredClone(hide), parent: 'partner'}
    } : {};
    return {...structuredClone(sprite), name, blocks, comments: {}, variables: {}, lists: {},
        broadcasts: {}, layerOrder: sprite.layerOrder + 1};
}

/** Without a locale this builds the Japanese course; with one, the units translated by story/locales/<locale>. */
export async function buildDslLessons({locale, draft = false, words}: {locale?: string; draft?: boolean; words?: any} = {}) {
    const {course, lessons: source} = await readCourse(root), t = translator(locale);
    // 練習用スプライトの名前やメッセージの訳。
    words ??= await wording(root, locale, ['sprites']);
    const translation: any = locale ? await readTranslation(root, locale, source, {draft}) : null;
    const lessons: any[] = translation?.lessons ?? source, docs = path.join(root, 'docs', locale ?? '');
    const storyRoot = translation?.storyRoot ?? path.join(root, 'story'), output = path.join(docs, 'work');
    const appRoot = process.env.KAMISHIBAI_APP_ROOT ? path.resolve(process.env.KAMISHIBAI_APP_ROOT) :
        path.join(root, 'node_modules/@kubohiroya/turbowarp-kamishibai-app');
    const release = await readAppRelease(root), base = await readFile(appBasePath(release.version, root));
    assert.equal(sha(base), release.artifact.sha256); assert.equal(base.length, release.artifact.size);
    assert.equal(JSON.parse(await readFile(path.join(appRoot, 'package.json'), 'utf8')).version, release.version);
    const runtime = await readFile(path.join(appRoot, 'dist/builder/generated/dsl4-playback-runtime-extension.js'), 'utf8');
    const playback = runtimeReference(release.version, 'playback', sha(runtime));
    assert.ok(runtime.includes('Kamishibai capabilities: direct-story-start-v1'),
        'The pinned Kamishibai App must provide direct-story-start-v1.');
    const {buildDsl4RuntimeComponent, createDsl4ProductionSourceFrontend, dsl4CliDefaultLimits} =
        await import(pathToFileURL(path.join(appRoot, 'dist/builder/index.js')).href);
    const schema = JSON.parse(await readFile(path.join(appRoot, 'schema/dsl-4.schema.json'), 'utf8'));
    // Keep the original launch URL and unit-prefixed scene IDs for the help panel.
    const launchLessons = course.id === 'intro' ? lessons.slice(0, 1) : lessons;
    const combined = combineCourse(course, launchLessons);
    if (course.id === 'intro') combined.document.variables.summary = launchLessons[0].manifest.summary;
    const combinedSource = '# story/lessons/*.k4.yml から生成した台本。作品内では直接編集できます。\n' +
        YAML.stringify(combined.document, {lineWidth: 0, aliasDuplicateObjects: false});
    if (!translation) await writeFile(path.join(storyRoot, course.legacyName + '.k4.yml'), combinedSource);
    await mkdir(output, {recursive: true});
    const jobs = [...lessons.map(lesson => ({name: lesson.entry.id, sourcePath: lesson.entry.source, source: lesson.source,
        document: lesson.document, waits: lesson.presentation.operationWaits, lessons: [lesson], combined: false})),
    // The launch project keeps an old address alive, so only the Japanese course needs it.
    ...translation ? [] : [{name: course.legacyName, sourcePath: course.legacyName + '.k4.yml', source: combinedSource,
        document: combined.document, waits: combined.waits, lessons: launchLessons, combined: true}]];
    const records = [];
    for (const job of jobs) {
        const files: Record<string, Uint8Array> = unzipSync(base);
        const project = JSON.parse(strFromU8(files['project.json'])), stage = project.targets[0];
        stage.blocks.titleFlagShow.opcode = 'kubohiroyakamishibai4_kubohiroyakamishibairuntime4__startStory';
        delete stage.blocks.titleStageClick; delete stage.blocks.titleStageClickClose;
        const addAsset = (name: string, data: Uint8Array, format: string, center: number[]) => {
            const assetId = sha(data, 'md5'), md5ext = `${assetId}.${format}`; files[md5ext] = data;
            return {name, assetId, md5ext, dataFormat: format, bitmapResolution: 1, rotationCenterX: center[0], rotationCenterY: center[1]};
        };
        stage.costumes.push(addAsset('board', board(t('ステージをクリックして進む　Space で一時停止・再生')), 'svg', [240, 180]));
        stage.currentCostume = stage.costumes.length - 1;
        Object.entries(job.waits).forEach(([message, spec], i) => installWait(stage, message, spec, i, t('講座の操作結果')));
        if (job.name === 'chapter_16_2') {
            const start = Object.values(job.waits).findIndex((w: any) => w.action === 'event:record.Lab.numbers');
            assert.ok(start >= 0);
            triggerSample(stage, start, words);
        }
        // The same sprite can serve several units. Bind cues to its actual isolated block IDs.
        const spriteFiles = new Map<string, {name: string; prefix: string}>();
        const guides = new Map<string, {name: string; prefix: string}>();
        for (const lesson of job.lessons) {
            const filename = lesson.manifest.sprite;
            if (!spriteFiles.has(filename)) {
                const archive = unzipSync(await readFile(path.join(docs, 'talk-lessons', filename)));
                const source = JSON.parse(strFromU8(archive['sprite.json']));
                const prefix = job.combined ? lesson.entry.id + ':' : '';
                spriteFiles.set(filename, {name: source.name, prefix});
                const sprite = prefix ? isolatePractice(source, prefix) : source;
                sprite.visible = false;
                for (const [file, data] of Object.entries(archive)) if (file !== 'sprite.json') files[file] = data;
                project.targets.push(sprite);
            }
            guides.set(lesson.entry.id, spriteFiles.get(filename)!);
        }
        const practiceName = project.targets[1].name;
        if (course.id === 'intro') {
            if (job.name === 'chapter_11_10') {
                const prefix = 'kubohiroyakamishibai4_kubohiroyakamishibairuntime4__';
                project.targets[1].blocks = {
                    sceneGo: {...block(prefix + 'goto', null, null, {SCENE: literal(words('星空'))}, {}, true), y: 80},
                    sceneTarget: {...block(prefix + 'scene', null, null, {
                        SCENE: literal(words('星空')), PROPERTIES: literal('{}')
                    }, {}, true), x: 270}
                };
            }
            if (job.name === 'chapter_11_4') addSecondCaller(project.targets[1]);
            if (job.name === 'chapter_11_2' || job.name === 'chapter_11_3') {
                project.targets.push(practicePartner(project.targets[1], words('練習相手'), job.name === 'chapter_11_3'));
            }
        }
        for (const [actor, costume, filename] of [['Pura', 'PuraExplain', 'pura-explain.svg'], ['Moko', 'MokoThink', 'moko-think.svg']]) {
            const archive = unzipSync(await readFile(path.join(docs, 'talk-lessons/assets', actor.toLowerCase() + '.sprite3')));
            const sprite = JSON.parse(strFromU8(archive['sprite.json']));
            const image = await readFile(path.join(root, 'story/assets', filename));
            sprite.name = actor; sprite.visible = false;
            sprite.costumes = [addAsset(costume, image, 'svg', drawingSize(image).map(n => n / 2))];
            if (actor === 'Moko') {
                const image = await readFile(path.join(root, 'story/assets/moko-celebrate.svg'));
                sprite.costumes.push(addAsset('MokoCelebrate', image, 'svg', drawingSize(image).map(n => n / 2)));
            }
            project.targets.push(sprite);
        }
        const heading = structuredClone(project.targets.at(-1));
        Object.assign(heading, {name: 'Heading', visible: false, blocks: {}, variables: {}, lists: {}, broadcasts: {}, comments: {},
            costumes: [addAsset('Heading', headingCostume(job.name), 'svg', [1, 1])], currentCostume: 0, sounds: [],
            layerOrder: project.targets.length, x: 0, y: 146, size: 100, direction: 90, draggable: false});
        project.targets.push(heading);
        if (Object.values(project.targets).some((target: any) => Object.values(target.blocks).some((b: any) => b.opcode.startsWith('kubohiroyaeditorguide_'))))
            project.extensions = [...new Set([...project.extensions, 'kubohiroyaeditorguide'])];
        project.meta.agent = 'Pura and Moko / editable tutorial DSL';
        files['project.json'] = strToU8(JSON.stringify(project));
        const sourceName = path.basename(job.sourcePath);
        const result = await buildDsl4RuntimeComponent({baseSb3Bytes: zip(files), projectRoot: path.dirname(path.join(storyRoot, job.sourcePath)),
            sourceManifest: {formatVersion: 1, mode: 'external', sourceId: sourceName, path: sourceName},
            sourceFrontend: createDsl4ProductionSourceFrontend(schema, {narrativeControlEnabled: true}),
            controlProfile: 'tutorial', historyNavigationAvailable: true, channel: 'bundled', ...dsl4CliDefaultLimits,
            featureFlags: {dsl4Runtime: true, dsl4AppShell: true, dsl4BroadcastMessageAndWait: true,
                dsl4NarrativeControl: true, dsl4TurboWarpActionSurface: true, dsl4SpeechAdvanceTypewriter: true},
            replaceExisting: true, distributionProfile: 'source', embeddedSourceDocuments: true});
        const built = unzipSync(result.bytes), builtProject = JSON.parse(strFromU8(built['project.json']));
        const lastUnit = lessons.indexOf(job.lessons.at(-1)!);
        installPopout(builtProject, job.lessons, guides,
            // The editor's lesson buttons only know the Japanese addresses, so translated projects go without them.
            translation ? undefined : {course: 'editor', next: lessons[lastUnit + 1]?.entry.id ?? null});
        builtProject.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4.application.startup = 'story';
        bindRuntime(builtProject, playback);
        if (job.name === 'chapter_16_2') {
            builtProject.extensions = [...new Set([...builtProject.extensions, structuredData.id])];
            builtProject.turboWarpPlus.extensions.push(structuredData);
        }
        built['project.json'] = strToU8(JSON.stringify(builtProject));
        const hat = Object.values(builtProject.targets[0].blocks).find((b: any) => b.opcode.endsWith('__embeddedYamlRoot')) as any;
        assert.ok(hat, 'Missing editable source root');
        const reference = hat.fields.DOCUMENT[0].split(':');
        assert.equal(reference.length, 4); assert.equal(reference[0], 'tw-embedded-yaml');
        built['tw-plus/workspace.json'] = strToU8(JSON.stringify(lessonWorkspace(builtProject,
            decodeURIComponent(reference[2]), decodeURIComponent(reference[3]), practiceName)));
        const bytes = zip(built), filename = job.name + '-4.0.sb3';
        await writeFile(path.join(output, filename), bytes);
        await writeFile(path.join(output, job.name + '.k4.yml'), job.source);
        records.push({filename, bytes: bytes.length, sha256: sha(bytes), source: translation ? `docs/${locale}/work/${job.name}.k4.yml` : 'story/' + job.sourcePath, sourceSha256: sha(job.source),
            sections: Object.keys(job.document.scenes).length, speeches: job.lessons.reduce((n, l) => n + l.manifest.sections.reduce((n: number, s: any) => n + s.steps.length, 0), 0),
            targets: builtProject.targets.map((t: any) => t.name), operationWaits: Object.keys(job.waits).length});
        console.log(`${course.id}: ${filename} (${bytes.length} bytes)`);
    }
    const manifest = {version: 1, course: course.id,
        app: {version: release.version, baseSha256: release.artifact.sha256, runtimeSha256: playback.sha256, runtimeUrl: playback.source.url, requiredCapability: 'direct-story-start-v1'},
        artifacts: records};
    await writeFile(path.join(output, 'dsl-build-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    if (!translation) await recordCourseBuild(root, course, manifest);
    return records;
}

/** Keep the original release manifest location in sync with the DSL artifacts. */
export async function recordCourseBuild(root: string, course: any, manifest: any) {
    const scripts = ['scripts/build.ts', 'scripts/kamishibai-loader.ts', 'scripts/build-dsl-lessons.ts', 'scripts/lesson-dsl.ts'];
    if (course.id === 'intro') scripts.push('scripts/inspector-practice.ts');
    const sources = Object.fromEntries(await Promise.all([...scripts, 'story/course.json'].map(async file =>
        [file, sha(await readFile(path.join(root, file)))])));
    for (const artifact of manifest.artifacts) sources[artifact.source] = artifact.sourceSha256;
    const record = {formatVersion: 1, title: course.title, issue: 'kubohiroya/turbowarp-plus-guides-editor#5',
        app: await readAppRelease(root), runtime: manifest.app, sources,
        artifact: manifest.artifacts.at(-1), artifacts: manifest.artifacts};
    await writeFile(path.join(root, 'docs/work/build-manifest.json'), JSON.stringify(record, null, 2) + '\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
    await buildDslLessons({locale: localeArgument(process.argv), draft: process.argv.includes('--draft')});
