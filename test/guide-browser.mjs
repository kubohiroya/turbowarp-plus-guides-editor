import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {json, matrixDir} from '../scripts/audit/lib.ts';

for (const key of ['E2E_NATIVE', 'E2E_HEADED', 'TW_PLUS_NATIVE_INPUT']) assert.notEqual(process.env[key], '1');
const sources = json(matrixDir + 'matrix.json');
const topics = new Set(sources.sections.map(s => s.key.split('/')[0]));
const published = 'https://kubohiroya.github.io/turbowarp-plus-guides-editor/';
const course = json('story/course.json');
const expectedLinks = course.lessons.map(unit => {
    const {annotations} = json('story/' + unit.presentation);
    const first = [annotations.entry, ...Object.values(annotations)]
        .flatMap(note => note?.links ?? []).find(link => link.url.startsWith('../features/'));
    return [first.url.slice('../features/'.length), published + 'work/' + unit.id + '-4.0.sb3',
        published + 'talk-lessons/' + unit.file];
});
const actualLinks = [];
const browser = await chromium.launch({headless:true});
let count = 0;
try {
    const page = await browser.newPage({viewport:{width:375, height:780}, serviceWorkers:'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== 'http://guide.test' || !url.pathname.startsWith('/features/')) return route.abort();
        const file = new URL('../docs' + url.pathname, import.meta.url);
        if (file.pathname.endsWith('/')) file.pathname += 'index.html';
        await route.fulfill({path:fileURLToPath(file)});
    });
    for (const lang of ['ja','en']) {
        const suffix = lang === 'ja' ? '' : 'index.en.html';
        const home = 'http://guide.test/features/';
        await page.goto(home + suffix);
        await page.locator('#topic-pair h3 a').press('Enter');
        await page.waitForURL(home + 'pair/' + suffix);
        const first = page.locator('.page-toc a').first();
        await first.focus();
        await first.press('ArrowRight');
        assert.equal(new URL(page.url()).hash, '#accounts');
        await page.keyboard.press('End');
        assert.equal(new URL(page.url()).hash, '#limits');
        await page.keyboard.press('Home');
        assert.equal(new URL(page.url()).hash, '#start');
        for (const topic of topics) {
            await page.goto(home + topic + '/' + suffix);
            const order = sources.sections.filter(s => s.key.startsWith(topic + '/')).map(s => s.key.split('/')[1]);
            const links = page.locator('.page-toc a');
            assert.deepEqual(await links.evaluateAll(as => as.map(a => a.hash)), order, topic);
            await links.first().press('Enter');
            for (let i = 0; i < order.length; i++) {
                if (i) await page.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowDown');
                assert.equal(new URL(page.url()).hash, order[i], topic);
            }
            for (let i = order.length - 2; i >= 0; i--) {
                await page.keyboard.press(i % 2 ? 'ArrowUp' : 'ArrowLeft');
                assert.equal(new URL(page.url()).hash, order[i], topic);
            }
            if (lang === 'ja') {
                // Inspect the rendered order independently of the generator's HTML offsets.
                const items = await page.evaluate(() => {
                    const found = [];
                    let heading;
                    for (const node of document.querySelectorAll('section[id], h2[id], h3[id], h4[id], .guide-lesson')) {
                        if (node.id) heading = node.id;
                        else {
                            const url = new URL(node.querySelector('.guide-lesson-open').href);
                            const chat = new URL(node.querySelector('a[href*="twPlusLesson="]').href);
                            found.push([heading, url.searchParams.get('project_url'), chat.searchParams.get('twPlusLesson')]);
                        }
                    }
                    return found;
                });
                for (const [id, sb3, chat] of items) actualLinks.push([topic + '/#' + id, sb3, chat]);
            }
            if (topic === 'pair') {
                await page.locator('#commit summary').press('Enter');
                const message = page.locator('#commit pre');
                assert.ok(await message.isVisible());
                assert.match(await message.innerText(), /Co-authored-by: Pura <pura@example.invalid>/);
            }
            const problems = await page.evaluate(async () => {
                const issues = [];
                for (const image of document.images) image.loading = 'eager';
                for (const image of document.images) {
                    try { await image.decode(); }
                    catch { issues.push(image.src); }
                    if (!image.alt.trim()) issues.push('alt: ' + image.src);
                    if (Number(image.getAttribute('width')) !== image.naturalWidth ||
                        Number(image.getAttribute('height')) !== image.naturalHeight) issues.push('size: ' + image.src);
                }
                if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('horizontal overflow');
                return issues;
            });
            if (problems.length) errors.push([lang, topic, problems]);
            assert.equal(await page.locator('.topic-nav a[aria-current=page]').count(), 1, topic);
            assert.equal(await page.locator('.topic-nav ul a').count(), topics.size, topic);
            count++;
        }
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(actualLinks.sort(), expectedLinks.sort());
    console.log('Checked', count, 'chapter pages,', actualLinks.length, 'lesson pairs, images, navigation and narrow layout.');
} finally {
    await browser.close();
}
