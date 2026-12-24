// SPDX-License-Identifier: MPL-2.0
// Regression test against checked-in Intro artifacts and the published Editor.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const base = new URL(process.env.E2E_EDITOR_URL || 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html');
const root = new URL('../', import.meta.url);
const local = new URL('__figure_qa__/', base);
const browser = await chromium.launch({headless:true,
    ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),
    ...(process.env.E2E_PROXY ? {proxy:{server:process.env.E2E_PROXY}} : {}),
    args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});

try {
    for (const [chapter, expected] of [['chapter_03', 'メニューと検索欄スプライト一覧編集パネル'], ['chapter_19', '関数の関係図呼び出し元と定義']]) {
      const filename = chapter+'-4.0.sb3';
      const artifact = await readFile(new URL('docs/work/'+filename, root));
      for (const mode of ['native', 'chat']) {
        const context = await browser.newContext({viewport:{width:1440,height:900},locale:'ja-JP',
            ignoreHTTPSErrors:process.env.E2E_IGNORE_CERT === '1'});
        try {
            const page = await context.newPage();
            await page.route(local.href + '**', async route => {
                const file = new URL(route.request().url()).pathname.split('/__figure_qa__/')[1];
                assert.equal(file,filename);
                return route.fulfill({body:artifact,contentType:'application/octet-stream'});
            });
            const url = new URL(base);
            url.search = new URLSearchParams({lang:'ja',autoplay:'1',screen:'editor',
                project_url:new URL(filename,local).href});
            await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000});
            const allow = page.getByRole('button',{name:/すべて有効にして実行|Enable all and run/});
            await Promise.race([
                allow.waitFor({state:'visible',timeout:60000}).then(()=>{throw new Error('Official course asked for extension authorization');}),
                page.locator('.plus-tutorial-chat:not([hidden])').waitFor({timeout:60000}),
            ]);
            await page.waitForFunction(()=>window.vm?.runtime?.kamishibaiChatPresentation?.getSnapshot(),{}, {timeout:60000});
            assert.equal(await allow.isVisible(), false, 'Official course must start without extension authorization');
            const chat = page.locator('.plus-tutorial-chat:not([hidden])');
            const controls = page.locator('.plus-tutorial-toolbar:visible, .plus-tutorial-chat:visible > header');
            if (mode === 'native') {
                await controls.getByRole('button',{name:'ステージ',exact:true}).click();
                await page.evaluate(()=>document.activeElement.blur());
            }
            for (let i=0;i<3;i++) {
                const before=await page.evaluate(()=>window.vm.runtime.kamishibaiChatPresentation.getSnapshot().path);
                await page.keyboard.press('ArrowRight');
                await page.waitForFunction(before=>{const current=window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path;return Boolean(current && current!==before)},before);
            }
            const current=()=>page.evaluate(()=>window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path);
            const before=await current();
            assert.match(before,/feature/);
            const thumb = mode==='native' ? page.locator('[data-bubble-surface][visibility="visible"] [data-bubble-layer="figure"][visibility="visible"]')
                : chat.locator('.plus-tutorial-figure');
            await thumb.waitFor({timeout:20000});
            const spans = mode==='native' ? page.locator('[data-bubble-surface][visibility="visible"] tspan[fill="#1d4ed8"][font-weight="bold"]')
                : chat.locator('strong.plus-tutorial-inline');
            assert.equal((await spans.allTextContents()).join(''),expected);
            const modal=page.locator('dialog[data-dsl4-figure-viewer][open]');
            await thumb.click();await modal.waitFor();
            await page.waitForFunction(()=>document.querySelector('dialog[data-dsl4-figure-viewer] img')?.naturalWidth>0);
            const position = await modal.boundingBox();
            const {width, height} = page.viewportSize();
            assert.ok(position && Math.abs(position.x + position.width / 2 - width / 2) <= 3 &&
                Math.abs(position.y + position.height / 2 - height / 2) <= 3, 'Figure dialog is centered');
            await page.keyboard.press('ArrowRight');
            await page.keyboard.press('Escape');
            await modal.waitFor({state:'hidden'});
            assert.equal(await current(),before);
            assert.ok(await thumb.evaluate(el=>el === document.activeElement || el.contains(document.activeElement)), 'Escape restores thumbnail focus');
            await thumb.click();await modal.waitFor();
            await page.mouse.click(5,5);
            await modal.waitFor({state:'hidden'});
            assert.equal(await current(),before);
            assert.ok(await thumb.evaluate(el=>el === document.activeElement || el.contains(document.activeElement)), 'Backdrop close restores thumbnail focus');
            console.log(chapter+' '+mode+' figure controls: PASS');
            if (mode==='chat') {
                // Also exercise the previously failing history navigation after a view switch.
                await controls.getByRole('button', {name:'ステージ',exact:true}).click();
                const stageFigure = page.locator('[data-bubble-surface][visibility="visible"] [data-bubble-layer="figure"][visibility="visible"]');
                await stageFigure.waitFor({timeout:20000});
                await controls.getByRole('button', {name:'会話に戻る',exact:true}).click();
                await thumb.waitFor({timeout:20000});
                await page.evaluate(()=>document.activeElement.blur());
                const report = () => page.evaluate(() => {
                    const r=window.vm.runtime, target=r.getTargetForStage();
                    const call=n=>r.getOpcodeFunction('kubohiroyakamishibai4_kubohiroyakamishibairuntime4__'+n)?.({}, {target});
                    return {path:call('currentActionPathReporter'),status:call('storyStatusReporter'),speech:r.kamishibaiChatPresentation.getSnapshot()?.path};
                });
                console.log(chapter+' before rewind',await report());
                await page.keyboard.press('ArrowLeft');
                // A history selection can pause on a non-speech action. Check the
                // runtime's execution reporter, not only the last speech observation.
                try {
                    await page.waitForFunction(p=>{const r=window.vm.runtime;const c=r.getOpcodeFunction('kubohiroyakamishibai4_kubohiroyakamishibairuntime4__currentActionPathReporter')?.({}, {target:r.getTargetForStage()});return Boolean(c && c!==p)},before,{timeout:3000});
                } catch (e) {
                    console.log(chapter+' after first rewind',await report());
                    // The first history action may pause/restart the current action.
                    await page.keyboard.press('ArrowLeft');
                    await page.waitForFunction(p=>{const r=window.vm.runtime;const c=r.getOpcodeFunction('kubohiroyakamishibai4_kubohiroyakamishibairuntime4__currentActionPathReporter')?.({}, {target:r.getTargetForStage()});return Boolean(c && c!==p)},before,{timeout:10000});
                }
                console.log(chapter+' after rewind',await report());
                await page.keyboard.press('ArrowRight');
                await page.waitForFunction(p=>window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path===p,before,{timeout:15000});
                await thumb.waitFor({timeout:20000});
            }
            await page.evaluate(()=>document.activeElement.blur());
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(before=>{const current=window.vm.runtime.kamishibaiChatPresentation.getSnapshot()?.path;return Boolean(current && current!==before)},before);
            if (mode==='chat') assert.equal(await thumb.count(),1);
            console.log(chapter+' '+mode+': PASS');
        } finally {await context.close();}
      }
    }
} finally {await browser.close();}
