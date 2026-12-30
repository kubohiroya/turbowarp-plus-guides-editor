// SPDX-License-Identifier: MPL-2.0
// 「パネル」メニューの「サーバー用プログラム」。画面の文言どおりに動くことも確かめる。
import {run,context,open,ready,shot,shown,unzipSync} from './browser.mjs';import fs from 'node:fs/promises';
const CATALOG='https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json',X={ja:{panels:'パネル',server:'サーバー用プログラム',tab:'タブで表示',convert:'変換する',show:'ブロックを表示',zip:'ZIP で保存',bad:/変換できないところが \d+ 件/,ok:'変換できました。',stale:/作品が変わりました/,hello:'こんにちは！'},
en:{panels:'Panels',server:'Server program',tab:'Show in a tab',convert:'Convert',show:'Show the block',zip:'Save as ZIP',bad:/\d+ problems? prevents? the conversion/,ok:'The project was converted.',stale:/has changed since then/,hello:'Hello!'}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);return {
 async 'server-program'(){const c=await context(b,l,{width:1440,height:900}),p=await open(c,l);await ready(p);
  const ext=(await (await fetch(CATALOG)).json()).extensions.find(e=>e.id==='kubohiroyaturbowarphttpserver');console.log('http-server',ext.version);await p.evaluate(u=>vm.extensionManager.loadExtensionURL(u),ext.extensionURL??ext.url);await W(p,2500);
  await p.evaluate(hello=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyaturbowarphttpserver_',t=v=>`<shadow type="text"><field name="TEXT">${v}</field></shadow>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml"><block type="${ID}whenHttpRouteRequested" x="40" y="60"><field name="METHOD">GET</field><value name="PATH">${t('/hello')}</value><next><block type="looks_say"><value name="MESSAGE">${t(hello)}</value><next><block type="${ID}respondWithText"><value name="BODY">${t(hello)}</value></block></next></block></next></block></xml>`,'text/xml').documentElement,ws)},s.hello);await W(p);
  await shown(p,s.panels).first().click();await W(p);await shown(p,s.server).last().hover();await W(p);await shown(p,s.tab).last().click();await W(p,2000);
  const panel=p.locator('.tw-server-compiler'),convert=async()=>{await panel.getByRole('button',{name:s.convert,exact:true}).click();await W(p,3000)},expect=async text=>{if(!await panel.getByText(text).first().isVisible())throw Error('文言がない: '+text)};
  await panel.locator('input').fill('hello-app');await convert();await expect(s.bad);await panel.getByText(s.bad).scrollIntoViewIfNeeded();
  await panel.getByRole('button',{name:s.show,exact:true}).click();await W(p,1500);await p.mouse.move(700,890);await W(p);await shot(p,l,'server-program-problem');
  await p.evaluate(()=>(window.Blockly||window.ScratchBlocks).getMainWorkspace().getAllBlocks().find(x=>x.type==='looks_say').dispose(true));await W(p);await expect(s.stale);
  await convert();await expect(s.ok);await p.mouse.move(700,890);await W(p);await shot(p,l,'server-program');
  const [file]=await Promise.all([p.waitForEvent('download'),panel.getByRole('button',{name:s.zip,exact:true}).click()]);const files=Object.keys(unzipSync(await fs.readFile(await file.path())));if(file.suggestedFilename()!=='hello-app.zip'||!files.includes('hello-app/wrangler.jsonc'))throw Error('ZIP が違う: '+files);await c.close()},
}},2);
export const scenes=['server-program'];
