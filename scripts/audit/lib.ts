import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {parse} from 'yaml';

export const read = (path: string) => readFileSync(path, 'utf8');
export const json = (path: string) => JSON.parse(read(path));
export const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
export const digest = (path: string) => sha(readFileSync(path));
export const unique = (values: string[]) => [...new Set(values)].sort();
export const format = (data: unknown) => JSON.stringify(data, null, 2) + '\n';
export const save = (path: string, data: string) => {
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, data);
};
export function requireIds(values: string[], label: string) {
    if (!values.length || values.some(id => typeof id !== 'string' || !id.trim()) || new Set(values).size !== values.length)
        throw new Error('Invalid or duplicate IDs: ' + label);
}
export const prefix = 'turbowarp-plus-guides-';
const docs = '/' + prefix + 'editor/features/';
export function guideRefs(value: unknown, course: string, base = docs): string[] {
    if (!value || typeof value !== 'object') return [];
    return unique(Object.entries(value).flatMap(([key, entry]) => {
        if (key !== 'url' || typeof entry !== 'string') return guideRefs(entry, course, base);
        const url = new URL(entry, 'https://kubohiroya.github.io/' + prefix + course + '/talk-lessons/');
        // Older specialist snapshots still link to the original project path.
        const legacy = '/' + prefix + 'intro/features/';
        if (base === docs && url.pathname.startsWith(legacy)) url.pathname = docs + url.pathname.slice(legacy.length);
        if (url.hostname !== 'kubohiroya.github.io' || !url.pathname.startsWith(base)) return [];
        const path = url.pathname.slice(base.length).replace(/index(?:\.en)?\.html$/, '').replace(/\/$/, '');
        return [path + '/' + decodeURIComponent(url.hash)];
    }));
}
export function courseUnits(id: string, source: (path: string) => string) {
    const course = JSON.parse(source('story/course.json'));
    if (course.id !== id) throw new Error('Course ID mismatch: ' + id);
    const units = course.lessons.map((item: {id: string, source: string, presentation: string}) => {
        const yaml = source('story/' + item.source);
        const title = parse(yaml).variables.title;
        const presentation = JSON.parse(source('story/' + item.presentation));
        if (presentation.id !== item.id || !title) throw new Error('Invalid unit: ' + id + '/' + item.id);
        const legacy = guideRefs(presentation, id, '/turbowarp-plus-editor/features/');
        return {id: item.id, title, references: guideRefs(presentation, id), ...(legacy.length ? {legacy} : {})};
    });
    requireIds(units.map(u => u.id), id);
    return units;
}
export const indexFiles = ['index.html', 'index.en.html'];
export const features = 'docs/features/';
export const matrixDir = features + 'feature-map/';
export const snapshot = 'data/guide-sources.json';

// Webpack aliases, loader templates and optional entry points can name modules
// absent from site imports. Keep these literals separate from runtime use.
export function siteBuildReferences(files: string[], readSource: (file: string) => string) {
    const found = new Map<string, Set<string>>();
    for (const file of files) {
        if (!/^scripts\/site\/.*\.[mc]?[jt]sx?$/.test(file)) continue;
        readSource(file).split(/\r?\n/).forEach((line, index) => {
            if (/^\s*(?:\/\/|\/\*|\*)/.test(line)) return;
            for (const [, , specifier] of line.matchAll(/(['"`])@kubohiroya\/([\w.-]+(?:\/[\w.-]+)*)\1/g)) {
                if (!found.has(specifier)) found.set(specifier, new Set());
                found.get(specifier)!.add(file + '#L' + (index + 1));
            }
        });
    }
    return Object.fromEntries([...found.keys()].sort().map(key => [key, [...found.get(key)!].sort()]));
}

export function familyPins(lock: {packages: Record<string, {version: string}>}) {
    return Object.fromEntries(Object.entries(lock.packages)
        .filter(([key]) => /^node_modules\/@kubohiroya\/[^/]+$/.test(key))
        .map(([key, item]) => [key.slice('node_modules/'.length), item.version]));
}
