// SPDX-License-Identifier: MPL-2.0
// ブロックのフォームと、名前付き関数の場面。form は PLUS_EDITOR_ROOT のサンプル拡張 examples/extensions/block-editor.ts を作品に埋め込む。
import {run,context,open,ready,shot,shown,REPO,WORK,zipSync,unzipSync,strToU8,strFromU8} from './browser.mjs';import {prepare,sample} from './samples.mjs';import {embedded} from './diagnostic-project.mjs';import {film} from './film.mjs';import fs from 'node:fs/promises';import path from 'node:path';
const X={ja:{enable:'すべて有効にして実行',save:/^(保存|更新)$/,layout:'引数の表示',external:'右につなぐ',inline:'Scratch式（ブロックの中）',only:'このブロックだけ',table:'表',add:'行を追加',panels:'パネル',problems:'エラー・警告',inTab:'タブで表示'},en:{enable:'Enable all and run',save:/^(Save|Update)$/,layout:'Argument layout',external:'Connected on the right',inline:'Inside the block (Scratch style)',only:'This block only',table:'Table',add:'Add a row',panels:'Panels',problems:'Errors and warnings',inTab:'Show in a tab'}};
const CATALOG='https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json',ARRAYS='https://kubohiroya.github.io/turbowarp-named-functions/samples/map-filter-reduce.sb3';
/** 操作動画 demo-form の機能拡張。登場人物の設定を1つの JSON で受け取り、フォームで編集できる。 */
const F={ja:{sprite:'ボール',block:'登場人物の設定',name:'名前',mood:'気分',moods:['ふつう','うれしい','かなしい'],speed:'速さ（1〜10）',jump:'ジャンプできる',from:'プラ',to:'モコ',save:'すべて保存'},
 en:{sprite:'Ball',block:'set up character',name:'Name',mood:'Mood',moods:['normal','happy','sad'],speed:'Speed (1–10)',jump:'Can jump',from:'Pura',to:'Moko',save:'Save all'}};
const character=t=>`(function (Scratch) {
const icon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="14" r="7" fill="#fff"/><path fill="#fff" d="M7 33c0-14 26-14 26 0z"/></svg>');
Scratch.gui?.blockEditors?.register({apiVersion:1,extensionId:'characterdemo',editorId:'settings',opcodes:['characterdemo_setup'],argument:'SETTINGS',schema:${JSON.stringify({type:'object',properties:{name:{type:'string',title:t.name,minLength:1},mood:{type:'string',title:t.mood,enum:t.moods},speed:{type:'number',title:t.speed,minimum:1,maximum:10},jump:{type:'boolean',title:t.jump}},required:['name','mood','speed'],additionalProperties:false})},uiSchema:{'ui:order':['name','mood','speed','jump']}});
Scratch.extensions.register({getInfo:()=>({id:'characterdemo',name:${JSON.stringify(t.block)},color1:'#00876c',blockIconURI:icon,blocks:[{opcode:'setup',blockType:Scratch.BlockType.COMMAND,text:${JSON.stringify(t.block+' [SETTINGS]')},arguments:{SETTINGS:{type:Scratch.ArgumentType.STRING,defaultValue:'{}'}}}]}),setup(){}});
})(Scratch);`;
export const capture=async(wanted,langs)=>{await prepare();await run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);
 const dialog=p=>p.locator('dialog[open],[role=dialog]').filter({visible:true}).last();
 /** コード領域で n 番目のブロックの編集アイコンを押す。 */
 const edit=async(p,n=0)=>{const at=await p.evaluate(n=>{const r=[...document.querySelectorAll('.blocklyBlockCanvas image')].filter(e=>!e.closest('.blocklyFlyout')&&e.getBoundingClientRect().width)[n].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},n);await p.mouse.click(...at);await dialog(p).waitFor();await W(p,1500)};
 /** スクリプトの左上を、コード領域の左上から少し空けた位置に置く。 */
 // 縦に伸びたスクリプトが下のスクリプトに重なるときは、下のスクリプトを離す。
 const spread=async p=>{await p.evaluate(()=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace();let end=-Infinity;for(const t of ws.getTopBlocks().sort((a,b)=>a.getRelativeToSurfaceXY().y-b.getRelativeToSurfaceXY().y)){const y=t.getRelativeToSurfaceXY().y,h=t.getHeightWidth().height;const to=Math.max(y,end+32);if(to>y)t.moveBy(0,to-y);end=to+h}});await W(p)};
 const place=async p=>{await p.evaluate(()=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace(),m=ws.getMetrics(),r=ws.getBlocksBoundingBox();ws.scrollbar.set(r.x*ws.scale-m.contentLeft-30,r.y*ws.scale-m.contentTop-30)});await W(p)};
 /** カタログの Named Functions を読み込む。 */
 const functions=async p=>{const ext=(await (await fetch(CATALOG)).json()).extensions.find(e=>e.id==='kubohiroyanamedfunctions');console.log('named-functions',ext.version);await p.evaluate(u=>vm.extensionManager.loadExtensionURL(u),ext.extensionURL??ext.url);await W(p,2500)};
 /** 緑の旗を押し、変数の値を確かめる。 */
 const expect=async(p,names,values)=>{await p.evaluate(()=>vm.greenFlag());await W(p,1500);const got=await p.evaluate(names=>names.map(n=>String(vm.runtime.targets.flatMap(t=>Object.values(t.variables)).find(v=>v.name===n)?.value)),names);
  if(!values.every((v,i)=>v===got[i]))throw Error('結果が違う: '+got.join(' '))};
 return {
 async form(){const c=await context(b,l,{width:1440,height:1150}),root=process.env.PLUS_EDITOR_ROOT||path.join(REPO,'../turbowarp-plus-editor');
  const code=await fs.readFile(root+'/examples/extensions/block-editor.ts','utf8');
  const p=await open(c,l,embedded('blockeditordemo',code,{opcode:'blockeditordemo_scene',inputs:{PROPERTIES:[1,[10,'{"label":"Opening","duration":2}']]}},'scene'));
  await p.getByRole('button',{name:s.enable,exact:true}).click();await ready(p);await edit(p);
  const whole=async()=>{await p.mouse.move(100,1100);await W(p);const r=await dialog(p).boundingBox();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}};
  let clip=await whole();console.log('clip',l,'form-dialog',JSON.stringify(clip));await shot(p,l,'form-dialog',{clip});
  await dialog(p).locator('input:visible').first().fill('');clip=await whole();console.log('clip',l,'validation-dialog',JSON.stringify(clip));await shot(p,l,'validation-dialog',{clip});await c.close()},
