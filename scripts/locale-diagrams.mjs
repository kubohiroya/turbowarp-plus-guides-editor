// SPDX-License-Identifier: MPL-2.0
// 動く図解の英語版。図の作りは story/diagrams.tsv のまま、文だけを story/locales/<言語>/practice/diagrams.yml の訳に替える。
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import {Catalog} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {diagramIndex} from '@kubohiroya/turbowarp-plus-guides-template/src/diagram-index-view.mjs';
import {translator} from '@kubohiroya/turbowarp-plus-guides-template/src/ui.mjs';
import {parseDiagrams} from './diagram-index.mjs';
import {translatedUnits} from './locale-lessons.mjs';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const framesFile = locale => `story/locales/${locale}/diagram-frames.json`;

/** 単元ID → 図4枚の、訳した内容。言葉の図には、質問の形にする前の用語（term）も付ける。 */
export async function localeDiagrams(root, locale) {
    const rows = parseDiagrams(await readFile(path.join(root, 'story/diagrams.tsv'), 'utf8'));
    const words = YAML.parse(await readFile(path.join(root, `story/locales/${locale}/practice/diagrams.yml`), 'utf8'), {uniqueKeys: true});
    const units = (await translatedUnits(root, locale)).map(lesson => lesson.id);
    assert.deepEqual(Object.keys(words), units, `${locale}/practice/diagrams.yml: units`);
    return new Map(units.map(id => {
        const catalog = new Catalog(`${locale}/practice/diagrams.yml ${id}`, words[id]), say = text => catalog.text(text);
        const specs = rows.get(id).map(spec => ({...spec, symbols: spec.symbols.map(({name, text}) => ({name, text: say(text)})),
            captions: spec.captions.map(say), ...spec.mode === 1 ? {term: say(spec.captions[0].slice(0, -3))} : {}}));
        assert.deepEqual(catalog.unused(words[id]), [], `${catalog.where}: unused translations`);
        return [id, specs];
    }));
}

/** 目次と会話ガイドで使う図解。日本語版の prepareDiagrams と同じ形。 */
export async function prepareLocaleDiagrams(root, locale, index) {
    const specs = await localeDiagrams(root, locale), t = translator(locale);
    const {files} = JSON.parse(await readFile(path.join(root, framesFile(locale)), 'utf8'));
    assert.equal(Object.keys(files).length, specs.size * 4, `npm run build:diagrams:locales を実行してください。`);
    const sentence = (...parts) => parts.map(part => /[.?!]$/.test(part) ? part : part + '.').join(' ');
    const byId = new Map();
    for (const item of index) byId.set(item.id, await Promise.all(specs.get(item.id).map(async spec => {
        const {mode, captions, src, term} = spec, record = files[src];
        const stale = !record || record.input !== sha(JSON.stringify(spec)) || record.sha256 !== sha(await readFile(path.join(root, 'docs', locale, 'talk-lessons', src)));
        assert.ok(!stale, `${locale}: ${src} が古くなっています。npm run build:diagrams:locales を実行してください。`);
        const [first, second, last] = captions;
        return {category: t(['仕組み', '用語', 'Plus Editorの操作', 'FAQ'][mode]), title: [item.title, term, item.title + t('の操作'), first][mode],
            description: [item.summary, sentence(second, last), captions.join(' → '), sentence(second, last)][mode], src, captions};
    })));
    return {byId, html: (prefix = '') => diagramIndex(index, byId, prefix, locale)};
}
