// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {unzipSync, zipSync, strFromU8, strToU8} from 'fflate';
const {chromium, expect} = await import(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
for (const flag of ['E2E_HEADED', 'E2E_NATIVE', 'TW_PLUS_NATIVE_INPUT']) assert.notEqual(process.env[flag], '1');
const editor = process.env.EDITOR_URL, projectURL = process.env.PROJECT_URL;
assert.ok(editor && projectURL, 'Set EDITOR_URL and PROJECT_URL to the independent preview');
const output = path.resolve(process.env.EVIDENCE_DIR || '.tmp/keyword-search-browser');
await mkdir(output, {recursive: true});
const original = await readFile('story/lessons/keyword-search.k4.yml', 'utf8');
const manifest = JSON.parse(await readFile('docs/talk-lessons/keyword-search.json', 'utf8'));
const steps = manifest.sections.flatMap(section => section.steps);
const replacement = '編集した台本：この作品の「点数」を増やすブロックを探したいな。';
const changed = original.replace(steps[0].text, replacement);
const launch = () => chromium.launch({headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', ...(process.platform === 'darwin' ? ['--single-process', '--no-zygote', '--disable-crash-reporter'] : [])]});
let browser = await launch();
const errors = [], checks = [];
let page;
const source = page => page.locator('.tw-plus-document-slot .twpe-yaml-source-preview textarea');
const indicator = page => page.locator('[data-bubble-layer="continue-indicator"]');
const component = project => project.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4;
async function load(url, bytes) {
    const context = await browser.newContext({viewport: {width: 1600, height: 1000}, locale: 'ja-JP', acceptDownloads: true});
    if (bytes) await context.route(url, route => route.fulfill({body: bytes, contentType: 'application/octet-stream'}));
    await context.addInitScript(() => {delete window.showSaveFilePicker;});
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const target = new URL(editor);
    target.searchParams.set('locale', 'ja'); target.searchParams.set('twPlusStandardLayout', '1');
    target.searchParams.set('project_url', url);
    await page.goto(target.href, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('[data-testid="twextsec-enable-all"]') ||
        document.querySelector('.tw-plus-document-slot textarea')?.value.includes('kamishibai'), undefined, {timeout: 60000});
    if (await page.getByTestId('twextsec-enable-all').isVisible()) await page.getByTestId('twextsec-enable-all').click();
    await page.getByRole('tab', {name: /^keyword-search\.k4\.yml/}).click();
    await expect(source(page)).toBeVisible({timeout: 60000});
    await expect(source(page)).toBeEditable();
    return page;
}
async function speech(text) {
    await page.waitForFunction(text => document.body.innerText.includes(text), text, {timeout: 20000});
}
async function state() {
    return page.evaluate(() => {
        const primitives = window.vm.runtime._primitives;
        const value = suffix => primitives['kubohiroyakamishibai4_kubohiroyakamishibairuntime4__' + suffix]({}, {target: window.vm.runtime.getTargetForStage()});
        return {scene: value('currentSceneIdReporter'), action: value('currentActionNumberReporter'), status: value('storyStatusReporter')};
    });
}
try {
    page = await load(projectURL);
    await expect(source(page)).toHaveValue(original);
    await speech(steps[0].text);
    await expect.poll(async () => (await state()).status).toBe('running');
    if (await indicator(page).isVisible()) {
        const indicatorImage = indicator(page).locator('image');
        await expect.poll(() => indicatorImage.getAttribute('href')).not.toBeNull();
        const frame = () => indicator(page).evaluate(element => element.outerHTML);
        const firstFrame = await frame();
        await expect.poll(frame).not.toBe(firstFrame);
        checks.push('the default continue triangle is visible and animates while awaiting input');
    }
    await expect(page.getByRole('button', {name: '紙芝居を始める', exact: true})).toBeHidden();
    checks.push('the story starts on load without a title-menu operation');
    await page.screenshot({path: path.join(output, '01-source-on-open.png')});
    checks.push('source tab is editable');
    // A failed validation must leave the committed story intact and retain the draft.
    await source(page).fill(original.replace('kamishibai: "4.0"', 'kamishibai: "9.0"'));
    const save = page.locator('.tw-plus-document-slot .twpe-yaml-save');
    await save.click();
    await expect(page.locator('.tw-plus-document-slot .twpe-yaml-error')).not.toBeEmpty({timeout: 30000});
    assert.equal(component(await page.evaluate(() => JSON.parse(window.vm.toJSON()))).sourceDocuments.files['keyword-search.k4.yml'].source, original);
    await expect(source(page)).toHaveValue(original.replace('kamishibai: "4.0"', 'kamishibai: "9.0"'));
    checks.push('invalid DSL retained without changing the project');
    await source(page).fill(changed);
    await save.click();
    await page.waitForFunction(text => window.vm.runtime.extensionStorage.kubohiroyakamishibai4.components.kubohiroyakamishibairuntime4.sourceDocuments.files['keyword-search.k4.yml'].source === text, changed, {timeout: 30000});
    await expect(source(page)).toHaveCount(0);
    await page.getByRole('button', {name: 'ステージ', exact: true}).click();
    await page.locator('[data-twpe-yaml-hat-icon]').first().focus();
    await page.keyboard.press('Enter');
    await expect(source(page)).toHaveValue(changed);
    checks.push('edited dialogue applied through document UI');
    await page.getByText('ファイル', {exact: true}).click();
    const download = page.waitForEvent('download', {timeout: 30000});
    await page.getByRole('button', {name: 'プロジェクトのコピーを保存…', exact: true}).click();
    await page.getByRole('dialog', {name: 'プロジェクトのコピーを保存', exact: true}).getByRole('button', {name: '保存', exact: true}).click();
    const saved = path.join(output, 'edited-search.sb3');
    await (await download).saveAs(saved);
    const files = unzipSync(await readFile(saved));
    assert.equal(component(JSON.parse(strFromU8(files['project.json']))).sourceDocuments.files['keyword-search.k4.yml'].source, changed);
    checks.push('standard File menu saves the edited source in SB3');
    const replayURL = new URL('edited-search.sb3', projectURL).href;
    const savedBytes = await readFile(saved);
    // Serve the saved download through the browser route; the preview tree stays unchanged.
    await browser.close();
    browser = await launch();
    page = await load(replayURL, savedBytes);
    await expect(source(page)).toHaveValue(changed);
    checks.push('fresh browser restores the edited source tab');
    await speech(replacement);
    await expect(page.getByRole('button', {name: '紙芝居を始める', exact: true})).toBeHidden();
    await page.screenshot({path: path.join(output, '02-edited-speech.png')});
    checks.push('reopened story plays the edited speech');
    const stageTab = page.getByRole('tab', {name: '実行画面', exact: true});
    await stageTab.click();
    await page.evaluate(() => document.activeElement?.blur());
    const operationResult = () => page.evaluate(() => window.vm.runtime.getTargetForStage().lookupVariableById('guide0Result').value);
    const scenes = [];
    for (let index = 1; index < steps.length; index++) {
        await page.locator('[data-gui-stage] canvas').click({position: {x: 10, y: 120}});
        if (steps[index].id === 'enter-keyword') {
            await expect(page.getByText('エディタ上部の検索欄をクリックしてください。', {exact: true})).toBeVisible();
            await expect(indicator(page)).toBeHidden();
            const waiting = await state();
            await page.keyboard.press('Space');
            await page.waitForTimeout(150);
            assert.deepEqual(await state(), waiting, 'Space cannot complete the actual click wait');
            assert.notEqual(await operationResult(), 'completed');
            await page.locator('input[aria-label="作品全体を検索"]').click();
            await expect.poll(operationResult).toBe('completed');
            await expect.poll(async () => (await state()).action).not.toBe(waiting.action);
            await stageTab.click();
            await page.evaluate(() => document.activeElement?.blur());
            await page.locator('[data-gui-stage] canvas').hover();
            if ((await state()).status === 'paused') await page.keyboard.press('Space');
            checks.push('only a search click completes the wait after Space');
        }
        await speech(steps[index].text);
        await expect.poll(async () => (await state()).status).toBe('running');
        scenes.push((await state()).scene);
    }
    assert.deepEqual([...new Set(scenes)], ['motivation', 'feature', 'practice', 'more']);
    checks.push('all fourteen speeches play in their four sections');
    await page.screenshot({path: path.join(output, '03-last-speech.png')});
    await page.locator('img[class*="green-flag_green-flag"]').click();
    await speech(replacement);
    assert.equal((await state()).scene, 'motivation');
    await expect(page.getByRole('button', {name: '紙芝居を始める', exact: true})).toBeHidden();
    checks.push('the green flag restarts the edited story without the title menu');
    // Test navigation separately. A queued move may run as soon as the real operation completes.
    await stageTab.click();
    await page.evaluate(() => document.activeElement?.blur());
    await page.locator('[data-gui-stage] canvas').hover();
    for (const scene of ['feature', 'practice']) {
        await page.keyboard.press('ArrowDown');
        await expect.poll(async () => (await state()).scene).toBe(scene);
    }
    await speech(steps.find(step => step.id === 'open-search').text);
    await page.locator('[data-gui-stage] canvas').click({position: {x: 10, y: 120}});
    await expect(page.getByText('エディタ上部の検索欄をクリックしてください。', {exact: true})).toBeVisible();
    const waiting = await state();
    for (const key of ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
        await page.keyboard.press(key);
        await page.waitForTimeout(150);
        assert.deepEqual(await state(), waiting, `${key} cannot complete the actual click wait`);
    }
    await expect(page.getByText('エディタ上部の検索欄をクリックしてください。', {exact: true})).toBeVisible();
    checks.push('arrow keys navigate sections and cannot finish the pending operation after Space');
    await page.evaluate(() => window.vm.stopAll());
    await expect(indicator(page)).toBeHidden();
    checks.push('stopping the story removes the continue indicator');
    const titleFiles = unzipSync(await readFile('docs/work/keyword-search-4.0.sb3'));
    const titleProject = JSON.parse(strFromU8(titleFiles['project.json']));
    delete component(titleProject).application.startup;
    titleFiles['project.json'] = strToU8(JSON.stringify(titleProject));
    await browser.close(); browser = await launch();
    page = await load(new URL('title-mode.sb3', projectURL).href, Buffer.from(zipSync(titleFiles)));
    await expect(page.getByRole('button', {name: '紙芝居を始める', exact: true})).toBeVisible();
    assert.ok(!(await page.locator('body').innerText()).includes(steps[0].text));
    checks.push('projects without the startup setting retain the title menu');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({checks, errors}));
} catch (error) {
    if (page && !page.isClosed()) {
        await page.screenshot({path: path.join(output, 'failure.png')});
        await writeFile(path.join(output, 'failure.txt'), await page.locator('body').innerText());
        await writeFile(path.join(output, 'failure-state.json'), JSON.stringify(await page.evaluate(() => {
            const vm = window.vm;
            const read = suffix => vm.runtime._primitives['kubohiroyakamishibai4_kubohiroyakamishibairuntime4__' + suffix]?.({}, {target: vm.runtime.getTargetForStage()});
            return {diagnostics: read('runtimeDiagnosticsReporter'), error: read('lastErrorReporter'),
                application: vm.runtime.extensionStorage.kubohiroyakamishibai4?.components?.kubohiroyakamishibairuntime4?.application,
                targets: vm.runtime.targets.map(t => ({name: t.getName(), visible: t.visible, x: t.x, y: t.y})),
                focus: {tag: document.activeElement?.tagName, role: document.activeElement?.getAttribute('role')},
                canvas: [...document.querySelectorAll('[data-gui-stage] canvas')].map(e=>({html:e.outerHTML.slice(0,500)})),
                load: window.ReduxStore?.getState()?.scratchGui?.projectState};
        }), null, 2));
    }
    throw error;
} finally {
    await writeFile(path.join(output, 'result.json'), JSON.stringify({checks, errors}, null, 2) + '\n');
    await browser.close();
}
