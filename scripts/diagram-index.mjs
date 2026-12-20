// SPDX-License-Identifier: MPL-2.0
// Shared source: turbowarp-plus-guides-intro. See story/diagrams.md.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {diagramIndex} from './diagram-index-view.mjs';

const categories = ['仕組み', '用語', 'Plus Editorの操作', 'FAQ'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export function parseDiagrams(source) {
    const rows = new Map();
    for (const row of source.trimEnd().split(/\r?\n/).slice(1)) {
        const [id, mechanism, overview, term, operation, faq, example, actions, answers, ...extra] = row.split('\t');
        if (!answers || extra.length || rows.has(id) || !/^[a-zA-Z0-9_-]+$/.test(id))
            throw Error('Invalid diagram row: ' + id);
        const artwork = [mechanism, example, actions, answers];
        rows.set(id, [overview, term, operation, faq].map((group, mode) => {
            const tokens = artwork[mode].split(' ');
            const layout = tokens[0].startsWith('@') ? tokens.shift().slice(1) : '';
            const symbols = tokens.map(pair => {
                const [name, text, ...rest] = pair.split('=');
                if (!name || !text || rest.length) throw Error('Invalid illustration: ' + id + ' ' + pair);
                return {name, text};
            });
            if (symbols.length !== [3, 1, 3, 2][mode]) throw Error('Invalid symbol count: ' + id);
            const captions = group.split('/');
            if (captions.length !== 3 || captions.some(c => !c.trim())) throw Error('Invalid captions: ' + id);
            if (mode === 1) captions[0] += 'とは？';
            return {layout, symbols, mode, captions, src: 'assets/diagram-' + id + '-' + mode + '.gif'};
        }));
    }
    return rows;
}

// The browser and the lesson manifest share captions, category names and asset paths.
export async function prepareDiagrams(root, index) {
    const read = name => readFile(path.join(root, name), 'utf8');
    const source = await read('story/diagrams.tsv');
    const rows = parseDiagrams(source);
    const {inputs, files} = JSON.parse(await read('story/diagram-frames.json'));
    if (hash(source) !== inputs || rows.size !== index.length || Object.keys(files).length !== rows.size * 4)
        throw Error('Regenerate the diagram GIFs after editing story/diagrams.tsv');
    const byId = new Map();
    for (const item of index) {
        const specs = rows.get(item.id);
        if (!specs) throw Error('Missing diagram: ' + item.id);
        const name = item.title.split('：').at(-1);
        const diagrams = [];
        for (const {mode, captions, src} of specs) {
            const [first, second, last] = captions;
            const bytes = await readFile(path.join(root, 'docs/talk-lessons', src));
            const record = files[src];
            if (!record || record.sha256 !== hash(bytes) || bytes.subarray(0, 6).toString() !== 'GIF89a' ||
                record.frames.length !== 3 || record.frames.some(([a,b], i) =>
                    a >= b || b >= bytes.length || bytes[a] !== 33 || bytes[a+1] !== 249 ||
                    bytes[a+8] !== 44 || (i && a < record.frames[i-1][1]))) throw Error('Stale or invalid diagram: ' + src);
            const title = [name, first.slice(0,-3), name + '（操作手順）', first][mode];
            const description = [item.summary, second + '。' + last + '。', captions.join(' → '), second + '。' + last + '。'][mode];
            diagrams.push({category: categories[mode], title, description, src, captions});
        }
        byId.set(item.id, diagrams);
    }
    return {
        byId,
        html: (prefix = '') => diagramIndex(index, byId, prefix)
    };
}