// フォームで値を変え、範囲外の値のエラーを直して保存する操作動画。
 async 'demo-form'(){const t=F[l],c=await context(b,l,{width:1200,height:800},2),value=v=>[1,[10,JSON.stringify(v)]];
  const z=unzipSync(embedded('characterdemo',character(t),{opcode:'characterdemo_setup',inputs:{SETTINGS:value({name:t.from,mood:t.moods[0],speed:3,jump:false})}},'setup')),j=JSON.parse(strFromU8(z['project.json'])),blocks=j.targets[1].blocks;j.targets[1].name=t.sprite;
  Object.assign(blocks.setup,{parent:'flag',next:'show',topLevel:false});blocks.flag={opcode:'event_whenflagclicked',next:'setup',parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:40,y:40};blocks.show={opcode:'looks_show',next:null,parent:'setup',inputs:{},fields:{},shadow:false,topLevel:false};z['project.json']=strToU8(JSON.stringify(j));
  const p=await open(c,l,zipSync(z));await p.getByRole('button',{name:s.enable,exact:true}).click();await ready(p);await place(p);
  const area={x:120,y:48,width:720,height:480},f=await film(p,WORK+'/film-form-'+l,area);await f.hold(1.4);
  /** 写す範囲を、なめらかに to へ動かす。 */
  const look=async to=>{const from={...area};for(let i=1;i<=10;i++){const k=i/10,e=k*k*(3-2*k);for(const n of ['x','y','width','height'])area[n]=from[n]+(to[n]-from[n])*e;await f.hold(.05)}};
  const icon=await p.evaluate(()=>{const r=[...document.querySelectorAll('.blocklyBlockCanvas image')].filter(e=>!e.closest('.blocklyFlyout')&&e.getBoundingClientRect().width&&/M7(%20|\s)33/.test(decodeURIComponent(e.getAttribute('xlink:href')??e.getAttribute('href')??'')))[0].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
  await f.press(icon);const d=dialog(p);await d.waitFor();await W(p,1500);const wide={...area},box=await d.boundingBox(),w=Math.min(1200,Math.max(box.width+60,(box.height+90)*1.5));
  await look({x:Math.max(0,box.x+box.width/2-w/2),y:Math.max(0,Math.min(800-w/1.5,box.y-20)),width:w,height:w/1.5});await f.hold(1);
  const field=n=>d.getByLabel(n).first(),set=async(n,v)=>{await f.click(field(n));await field(n).press('ControlOrMeta+A');await f.type(v);await W(p,600)};
  await set(t.name,t.to);await f.hold(.5);const m=await field(t.mood).boundingBox();await f.go({x:m.x+60,y:m.y+m.height/2});await field(t.mood).selectOption({label:t.moods[1]});await W(p,400);await f.hold(.8);
  const save=d.getByRole('button',{name:t.save,exact:true});await set(t.speed,'20');if(await save.isEnabled())throw Error('範囲外の値で保存できる');console.log('error',l,(await d.innerText()).split('\n').filter(x=>/10/.test(x)).join(' | '));await f.hold(2.2);
  await set(t.speed,'8');if(!await save.isEnabled())throw Error('直しても保存できない');await f.hold(.6);await f.click(field(t.jump));await W(p,400);await f.hold(.8);
  await f.click(save);await d.waitFor({state:'hidden'});await W(p,1200);await look(wide);await f.go({x:560,y:330});
  const got=await p.evaluate(()=>Object.values(vm.editingTarget.blocks._blocks).map(x=>x.fields.TEXT?.value).find(x=>x?.includes('speed')));if(JSON.stringify(Object.entries(JSON.parse(got)).sort())!==JSON.stringify(Object.entries({name:t.to,mood:t.moods[1],speed:8,jump:true}).sort()))throw Error('保存した値が違う: '+got);
  await f.hold(2.6);await f.save(path.join(WORK,'out',l==='en'?'en':''),'demo-form',8);await c.close()},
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
  await spread(p);await place(p);await p.mouse.move(1000,900);await W(p);await shot(p,l,'array-functions',{clip:{x:116,y:48,width:720,height:680}});await c.close()},
// 関数を作らずに、囲んだブロックを項目ごとに繰り返す。実行した結果を確かめてから撮る。
 async 'for-each'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);await functions(p);const name=l==='ja'?'結果':'result';
  await p.evaluate(name=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyanamedfunctions_',id=ws.createVariable(name,'').getId(),text=v=>`<shadow type="text"><field name="TEXT">${v}</field></shadow>`,num=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`,item=`<block type="${ID}currentItem"></block>`;
   const set=(v,next='')=>`<block type="data_setvariableto" x="60" y="80"><field name="VARIABLE" id="${id}">${name}</field><value name="VALUE">${text('')}${v}</value>${next}</block>`,next=x=>`<next>${x}</next>`;
   const push=`<block type="${ID}arrayWithValue"><value name="LIST">${text('[1,2,3]')}<block type="data_variable"><field name="VARIABLE" id="${id}">${name}</field></block></value><field name="METHOD">push</field><value name="VALUE">${text(2)}<block type="operator_multiply"><value name="NUM1">${num('')}${item}</value><value name="NUM2">${num(2)}</value></block></value></block>`;
   const loop=`<block type="${ID}forEachItem"><value name="LIST">${text('[1,2,3,4,5]')}</value><statement name="SUBSTACK"><block type="control_if"><value name="CONDITION"><block type="operator_gt"><value name="OPERAND1">${text('')}${item}</value><value name="OPERAND2">${text(3)}</value></block></value><statement name="SUBSTACK">${set(push)}</statement></block></statement></block>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml"><block type="event_whenflagclicked" x="60" y="80">${next(set(text('[]'),next(loop)))}</block></xml>`,'text/xml').documentElement,ws)},name);
  await expect(p,[name],['[8,10]']);await place(p);await p.mouse.move(1000,900);await W(p);await shot(p,l,'for-each',{clip:{x:116,y:48,width:720,height:480}});await c.close()},
