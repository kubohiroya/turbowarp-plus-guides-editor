// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const editor = new URL(process.env.E2E_EDITOR_URL);
const root = new URL('../', import.meta.url);
const id = 'chapter_16_2';
const {operationWaits} = JSON.parse(await readFile(new URL('story/lessons/' + id + '.presentation.json', root)));
const prompts = Object.values(operationWaits);
const browser = await chromium.launch({headless: true,
    ...(process.env.CHROMIUM_PATH && {executablePath: process.env.CHROMIUM_PATH}),
    ...(process.env.E2E_PROXY && {proxy: {server: process.env.E2E_PROXY}})});
const page = await browser.newPage({viewport: {width: 1366, height: 768}, locale: 'ja-JP',
    serviceWorkers: 'block', ignoreHTTPSErrors: process.env.E2E_IGNORE_CERT === '1'});
page.setDefaultTimeout(12000);
const aside = page.locator('[data-inspector-practice]');
const inspector = page.locator('#tw-operation-history');
const control = key => inspector.locator('#' + key);
const result = index => 'guide' + index + 'Result';
const prompt = index => aside.getByText(prompts[index].message, {exact: false}).waitFor();
async function perform(index, key) {
    await prompt(index);
    await control(key).click();
    await page.waitForFunction(key => window.vm.runtime.getTargetForStage()
        .lookupVariableById(key)?.value === 'completed', result(index));
    console.log(prompts[index].action);
}
async function advance(line) {
    await page.waitForFunction(n => !document.querySelector('[data-inspector-practice]') &&
        document.body.innerText.includes('(' + n + '/11)'), line, {timeout: 30000});
    const stage = await page.locator('[data-gui-stage] canvas').first().boundingBox();
    await page.mouse.click(stage.x + 16, stage.y + stage.height * .43);
}
const array = () => control('values').locator('.cell').evaluateAll(cells => cells.map(cell => Number(cell.title)));
const choose = async name => {
    await control('target').click();
    await inspector.getByRole('option', {name, exact: true}).click();
};
async function rejectStart() {
    await control('record').click();
    await aside.getByText('もう一度試そう').waitFor();
    await prompt(0);
    await control('record').click();
    await prompt(0);
}
async function start() {
    await page.goto(editor.href, {waitUntil: 'domcontentloaded', timeout: 90000});
    const chat = page.locator('.plus-tutorial-toolbar:visible').first();
    await chat.getByRole('button', {name: 'ステージ', exact: true}).click({timeout: 40000});
    const back = chat.getByRole('button', {name: '会話に戻る', exact: true});
    await back.waitFor();
    if (process.env.PREVIEW_SHOTS) await page.screenshot({path: '../observer-stage.png'});
    await back.click();
    await chat.getByRole('button', {name: 'ステージ', exact: true}).waitFor();
    if (process.env.PREVIEW_SHOTS) await page.screenshot({path: '../observer-chat.png'});
    for (let line = 1; line <= 7; line++) await advance(line);
    await prompt(0);
    const log = page.locator('.plus-tutorial-chat [role="log"]').first();
    await log.waitFor();
    const stageButton = chat.getByRole('button', {name: 'ステージ', exact: true});
    const before = await stageButton.boundingBox();
    const frame = page.locator('[data-plus-stage-frame]').filter({has: page.locator('.plus-tutorial-toolbar:visible')});
    const flag = await frame.locator('[class*="green-flag_green-flag"]').first().boundingBox();
    assert.ok(Math.abs(flag.y + flag.height / 2 - before.y - before.height / 2) < 1);
    assert.equal(await frame.locator('.pos-container-container:visible').count(), 0);
    const guide = chat.getByRole('checkbox', {name: 'とびだすガイド'});
    const original = await guide.isChecked();
    await guide.click();
    assert.equal(await guide.isChecked(), !original);
    await guide.click();
    await prompt(0);
    await stageButton.click();
    await log.waitFor({state: 'hidden'});
    const after = await back.boundingBox();
    assert.ok(Math.abs(before.y - after.y) < 1 && Math.abs(before.x - after.x) < 1);
    await back.click();
    await log.waitFor();
    await prompt(0);
}
try {
    const project = new URL('__practice__/chapter_16_2.sb3', editor);
    const body = await readFile(new URL('docs/work/chapter_16_2-4.0.sb3', root));
    await page.route(project.href, route => route.fulfill({body, contentType: 'application/octet-stream'}));
    editor.search = new URLSearchParams({lang: 'ja', autoplay: '1', screen: 'editor', project_url: project.href});
    await start();
    await page.locator('.blocklyBlockCanvas [data-id="swap"]').first().waitFor();
    await page.locator('[class*="menu-bar_menu-bar-item"]').filter({hasText: /^パネル$/}).click();
    await page.locator('button').filter({hasText: 'データ構造の観察'}).first().click();
    await page.getByRole('menuitemradio', {name: 'タブで表示', exact: true}).click();
    await choose('Moko');
    await control('name').fill('numbers');
    await rejectStart();
    await choose('Lab');
    await control('name').fill('wrong');
    await rejectStart();
    await control('name').fill('numbers');
    await control('limit').selectOption('0');
    await rejectStart();
    await control('limit').selectOption('1000');
    await perform(0, 'record');
    await prompt(1);
    await control('values').locator('.cell').nth(2).waitFor();
    assert.deepEqual(await array(), [2, 1, 3]);
    await perform(1, 'record');
    await advance(8);
    await prompt(2);
    await control('stage').check();
    await page.locator('.plus-tutorial-toolbar:visible').getByRole('button', {name: 'ステージ', exact: true}).click();
    await page.locator('.plus-tutorial-chat [role="log"]').waitFor({state: 'hidden'});
    await prompt(2);
    assert.ok(await control('next').isDisabled());
    await control('end').click();
    await prompt(2);
    await perform(2, 'prev');
    assert.deepEqual(await array(), [3, 1, 2]);
    await control('stage').uncheck();
    await page.locator('.plus-tutorial-toolbar:visible').getByRole('button', {name: '会話に戻る', exact: true}).click();
    await advance(9);
    await advance(10);
    await perform(3, 'end');
    assert.deepEqual(await array(), [2, 1, 3]);
    await perform(4, 'tab-events');
    assert.match(await control('events').innerText(), /parseJson[\s\S]*appendJson[\s\S]*swapItems/);
    await perform(5, 'tab-stats');
    assert.match(await control('stats').innerText(), /挿入\s*1[\s\S]*交換\s*1/);
    await perform(6, 'tab-values');
    await page.waitForFunction(() => document.body.innerText.includes('(11/11)'));
    await control('target').click();
    await control('target').click();
    assert.deepEqual(await array(), [2, 1, 3]);
    await choose('Moko');
    assert.deepEqual(await array(), []);
    await start();
    await aside.getByRole('button', {name: '練習を終了'}).click();
    await page.waitForFunction(key => window.vm.runtime.getTargetForStage().lookupVariableById(key).value === 'cancelled'
        && !window.vm.runtime.threads.length, result(0));
    await aside.waitFor({state: 'detached'});
    console.log('Inspector practice, retries and cancellation passed');
} catch (error) {
    if (process.env.PREVIEW_SHOTS) await page.screenshot({path: '../observer.png'});
    throw error;
} finally {
    await browser.close();
}
