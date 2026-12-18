// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
const {chromium, expect} = await import(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
import {readCourse} from '../scripts/lesson-dsl.ts';
for (const flag of ['E2E_HEADED', 'E2E_NATIVE', 'TW_PLUS_NATIVE_INPUT']) assert.notEqual(process.env[flag], '1');
const base = process.env.COURSES_ROOT;
assert.ok(base, 'Set COURSES_ROOT to the independent course workspace inventory');
const origin = process.env.PREVIEW_ORIGIN || 'http://127.0.0.1:8641';
const shard = Number(process.env.BROWSER_SHARD || '0'), count = Number(process.env.BROWSER_SHARDS || '1');
const output = path.join(process.env.EVIDENCE_DIR || path.join(base, 'verification'), 'browser-' + shard);
await mkdir(output, {recursive: true});
const roots = [path.join(base, 'intro'), ...JSON.parse(await readFile(path.join(base, 'specialist-workspaces.json'), 'utf8')).map(r => r.root)];
const jobs = [];
for (const root of roots) {
    const {course, lessons} = await readCourse(root);
    const prefix = course.id === 'intro' ? '/tutorial/' : '/tutorial/specialists/' + course.id + '/';
    const build = JSON.parse(await readFile(path.join(root, 'docs/work/dsl-build-manifest.json'), 'utf8'));
    for (const artifact of build.artifacts) {
        const lesson = lessons.find(l => artifact.filename === l.entry.id + '-4.0.sb3');
        jobs.push({root, course, lessons, lesson, artifact, url: origin + prefix + 'work/' + artifact.filename});
    }
}
const previous = process.env.RESUME === '1' ? JSON.parse(await readFile(path.join(output, 'result.json'), 'utf8')) : {results: [], errors: []};
const results = previous.results, errors = previous.errors;
const selected = jobs.filter((_, i) => i % count === shard)
    .filter(job => !process.env.ONLY_COURSE || process.env.ONLY_COURSE === job.course.id)
    .filter(job => !results.some(r => r.course === job.course.id && r.artifact === job.artifact.filename));
let browser, page;
const source = () => page.locator('.tw-plus-document-slot .twpe-yaml-source-preview textarea');
const indicator = () => page.locator('[data-bubble-layer="continue-indicator"]');
const launch = () => chromium.launch({headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', ...(process.platform === 'darwin' ? ['--single-process', '--no-zygote', '--disable-crash-reporter'] : [])]});
const speech = text => page.waitForFunction(text => document.body.innerText.replace(/\s+/g, '').includes(text.replace(/\s+/g, '')), text, {timeout: 30000});
const state = () => page.evaluate(() => {
    const read = suffix => window.vm.runtime._primitives['kubohiroyakamishibai4_kubohiroyakamishibairuntime4__' + suffix]({}, {target: window.vm.runtime.getTargetForStage()});
    return {scene: read('currentSceneIdReporter'), action: read('currentActionNumberReporter'), status: read('storyStatusReporter')};
});
try {
    for (const [index, job] of selected.entries()) {
        {
            if (browser) await browser.close();
            browser = await launch();
            const context = await browser.newContext({viewport: {width: 1600, height: 1000}, locale: 'ja-JP'});
            page = await context.newPage();
            page.setDefaultTimeout(60000);
            page.setDefaultNavigationTimeout(60000);
            page.on('pageerror', error => errors.push({project: page.url(), message: error.message}));
        }
        const url = new URL('/editor.html', origin);
        url.searchParams.set('locale', 'ja'); url.searchParams.set('twPlusStandardLayout', '1'); url.searchParams.set('project_url', job.url);
        await page.goto(url.href, {waitUntil: 'domcontentloaded'});
        await page.waitForFunction(() => document.querySelector('[data-testid="twextsec-enable-all"]') ||
            document.querySelector('.tw-plus-document-slot textarea')?.value.includes('kamishibai'), undefined, {timeout: 60000});
        if (await page.getByTestId('twextsec-enable-all').isVisible()) await page.getByTestId('twextsec-enable-all').click();
        const sourceTab = page.getByRole('tab', {name: new RegExp('^' + path.basename(job.artifact.source).replaceAll('.', '\\.'))});
        await sourceTab.click();
        await expect(source()).toBeVisible({timeout: 60000});
        await expect(source()).toBeEditable();
        const expected = await readFile(path.join(job.root, job.artifact.source), 'utf8');
        await expect(source()).toHaveValue(expected);
        const lesson = job.lesson || job.lessons[0];
        const steps = lesson.manifest.sections.flatMap(s => s.steps);
        await speech(steps[0].text);
        await expect.poll(async () => (await state()).status).toBe('running');
        await expect(page.getByRole('button', {name: '紙芝居を始める', exact: true})).toBeHidden();
        const targets = await page.evaluate(() => window.vm.runtime.targets.filter(t => t.isOriginal).map(t => ({name: t.getName(), visible: t.visible, x: t.x, y: t.y})));
        for (const [name, x] of [['Pura', -85], ['Moko', 85]]) {
            const target = targets.find(t => t.name === name); assert.ok(target?.visible); assert.equal(target.x, x); assert.equal(target.y, -95);
        }
        const full = process.env.FULL_FLOW === '1' && (job.lesson === job.lessons[0] || job.lesson?.entry.id === 'keyword-search');
        if (full) {
            await page.getByRole('tab', {name: '実行画面', exact: true}).click();
            await page.evaluate(() => document.activeElement?.blur());
            await page.locator('[data-gui-stage] canvas').hover();
            const playing = await state();
            assert.equal(playing.status, 'running');
            await page.keyboard.press('Space');
            await expect.poll(state).toEqual({...playing, status: 'paused'});
            await page.keyboard.press('Space');
            await expect.poll(state).toEqual(playing);
            const finishSearch = async waiting => {
                await page.locator('input[aria-label="作品全体を検索"]').click();
                await expect.poll(async () => (await state()).action).not.toBe(waiting.action);
                await page.getByRole('tab', {name: '実行画面', exact: true}).click();
                await page.evaluate(() => document.activeElement?.blur());
                await page.locator('[data-gui-stage] canvas').hover();
                // A pause requested during an operation may take effect at the next action.
                if ((await state()).status === 'paused') await page.keyboard.press('Space');
                await expect.poll(async () => (await state()).status).toBe('running');
            };
            for (let i = 1; i < steps.length; i++) {
                await page.locator('[data-gui-stage] canvas').click({position: {x: 10, y: 120}});
                if (steps[i].id === 'enter-keyword') {
                    await expect(page.getByText('エディタ上部の検索欄をクリックしてください。', {exact: true})).toBeVisible();
                    await expect(indicator()).toBeHidden();
                    const waiting = await state(); await page.keyboard.press('Space'); await page.waitForTimeout(150);
                    assert.deepEqual(await state(), waiting);
                    await finishSearch(waiting);
                } else if (steps[i].id === 'question' && Object.keys(lesson.presentation.operationWaits).length) {
                    const specs = Object.values(lesson.presentation.operationWaits);
                    for (const spec of specs) {
                        assert.equal(spec.action, 'click', 'This full-flow representative must use a click wait');
                        await expect(page.getByText(spec.message, {exact: true})).toBeVisible();
                        const waiting = await state(); await page.keyboard.press('Space'); await page.waitForTimeout(150);
                        assert.deepEqual(await state(), waiting);
                        await finishSearch(waiting);
                    }
                }
                await speech(steps[i].text); await expect.poll(async () => (await state()).status).toBe('running');
            }
            assert.equal((await state()).scene, 'more');
        }
        if (job.lesson === job.lessons[0] || !job.lesson) await page.screenshot({path: path.join(output, job.artifact.filename + '.png')});
        results.push({course: job.course.id, artifact: job.artifact.filename, source: job.artifact.source, sha256: job.artifact.sha256, fullFlow: full,
            checks: ['editable source tab', 'direct story start', 'stable actor pair', ...(full ? ['Space pauses and resumes without advancing'] : [])]});
        await writeFile(path.join(output, 'result.json'), JSON.stringify({results, errors}, null, 2) + '\n');
        console.log(`${index + 1}/${selected.length} ${job.artifact.filename}${full ? ' full flow' : ''}`);
    }
    assert.deepEqual(errors, []);
} catch (error) {
    if (page && !page.isClosed()) {
        await page.screenshot({path: path.join(output, 'failure.png')});
        await writeFile(path.join(output, 'failure.txt'), await page.evaluate(() => document.body.innerText));
        await writeFile(path.join(output, 'failure-state.json'), JSON.stringify(await page.evaluate(() => {
            const vm = window.vm;
            const read = suffix => vm?.runtime._primitives['kubohiroyakamishibai4_kubohiroyakamishibairuntime4__' + suffix]?.({}, {target: vm.runtime.getTargetForStage()});
            return {error: read('lastErrorReporter'), diagnostics: read('runtimeDiagnosticsReporter'), scene: read('currentSceneIdReporter'),
                targets: vm?.runtime.targets.filter(t => t.isOriginal).map(t => ({name: t.getName(), visible: t.visible, x: t.x, y: t.y})),
                url: location.href};
        }), null, 2));
    }
    throw error;
} finally {
    await writeFile(path.join(output, 'result.json'), JSON.stringify({results, errors}, null, 2) + '\n');
    if (browser) await browser.close();
}