// 関数 ascending を値として変数に入れ、sort に渡す。実行した結果を確かめてから撮る。
 async 'function-value'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);await functions(p);const names=l==='ja'?['比べ方','並べた結果']:['compare','sorted'];
  const add=(kind,names)=>p.evaluate(([kind,names])=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyanamedfunctions_',info=vm.runtime._blockInfo.find(x=>x.id==='kubohiroyanamedfunctions').blocks,xml=(op,test=()=>true)=>info.filter(x=>x.info.opcode===op&&test(x.info)).at(-1).xml,put=t=>B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${t}</xml>`,'text/xml').documentElement,ws);
   if(kind==='hat')return void put(xml('defineFunctionWithArguments').replace('<block ','<block x="60" y="80" '));
   const text=v=>`<shadow type="text"><field name="TEXT">${v}</field></shadow>`,num='<shadow type="math_number"><field name="NUM"></field></shadow>',arg=n=>xml('namedArgument',i=>i.argumentName===n),ids=names.map(n=>ws.createVariable(n,'').getId());
   const set=(i,v,next='')=>`<block type="data_setvariableto"><field name="VARIABLE" id="${ids[i]}">${names[i]}</field><value name="VALUE">${text('')}${v}</value>${next}</block>`;
   put(`<block type="${ID}returnValue" x="60" y="200"><value name="VALUE">${text('')}<block type="operator_subtract"><value name="NUM1">${num}${arg('a')}</value><value name="NUM2">${num}${arg('b')}</value></block></value></block>`+
    `<block type="event_whenflagclicked" x="60" y="300"><next>${set(0,`<block type="${ID}functionReference"><field name="FUNCTION">ascending</field></block>`,`<next>${set(1,`<block type="${ID}arrayWithFunction"><value name="LIST">${text('[30,4,100]')}</value><field name="METHOD">toSorted</field><value name="FUNCTION"><shadow type="${ID}menu_functionValues"><field name="functionValues"></field></shadow><block type="data_variable"><field name="VARIABLE" id="${ids[0]}">${names[0]}</field></block></value></block>`)}</next>`)}</next></block>`);
   const top=ws.getTopBlocks(),hat=top.find(x=>x.type===ID+'defineFunctionWithArguments'),ret=top.find(x=>x.type===ID+'returnValue');hat.nextConnection.connect(ret.previousConnection)},[kind,names]);
  await add('hat');await W(p);await edit(p);await dialog(p).locator('textarea:visible').first().fill('ascending');await dialog(p).getByRole('button',{name:s.save}).click();await W(p,2500);await add('rest',names);await W(p,1500);
  await expect(p,names,['{"$function":"ascending"}','[4,30,100]']);await place(p);await p.mouse.move(1000,900);await W(p);await shot(p,l,'function-value',{clip:{x:116,y:48,width:720,height:420}});await c.close()},
