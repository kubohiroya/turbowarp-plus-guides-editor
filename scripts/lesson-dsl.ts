// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';

export const sectionIds = ['motivation', 'feature', 'practice', 'more'] as const;
export const readJSON = async (filename: string) => JSON.parse(await readFile(filename, 'utf8'));

/** The DSL owns speech and order; the sidecar only annotates the conversation view. */
export function lessonManifest(document: any, presentation: any) {
    assert.equal(document.kamishibai, '4.0');
    assert.deepEqual(Object.keys(document.scenes), [...sectionIds]);
    assert.equal(typeof document.variables.title, 'string');
    assert.equal(typeof document.variables.summary, 'string');
    const seen = new Set<string>(), waits = new Set<string>();
    const sections = sectionIds.map((id, index) => {
        const actions = document.scenes[id];
        assert.ok(Array.isArray(actions), `${id}: expected scene actions`);
        const skins: Record<string, string> = {};
        const overrides = new Set<string>();
        let transitions = 0;
        const steps = actions.flatMap((action: any, actionIndex: number) => {
            assert.equal(Object.keys(action).length, 1);
            const [command, value] = Object.entries(action)[0] as [string, any];
            if (command === 'goto') {
                transitions++;
                assert.equal(value, sectionIds[index + 1], `${id}: unexpected section transition`);
                assert.equal(actionIndex, actions.length - 1, `${id}: transition must follow conversation`);
                return [];
            }
            if (command === 'broadcastMessageAndWait') {
                assert.ok(presentation.operationWaits[value], `Unknown operation wait: ${value}`);
                waits.add(value);
                return [];
            }
            if (!command.endsWith('.say')) {
                assert.ok(['stage', 'Pura.show', 'Moko.show', 'Pura.setSkin', 'Moko.setSkin', 'Heading.show', 'Heading.setText'].includes(command),
                    `Unsupported conversation action: ${command}`);
                const change = /^(Pura|Moko)\.(show|setSkin)$/.exec(command);
                if (change) {
                    const actor = change[1].toLowerCase();
                    if (change[2] === 'setSkin') overrides.add(actor);
                    else overrides.delete(actor);
                    skins[actor] = change[2] === 'show' ? value.skin : value;
                }
                return [];
            }
            assert.ok(['Pura.say', 'Moko.say'].includes(command));
            assert.equal(typeof value.anchor, 'string');
            const text = typeof value.text === 'string' ? value.text : value.text.map((run: any) => {
                if (typeof run === 'string') return run;
                if (run.span) {
                    assert.equal(typeof run.span.text, 'string');
                    const style = document.inlineStyles?.[run.span.style];
                    assert.ok(style, `Unknown inline style: ${run.span.style}`);
                    assert.ok(style.color === undefined || /^#[0-9a-f]{6}$/i.test(style.color));
                    assert.ok(style.fontWeight === undefined || ['normal', 'bold'].includes(style.fontWeight));
                    return run.span.text;
                }
                if (run.ruby) return run.ruby.base;
                throw new Error('Unknown speech run');
            }).join('');
            assert.ok(text.trim());
            assert.equal(value.waitFor, 'advance');
            // Each speaker keeps its own bubble colour (bubbleStyles.pura / bubbleStyles.moko).
            assert.deepEqual(value.styles, [command.startsWith('Pura.') ? 'pura' : 'moko'],
                `${value.anchor}: ${command} needs styles: [${command.startsWith('Pura.') ? 'pura' : 'moko'}]`);
            assert.ok(!seen.has(value.anchor), `Duplicate utterance: ${value.anchor}`);
            seen.add(value.anchor);
            const detail = presentation.annotations[value.anchor] ?? {};
            const figure = value.figure;
            if (figure) {
                const asset = document.assets[figure.asset];
                assert.ok(asset?.kind === 'image' && asset.delivery === 'embedded' && /\.svg$/i.test(asset.file), 'Figure needs an embedded SVG');
                assert.match(figure.asset, /^[A-Za-z0-9_-]+$/);
                assert.ok(typeof figure.alt === 'string' && figure.alt.trim(), 'Figure requires alt text');
            }
            assert.ok(!('text' in detail || 'actor' in detail || 'id' in detail || 'point' in detail), 'Speech belongs in the DSL');
            const actor = command.startsWith('Pura.') ? 'pura' : 'moko';
            // Snapshot both poses so jumping backwards or between sections needs no replay.
            const costumes = {
                pura: actor === 'pura' || overrides.has('pura') ? skins.pura : 'PuraIdle',
                moko: actor === 'moko' || overrides.has('moko') ? skins.moko : 'MokoIdle'
            };
            return [{id: value.anchor, actor, text, costumes,
                ...(value.point !== undefined ? {point: value.point} : {}),
                placement: presentation.placement, ...detail,
                ...(Array.isArray(value.text) ? {textRuns: value.text.map((run: any) => run.span ?
                    {...run, style: document.inlineStyles[run.span.style]} : run)} : {}),
                ...(figure ? {figure: {...figure, src: 'assets/' + figure.asset + '.svg'}} : {})}];
        });
        assert.equal(transitions, index < sectionIds.length - 1 ? 1 : 0, `${id}: missing section transition`);
        assert.ok(steps.length > 0);
        assert.equal(typeof document.variables[id + '_title'], 'string');
        return {id, title: document.variables[id + '_title'], steps};
    });
    assert.deepEqual([...waits].sort(), Object.keys(presentation.operationWaits).sort(), 'Lost real operation wait');
    const {placement: _placement, annotations: _annotations, operationWaits: _waits, ...metadata} = presentation;
    return {...metadata, title: document.variables.title, summary: document.variables.summary, sections};
}

export async function readCourse(root: string) {
    const course = await readJSON(path.join(root, 'story/course.json'));
    const ids = new Set();
    const lessons = await Promise.all(course.lessons.map(async (entry: any) => {
        assert.ok(!ids.has(entry.id), 'Duplicate lesson'); ids.add(entry.id);
        for (const key of ['source', 'presentation']) {
            assert.ok(!path.isAbsolute(entry[key]) && !entry[key].split(/[\\/]/).includes('..'));
        }
        const source = await readFile(path.join(root, 'story', entry.source), 'utf8');
        const document = YAML.parse(source, {uniqueKeys: true});
        const presentation = await readJSON(path.join(root, 'story', entry.presentation));
        const manifest = lessonManifest(document, presentation);
        assert.equal(entry.id, manifest.id);
        return {entry, source, document, presentation, manifest};
    }));
    return {course, lessons};
}

/** Resolve a heading's text interpolation against the unit's own variables. */
function resolveText(node: any, variables: Record<string, any>): string {
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (node && typeof node.variable === 'string') {
        assert.ok(node.variable in variables, `Unknown heading variable: ${node.variable}`);
        return String(variables[node.variable]);
    }
    if (node && Array.isArray(node.join)) return node.join.map((part: any) => resolveText(part, variables)).join('');
    throw new Error(`Unsupported heading interpolation: ${JSON.stringify(node)}`);
}

/** Combine units for existing course URLs without creating menu/helper sprites. */
export function combineCourse(course: any, lessons: any[]) {
    const first = lessons[0].document;
    const sharedAssets = (document: any) => Object.fromEntries(Object.entries(document.assets).filter(([, a]: any) => a.kind !== 'image'));
    const assets: Record<string, any> = structuredClone(sharedAssets(first));
    const inlineStyles: Record<string, any> = {};
    const variables: Record<string, any> = {title: course.title, summary: course.summary};
    const scenes: Record<string, any[]> = {}, waits: Record<string, any> = {};
    for (const [index, lesson] of lessons.entries()) {
        assert.deepEqual(lesson.document.stage, first.stage, `${lesson.entry.id}: stage differs from the first unit`);
        assert.deepEqual(lesson.document.presentation, first.presentation, `${lesson.entry.id}: presentation differs from the first unit`);
        const prefix = lesson.entry.id + '__';
        // The chat view reads `<unit>__title` and `<scene>_title` to name units and sections.
        for (const [name, value] of Object.entries(lesson.document.variables ?? {})) {
            if (typeof value === 'string' && name !== 'summary') variables[prefix + name] = value;
        }
        // All units share the cast, the heading style and the single board backdrop.
        assert.deepEqual(sharedAssets(lesson.document), sharedAssets(first), `${lesson.entry.id}: shared assets differ from the first unit`);
        for (const [id, value] of Object.entries(lesson.document.inlineStyles ?? {})) {
            if (Object.hasOwn(inlineStyles, id)) assert.deepEqual(inlineStyles[id], value, `Conflicting inline style: ${id}`);
            else inlineStyles[id] = structuredClone(value);
        }
        for (const [id, value] of Object.entries(lesson.document.assets) as [string, any][]) {
            if (value.kind !== 'image') continue;
            const asset = {...value, file: path.posix.join(path.posix.dirname(lesson.entry.source), value.file)};
            assert.ok(!Object.hasOwn(assets, id) || assets[id].kind === 'image', `Asset collision: ${id}`);
            if (Object.hasOwn(assets, id)) assert.deepEqual(assets[id], asset, `Conflicting image asset: ${id}`);
            else assets[id] = asset;
        }
        assert.deepEqual(lesson.document.textStyles, first.textStyles, `${lesson.entry.id}: text styles differ from the first unit`);
        for (const [id, actions] of Object.entries(lesson.document.scenes) as any) {
            scenes[prefix + id] = actions.map((action: any) => {
                const copy = structuredClone(action);
                // The whole course stays under the YAML node limit by fixing each heading to its text.
                const heading = copy['Heading.setText'];
                if (heading?.text?.interpolate) heading.text = resolveText(heading.text.interpolate, lesson.document.variables);
                if (copy.goto) copy.goto = prefix + copy.goto;
                if (copy.broadcastMessageAndWait) copy.broadcastMessageAndWait = prefix + copy.broadcastMessageAndWait;
                for (const command of ['Pura.say', 'Moko.say']) if (copy[command]) copy[command].anchor = prefix + copy[command].anchor;
                return copy;
            });
        }
        if (index < lessons.length - 1) scenes[prefix + 'more'].push({goto: lessons[index + 1].entry.id + '__motivation'});
        for (const [message, spec] of Object.entries(lesson.presentation.operationWaits)) waits[prefix + message] = spec;
    }
    for (const lesson of lessons) assert.deepEqual(lesson.document.bubbleStyles, first.bubbleStyles, `${lesson.entry.id}: bubble styles differ from the first unit`);
    return {document: {kamishibai: '4.0', stage: structuredClone(first.stage),
        presentation: structuredClone(first.presentation), variables, scenes, bubbleStyles: structuredClone(first.bubbleStyles), textStyles: structuredClone(first.textStyles), assets,
        ...(Object.keys(inlineStyles).length ? {inlineStyles} : {}), actors: first.actors, cover: structuredClone(first.cover), controls: structuredClone(first.controls)}, waits};
}
