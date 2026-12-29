// SPDX-License-Identifier: MPL-2.0
// ブロックのフォームと、名前付き関数の場面。form は PLUS_EDITOR_ROOT のサンプル拡張 examples/extensions/block-editor.ts を作品に埋め込む。
import {run,context,open,ready,shot,REPO,zipSync,unzipSync,strToU8,strFromU8} from './browser.mjs';import {prepare,sample} from './samples.mjs';import {embedded} from './diagnostic-project.mjs';import fs from 'node:fs/promises';import path from 'node:path';
const X={ja:{enable:'すべて有効にして実行',save:/^(保存|更新)$/,layout:'引数の表示',external:'右につなぐ',table:'表',add:'行を追加'},en:{enable:'Enable all and run',save:/^(Save|Update)$/,layout:'Argument layout',external:'Connected on the right',table:'Table',add:'Add a row'}};
const CATALOG='https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json',ARRAYS='https://kubohiroya.github.io/turbowarp-named-functions/samples/map-filter-reduce.sb3';
export const capture=async(wanted,langs)=>{await prepare();await run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);
 const dialog=p=>p.locator('dialog[open],[role=dialog]').filter({visible:true}).last();
 /** コード領域で n 番目のブロックの編集アイコンを押す。 */
 const edit=async(p,n=0)=>{const at=await p.evaluate(n=>{const r=[...document.querySelectorAll('.blocklyBlockCanvas image')].filter(e=>!e.closest('.blocklyFlyout')&&e.getBoundingClientRect().width)[n].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},n);await p.mouse.click(...at);await dialog(p).waitFor();await W(p,1500)};
 /** スクリプトの左上を、コード領域の左上から少し空けた位置に置く。 */
 const place=async p=>{await p.evaluate(()=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace(),m=ws.getMetrics(),r=ws.getBlocksBoundingBox();ws.scrollbar.set(r.x*ws.scale-m.contentLeft-30,r.y*ws.scale-m.contentTop-30)});await W(p)};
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
// Named Functions の公開デモ。NAMED_FUNCTIONS_SAMPLE で手元の SB3 を使える。定義の文言は作品に保存されているので、日本語の図では日本語に置き換える。
 async 'array-functions'(){const file=process.env.NAMED_FUNCTIONS_SAMPLE,bytes=file?await fs.readFile(file):Buffer.from(await (await fetch(ARRAYS)).arrayBuffer());
  const z=unzipSync(new Uint8Array(bytes)),j=JSON.parse(strFromU8(z['project.json']));
  if(l==='ja')for(const x of Object.values(j.targets[0].blocks)){const i=x.mutation?.blockInfo;if(i?.namedDefinition)i.text=i.text.replace('define','関数')+' を定義する'}
  z['project.json']=strToU8(JSON.stringify(j));const c=await context(b,l),p=await open(c,l,zipSync(z));await ready(p);
  await p.evaluate(()=>vm.greenFlag());await W(p,1500);const got=await p.evaluate(()=>Object.values(vm.runtime.getTargetForStage().variables).map(v=>String(v.value)).join(' '));if(got!=='[4,5] [8,10] 18')throw Error('結果が違う: '+got);
  await place(p);await p.mouse.move(1000,900);await W(p);await shot(p,l,'array-functions',{clip:{x:116,y:48,width:720,height:640}});await c.close()},
// 同じブロックを2つ置き、下だけを「右につなぐ」にする。
 async 'argument-layout'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);
  await p.evaluate(()=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),n=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`,op=(t,x,y)=>`<block type="operator_${t}"><value name="NUM1">${x}</value><value name="NUM2">${y}</value></block>`;
   const one=y=>`<block type="motion_glidesecstoxy" x="60" y="${y}"><value name="SECS">${n(1)}</value><value name="X">${n(0)}${op('add',n(0)+'<block type="motion_xposition"></block>',n(50))}</value><value name="Y">${n(0)}${op('multiply',n(0)+'<block type="motion_yposition"></block>',n(2))}</value></block>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${one(80)}${one(180)}</xml>`,'text/xml').documentElement,ws)});
  await W(p);await place(p);const at=await p.evaluate(()=>{const r=(window.Blockly||window.ScratchBlocks).getMainWorkspace().getTopBlocks(true)[1].getSvgRoot().getBoundingClientRect();return [r.x+14,r.y+12]});
  await p.mouse.click(...at,{button:'right'});await W(p);await p.getByText(s.layout,{exact:true}).filter({visible:true}).last().hover();await W(p);await shot(p,l,'argument-layout-menu',{clip:{x:116,y:48,width:900,height:560}});
  await p.getByText(s.external,{exact:true}).filter({visible:true}).last().click();await W(p,1200);await p.mouse.move(1000,900);await W(p);await shot(p,l,'argument-layout',{clip:{x:116,y:48,width:720,height:420}});await c.close()},
// 引数 a と b の関数「add」の定義を開き、「引数の Schema」を表で編集する。
 async 'schema-table'(){const c=await context(b,l,{width:1440,height:1150}),p=await open(c,l,sample('media',l));await ready(p);
  const ext=(await (await fetch(CATALOG)).json()).extensions.find(e=>e.id==='kubohiroyanamedfunctions');console.log('named-functions',ext.version);
  await p.evaluate(u=>vm.extensionManager.loadExtensionURL(u),ext.extensionURL??ext.url);await W(p,2500);
  await p.evaluate(()=>{const xml=vm.runtime._blockInfo.find(x=>x.id==='kubohiroyanamedfunctions').blocks.filter(x=>x.info.opcode==='defineFunctionWithArguments').at(-1).xml,B=window.Blockly||window.ScratchBlocks;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${xml.replace('<block ','<block x="60" y="80" ')}</xml>`,'text/xml').documentElement,B.getMainWorkspace())});await W(p);await edit(p);
  const d=dialog(p);await d.locator('textarea:visible').first().fill('add');await d.getByText(s.table,{exact:true}).filter({visible:true}).first().click();await W(p);
  await d.getByRole('button',{name:s.add,exact:true}).click();await d.locator('tr[data-schema-row] input[type=text]').last().fill('c');await d.locator('tr[data-schema-row] select').last().selectOption('string');await p.mouse.move(60,900);await W(p);
  const r=await d.boundingBox(),end=await d.getByRole('button',{name:s.add,exact:true}).boundingBox(),clip={x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(end.y+end.height+16-r.y)};console.log('clip',l,'schema-table',JSON.stringify(clip));await shot(p,l,'schema-table',{clip});await c.close()},
 }},2)};
export const scenes=['form','named-function','array-functions','argument-layout','schema-table'];