// 自分自身を呼び出す関数（再帰）。1 から n までの数を足す。15 になることに加え、深い呼び出しと、終わらない関数が停止ボタンで止まることも確かめる。
 async 'recursion'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);await functions(p);const name=l==='ja'?'合計':'sum';
  const add=(kind,name)=>p.evaluate(([kind,name])=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyanamedfunctions_',info=vm.runtime._blockInfo.find(x=>x.id==='kubohiroyanamedfunctions').blocks,xml=(op,test=()=>true)=>info.filter(x=>x.info.opcode===op&&test(x.info)).at(-1).xml,put=t=>B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${t}</xml>`,'text/xml').documentElement,ws);
   if(kind==='hat')return void put(xml('defineFunctionWithArguments').replace('<block ','<block x="60" y="80" '));
   const text='<shadow type="text"><field name="TEXT"></field></shadow>',num=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`,n=xml('namedArgument',i=>i.argumentName==='n'),op=(type,one,two,a,b)=>`<block type="${type}"><value name="${one}">${a}</value><value name="${two}">${b}</value></block>`;
   const call=v=>xml('callFunctionWithInputs',i=>/total/.test(JSON.stringify(i.namedFunction??i.text))).replace(/<shadow type="math_number">.*?<\/shadow>/,x=>x.replace(/(<field name="NUM">)[^<]*/,`$1${v===null?'':v}`)+(v===null?op('operator_subtract','NUM1','NUM2',num('')+n,num(1)):''));
   const back=v=>`<block type="${ID}returnValue"><value name="VALUE">${text}${v}</value></block>`,id=ws.createVariable(name,'').getId();
   put(`<block type="control_if_else" x="60" y="200"><value name="CONDITION">${op('operator_equals','OPERAND1','OPERAND2',text+n,'<shadow type="text"><field name="TEXT">0</field></shadow>')}</value><statement name="SUBSTACK"><block type="${ID}returnValue"><value name="VALUE"><shadow type="text"><field name="TEXT">0</field></shadow></value></block></statement><statement name="SUBSTACK2">${back(op('operator_add','NUM1','NUM2',num('')+n,num('')+call(null)))}</statement></block>`+
    `<block type="event_whenflagclicked" x="60" y="460"><next><block type="data_setvariableto"><field name="VARIABLE" id="${id}">${name}</field><value name="VALUE">${text}${call(5)}</value></block></next></block>`);
   const top=ws.getTopBlocks(),hat=top.find(x=>x.type===ID+'defineFunctionWithArguments'),first=top.find(x=>x.type==='control_if_else');hat.nextConnection.connect(first.previousConnection)},[kind,name]);
  await add('hat');await W(p);await edit(p);const d=dialog(p);await d.locator('textarea:visible').first().fill('total');await d.getByText(s.table,{exact:true}).filter({visible:true}).first().click();await W(p);
  await d.locator('tr[data-schema-row] input[type=text]').first().fill('n');await d.locator('tr[data-schema-row]').last().getByRole('button').last().click();await W(p);
  await d.getByRole('button',{name:s.save}).click();await W(p,2500);await add('rest',name);await W(p,1500);
  await expect(p,[name],['15']);await spread(p);await place(p);await p.mouse.move(1000,900);await W(p);await shot(p,l,'recursion',{clip:{x:116,y:48,width:720,height:490}});
  const from=n=>p.evaluate(n=>{const top=(window.Blockly||window.ScratchBlocks).getMainWorkspace().getTopBlocks().find(b=>b.type==='event_whenflagclicked');top.getDescendants().find(b=>b.type==='math_number').setFieldValue(String(n),'NUM')},n);
  // Named Functions 0.24.2 以降は、128段より深い呼び出しも、1段ごとの更新を待たずに続けて計算する。
  const steps=n=>p.evaluate(async([n,name])=>{const v=vm.runtime.targets.flatMap(t=>Object.values(t.variables)).find(v=>v.name===name),step=vm.runtime._step;let count=0;v.value='';vm.runtime._step=function(){count++;return step.apply(this,arguments)};const start=performance.now();vm.greenFlag();for(let i=0;i<1500&&v.value==='';i++)await new Promise(r=>setTimeout(r,10));vm.runtime._step=step;if(Number(v.value)!==n*(n+1)/2)throw Error(n+' の結果が違う: '+v.value);return [count,Math.round(performance.now()-start)]},[n,name]);
  await from(127);const shallow=await steps(127);await from(1000);const deep=await steps(1000);if(shallow[0]>3||deep[1]>1000)throw Error('計算の速さが説明と違う: '+shallow+' '+deep);
  await from(-1);await p.evaluate(()=>vm.greenFlag());await W(p,1500);const running=()=>p.evaluate(()=>vm.runtime.threads.filter(t=>!t.updateMonitor).length);
  const frames=await p.evaluate(()=>new Promise(r=>{let n=0;const f=()=>{n++;requestAnimationFrame(f)};f();setTimeout(()=>r(n),1000)})),before=await running();
  const opened=c.waitForEvent('page');await p.locator('button:visible',{hasText:l==='ja'?'実行画面を開く':/Open Run View/i}).first().click();const view=await opened;await view.locator('[class*=stop-all_stop-all]').filter({visible:true}).first().click();await W(p,1500);const after=await running();console.log('recursion',l,'更新の回数・ミリ秒',shallow,deep,'frames',frames,'threads',before,after);
  if(!before||after)throw Error('終わらない関数を止められない');await c.close()},
// 計算用に変換できない関数の印。乱数のブロックに印が付き、計算を開始するブロックがないときと、乱数を外したときは付かないことも確かめる。
 async 'compute-mark'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);await functions(p);
  const ext=(await (await fetch(CATALOG)).json()).extensions.find(e=>e.id==='kubohiroyacompute');console.log('compute',ext.version);await p.evaluate(u=>vm.extensionManager.loadExtensionURL(u),ext.extensionURL??ext.url);await W(p,2500);
  const add=kind=>p.evaluate(kind=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyanamedfunctions_',info=id=>vm.runtime._blockInfo.find(x=>x.id===id).blocks,xml=(id,op,test=()=>true)=>info(id).filter(x=>x.info.opcode===op&&test(x.info)).at(-1).xml,put=t=>B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${t}</xml>`,'text/xml').documentElement,ws);
   if(kind==='hat')return void put(xml('kubohiroyanamedfunctions','defineFunctionWithArguments').replace('<block ','<block x="60" y="80" '));
   const num=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`;
   if(kind==='start'){put(xml('kubohiroyacompute','startCount').replace('<block ','<block x="60" y="330" '));const start=ws.getTopBlocks().find(x=>x.type==='kubohiroyacompute_startCount'),set=(name,v)=>{const t=start.getInputTargetBlock(name);t.inputList.flatMap(i=>i.fieldRow).find(f=>f.name).setValue(v)};set('FUNCTION','wobble');set('COUNT','1000');return}
   put(`<block type="${ID}returnValue" x="60" y="200"><value name="VALUE"><shadow type="text"><field name="TEXT"></field></shadow><block type="operator_add"><value name="NUM1">${num('')}${xml('kubohiroyanamedfunctions','namedArgument',i=>i.argumentName==='n')}</value><value name="NUM2">${num(3)}<block type="operator_random"><value name="FROM">${num(1)}</value><value name="TO">${num(10)}</value></block></value></block></value></block>`);
   const top=ws.getTopBlocks();top.find(x=>x.type===ID+'defineFunctionWithArguments').nextConnection.connect(top.find(x=>x.type===ID+'returnValue').previousConnection)},kind);
  const marks=()=>p.evaluate(()=>[...document.querySelectorAll('.blocklyBlockCanvas [data-tw-plus-conversion-note]')].filter(e=>e.getBoundingClientRect().width&&!e.closest('.blocklyFlyout')).map(e=>e.parentNode.getAttribute('data-id')+' '+e.getAttribute('aria-label')));
  await add('hat');await W(p);await edit(p);const d=dialog(p);await d.locator('textarea:visible').first().fill('wobble');await d.getByText(s.table,{exact:true}).filter({visible:true}).first().click();await W(p);
  await d.locator('tr[data-schema-row] input[type=text]').first().fill('n');await d.locator('tr[data-schema-row]').last().getByRole('button').last().click();await W(p);
  await d.getByRole('button',{name:s.save}).click();await W(p,2500);await add('body');await W(p,1500);const unused=await marks();
  await add('start');await W(p,1500);await place(p);await p.mouse.move(1000,900);await W(p);const used=await marks(),random=await p.evaluate(()=>(window.Blockly||window.ScratchBlocks).getMainWorkspace().getAllBlocks().find(x=>x.type==='operator_random').id);console.log('compute-mark',l,JSON.stringify({unused,used,random}));
  if(unused.length||used.length!==1||!used[0].startsWith(random+' '))throw Error('印の付き方が説明と違う');await shot(p,l,'compute-mark',{clip:{x:116,y:48,width:900,height:480}});
  // 引数と同じ名前の変数を、名前のない関数の中で変えるスクリプトも置き、「エラー・警告」で両方を一覧にする。行を押してブロックへ移る。
  await p.evaluate(()=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyanamedfunctions_',id=ws.createVariable('x','').getId(),text=v=>`<shadow type="text"><field name="TEXT">${v}</field></shadow>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml"><block type="event_whenflagclicked" x="60" y="-270"><next><block type="looks_say"><value name="MESSAGE">${text('')}<block type="${ID}arrayWithFunction"><value name="LIST">${text('[1,2,3]')}</value><field name="METHOD">map</field><value name="FUNCTION"><shadow type="${ID}menu_functionValues"><field name="functionValues"></field></shadow><block type="${ID}anonymousFunction"><value name="PARAMETERS">${text('x')}</value><statement name="SUBSTACK"><block type="data_changevariableby"><field name="VARIABLE" id="${id}">x</field><value name="VALUE"><shadow type="math_number"><field name="NUM">1</field></shadow></value><next><block type="${ID}returnValue"><value name="VALUE">${text('')}<block type="${ID}functionArgument"><value name="PATH">${text('x')}</value></block></value></block></next></block></statement></block></value></block></value></block></next></block></xml>`,'text/xml').documentElement,ws)});await W(p,1500);
  await shown(p,s.panels).first().click();await W(p);await shown(p,s.problems).last().hover();await W(p);await shown(p,s.inTab).last().click();await W(p,2000);
  const panel=p.locator('.tw-problems'),items=await panel.locator('.tw-problems__item').allInnerTexts();console.log('problems-panel',l,JSON.stringify(items));if(items.length!==2)throw Error('一覧の件数が違う');
  await panel.locator('.tw-problems__item').first().click();await W(p,1500);await p.mouse.move(700,980);await W(p);await shot(p,l,'problems-panel');
  await p.evaluate(()=>(window.Blockly||window.ScratchBlocks).getMainWorkspace().getAllBlocks().find(x=>x.type==='operator_random').dispose());await W(p,1500);if((await marks()).length)throw Error('直しても印が残る');if(await panel.locator('.tw-problems__item').count()!==1)throw Error('直しても一覧に残る');await c.close()},
