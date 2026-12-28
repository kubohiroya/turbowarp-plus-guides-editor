// SPDX-License-Identifier: MPL-2.0
// 動く図解の英語版を作る：npm run build:diagrams:locales。訳や絵が変わった図だけを描き直す。
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {readLocales} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {framesFile, localeDiagrams, sha} from '../locale-diagrams.mjs';
import {portraits, scripts} from './inputs.mjs';
import {localeFrames, localeRenderer} from './locale-inputs.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const renderer = await localeRenderer();
const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {});
try {
    const page = await browser.newPage();
    for (const file of [...scripts, localeFrames]) await page.addScriptTag({path: file});
    await page.evaluate(async images => {
        for (const [name, data] of Object.entries(images)) {
            const image = new Image();
            image.src = 'data:image/png;base64,' + data;
            await image.decode();
            actors[name] = image;
        }
    }, Object.fromEntries(Object.entries(portraits).map(([name, bytes]) => [name, bytes.toString('base64')])));
    for (const locale of await readLocales(root)) {
        const output = path.join(root, 'docs', locale, 'talk-lessons'), record = path.join(root, framesFile(locale));
        await mkdir(path.join(output, 'assets'), {recursive: true});
        const previous = await readFile(record, 'utf8').then(JSON.parse, () => ({})), files = {}, failed = [];
        let rendered = 0;
        for (const spec of [...(await localeDiagrams(root, locale)).values()].flat()) {
            const file = path.join(output, spec.src), input = sha(JSON.stringify(spec)), cached = previous.files?.[spec.src];
            if (previous.renderer === renderer && cached?.input === input && await readFile(file).then(sha, () => '') === cached.sha256) { files[spec.src] = cached; continue; }
            try {
                const {gif, frames} = await page.evaluate(data => renderDiagram(data), spec), bytes = Buffer.from(gif, 'base64');
                await writeFile(file, bytes);
                files[spec.src] = {input, sha256: sha(bytes), frames};
                rendered++;
            } catch (error) { failed.push(spec.src + ': ' + error.message.split('\n')[0]); }
        }
        if (failed.length) throw new Error(failed.join('\n'));
        await writeFile(record, JSON.stringify({renderer, files}, null, 2) + '\n');
        console.log(`${locale}: ${rendered} rendered, ${Object.keys(files).length} total`);
    }
} finally {
    await browser.close();
}
