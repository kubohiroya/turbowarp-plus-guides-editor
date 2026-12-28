// SPDX-License-Identifier: MPL-2.0
// 英語版のページ・会話・図解が、日本語版と同じ作りで、訳し残しがないことを確かめる。
// 会話作品のブロックとリンク先は scripts/check-locales.mjs が確かめる。
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import omggif from 'omggif';
import {hasJapanese} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {localeRenderer} from '../scripts/diagrams/locale-inputs.mjs';
import {sha} from '../scripts/locale-diagrams.mjs';
import {localePages} from '../scripts/locale-pages.mjs';

const root = new URL('../', import.meta.url), docs = new URL('docs/', root);
const read = file => readFile(new URL(file, docs)), text = async file => (await read(file)).toString('utf8');
const pages = [...localePages, 'glossary.html'];
const index = JSON.parse(await text('en/talk-lessons/index.json')).lessons;

test('no Japanese is left in the English pages and lessons', async () => {
    for (const page of pages) {
        const html = await text('en/' + page);
        assert.match(html, /<html lang="en"/, page);
        assert.ok(!hasJapanese(html.replace(/<[^>]*lang="ja"[^>]*>[^<]*/g, '')), page);
    }
    for (const file of [...index.map(l => l.file), 'diagram-index.js']) assert.ok(!hasJapanese(await text('en/talk-lessons/' + file)), file);
});

test('the two languages link to each other', async () => {
    for (const page of pages) {
        const up = '../'.repeat(page.split('/').length - 1);
        assert.ok((await text(page)).includes(`<a href="${up}en/${page}" hreflang="en"`), page);
        assert.ok((await text('en/' + page)).includes(`<a href="${up}../${page}" hreflang="ja"`), 'en/' + page);
    }
});

test('links to Japanese pages say so, and projects open in English', async () => {
    const lessons = (await Promise.all(index.map(l => text('en/talk-lessons/' + l.file)))).map(JSON.parse);
    for (const page of pages) for (const [link, href] of (await text('en/' + page)).matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>[\s\S]*?<\/a>/g)) {
        const url = new URL(href.replaceAll('&amp;', '&'), 'https://course.test/en/' + page);
        if (url.hostname === 'course.test') {
            if (!url.pathname.startsWith('/en/') && url.pathname.endsWith('.html') && !url.pathname.endsWith('.en.html')) assert.match(link, /in Japanese|hreflang="ja"/i, `${page}: ${href}`);
        } else if (url.searchParams.has('project_url')) {
            assert.equal(url.searchParams.get('lang'), 'en', href);
            assert.match(url.searchParams.get('project_url'), /\/en\/(?:work|programming)\//, href);
        }
    }
    for (const lesson of lessons) for (const {links = []} of lesson.sections.flatMap(s => s.steps)) for (const {url} of links)
        assert.ok(!url.includes('lang=ja') && !/^(?:\.\.\/)+features\/(?:[\w-]+\/)?(?:$|#)/.test(url), url);
});

test('English units keep the anchors and the structure of the Japanese ones', async () => {
    const [ja, en] = await Promise.all([text('talk-lessons/index.html'), text('en/talk-lessons/index.html')]);
    const article = (html, id) => new RegExp(`<article id="${id}">[\\s\\S]*?</article>`).exec(html)[0];
    const ids = html => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]).filter(id => !id.startsWith('dfn-'));
    for (const {number} of index) {
        const id = 'chapter-' + String(number).padStart(2, '0'), [a, b] = [article(ja, id), article(en, id)];
        assert.deepEqual(ids(b), ids(a), id);
        for (const tag of ['li', 'h2', 'h3', 'figure', 'img', 'button', 'details']) assert.equal(b.split('<' + tag).length, a.split('<' + tag).length, `${id}: ${tag}`);
    }
    assert.equal(en.split('<article id="chapter-').length - 1, index.length);
});

test('English lessons have the same steps, links and pictures', async () => {
    const all = JSON.parse(await text('talk-lessons/index.json')).lessons;
    assert.deepEqual(index.map(l => l.id), all.slice(0, index.length).map(l => l.id));
    const shape = lesson => ({sections: lesson.sections.map(s => [s.id, s.steps.map(({id, actor, icon, links}) => [id, actor, icon, links?.length])]),
        diagrams: lesson.diagrams.map(d => [d.src, d.captions.length]), actors: Object.keys(lesson.actors ?? {})});
    for (const {file} of index) assert.deepEqual(shape(JSON.parse(await text('en/talk-lessons/' + file))), shape(JSON.parse(await text('talk-lessons/' + file))), file);
});

test('English moving pictures are up to date', async () => {
    const {renderer, files} = JSON.parse(await readFile(new URL('story/locales/en/diagram-frames.json', root), 'utf8'));
    assert.equal(renderer, await localeRenderer(), 'npm run build:diagrams:locales を実行してください。');
    assert.equal(Object.keys(files).length, index.length * 4);
    for (const [src, record] of Object.entries(files)) {
        const data = await read('en/talk-lessons/' + src), gif = new omggif.GifReader(data);
        assert.equal(sha(data), record.sha256, src);
        assert.deepEqual([gif.width, gif.height, gif.numFrames(), gif.loopCount()], [680, 364, 13, 0], src);
    }
});
