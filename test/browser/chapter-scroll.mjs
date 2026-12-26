// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

async function checkChapters(page) {
    const {width, height} = page.viewportSize();
    await page.goto(pathToFileURL('docs/talk-lessons/index.html').href);
    const chapters = page.locator('article[id^="chapter-"]');
    const ids = await chapters.evaluateAll(articles => articles.map(article => {
        const summary = [...article.querySelectorAll('details > summary')]
            .find(el => /会話.*読む/.test(el.textContent));
        if (!summary) throw new Error(`Missing transcript in ${article.id}`);
        summary.parentElement.open = true;
        return article.id;
    }));
    assert.ok(ids.length >= 2, 'Expected at least two chapters');
    assert.equal(new Set(ids).size, ids.length, 'Duplicate chapter IDs');

    // Go back from the second chapter, then follow the actual next links in page order.
    let from = ids[1];
    for (const to of ids) {
        // Native fragment scrolling happens before the page's hashchange handler.
        await page.evaluate(() => {
            window.arrivedAt = null;
            window.addEventListener('hashchange', () => { window.arrivedAt = location.hash; }, {once: true});
        });
        await page.locator(`#${from} a[href="#${to}"]`).click();
        await page.waitForFunction(hash => window.arrivedAt === hash, '#' + to);

        const target = page.locator('article:target');
        const label = `${width}x${height} ${from} -> ${to}`;
        assert.equal(await target.getAttribute('id'), to, label);
        assert.equal(await target.locator('details[open] > summary').filter({hasText: /会話.*読む/}).count(), 1,
            `${label}: transcript collapsed`);
        const heading = target.locator(':scope > h2');
        const box = await heading.boundingBox();
        assert.ok(box && box.y >= 0 && box.y + box.height <= height,
            `${label}: heading outside viewport ${JSON.stringify(box)}`);
        assert.ok(await heading.evaluate(el => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }), `${label}: heading obscured`);
        from = to;
    }
    console.log(`PASS ${width}x${height}: ${ids.length} expanded chapters`);
}

const browser = await chromium.launch();
try {
    for (const viewport of [{width: 390, height: 844}, {width: 1280, height: 800}]) {
        const page = await browser.newPage({viewport, reducedMotion: 'reduce'});
        await checkChapters(page);
        await page.close();
    }
} finally {
    await browser.close();
}
