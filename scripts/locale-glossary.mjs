// SPDX-License-Identifier: MPL-2.0
// 英語版の用語索引。どの台詞がどの用語を使うかは、日本語版の会話ページのリンクから求めるので、両方の言語で同じ場所を示す。
// 用語と説明の訳は story/locales/<locale>/course.yml の terms にある。
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import {targetScript, targetStyle} from '@kubohiroya/turbowarp-plus-guides-template/src/glossary.mjs';
import {current, hasJapanese} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';

const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** pages は、日本語版の会話ページの { ファイル: HTML }。 */
export async function localeGlossary(root, locale, pages, lessons, style) {
    const words = YAML.parse(await readFile(path.join(root, 'story/locales', locale, 'course.yml'), 'utf8'), {uniqueKeys: true}).terms;
    const source = YAML.parse(await readFile(path.join(root, 'story/glossary.yml'), 'utf8')).terms;
    const uses = new Map(), explained = new Map();
    for (const {entry, manifest} of lessons) for (const section of manifest.sections) for (const [i, step] of section.steps.entries()) {
        const anchor = `${entry.id}--${step.id}`, pattern = new RegExp(`<li id="${anchor}">(.*?)(?=<li id="|</ol>)`, 's');
        const page = Object.keys(pages).find(page => pages[page].includes(`<li id="${anchor}">`));
        assert.ok(page, 'Missing line: ' + anchor);
        const line = pattern.exec(pages[page])[1], place = {page, anchor, unit: entry.id, section: section.title, step: i + 1, text: step.text};
        for (const id of new Set([...line.matchAll(/glossary\.html#term-([\w-]+)"/g)].map(m => m[1]))) uses.set(id, [...uses.get(id) ?? [], place]);
        for (const [, id] of line.matchAll(/id="dfn-(?:[\w-]+)--([\w-]+)"/g)) if (!explained.has(id)) explained.set(id, place);
    }
    const terms = source.filter(({id}) => uses.has(id)).map(({id, term, definition}) => {
        assert.ok(words[id], `${locale}: missing term ${id}`);
        return {id, japanese: hasJapanese(term) ? term : '', name: current(`${id}: term`, words[id].term, term), text: current(`${id}: definition`, words[id].definition, definition)};
    });
    assert.deepEqual(Object.keys(words).sort(), terms.map(t => t.id).sort(), `${locale}: translations for terms that are not used`);
    const link = ({page, anchor, section, step, text}) => `<a href="${page}#${anchor}" title="${escape(text)}">${escape(section)} ${step}</a>`;
    return {
        /** その台詞に出てくる用語を、台詞の後に並べる（場面の中で初めて出たものだけ。日本語版のリンクと同じ）。 */
        notes(unit, step) {
            const found = terms.filter(t => uses.get(t.id).some(p => p.anchor === `${unit}--${step}`));
            return found.length ? ` <small>Glossary: ${found.map(t => `<a class="term" href="../glossary.html#term-${t.id}">${escape(t.name)}</a>`).join(', ')}</small>` : '';
        },
        page(title) {
            const sorted = [...terms].sort((a, b) => a.name.localeCompare(b.name, locale));
            const articles = sorted.map(term => {
                const rows = lessons.flatMap(({entry, manifest}, i) => {
                    const places = uses.get(term.id).filter(p => p.unit === entry.id);
                    return places.length ? [`<li>Unit ${entry.number ?? i + 1}, "${escape(manifest.title)}": ${places.map(link).join(', ')}</li>`] : [];
                });
                const first = explained.get(term.id);
                return `<article id="term-${term.id}"><h2>${escape(term.name)}${term.japanese ? ` <small lang="ja">${escape(term.japanese)}</small>` : ''}</h2><p>${escape(term.text)}</p>${first ? `<p>First explained: ${link(first)}</p>` : ''}<p>Where it appears:</p><ul>${rows.join('')}</ul></article>`;
            });
            return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Glossary | ${escape(title)}</title><style>${style}${targetStyle}article{margin:1.5rem 0}h2 small{font-weight:400;font-size:.8em}nav.terms{line-height:2}</style></head>
<body><main><header><h1>Glossary</h1><p><a href="index.html">${escape(title)}</a></p><p>The ${terms.length} terms used in units 1 to ${lessons.at(-1).entry.number ?? lessons.length}, in alphabetical order. The links open the line of the conversation where the term appears.</p></header>
<nav class="terms" aria-label="Terms">${sorted.map(t => `<a href="#term-${t.id}">${escape(t.name)}</a>`).join(' · ')}</nav>
${articles.join('\n')}</main>${targetScript}</body></html>\n`;
        }};
}