// 名前のない関数を map の関数の欄に差し込む。実行した結果を確かめてから撮る。
 async 'anonymous-function'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);await functions(p);const name=l==='ja'?'結果':'result';
  await p.evaluate(name=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),ID='kubohiroyanamedfunctions_',id=ws.createVariable(name,'').getId(),text=v=>`<shadow type="text"><field name="TEXT">${v}</field></shadow>`,num=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`;
   const back=`<block type="${ID}returnValue"><value name="VALUE">${text('')}<block type="operator_multiply"><value name="NUM1">${num('')}<block type="${ID}functionArgument"><value name="PATH">${text('x')}</value></block></value><value name="NUM2">${num(2)}</value></block></value></block>`;
   const map=`<block type="${ID}arrayWithFunction"><value name="LIST">${text('[1,2,3]')}</value><field name="METHOD">map</field><value name="FUNCTION"><shadow type="${ID}menu_functionValues"><field name="functionValues"></field></shadow><block type="${ID}anonymousFunction"><value name="PARAMETERS">${text('x')}</value><statement name="SUBSTACK">${back}</statement></block></value></block>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml"><block type="event_whenflagclicked" x="60" y="80"><next><block type="data_setvariableto"><field name="VARIABLE" id="${id}">${name}</field><value name="VALUE">${text('')}${map}</value></block></next></block></xml>`,'text/xml').documentElement,ws)},name);
  await expect(p,[name],['[2,4,6]']);await place(p);await p.mouse.move(1000,900);await W(p);await shot(p,l,'anonymous-function',{clip:{x:116,y:48,width:720,height:360}});await c.close()},
