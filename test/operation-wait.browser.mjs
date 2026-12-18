// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
const {chromium, expect} = await import(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
for (const flag of ['E2E_HEADED', 'E2E_NATIVE', 'TW_PLUS_NATIVE_INPUT']) assert.notEqual(process.env[flag], '1');
const root = process.env.FUNCTIONS_ROOT;
const origin = process.env.PREVIEW_ORIGIN;
const output = process.env.EVIDENCE_DIR;
assert.ok(root && origin && output);
await mkdir(output, {recursive: true});
const lesson = JSON.parse(await readFile(path.join(root, 'docs/talk-lessons/cohesion.json'), 'utf8'));
const presentation = JSON.parse(await readFile(path.join(root, 'story/lessons/functions-cohesion.presentation.json'), 'utf8'));
const spec = Object.values(presentation.operationWaits)[0];
assert.equal(spec.action, 'event:workspace.changed');
const steps = lesson.sections.slice(0, 3).flatMap(s => s.steps);
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', ...(process.platform === 'darwin' ? ['--single-process', '--no-zygote', '--disable-crash-reporter'] : [])]});
const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'ja-JP'});
const errors = [], checks = [];
page.on('pageerror', error => errors.push(error.message));
const speech = text => page.waitForFunction(text => document.body.innerText.replace(/\s+/g, '').includes(text.replace(/\s+/g, '')), text, {timeout: 30000});
const state = () => page.evaluate(() => {
    const read = suffix => window.vm.runtime._primitives['kubohiroyakamishibai4_kubohiroyakamishibairuntime4__' + suffix]({}, {target: window.vm.runtime.getTargetForStage()});
    return {scene: read('currentSceneIdReporter'), action: read('currentActionNumberReporter'), status: read('storyStatusReporter')};
});
try {
    const url = new URL('/editor.html', origin);
    url.searchParams.set('locale', 'ja'); url.searchParams.set('twPlusStandardLayout', '1');
    url.searchParams.set('project_url', origin + '/tutorial/specialists/functions/work/functions-cohesion-4.0.sb3');
    await page.goto(url.href, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('[data-testid="twextsec-enable-all"], [data-bubble-layer="continue-indicator"]'), undefined, {timeout: 60000});
    if (await page.getByTestId('twextsec-enable-all').isVisible()) await page.getByTestId('twextsec-enable-all').click();
    await speech(steps[0].text);
    await page.getByRole('tab', {name: '講座：どう分ける？', exact: true}).click();
    await page.getByRole('tab', {name: '実行画面', exact: true}).click();
    await page.evaluate(() => document.activeElement?.blur());
    for (let i = 1; i < steps.length; i++) {
        await expect.poll(async () => (await state()).status).toBe('running');
        await page.locator('[data-gui-stage] canvas').click({position: {x: 10, y: 120}});
        await speech(steps[i].text);
        console.log('speech', steps[i].id);
    }
    await page.locator('[data-gui-stage] canvas').click({position: {x: 10, y: 120}});
    await expect(page.getByText(spec.message, {exact: true})).toBeVisible({timeout: 30000});
    const waiting = await state();
    await page.keyboard.press('Space'); await page.waitForTimeout(150);
    assert.deepEqual(await state(), waiting);
    checks.push('Space does not finish the actual workspace change wait');
    await page.screenshot({path: path.join(output, '01-awaiting-change.png')});
    const numeric = page.locator('.blocklyBlockCanvas .blocklyEditableText').filter({hasText: /^5$/}).first();
    await numeric.dblclick();
    const field = page.locator('input.blocklyHtmlInput');
    await expect(field).toBeVisible();
    await field.fill('7'); await field.press('Enter');
    await expect.poll(() => page.evaluate(() => window.vm.runtime.getTargetForStage().lookupVariableById('guide0Result').value)).toBe('completed');
    await expect.poll(async () => (await state()).action).not.toBe(waiting.action);
    await page.evaluate(() => document.activeElement?.blur());
    await page.locator('[data-gui-stage] canvas').hover();
    if ((await state()).status === 'paused') await page.keyboard.press('Space');
    await speech(lesson.sections[3].steps[0].text);
    assert.equal((await state()).scene, 'more');
    checks.push('editing a real numeric block field completes the wait and continues the DSL');
    await expect.poll(async () => (await state()).status).toBe('running');
    await page.screenshot({path: path.join(output, '02-change-completed.png')});
    assert.deepEqual(errors, []);
} catch (error) {
    console.error(error);
    await page.screenshot({path: path.join(output, 'failure.png')});
    await writeFile(path.join(output, 'failure.txt'), await page.evaluate(() => document.body.innerText));
    throw error;
} finally {
    await writeFile(path.join(output, 'result.json'), JSON.stringify({checks, errors}, null, 2) + '\n');
    await browser.close();
}
