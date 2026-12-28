// SPDX-License-Identifier: MPL-2.0
// 英語版（docs/en）を作る：node scripts/locales.mjs [--draft]。npm run build の最後にも動く。
// 会話・スプライト・作品は story/locales/<言語>/<単元>.yml の訳から、ページは完成した日本語版の文を
// story/locales/<言語>/practice/*.yml の訳に差し替えて作る。訳のある単元だけが英語になり、
// まだ英語版のないページへのリンクは、日本語版を開いて「(in Japanese)」と付ける。
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {copyFile, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import YAML from 'yaml';
import {Catalog, hasJapanese, localizeCourse, readLocales} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {translateScript as translateUi, translator} from '@kubohiroya/turbowarp-plus-guides-template/src/ui.mjs';
import {buildDslLessons} from './build-dsl-lessons.ts';
import {editorHref, escape, figure, speech, style} from './build-lesson-pages.ts';
import {translateTalkAssets} from './build-talk-assets.ts';
import {addGuideNavigation} from './guide-navigation.mjs';
import {readCourse} from './lesson-dsl.ts';
import {prepareLocaleDiagrams, sha} from './locale-diagrams.mjs';
import {localeGlossary} from './locale-glossary.mjs';
import {readTranslation} from './locale-lessons.mjs';
import {localePages} from './locale-pages.mjs';
import {translateHtml} from './locale-text.mjs';
import {wording} from './locale.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), docs = path.join(root, 'docs');
const site = 'https://kubohiroya.github.io/turbowarp-plus-guides-editor/';
const text = file => readFile(file, 'utf8');
const note = ' (in Japanese)';
const chapter = number => 'chapter-' + String(number).padStart(2, '0');

/** 絵の中の文字と、題名・説明（title・desc）を訳す。 */
function translateDrawing(svg, strings, where) {
    const catalog = new Catalog(where, strings);
    const result = svg.replace(/(<(text|title|desc)\b[^>]*>)([^<]*)(<\/\2>)/g, (_, open, tag, ja, close) => open + escape(catalog.text(ja)) + close);
    assert.ok(!hasJapanese(result), `${where}: Japanese left`);
    assert.deepEqual(catalog.unused(strings), [], `${where}: unused`);
    return result;
}

export async function buildLocale(locale, {draft = false} = {}) {
    const output = path.join(docs, locale), talk = path.join(output, 'talk-lessons'), folder = path.join(root, 'story/locales', locale);
    const read = async file => YAML.parse(await text(path.join(folder, 'practice', file + '.yml')), {uniqueKeys: true});
    const {course, lessons: source} = await readCourse(root), t = translator(locale);
    await Promise.all(['work', 'talk-lessons/assets', 'programming'].map(name => mkdir(path.join(output, name), {recursive: true})));

    // 文字の入った絵。会話で使う絵は、台本と同じ置き方で story/locales/<言語>/figures に作る。
    const drawings = await read('drawings');
    for (const [file, strings] of Object.entries(drawings)) {
        const target = path.join(folder, path.relative('story/lessons', file));
        await mkdir(path.dirname(target), {recursive: true});
        await writeFile(target, translateDrawing(await text(path.join(root, file)), strings, `${locale}/practice/drawings.yml ${file}`));
    }
    // 画面写真に印を付けた図は、英語の画面で作った別の図を使う。
    const screen = 'editor-screen-annotated.svg';
    await copyFile(path.join(folder, 'assets', screen), path.join(talk, 'assets', screen));
    const translation = await readTranslation(root, locale, source, {draft}), {lessons, storyRoot} = translation;
    // 講座の番号。訳した単元は、最初から順に続いていなければならない（ページの前後のリンクのため）。
    assert.deepEqual(lessons.map(l => l.entry.id), source.slice(0, lessons.length).map(l => l.entry.id), `${locale}: translate the units in order`);
    const whole = lessons.length === source.length, number = i => source[i].entry.number ?? i + 1;

    const sprites = await wording(root, locale, ['sprites']);
    await translateTalkAssets(root, locale, lessons, storyRoot, sprites.catalog);
    await buildDslLessons({locale, draft, words: sprites});
    sprites.finish();

    const names = await localizeCourse(root, locale, course), pages = await read('pages');
    const strict = new Catalog(`${locale}/practice/pages.yml`, pages.strings);
    const topic = value => strict.text(value);
    const index = lessons.map(({entry, manifest}, i) => ({...entry, number: number(i), topic: topic(entry.topic), title: manifest.title, summary: manifest.summary,
        project: `../work/${entry.id}-4.0.sb3`, script: `../work/${entry.id}.k4.yml`}));
    await writeFile(path.join(talk, 'index.json'), JSON.stringify({version: 1, course: course.id, title: names.title, lessons: index}, null, 2) + '\n');
    const publicRoot = `${site}${locale}/`;
    const href = id => editorHref(`${publicRoot}work/${id}-4.0.sb3`).replace('lang=ja', 'lang=' + locale);
    const diagrams = await prepareLocaleDiagrams(root, locale, index.map(item => ({...item, launchHref: href(item.id)})));
    for (const {entry, manifest} of lessons) await writeFile(path.join(talk, entry.file),
        JSON.stringify({...manifest, diagrams: diagrams.byId.get(entry.id)}, null, 2) + '\n');
    await copyFile(path.join(docs, 'talk-lessons/diagram-index.css'), path.join(talk, 'diagram-index.css'));
    await writeFile(path.join(talk, 'diagram-index.js'), translateUi(await text(path.join(docs, 'talk-lessons/diagram-index.js')), locale));

    // どの台詞で用語を使うかは、日本語版の会話のリンクをそのまま使う。
    const original = Object.fromEntries(await Promise.all(localePages.map(async page => [page, await text(path.join(docs, page))])));
    const glossary = await localeGlossary(root, locale, {'talk-lessons/index.html': original['talk-lessons/index.html']}, lessons, style);

    // 単元ごとの文：題、要約、会話と、題や要約を入れて作る文（templates）。
    const checks = await read('checks'), known = new Map(), missing = new Set();
    const add = (ja, en) => { assert.ok(!known.has(ja) || known.get(ja) === en, `${locale}: two translations for: ${ja}`); known.set(ja, en); };
    const [assessments, transfer] = await Promise.all(['assessment', 'transfer'].map(async name => JSON.parse(await text(path.join(root, `story/${name}-checks.json`)))));
    const same = (id, name, ja) => {
        const entry = checks[id]?.[name];
        if (ja === undefined) return assert.ok(!entry, `${locale}/practice/checks.yml ${id}: ${name} was removed`);
        assert.equal(entry?.ja, ja, `${locale}/practice/checks.yml ${id}: ${name}`);
        add(ja, entry.en);
    };
    for (const name of ['title', 'summary']) add(course[name], names[name]);
    assert.deepEqual(Object.keys(checks), lessons.map(l => l.entry.id), `${locale}/practice/checks.yml: units`);
    for (const [i, {entry, document, manifest}] of lessons.entries()) {
        const before = source[i].manifest, last = manifest.sections.find(s => s.id === 'practice').steps.at(-1).text;
        add(before.sections.find(s => s.id === 'practice').steps.at(-1).text, last);
        add(before.title, document.variables.title);
        same(entry.id, 'check', assessments[entry.id]);
        for (const name of ['task', 'record']) same(entry.id, name, transfer[entry.id]?.[name]);
        const fill = (template, {title, summary}) => template.replace(/\{(\w+)\}/g, (_, key) => ({number: String(number(i)), title: escape(title), summary: escape(summary)})[key]);
        for (const {ja, en} of pages.templates) add(fill(ja, before), fill(en, {title: document.variables.title, summary: document.variables.summary}));
    }
    const words = (key, kind, tagged) => {
        if (strict.entries.has(key)) return strict.text(key);
        if (known.has(key)) return known.get(key);
        if (!tagged) missing.add(key);
        return undefined;
    };

    /** 会話の本文。日本語版の transcript（build-lesson-pages.ts）と同じ並びで作る。 */
    const transcript = ({entry, manifest}) => manifest.sections.map(section => `<h3>${escape(section.title)}</h3><ol>${section.steps.map(step =>
        `<li id="${entry.id}--${step.id}"><strong>${t(step.actor === 'pura' ? 'プラ' : 'モコ')}</strong>: ${speech(step)}${glossary.notes(entry.id, step.id)}${figure(step)}` +
        `${step.links?.length ? '<p>' + step.links.map(link => `<a href="${escape(link.url)}">${escape(link.label)}</a>`).join(' · ') + '</p>' : ''}</li>`).join('')}</ol>`).join('');

    const inEnglish = file => file === 'glossary.html' || localePages.includes(file) || existsSync(path.join(output, file));
    /** リンクを英語版どうしにつなぐ。英語版がないものは日本語版のファイルを指す。 */
    function links(html, page) {
        const here = path.posix.dirname(page), up = '../'.repeat(page.split('/').length);
        const local = url => {
            const [, file, rest] = /^([^?#]*)(.*)$/.exec(url);
            let target = path.posix.normalize(path.posix.join(here, file));
            if (target.startsWith('../')) { assert.ok(existsSync(path.join(output, target)), `${page}: missing ${url}`); return {url}; }
            if (target.endsWith('/')) target += 'index.html';
            if (inEnglish(target)) return {url};
            assert.ok(existsSync(path.join(docs, target)), `${page}: missing ${url}`);
            const guide = target.replace(/^(features\/(?:.+\/)?)index\.html$/, '$1index.en.html');
            if (guide !== target && existsSync(path.join(docs, guide))) return {url: up + guide + rest};
            return {url: up + target + rest, japanese: target.endsWith('.html')};
        };
        const absolute = url => {
            const plainUrl = url.replaceAll('&amp;', '&');
            // 英語版のある別の講座と機能ガイドは、英語のページへ。
            if (plainUrl === site + 'features/') return {url: url + 'index.en.html'};
            const other = /^(https:\/\/kubohiroya\.github\.io\/turbowarp-plus-guides-(?:state-design|functions|debugging)\/)talk-lessons\/$/.exec(plainUrl);
            if (other) return {url: `${other[1]}${locale}/`};
            if (!plainUrl.includes('/turbowarp-plus-editor/editor.html?')) return {url};
            const link = new URL(plainUrl);
            for (const name of ['project_url', 'twPlusLesson']) {
                const value = link.searchParams.get(name);
                if (!value || value.startsWith(publicRoot)) continue;
                const file = value.slice(site.length);
                assert.ok(value.startsWith(site) && inEnglish(file), `${page}: ${value}`);
                link.searchParams.set(name, publicRoot + file);
            }
            link.searchParams.set('lang', locale);
            return {url: link.href.replaceAll('&', '&amp;')};
        };
        return html.replace(/<a\b[^>]*>[\s\S]*?<\/a>|<[a-z][^>]*>/g, element => {
            let japanese = false;
            const result = element.replace(/(\s(?:href|src|data-project|data-lesson)=")([^"]*)"/g, (_, name, url) => {
                const found = /^https?:/.test(url) ? absolute(url) : /^(?:[a-z]+:|#|$)/i.test(url) ? {url} : local(url);
                japanese ||= !!found.japanese;
                return `${name}${found.url}"`;
            });
            return japanese && !/in Japanese/.test(element) ? result.replace(/( ?→)?<\/a>$/, `${note}$&`) : result;
        });
    }

    const problems = [];
    const finish = (html, page) => {
        html = html.replace('<html lang="ja"', `<html lang="${locale}"`).replaceAll("searchParams.set('lang','ja')", `searchParams.set('lang','${locale}')`);
        const rest = html.replace(/<[^>]*\blang="ja"[^>]*>[^<]*/g, '');
        if (hasJapanese(rest)) problems.push(`${page}: Japanese left: ${rest.match(/[^\n<>"]*[\u3000-\u9fff\uff01-\uff60][^\n<>"]*/g).slice(0, 5).join(' / ')}`);
        return html;
    };
    const next = source[lessons.length], diagramPages = ['index.html', 'talk-lessons/index.html'];
    for (const page of localePages) {
        let html = original[page];
        // 共通の案内は最後に英語で付け直す。図解の目次は訳した図解から作る。
        html = html.replace(/<div role="navigation" aria-label="[^"]*" data-guide-up[^>]*>.*?<\/div>/gs, '')
            .replace(/<turbowarp-plus-header family-only.*?<\/turbowarp-plus-header><script type="module" data-guide-family[^>]*><\/script>/gs, '').replace(/<p data-language[^>]*>.*?<\/p>/g, '');
        const cut = (pattern, value) => { assert.match(html, pattern, `${page}: ${pattern}`); html = html.replace(pattern, value); };
        if (diagramPages.includes(page)) cut(/<link rel="stylesheet" href="[^"]*diagram-index\.css">\s*<section id="diagram-index"[\s\S]*?<\/section>\s*<script defer src="[^"]*diagram-index\.js"><\/script>/,
            () => (whole ? '' : `<p>${escape(pages.progress.replace('{last}', number(lessons.length - 1)))} <a href="${page === 'index.html' ? '' : '../'}talk-lessons/index.html" data-japanese>${escape(pages.others.replace('{next}', number(lessons.length)))}</a></p>`) +
                '\u0001');
        // 機能ガイドの英語版へは、訳した案内のリンクでつながる。
        html = html.replace(/ <a href="features\/index\.en\.html" lang="en"[^>]*>[^<]*<\/a>/, '');
        if (page === 'talk-lessons/index.html') {
            for (const [i, {entry}] of source.entries()) {
                const id = chapter(number(i)), article = new RegExp(`<article id="${id}">[\\s\\S]*?</article>\\n?`), item = new RegExp(`<li><a href="#${id}">[\\s\\S]*?</li>`);
                if (i >= lessons.length) { cut(article, ''); cut(item, ''); continue; }
                const body = transcript(lessons[i]);
                cut(article, found => {
                    const result = found.replace(/(<details><summary>会話と操作手順を読む<\/summary>)[\s\S]*?(<\/details><nav class="unit-flow")/, (_, before, after) => before + body + after);
                    assert.notEqual(result, found, entry.id);
                    // 訳の続きがない最後の単元からは、日本語版の次の単元へ進む。
                    return next && i === lessons.length - 1 ? result.replace(`href="#${chapter(number(i + 1))}"`, `href="#" data-japanese`) : result;
                });
            }
            html = html.replace(/<h3>[^<]*<\/h3><ol [^>]*><\/ol>/g, '');
            if (!lessons.some(({entry}) => entry.id === 'chapter_11')) cut(/<section id="layout-practice">[\s\S]*?<\/section>/, '');
        }
        html = translateHtml(html, words, script => script);
        const diagram = diagrams.html(page === 'index.html' ? 'talk-lessons/' : '');
        html = links(html.replace('\u0001', () => diagram), page)
            .replace(/href="[^"]*" data-japanese([^>]*)>([^<]*)<\/a>/g, (_, rest, label) => {
                const deep = '../'.repeat(page.split('/').length);
                return `href="${deep}talk-lessons/index.html#${chapter(number(lessons.length))}" hreflang="ja"${rest}>${label.replace(/( →)?$/, `${note}$1`).replace(note + note, note)}</a>`;
            });
        await writeFile(path.join(output, page), finish(html, page));
    }
    if (problems.length) problems.push(...[...missing].filter(hasJapanese).slice(0, 400).map(key => 'No translation: ' + key));
    problems.push(...strict.unused(pages.strings).map(key => 'practice/pages.yml: unused: ' + key));
    if (problems.length) throw new Error(problems.join('\n'));
    await writeFile(path.join(output, 'glossary.html'), finish(links(glossary.page(names.title), 'glossary.html'), 'glossary.html'));
    if (problems.length) throw new Error(problems.join('\n'));
    // テンプレートの「intro」用の案内は日本語だけなので、ほかの講座と同じ英語の案内を付ける。
    await addGuideNavigation(root, 'editor', locale);

    // どの原文から作ったかと、できたファイルの一覧。
    const list = async (base, keep) => (await readdir(base, {recursive: true, withFileTypes: true})).filter(file => file.isFile() && keep(file.name))
        .map(file => path.relative(root, path.join(file.parentPath, file.name)).replaceAll('\\', '/')).sort();
    const digests = async files => Object.fromEntries(await Promise.all(files.map(async file => [file, sha(await readFile(path.join(root, file)))])));
    const made = await list(output, name => name !== 'build-manifest.json');
    await writeFile(path.join(talk, 'build-manifest.json'), JSON.stringify({version: 1, course: course.id, locale, lessons: lessons.length,
        sources: await digests([...await list(folder, () => true), ...['locales', 'locale', 'locale-text', 'locale-glossary', 'locale-diagrams', 'locale-lessons', 'locale-pages'].map(name => `scripts/${name}.mjs`)]),
        files: await digests(made)}, null, 2) + '\n');
    console.log(`${locale}: ${lessons.length} units, ${localePages.length + 1} pages`);
}

export async function buildLocales(options) {
    for (const locale of await readLocales(root)) await buildLocale(locale, options);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildLocales({draft: process.argv.includes('--draft')});
