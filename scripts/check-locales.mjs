// SPDX-License-Identifier: MPL-2.0
// 英語版の作品が日本語版と同じブロックでできているか、英語版のページのリンク先が全部あるかを確かめ、続けて test/locales.test.mjs を動かす。
// 共通の pura-guides check:locales と違い、まだ英語版のない単元やページは、日本語版を指していてよい。
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {glob, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readLocales} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {compareProjects} from '@kubohiroya/turbowarp-plus-guides-template/src/locale-check.mjs';
import {translatedUnits} from './locale-lessons.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), docs = path.join(root, 'docs');
for (const locale of await readLocales(root)) {
    const units = await translatedUnits(root, locale), base = path.join(docs, locale);
    assert.ok(units.length, `${locale}: no translated units`);
    for (const {id} of units) compareProjects(await readFile(path.join(docs, `work/${id}-4.0.sb3`)), await readFile(path.join(base, `work/${id}-4.0.sb3`)), `${locale}/${id}`);
    let pages = 0, links = 0;
    for await (const page of glob('**/*.html', {cwd: base})) {
        pages++;
        const from = path.join(base, page), html = await readFile(from, 'utf8');
        for (const [, link] of html.matchAll(/\s(?:href|src|data-project|data-lesson)="([^"]+)"/g)) {
            if (/^(?:https?:|data:)/.test(link)) continue;
            const [target, hash] = link.split('#');
            let file = target ? path.resolve(path.dirname(from), target.split('?')[0]) : from;
            if (target.endsWith('/')) file = path.join(file, 'index.html');
            assert.ok(existsSync(file), `${locale}/${page}: ${link}`);
            links++;
            if (hash) assert.equal((await readFile(file, 'utf8')).split(`id="${hash}"`).length - 1, 1, `${locale}/${page}: ${link}`);
        }
    }
    console.log(`${locale}: ${units.length} projects, ${pages} pages, ${links} links`);
}
const {status} = spawnSync(process.execPath, ['--test', 'test/locales.test.mjs'], {cwd: root, stdio: 'inherit'});
process.exitCode = status ?? 1;
