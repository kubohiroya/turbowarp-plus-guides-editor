// SPDX-License-Identifier: MPL-2.0
// Use the checked-in SB3s even when testing against the public Plus Editor.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {strFromU8, strToU8, unzipSync, zipSync} from 'fflate';
import {chromium} from 'playwright';

const editor = new URL(process.env.E2E_EDITOR_URL || 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html');
const root = new URL('../', import.meta.url);
const project = id => new URL('__layout_test__/' + id + '-4.0.sb3', editor).href;
const browser = await chromium.launch({headless: true,
    ...(process.env.CHROMIUM_PATH && {executablePath: process.env.CHROMIUM_PATH}),
    ...(process.env.E2E_PROXY && {proxy: {server: process.env.E2E_PROXY}})});

// Without the extension catalog the editor cannot recognize the lesson's extensions, so it asks before
// running them and the lesson never starts. One dropped request must not fail an unrelated check:
// read the public catalog once, retrying, and share it between the units.
const catalogUrl = '**/turbowarp-plus-packages/extensions-v1.json';
let catalog;
async function readCatalog(route) {
    let problem;
    for (let attempt = 0; attempt < 4; attempt++) {
        if (attempt) await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        try {
            const response = await route.fetch({timeout: 10000});
            if (response.ok()) return {status: 200, headers: response.headers(), body: await response.body()};
            problem = new Error('HTTP ' + response.status());
        } catch (error) {problem = error;}
        console.warn('extension catalog, attempt', attempt + 1, problem.message.split('\n')[0]);
    }
    throw problem;
}
async function serveCatalog(route) {
    catalog ??= readCatalog(route);
    try {await route.fulfill(await catalog);}
    catch (error) {
        catalog = undefined;
        await route.abort().catch(() => {});
    }
}

async function exercise(unit, interrupt = '', scale = 0) {
    const id = unit === 1 ? 'chapter_11' : 'chapter_11_' + unit;
    const {operationWaits} = JSON.parse(await readFile(new URL('story/lessons/' + id + '.presentation.json', root)));
    const prompts = Object.values(operationWaits);
    const {sections} = JSON.parse(await readFile(new URL('docs/talk-lessons/' + id + '.json', root)));
    const screens = sections.filter(s => ['practice', 'more'].includes(s.id)).flatMap(s => s.steps);
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'ja-JP',
        serviceWorkers: 'block', ignoreHTTPSErrors: process.env.E2E_IGNORE_CERT === '1'});
    page.setDefaultTimeout(15000);
    await page.route(catalogUrl, serveCatalog);
    const {mouse, keyboard} = page;
    const aside = page.locator('[data-layout-practice]');
    const pane = page.locator('[data-tw-layout-practice]');
    const result = index => 'guide' + index + 'Result';
    let index = 0;

    async function prompt() {
        await aside.getByText(prompts[index].message, {exact: false}).waitFor();
    }
    async function perform(action, gesture) {
        assert.equal(prompts[index].action, 'event:' + action);
        await prompt();
        await gesture();
        await page.waitForFunction(key => window.vm.runtime.getTargetForStage()
            .lookupVariableById(key)?.value === 'completed', result(index));
        index++;
    }
    async function advance(line) {
        await page.waitForFunction(n => !document.querySelector('[data-layout-practice]') &&
            document.body.innerText.includes('(' + n + '/11)'), line, {timeout: 60000});
        if (line >= 7 && !interrupt) {
            const {figure} = screens[line - 7];
            const chat = page.locator('.plus-tutorial-chat:not([hidden])');
            const thumb = chat.locator('article:last-child .plus-tutorial-figure').getByAltText(figure.alt, {exact: true});
            await thumb.waitFor();
            await thumb.evaluate(img => img.decode());
            await page.locator('[data-tw-guide-point]:visible').first().waitFor();
            if (line === 7) {
                const current = () => page.evaluate(() => window.vm.runtime.kamishibaiChatPresentation.getSnapshot().path);
                const before = await current();
                await thumb.click();
                const viewer = page.locator('dialog[data-dsl4-figure-viewer][open]');
                await viewer.waitFor();
                await viewer.locator('img').first().evaluate(img => img.decode());
                await keyboard.press('Escape');
                await viewer.waitFor({state: 'hidden'});
                assert.equal(await current(), before);
                assert.equal(await aside.count(), 0);
            }
        }
        // Leave the speech figures and playback controls clickable.
        const stage = await page.locator('[data-gui-stage] canvas').first().boundingBox();
        await mouse.click(stage.x + 16, stage.y + stage.height * .43);
    }
    const block = name => page.locator('.blocklyBlockCanvas [data-id="' + name + '"] > .blocklyPath').first().boundingBox();
    const click = async (name, button = 'left') => {
        const b = await block(name);
        await mouse.click(b.x + (name === 'sceneTarget' ? 60 : 13), b.y + (name === 'sceneTarget' ? 18 : b.height / 2), {button});
    };
    async function modified(keys, task) {
        for (const key of keys) await keyboard.down(key);
        try {await task();}
        finally {for (const key of [...keys].reverse()) await keyboard.up(key);}
    }
    const toggle = name => modified(['ControlOrMeta'], () => click(name));
    async function drag(x, y, toX, toY) {
        await mouse.move(x, y);
        await mouse.down();
        await mouse.move(toX, toY, {steps: 16});
        await mouse.up();
    }
    const clear = () => mouse.click(452, 570);
    const undo = () => keyboard.press('ControlOrMeta+z');
    const item = name => page.getByRole('menuitem', {name, exact: true});
    const cutItem = item('ブロックを切り取り');
    // Check VM connections as well as the menu: two visually adjacent blocks can be detached.
    async function stack(ids) {
        await page.waitForFunction(ids => {
            const blocks = window.vm.editingTarget.blocks;
            return ids.every((id, i) => {
                const b = blocks.getBlock(id);
                return b && b.parent === (ids[i - 1] ?? null) && b.next === (ids[i + 1] ?? null) &&
                    blocks.getScripts().includes(id) === (i === 0);
            });
        }, ids);
    }
    const original = ['key', 'position', 'call', 'send'];
    async function checkLocked() {
        for (const id of ['key', 'position']) {
            await click(id, 'right');
            await cutItem.waitFor();
            assert.ok(await cutItem.isDisabled());
            assert.ok(await item('ブロックをコピー').isEnabled());
            const box = await cutItem.boundingBox();
            await mouse.click(box.x + 15, box.y + box.height / 2);
            if (await cutItem.isVisible()) await mouse.click(452, 570);
            await cutItem.waitFor({state: 'hidden'});
            await stack(original);
        }
    }
    async function cut(id) {
        await click(id, 'right');
        await cutItem.click();
        await page.waitForFunction(id => !window.vm.editingTarget.blocks.getBlock(id), id);
        await stack(original.filter(name => name !== id));
    }
    async function checkCutAndUndo(id) {
        await cut(id);
        await undo();
        await stack(original);
    }
    async function checkPaste() {
        // Use the native block clipboard, then undo both edits without leaving a pasted script.
        const roots = () => page.evaluate(() => window.vm.editingTarget.blocks.getScripts().slice().sort());
        const before = await roots();
        await cut('position');
        // The VM can reflect an edit before the workspace is ready for the next shortcut.
        let phase = 'paste';
        let copy;
        try {
            await keyboard.press('ControlOrMeta+v');
            await page.waitForFunction(n => window.vm.editingTarget.blocks.getScripts().length === n + 1, before.length);
            [copy] = (await roots()).filter(id => !before.includes(id));
            assert.ok(copy);
            const pasted = await page.evaluate(id => {
                const blocks = window.vm.editingTarget.blocks;
                const b = blocks.getBlock(id);
                return [b.opcode, b.parent, b.next, ...['X', 'Y'].map(name =>
                    String(blocks.getBlock(b.inputs[name].block).fields.NUM.value))];
            }, copy);
            assert.deepEqual(pasted, ['motion_gotoxy', null, null, '-160', '0']);
            await stack(['key', 'call', 'send']);

            phase = 'wait for paste history';
            await page.waitForFunction(id => {
                const workspace = window.ScratchBlocks.getMainWorkspace();
                const last = workspace.undoStack_.at(-1);
                return !workspace.isDragging() && workspace.getBlockById(id) &&
                    last?.type === 'create' && last.blockId === id;
            }, copy);
            phase = 'undo paste';
            await undo();
            await page.waitForFunction(id => {
                const workspace = window.ScratchBlocks.getMainWorkspace();
                return !workspace.isDragging() && !workspace.getBlockById(id) &&
                    !window.vm.editingTarget.blocks.getBlock(id);
            }, copy);
            await stack(['key', 'call', 'send']);
            assert.deepEqual(await roots(), before);

            phase = 'undo cut';
            await undo();
            await stack(original);
            assert.deepEqual(await roots(), before);
        } catch (error) {
            const state = await page.evaluate(id => {
                const workspace = window.ScratchBlocks.getMainWorkspace();
                const last = workspace.undoStack_?.at(-1);
                const blocks = window.vm.editingTarget.blocks;
                return {focus: document.activeElement?.tagName, dragging: workspace.isDragging(),
                    lastEdit: last?.type, lastBlock: last?.blockId, roots: blocks.getScripts(),
                    inWorkspace: Boolean(workspace.getBlockById(id)), inVM: Boolean(blocks.getBlock(id))};
            }, copy).catch(() => null);
            console.error('checkPaste', {phase, copy, state});
            throw error;
        }
    }
    async function checkHoverBoundary(scale) {
        await page.waitForFunction(() => document.body.innerText.includes('(1/11)'));
        const b = await block('position');
        const preview = page.locator('[data-tw-plus-placement="hat"]').first();
        const renderedScale = id => page.locator('.blocklyBlockCanvas [data-id="' + id + '"] > .blocklyPath')
            .first().evaluate(path => path.getScreenCTM().a);
        assert.ok(Math.abs(await renderedScale('key') - scale) < 0.001);
        await modified(['Shift'], async () => {
            await mouse.move(b.x + 13, b.y + b.height / 2);
            if (scale === 0.75) await preview.waitFor();
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            assert.equal(await preview.count(), scale === 0.75 ? 1 : 0);
            assert.ok(Math.abs(await renderedScale('key') - (scale === 0.75 ? 1 : scale)) < 0.001);
            assert.ok(Math.abs(await renderedScale('position') - scale) < 0.001);
        });
        await preview.waitFor({state: 'detached'});
        assert.ok(Math.abs(await renderedScale('key') - scale) < 0.001);
        console.log('Shift hover', scale, 'passed');
    }
    async function jump(name, destination, sprite = '') {
        await click(name, 'right');
        const command = item(destination + 'へジャンプ');
        if (sprite) {
            await command.hover();
            await page.getByRole('menuitem', {name: new RegExp('^\\d+\\. ' + sprite + ' ')}).click();
        } else await command.click();
    }
    async function submenu(name, list, command, choice = 0) {
        await click(name, 'right');
        async function open(entry) {
            await entry.hover();
            const b = await entry.boundingBox();
            await mouse.move(b.x + b.width - 6, b.y + b.height / 2);
        }
        await open(item(list));
        if (choice) await open(page.getByRole('menuitem', {name: new RegExp('^' + choice + '\\. ')}).first());
        await item(command).click();
    }
    const panel = page.locator('.tw-live-layout');
    const button = name => panel.getByRole('button', {name, exact: true});
    async function arrow(kind, show) {
        await perform((show ? 'arrowsOn.' : 'arrowsOff.') + kind, async () => {
            await mouse.click(452, 570, {button: 'right'});
            await item('矢印の表示').hover();
            const name = {function: '関数の呼び出し', message: 'メッセージの送受信', reference: '拡張ブロックの参照'}[kind];
            const choice = page.getByRole('menuitemcheckbox', {name, exact: true});
            await choice.waitFor();
            assert.equal(await choice.getAttribute('aria-checked'), String(!show));
            await choice.click();
            await page.locator('[data-script-relation-layer] [data-script-relation="' + kind + '"]')
                .first().waitFor({state: show ? 'attached' : 'detached'});
        });
    }
    async function layout() {
        await page.locator('.dv-tab').filter({hasText: '配置練習'}).first().click();
        await page.locator('[class*="menu-bar_menu-bar-item"]').filter({hasText: /^コード$/}).click();
        await page.getByRole('button', {name: 'スクリプトを動かしながら配置する…', exact: true}).click();
    }
    try {
        for (const file of interrupt === 'switch' ? [id, 'chapter_11_2'] : [id]) {
            let body = await readFile(new URL('docs/work/' + file + '-4.0.sb3', root));
            if (scale) {
                const files = unzipSync(body);
                const path = 'tw-plus/workspace.json';
                const workspace = JSON.parse(strFromU8(files[path]));
                workspace.slices.workspace.panels['lesson-practice'].pane.code.scale = scale;
                files[path] = strToU8(JSON.stringify(workspace));
                body = Buffer.from(zipSync(files));
            }
            await page.route(project(file), route => route.fulfill({body, contentType: 'application/octet-stream'}));
        }
        const url = new URL(editor);
        url.search = new URLSearchParams({lang: 'ja', autoplay: '1', screen: 'editor', project_url: project(id)});
        await page.goto(url.href, {waitUntil: 'domcontentloaded', timeout: 90000});
        if (scale) return await checkHoverBoundary(scale);
        for (let line = 1; line <= 7; line++) await advance(line);
        await prompt();
        if (unit >= 9) {
            const log = page.locator('.plus-tutorial-chat:not([hidden]) > [role="log"]');
            const box = await log.boundingBox();
            assert.ok(box.y + box.height <= (await aside.boundingBox()).y, 'instruction covers the conversation');
        }
        if (interrupt) {
            if (interrupt === 'close') {
                await aside.getByRole('button', {name: '練習を終了'}).click();
                await page.waitForFunction(key => window.vm.runtime.getTargetForStage().lookupVariableById(key).value === 'cancelled'
                    && !window.vm.runtime.threads.length, result(0));
            } else {
                await page.evaluate(async src => window.vm.loadProject(await (await fetch(src)).arrayBuffer()), project('chapter_11_2'));
            }
            await pane.waitFor({state: 'detached'});
            await aside.waitFor({state: 'detached'});
            console.log(id, interrupt, 'released the wait');
            return;
        }
        if (unit === 1) {
            await toggle('cloned');
            await aside.getByText('もう一度試そう').waitFor();
            await keyboard.press('ArrowRight');
            await keyboard.press('ArrowDown');
            await mouse.click(1160, 455);
            await prompt();
            assert.equal(await page.evaluate(key => window.vm.runtime.getTargetForStage().lookupVariableById(key).value, result(0)), '');
            await toggle('cloned');
            await perform('toggle.key', () => toggle('key'));
            await perform('toggle.key.receiver', () => toggle('receiver'));
            await perform('toggle.key', () => toggle('receiver'));
            await perform('toggle.key.receiver', () => toggle('receiver'));
            await advance(8);
            await perform('clear', clear);
            await advance(9);
            await perform('marquee.key.cloned', () => modified(['Shift'], () => drag(440, 570, 215, 165)));
            await advance(10);
            await perform('exclude.key', () => modified(['Shift', 'Alt'], () => drag(440, 570, 215, 393)));
            await prompt();
            await clear();
            await aside.getByText('もう一度試そう').waitFor();
            await toggle('key');
            await perform('escape.key', async () => {
                await keyboard.press('Escape');
                assert.equal(await page.locator('.tw-plus-script-selected').count(), 0);
                assert.equal(await page.locator('[data-dsl4-settings-close]').isVisible(), false);
            });
            await perform('toggle.receiver', () => toggle('receiver'));
        } else if (unit === 2) {
            await perform('hover.key', () => modified(['Shift'], async () => {
                const b = await block('position');
                await mouse.move(b.x + 13, b.y + b.height / 2);
                await page.locator('[data-tw-plus-placement="hat"]').first().waitFor();
            }));
            await advance(8);
            await perform('toggle.cloned', () => toggle('cloned'));
            await perform('move.key.cloned', () => modified(['Shift'], async () => {
                const b = await block('position');
                await drag(b.x + 13, b.y + 12, b.x + 68, b.y + 34);
            }));
            await advance(9);
            await advance(10);
            await perform('restore.key.cloned', undo);
            await perform('clear', clear);
            await perform('toggle.cloned', () => toggle('cloned'));
            await perform('toggle.cloned.receiver', () => toggle('receiver'));
            const dest = await page.getByText('練習相手', {exact: true}).first().boundingBox();
            const source = await block('cloned');
            await perform('copy.練習相手.cloned.receiver', () =>
                drag(source.x + 20, source.y + 14, dest.x + dest.width / 2, dest.y - 20));
            await page.waitForFunction(() => window.vm.runtime.targets.find(t =>
                t.getName() === '練習相手').blocks.getScripts().length === 2);
            assert.deepEqual(await page.evaluate(() => {
                const roots = name => {
                    const {blocks} = window.vm.runtime.targets.find(t => t.getName() === name);
                    return blocks.getScripts().map(id => blocks.getBlock(id).opcode).sort();
                };
                return [roots('配置練習').length, roots('練習相手')];
            }), [4, ['control_start_as_clone', 'event_whenbroadcastreceived']]);
        } else if (unit === 3) {
            await perform('back.call.def', async () => {
                await jump('call', '関数の定義');
                await keyboard.press('Escape');
            });
            await advance(8);
            await perform('jump.call.def', () => jump('call', '関数の定義'));
            await perform('jump.def.call', () => jump('def', '関数の呼び出し元'));
            await advance(9);
            await perform('jump.send.receiver', () => jump('send', 'メッセージの受信先', '配置練習'));
            await perform('jump.receiver.send', () => jump('receiver', 'メッセージの送信元'));
            await advance(10);
            await perform('jumpAcross.send.partner', async () => {
                await jump('send', 'メッセージの受信先', '練習相手');
                await page.waitForFunction(() => window.vm.editingTarget.blocks.getBlock('partner') &&
                    document.querySelector('.blocklyBlockCanvas [data-id="partner"]'));
            });
            // Returning still works after the lesson dismissed its prompt and reflowed the stage.
            await aside.waitFor({state: 'detached'});
            await keyboard.press('Escape');
            await page.waitForFunction(() => window.vm.editingTarget.blocks.getBlock('send'));
            await page.locator('.dv-tab').filter({hasText: '実行画面'}).first().click();
        } else if (unit === 4) {
            await perform('toggle.key', () => toggle('key'));
            await advance(8);
            await perform('add.key.key.def', () => submenu('key', '関数呼び出し一覧', 'この関数を選択に追加', 1));
            await advance(9);
            await perform('addAll.key.key.def.receiver', () => submenu('key', 'メッセージ送信一覧',
                'このスクリプトが送信するメッセージ受信スクリプトをすべて選択に追加'));
            await advance(10);
            await perform('clear', clear);
            await perform('add.def.key', () => submenu('def', '関数の呼び出し元一覧', 'この呼び出し元を選択に追加', 1));
            await perform('clear', clear);
            await perform('addAll.def.key.second', () => submenu('def', '関数の呼び出し元一覧',
                'この関数の呼び出し元をすべて選択に追加'));
            await perform('clear', clear);
            await perform('add.receiver.second', () => submenu('receiver', 'メッセージの送信元一覧',
                'この送信元を選択に追加', 2));
            await perform('clear', clear);
            await perform('addAll.receiver.key.second', () => submenu('receiver', 'メッセージの送信元一覧',
                'このメッセージの送信元をすべて選択に追加'));
        } else if (unit === 5) {
            await perform('toggle.key', () => toggle('key'));
            await perform('neighbors.key.def.receiver', async () => {
                await layout();
                await button('つながる相手を追加').click();
            });
            await advance(8);
            await perform('start.key.def.receiver', () => button('自動配置を開始').click());
            const card = panel.locator('[data-live-script="def"]');
            await perform('pin.def', async () => {
                const b = await card.boundingBox();
                await drag(b.x + 35, b.y + 26, b.x + 85, b.y + 63);
            });
            await perform('unpin.def', () => card.click({position: {x: 34, y: 26}}));
            await advance(9);
            await perform('pause.key.def.receiver', async () => {
                if (await button('再開').isVisible()) await button('再開').click();
                await button('一時停止').click();
            });
            await perform('resume.key.def.receiver', () => button('再開').click());
            await perform('apply.key.def.receiver', () => button('再配置する').click());
            await advance(10);
            await perform('restore.key.def.receiver', undo);
            await perform('start.key.def.cloned.receiver', async () => {
                await layout();
                await button('すべて選択').click();
                await button('自動配置を開始').click();
            });
            for (const id of ['key', 'def']) {
                await perform('pin.' + id, async () => {
                    const b = await panel.locator('[data-live-script="' + id + '"]').boundingBox();
                    await drag(b.x + 35, b.y + 26, b.x + 78, b.y + 71);
                });
            }
            await perform('unpinAll.key.def', async () => {
                assert.equal(await panel.locator('[data-pinned]').count(), 2);
                await button('すべての固定を解除').click();
                await panel.locator('[data-pinned]').first().waitFor({state: 'detached'});
            });
            await perform('cancel', async () => {
                await button('キャンセル').click();
                await panel.waitFor({state: 'detached'});
            });
        } else if (unit === 6) {
            for (const [i, kind] of ['function', 'function', 'message', 'message'].entries()) {
                if (i) await advance(7 + i);
                const show = i % 2 === 1;
                await arrow(kind, show);
            }
        } else if (unit === 7) {
            await submenu('position', 'ここから下', 'コピー');
            await aside.getByText('もう一度試そう').waitFor();
            await perform('copyBelow.call.send', () => submenu('call', 'ここから下', 'コピー'));
            await advance(8);
            await perform('copyWhole.call.key.position.call.send', () => submenu('call', 'スクリプト全体', 'コピー'));
            await advance(9);
            await perform('copyBelow.position.call.send', () => submenu('position', 'ここから下', 'コピー'));
            await advance(10);
            await perform('copyWhole.position.key.position.call.send', () => submenu('position', 'スクリプト全体', 'コピー'));
        } else if (unit === 8) {
            for (const shortcut of [false, true]) {
                await perform('toggle.cloned', () => toggle('cloned'));
                await perform('toggle.cloned.receiver', () => toggle('receiver'));
                if (!shortcut) await advance(8);
                await perform('delete.cloned.receiver', async () => {
                    if (shortcut) await keyboard.press('Delete');
                    else {
                        await click('cloned', 'right');
                        await item('選択した2本を削除').click();
                    }
                });
                if (!shortcut) await advance(9);
                await perform('restore.cloned.receiver', undo);
                if (!shortcut) await advance(10);
            }
        } else if (unit === 9) {
            await submenu('cloned', 'スクリプト全体', '変更をロック');
            await aside.getByText('もう一度試そう').waitFor();
            await submenu('cloned', 'スクリプト全体', 'ロックを解除');
            for (const [i, id] of ['key', 'key', 'cloned', 'cloned'].entries()) {
                if (i) await advance(7 + i);
                const lock = i % 2 === 0;
                await perform((lock ? 'lock.' : 'unlock.') + id, () =>
                    submenu(id, 'スクリプト全体', lock ? '変更をロック' : 'ロックを解除'));
                await page.locator('[data-id="' + id + '"] > [data-tw-plus-locked-mark]').first()
                    .waitFor({state: lock ? 'visible' : 'detached'});
                if (id === 'key' && lock) await checkLocked();
            }
        } else if (unit === 10) {
            await toggle('sceneTarget');
            await aside.getByText('もう一度試そう').waitFor();
            await clear();
            await page.locator('[data-script-relation-layer] [data-script-relation="reference"]').first().waitFor();
            await perform('toggle.sceneGo', () => toggle('sceneGo'));
            await advance(8);
            await arrow('reference', false);
            await advance(9);
            await arrow('reference', true);
            await advance(10);
            await perform('toggle.sceneGo.sceneTarget', () => toggle('sceneTarget'));
        } else if (unit === 11) {
            await toggle('key');
            await aside.getByText('もう一度試そう').waitFor();
            await clear();
            await perform('toggle.def', () => toggle('def'));
            await perform('toggle.def.cloned', () => toggle('cloned'));
            await advance(8);
            await perform('deleteBlocked.def.cloned', async () => {
                await click('cloned', 'right');
                await item('選択した2本を削除').click();
                const notice = page.locator('.tw-script-selection-notice');
                await notice.getByText('削除を取り消しました').waitFor();
                await prompt();
                assert.ok(await block('def') && await block('cloned'));
                await notice.getByText('OK').click();
            });
            await advance(9);
            await clear();
            await perform('toggle.def', () => toggle('def'));
            await perform('toggle.def.key', () => toggle('key'));
            await advance(10);
            await perform('delete.def.key', () => keyboard.press('Delete'));
            await perform('restore.def.key', undo);
        } else if (unit === 12) {
            await toggle('receiver');
            await aside.getByText('もう一度試そう').waitFor();
            await clear();
            await perform('toggle.key', () => toggle('key'));
            await perform('add.key.key.def', () => submenu('key', '関数呼び出し一覧', 'この関数を選択に追加', 1));
            await advance(8);
            await perform('addAll.key.key.def.receiver', () => submenu('key', 'メッセージ送信一覧',
                'このスクリプトが送信するメッセージ受信スクリプトをすべて選択に追加'));
            await advance(9);
            await perform('start.key.def.receiver', async () => {
                await layout();
                await button('自動配置を開始').click();
            });
            await perform('pin.def', async () => {
                const b = await panel.locator('[data-live-script="def"]').boundingBox();
                await drag(b.x + 35, b.y + 26, b.x + 85, b.y + 63);
            });
            await advance(10);
            await perform('apply.key.def.receiver', () => button('再配置する').click());
            await perform('restore.key.def.receiver', undo);
        } else if (unit === 13) {
            // A real cut on the wrong block must not advance the conversation.
            await cut('call');
            await aside.getByText('もう一度試そう').waitFor();
            await undo();
            await stack(original);
            for (const [i, id] of ['position', 'key'].entries()) {
                if (i) await advance(9);
                await perform('cut.' + id, () => cut(id));
                await advance(i ? 10 : 8);
                await perform('restoreCut.' + id, undo);
                await stack(original);
            }
        } else if (unit === 14) {
            await perform('lock.key', () => submenu('key', 'スクリプト全体', '変更をロック'));
            await advance(8);
            await prompt();
            await click('call', 'right');
            await item('ブロックをコピー').click();
            await aside.getByText('もう一度試そう').waitFor();
            await perform('copyLocked.position', async () => {
                await click('position', 'right');
                assert.ok(await cutItem.isDisabled());
                await item('ブロックをコピー').click();
            });
            await stack(original);
            await advance(9);
            await perform('unlock.key', () => submenu('key', 'スクリプト全体', 'ロックを解除'));
            await advance(10);
            await perform('cut.position', () => cut('position'));
            await perform('restoreCut.position', undo);
            await stack(original);
        } else if (unit === 15) {
            const pair = async () => {
                await perform('toggle.key', () => toggle('key'));
                await perform('toggle.key.cloned', () => toggle('cloned'));
            };
            const pull = async name => {
                const b = await block(name);
                await drag(b.x + 13, b.y + 12, b.x + 76, b.y + 34);
            };
            const roots = () => page.evaluate(() => ['key', 'cloned'].map(id => {
                const {x, y} = window.vm.editingTarget.blocks.getBlock(id);
                return [x, y];
            }));
            const checkGroup = async () => {
                const after = await roots();
                assert.notDeepEqual(after[0], before[0]);
                for (let axis = 0; axis < 2; axis++) {
                    assert.ok(Math.abs(after[0][axis] - after[1][axis] - before[0][axis] + before[1][axis]) < 1);
                }
            };
            const before = await roots();
            await pair();
            await perform('detach.key.position.call.send.cloned', () => pull('position'));
            await stack(['key']);
            await stack(original.slice(1));
            assert.deepEqual(await roots(), before);
            await advance(8);
            await perform('rejoin.key.position.call.send.cloned', undo);
            await stack(original);
            await advance(9);
            await pair();
            await perform('moveFrom.position.key.cloned', () => modified(['Shift'], () => pull('position')));
            await stack(original);
            await checkGroup();
            await advance(10);
            await perform('restore.key.cloned', undo);
            assert.deepEqual(await roots(), before);
            await stack(original);
            // A plain drag on the selected hat also moves the whole group.
            await clear();
            await toggle('key');
            await toggle('cloned');
            const hat = await block('key');
            await drag(hat.x + 13, hat.y + hat.height / 2, hat.x + 76, hat.y + hat.height / 2 + 22);
            await page.waitForFunction(x => window.vm.editingTarget.blocks.getBlock('cloned').x !== x, before[1][0]);
            await checkGroup();
            await stack(original);
            await undo();
            await page.waitForFunction(x => window.vm.editingTarget.blocks.getBlock('cloned').x === x, before[1][0]);
            assert.deepEqual(await roots(), before);
        } else if (unit === 16) {
            await perform('lock.key', () => submenu('key', 'スクリプト全体', '変更をロック'));
            await advance(8);
            await perform('toggle.key', () => toggle('key'));
            await perform('toggle.key.cloned', () => toggle('cloned'));
            await advance(9);
            const lock = page.locator('[data-id="key"] > [data-tw-plus-locked-mark]').first();
            await perform('deleteUnlocked.key.cloned', async () => {
                assert.equal(await page.locator('.tw-plus-script-selected').count(), 2);
                await click('cloned', 'right');
                assert.equal(await item('選択した2本を削除').count(), 0);
                await item('選択した1本を削除').click();
            });
            await page.waitForFunction(() => !window.vm.editingTarget.blocks.getBlock('cloned'));
            await stack(original);
            await lock.waitFor();
            await advance(10);
            await perform('restoreUnlocked.key.cloned', undo);
            await page.waitForFunction(() => window.vm.editingTarget.blocks.getBlock('cloned')?.topLevel);
            await lock.waitFor();
            await stack(original);
        }
        assert.equal(index, prompts.length);
        await advance(11);
        if (unit >= 9) {
            const log = page.locator('.plus-tutorial-chat:not([hidden]) > [role="log"]');
            assert.equal(await log.evaluate(el => el.style.marginBottom), '');
        }
        await page.getByText('次の単元を開く', {exact: true}).waitFor();
        if (unit === 9) {
            await checkCutAndUndo('position');
            await checkCutAndUndo('key');
            await checkPaste();
        }
        if (unit === 16) {
            await toggle('key');
            await toggle('cloned');
            await keyboard.press('Backspace');
            await page.waitForFunction(() => !window.vm.editingTarget.blocks.getBlock('cloned'));
            await stack(original);
            await undo();
            await page.waitForFunction(() => window.vm.editingTarget.blocks.getBlock('cloned')?.topLevel);
        }
        console.log(id, index, 'completed');
    } catch (error) {
        console.error(id, index, prompts[index]?.action, await aside.allTextContents());
        // Name what the learner would see: the line reached, and a dialog that stopped the lesson.
        console.error('screen', await page.evaluate(() => ({
            line: document.body.innerText.match(/\(\d+\/11\)/)?.[0] ?? 'not started',
            dialogs: [...document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"]')]
                .filter(el => el.getClientRects().length).map(el => el.innerText.trim().slice(0, 200)).filter(Boolean)
        })).catch(() => null));
        throw error;
    } finally {await page.close();}
}

try {
    for (let unit = 1; unit <= 16; unit++) await exercise(unit);
    await exercise(1, 'close');
    await exercise(1, 'switch');
    for (const scale of [0.75, 0.76]) await exercise(2, '', scale);
} finally {await browser.close();}