// 同じブロックを2つ置き、下だけを「右につなぐ」にする。
 async 'argument-layout'(){const c=await context(b,l),p=await open(c,l,sample('media',l));await ready(p);
  await p.evaluate(()=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),n=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`,op=(t,x,y)=>`<block type="operator_${t}"><value name="NUM1">${x}</value><value name="NUM2">${y}</value></block>`;
   const one=y=>`<block type="motion_glidesecstoxy" x="60" y="${y}"><value name="SECS">${n(1)}</value><value name="X">${n(0)}${op('add',n(0)+'<block type="motion_xposition"></block>',n(50))}</value><value name="Y">${n(0)}${op('multiply',n(0)+'<block type="motion_yposition"></block>',n(2))}</value></block>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${one(80)}${one(300)}</xml>`,'text/xml').documentElement,ws)});
  await W(p);await place(p);const menu=async i=>{const at=await p.evaluate(i=>{const r=(window.Blockly||window.ScratchBlocks).getMainWorkspace().getTopBlocks(true)[i].getSvgRoot().getBoundingClientRect();return [r.x+14,r.y+12]},i);
   await p.mouse.click(...at,{button:'right'});await W(p);await p.getByText(s.layout,{exact:true}).filter({visible:true}).last().hover();await W(p)};
  const choose=async name=>{await p.getByText(name,{exact:true}).filter({visible:true}).last().hover();await W(p);await p.getByText(s.only,{exact:true}).filter({visible:true}).last().click();await W(p,1200)};
  await menu(1);await shot(p,l,'argument-layout-menu',{clip:{x:116,y:48,width:900,height:560}});await choose(s.external);await menu(0);await choose(s.inline);
  await p.mouse.move(1000,900);await W(p);await shot(p,l,'argument-layout',{clip:{x:116,y:48,width:720,height:420}});await c.close()},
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
export const scenes=['form','demo-form','named-function','array-functions','for-each','function-value','recursion','compute-mark','anonymous-function','argument-layout','schema-table'];
