// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {strToU8, strFromU8, unzipSync, zipSync} from 'fflate';
import YAML from 'yaml';
import {appBasePath, readAppRelease} from './app-dependency.ts';
import {sectionIds, readCourse, combineCourse} from './lesson-dsl.ts';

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
            id: 'lesson-group', views: ['lesson-source', 'lesson-practice'], activeView: 'lesson-source'
        }, size: 660}, {type: 'leaf', data: {id: 'lesson-stage', views: ['tw-plus-stage-display'],
            activeView: 'tw-plus-stage-display'}, size: 340}], size: 700}, width: 1000, height: 700, orientation: 'HORIZONTAL'},
        activeGroup: 'lesson-group', editingView: 'lesson-practice',
        panels: {'lesson-source': {kind: 'document', providerId, documentId},
            'lesson-practice': {kind: 'sprite', name: practiceName, stage: false, section: 0},
            'tw-plus-stage-display': {kind: 'stage'}},
        stageDrawer: {open: false, selected: false, pinned: false, width: 490}
    }}};
}

/** Only a real Editor action may finish the bridge; cancellation stops this story. */
function installWait(stage: any, message: string, spec: any, index: number) {
    const prefix = 'guide' + index, variable = prefix + 'Result';
    const b = (name: string) => prefix + name;
    stage.broadcasts[prefix] = message;
    stage.variables[variable] = ['講座の操作結果' + index, ''];
    Object.assign(stage.blocks, {
        [b('Hat')]: block('event_whenbroadcastreceived', b('Result'), null, {}, {BROADCAST_OPTION: [message, prefix]}, true),
        [b('Result')]: block('data_setvariableto', b('Guard'), b('Hat'), {VALUE: [3, b('Wait'), [10, '']]},
            {VARIABLE: ['講座の操作結果' + index, variable]}),
        [b('Wait')]: block('kubohiroyaeditorguide_showAndWait', null, b('Result'), {
            TARGET: literal(spec.target), MESSAGE: literal(spec.message), ACTION: literal(spec.action)}),
        [b('Guard')]: block('control_if', null, b('Result'), {CONDITION: [2, b('Not')], SUBSTACK: [2, b('Stop')]}),
        [b('Not')]: block('operator_not', null, b('Guard'), {OPERAND: [2, b('Completed')]}),
        [b('Completed')]: block('operator_equals', null, b('Not'), {OPERAND1: [3, b('Value'), [10, '']], OPERAND2: literal('completed')}),
        [b('Value')]: block('data_variable', null, b('Completed'), {}, {VARIABLE: ['講座の操作結果' + index, variable]}),
        [b('Stop')]: {...block('control_stop', null, b('Guard'), {}, {STOP_OPTION: ['all', null]}),
            mutation: {tagName: 'mutation', children: [], hasnext: 'false'}}
    });
}

