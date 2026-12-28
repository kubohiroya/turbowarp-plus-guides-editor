// SPDX-License-Identifier: MPL-2.0
// ブロックのフォームと、名前付き関数の場面。form は PLUS_EDITOR_ROOT のサンプル拡張 examples/extensions/block-editor.ts を作品に埋め込む。
import {run,context,open,ready,shot,REPO} from './browser.mjs';import {prepare,sample} from './samples.mjs';import {embedded} from './diagnostic-project.mjs';import fs from 'node:fs/promises';import path from 'node:path';
const X={ja:{enable:'すべて有効にして実行',save:/^(保存|更新)$/},en:{enable:'Enable all and run',save:/^(Save|Update)$/}};
const CATALOG='https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json';
export const capture=async(wanted,langs)=>{await prepare();await run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);
 const dialog=p=>p.locator('dialog[open],[role=dialog]').filter({visible:true}).last();
 /** コード領域で n 番目のブロックの編集アイコンを押す。 */
 const edit=async(p,n=0)=>{const at=await p.evaluate(n=>{const r=[...document.querySelectorAll('.blocklyBlockCanvas image')].filter(e=>!e.closest('.blocklyFlyout')&&e.getBoundingClientRect().width)[n].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},n);await p.mouse.click(...at);await dialog(p).waitFor();await W(p,1500)};
 return {
 async form(){const c=await context(b,l,{width:1440,height:1150}),root=process.env.PLUS_EDITOR_ROOT||path.join(REPO,'../turbowarp-plus-editor');
  const code=await fs.readFile(root+'/examples/extensions/block-editor.ts','utf8');
  const p=await open(c,l,embedded('blockeditordemo',code,{opcode:'blockeditordemo_scene',inputs:{PROPERTIES:[1,[10,'{"label":"Opening","duration":2}']]}},'scene'));
  await p.getByRole('button',{name:s.enable,exact:true}).click();await ready(p);await edit(p);
  const whole=async()=>{await p.mouse.move(100,1100);await W(p);const r=await dialog(p).boundingBox();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}};
  let clip=await whole();console.log('clip',l,'form-dialog',JSON.stringify(clip));await shot(p,l,'form-dialog',{clip});
  await dialog(p).locator('input:visible').first().fill('');clip=await whole();console.log('clip',l,'validation-dialog',JSON.stringify(clip));await shot(p,l,'validation-dialog',{clip});await c.close()},
 async 'named-function'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);
  const ext=(await (await fetch(CATALOG)).json()).extensions.find(e=>e.id==='kubohiroyanamedfunctions');console.log('named-functions',ext.version);
  await p.evaluate(u=>vm.extensionManager.loadExtensionURL(u),ext.extensionURL??ext.url);await W(p,2500);
  const put=kind=>p.evaluate(kind=>{const ID='kubohiroyanamedfunctions_',info=vm.runtime._blockInfo.find(x=>x.id==='kubohiroyanamedfunctions').blocks,xml=(op,text)=>info.filter(x=>x.info.opcode===op&&(!text||text(x.info))).at(-1).xml;
   const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),dom=t=>new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${t}</xml>`,'text/xml').documentElement;
   const at=(t,x,y)=>t.replace('<block ',`<block x="${x}" y="${y}" `);
   if(kind==='hat'){B.Xml.domToWorkspace(dom(at(xml('defineFunctionWithArguments'),60,80)),ws);return}
   const arg=n=>xml('namedArgument',i=>i.argumentName===n),call=xml('callFunctionWithInputs',i=>i.namedFunction?.name==='add'||/add/.test(i.text));let v=0;
   const filled=call.replace(/<field name="NUM">[^<]*<\/field>/g,()=>`<field name="NUM">${[3,5][v++]}</field>`);
   B.Xml.domToWorkspace(dom(`<block type="${ID}returnValue" x="60" y="200"><value name="VALUE"><shadow type="text"><field name="TEXT"></field></shadow><block type="operator_add"><value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow>${arg('a')}</value><value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow>${arg('b')}</value></block></value></block>`+
    `<block type="event_whenflagclicked" x="60" y="300"><next><block type="looks_say"><value name="MESSAGE"><shadow type="text"><field name="TEXT"></field></shadow>${filled}</value></block></next></block>`),ws);
   const top=ws.getTopBlocks(),hat=top.find(x=>x.type===ID+'defineFunctionWithArguments'),ret=top.find(x=>x.type===ID+'returnValue');hat.nextConnection.connect(ret.previousConnection)},kind);
  await put('hat');await W(p);await edit(p);await dialog(p).locator('textarea:visible').first().fill('add');await dialog(p).getByRole('button',{name:s.save}).click();await W(p,2500);
  await put('rest');await W(p,1500);await p.mouse.move(1000,900);await W(p);await shot(p,l,'named-function',{clip:{x:116,y:48,width:720,height:420}});await c.close()},
 }},2)};
export const scenes=['form','named-function'];
