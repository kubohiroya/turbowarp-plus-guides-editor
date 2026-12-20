// SPDX-License-Identifier: MPL-2.0
import {chromium} from 'playwright';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseDiagrams} from '../diagram-index.mjs';
import {scripts, portraits, renderer, sha, targets} from './inputs.mjs';


const browser = await chromium.launch({headless: true, args: ['--disable-background-networking']});
try {
    const pages = await Promise.all(Array.from({length: 4}, async () => {
        const page = await browser.newPage();
        for (const file of scripts) await page.addScriptTag({path: file});
        await page.evaluate(async images => {
            for (const [name, data] of Object.entries(images)) {
                const img = new Image();
                img.src = 'data:image/png;base64,' + data;
                await img.decode();
                actors[name] = img;
            }
        }, Object.fromEntries(Object.entries(portraits).map(([k,v]) => [k,v.toString('base64')])));
        return page;
    }));
    for (const folder of targets) {
        const root = path.resolve(folder);
        const story = path.join(root, 'story');
        const source = await readFile(path.join(story, 'diagrams.tsv'), 'utf8');
        const rows = parseDiagrams(source);
        const output = path.join(root, 'docs/talk-lessons');
        await mkdir(path.join(output, 'assets'), {recursive: true});
        const manifest = path.join(story, 'diagram-frames.json');
        const previous = await readFile(manifest, 'utf8').then(JSON.parse, () => ({}));
        const specs = [...rows.values()].flat();
        const records = new Map();
        let cursor = 0, rendered = 0;
        await Promise.all(pages.map(async page => {
            while (cursor < specs.length) {
                const spec = specs[cursor++];
                const file = path.join(output, spec.src);
                const input = sha(JSON.stringify(spec));
                const cached = previous.files?.[spec.src];
                if (previous.renderer === renderer && cached?.input === input &&
                    await readFile(file).then(sha, () => '') === cached.sha256) {
                    records.set(spec.src, cached);
                    continue;
                }
                const {gif, frames} = await page.evaluate(data => renderDiagram(data), spec)
                    .catch(error => { throw new Error(spec.src + ': ' + error.message); });
                const bytes = Buffer.from(gif, 'base64');
                await writeFile(file, bytes);
                records.set(spec.src, {input, sha256: sha(bytes), frames});
                rendered++;
            }
        }));
        const files = Object.fromEntries(specs.map(({src}) => [src, records.get(src)]));
        await writeFile(manifest, JSON.stringify({inputs: sha(source), renderer, files}, null, 2) + '\n');
        console.log(path.basename(root), rendered, 'rendered,', specs.length, 'total');
    }
} finally {
    await browser.close();
}