function board(title: string, section: string) {
    const chars = Array.from(title), lines: string[] = [];
    let line = '', width = 0;
    for (const char of chars) {
        const size = char.codePointAt(0)! > 0x2ff ? 1 : 0.55;
        if (width + size > 28) {lines.push(line); line = ''; width = 0;}
        line += char; width += size;
    }
    if (line) lines.push(line);
    const heading = lines.map((text, i) => `<text x="18" y="${25 + i * 21}" font-size="16" fill="white">${escape(text)}</text>`).join('');
    const y = 28 + lines.length * 21;
    return strToU8(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#eef2fb"/><rect width="480" height="${y + 15}" fill="#343c78"/><g font-family="sans-serif">${heading}<text x="18" y="${y}" font-size="18" fill="white">${escape(section)}</text><text x="18" y="340" font-size="12" fill="#343c78">▼ 点滅中：ステージをクリック／Space</text></g></svg>`);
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

export async function buildDslLessons() {
    const {course, lessons} = await readCourse(root);
    const storyRoot = path.join(root, 'story'), output = path.join(root, 'docs/work');
    const appRoot = process.env.KAMISHIBAI_APP_ROOT ? path.resolve(process.env.KAMISHIBAI_APP_ROOT) :
        path.join(root, 'node_modules/@kubohiroya/turbowarp-kamishibai-app');
    const release = await readAppRelease(root), base = await readFile(appBasePath(release.version, root));
    assert.equal(sha(base), release.artifact.sha256); assert.equal(base.length, release.artifact.size);
    assert.equal(JSON.parse(await readFile(path.join(appRoot, 'package.json'), 'utf8')).version, release.version);
    const runtime = await readFile(path.join(appRoot, 'dist/builder/generated/dsl4-narrative-playback-runtime-extension.js'), 'utf8');
    assert.ok(runtime.includes('Kamishibai capabilities: direct-story-start-v1'),
        'The pinned Kamishibai App must provide direct-story-start-v1.');
    const {buildDsl4RuntimeComponent, createDsl4ProductionSourceFrontend, dsl4CliDefaultLimits} =
        await import(pathToFileURL(path.join(appRoot, 'dist/builder/index.js')).href);
    const schema = JSON.parse(await readFile(path.join(appRoot, 'schema/dsl-4.schema.json'), 'utf8'));
    const combined = combineCourse(course, lessons);
    const combinedSource = '# 各単元の story/lessons/*.k4.yml から生成した通し台本。作品内では直接編集できます。\n' +
        YAML.stringify(combined.document, {lineWidth: 0, aliasDuplicateObjects: false});
    await writeFile(path.join(storyRoot, course.legacyName + '.k4.yml'), combinedSource);
    await mkdir(output, {recursive: true});
    const jobs = [...lessons.map(lesson => ({name: lesson.entry.id, sourcePath: lesson.entry.source, source: lesson.source,
        document: lesson.document, waits: lesson.presentation.operationWaits, lessons: [lesson], combined: false})),
    {name: course.legacyName, sourcePath: course.legacyName + '.k4.yml', source: combinedSource,
        document: combined.document, waits: combined.waits, lessons, combined: true}];
    const records = [];
    for (const job of jobs) {
        const files: Record<string, Uint8Array> = unzipSync(base);
        const project = JSON.parse(strFromU8(files['project.json'])), stage = project.targets[0];
        project.extensionURLs.kubohiroyakamishibai4 = 'data:text/javascript;base64,' + Buffer.from(runtime).toString('base64');
        stage.blocks.titleFlagShow.opcode = 'kubohiroyakamishibai4_kubohiroyakamishibairuntime4__startStory';
        delete stage.blocks.titleStageClick; delete stage.blocks.titleStageClickClose;
        const addAsset = (name: string, data: Uint8Array, format: string, center: number[]) => {
            const assetId = sha(data, 'md5'), md5ext = `${assetId}.${format}`; files[md5ext] = data;
            return {name, assetId, md5ext, dataFormat: format, bitmapResolution: 1, rotationCenterX: center[0], rotationCenterY: center[1]};
        };
        for (const lesson of job.lessons) for (const [i, section] of sectionIds.entries()) {
            const name = (job.combined ? lesson.entry.id + '__' : '') + section;
            stage.costumes.push(addAsset(name, board(lesson.manifest.title, `${i + 1} ${lesson.document.variables[section + '_title']}`), 'svg', [240, 180]));
        }
        stage.currentCostume = stage.costumes.findIndex((c: any) => c.name === (job.combined ? job.lessons[0].entry.id + '__' : '') + 'motivation');
        Object.entries(job.waits).forEach(([message, spec], i) => installWait(stage, message, spec, i));
        const spriteFiles = new Set<string>();
        for (const lesson of job.lessons) {
            const filename = lesson.manifest.sprite;
            if (spriteFiles.has(filename)) continue;
            spriteFiles.add(filename);
            const archive = unzipSync(await readFile(path.join(root, 'docs/talk-lessons', filename)));
            let sprite = JSON.parse(strFromU8(archive['sprite.json']));
            if (job.combined) sprite = isolatePractice(sprite, lesson.entry.id + ':');
            sprite.visible = false;
            for (const [file, data] of Object.entries(archive)) if (file !== 'sprite.json') files[file] = data;
            project.targets.push(sprite);
        }
        const practiceName = project.targets[1].name;
        for (const [actor, costume, filename] of [['Pura', 'PuraExplain', 'pura-explain.png'], ['Moko', 'MokoThink', 'moko-think.png']]) {
            const archive = unzipSync(await readFile(path.join(root, 'docs/talk-lessons/assets', actor.toLowerCase() + '.sprite3')));
            const sprite = JSON.parse(strFromU8(archive['sprite.json']));
            const image = await readFile(path.join(storyRoot, 'assets', filename));
            sprite.name = actor; sprite.visible = false;
            sprite.costumes = [addAsset(costume, image, 'png', [image.readUInt32BE(16) / 2, image.readUInt32BE(20) / 2])];
            if (actor === 'Moko') {
                const image = await readFile(path.join(storyRoot, 'assets/moko-celebrate.png'));
                sprite.costumes.push(addAsset('MokoCelebrate', image, 'png', [image.readUInt32BE(16) / 2, image.readUInt32BE(20) / 2]));
            }
            project.targets.push(sprite);
        }
        if (Object.values(project.targets).some((target: any) => Object.values(target.blocks).some((b: any) => b.opcode.startsWith('kubohiroyaeditorguide_'))))
            project.extensions = [...new Set([...project.extensions, 'kubohiroyaeditorguide'])];
        project.meta.agent = 'Pura and Moko / editable tutorial DSL';
        files['project.json'] = strToU8(JSON.stringify(project));
        const sourceName = path.basename(job.sourcePath);
        const result = await buildDsl4RuntimeComponent({baseSb3Bytes: zip(files), projectRoot: path.dirname(path.join(storyRoot, job.sourcePath)),
            sourceManifest: {formatVersion: 1, mode: 'external', sourceId: sourceName, path: sourceName},
            sourceFrontend: createDsl4ProductionSourceFrontend(schema, {narrativeControlEnabled: true}),
            controlProfile: 'production', channel: 'bundled', ...dsl4CliDefaultLimits,
            featureFlags: {dsl4Runtime: true, dsl4AppShell: true, dsl4BroadcastMessageAndWait: true,
                dsl4NarrativeControl: true, dsl4TurboWarpActionSurface: true, dsl4SpeechAdvanceTypewriter: true},
            replaceExisting: true, distributionProfile: 'source', embeddedSourceDocuments: true});
        const built = unzipSync(result.bytes), builtProject = JSON.parse(strFromU8(built['project.json']));
        builtProject.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4.application.startup = 'story';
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
        records.push({filename, bytes: bytes.length, sha256: sha(bytes), source: 'story/' + job.sourcePath, sourceSha256: sha(job.source),
            sections: Object.keys(job.document.scenes).length, speeches: job.lessons.reduce((n, l) => n + l.manifest.sections.reduce((n: number, s: any) => n + s.steps.length, 0), 0),
            targets: builtProject.targets.map((t: any) => t.name), operationWaits: Object.keys(job.waits).length});
        console.log(`${course.id}: ${filename} (${bytes.length} bytes)`);
    }
    const manifest = {version: 1, course: course.id,
        app: {version: release.version, baseSha256: release.artifact.sha256, runtimeSha256: sha(runtime), requiredCapability: 'direct-story-start-v1'},
        artifacts: records};
    await writeFile(path.join(output, 'dsl-build-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    await recordCourseBuild(root, course, manifest);
    return records;
}

/** Keep the original release manifest location in sync with the DSL artifacts. */
export async function recordCourseBuild(root: string, course: any, manifest: any) {
    const scripts = ['scripts/build.ts', 'scripts/build-dsl-lessons.ts', 'scripts/lesson-dsl.ts'];
    const sources = Object.fromEntries(await Promise.all([...scripts, 'story/course.json'].map(async file =>
        [file, sha(await readFile(path.join(root, file)))])));
    for (const artifact of manifest.artifacts) sources[artifact.source] = artifact.sourceSha256;
    const record = {formatVersion: 1, title: course.title, issue: 'kubohiroya/turbowarp-plus-guides-intro#5',
        app: await readAppRelease(root), runtime: manifest.app, sources,
        artifact: manifest.artifacts.at(-1), artifacts: manifest.artifacts};
    await writeFile(path.join(root, 'docs/work/build-manifest.json'), JSON.stringify(record, null, 2) + '\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildDslLessons();
