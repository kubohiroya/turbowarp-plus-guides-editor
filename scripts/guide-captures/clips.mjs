// SPDX-License-Identifier: MPL-2.0
// ブロックの新しい機能の操作動画。ダッシュボードのトップページの紹介にも使う。Named Functions の公開デモを短く作り替えて開く。
import {run,context,open,ready,btn,WORK,zipSync,unzipSync,strToU8,strFromU8} from './browser.mjs';import {prepare,sample} from './samples.mjs';import {film} from './film.mjs';import path from 'node:path';import {limited,X as PANES,L as LISTS,K as KINDS} from './variables.mjs';
const X={ja:{layout:'引数の表示',external:'右につなぐ',inline:'Scratch式（ブロックの中）'},en:{layout:'Argument layout',external:'Connected on the right',inline:'Inside the block (Scratch style)'}};
const DEMO='https://kubohiroya.github.io/turbowarp-named-functions/samples/map-filter-reduce.sb3',ID='kubohiroyanamedfunctions_';
/** コード領域の左上から、3:2 で切り取る。 */
const area=width=>({x:155,y:135,width,height:width*2/3});
export const capture=async(wanted,langs)=>{await prepare();await run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms),out=path.join(WORK,'out',l==='en'?'en':'');
 const start=async sb3=>{const c=await context(b,l,{width:1200,height:800},2),p=await open(c,l,sb3);await ready(p);return {c,p}};
 /** デモの作品を edit(blocks, 種類で探す関数) で書き換える。日本語の動画では、作品に保存された定義の文言を日本語にする。 */
 const demo=async(edit,rename=x=>x)=>{const z=unzipSync(new Uint8Array(await (await fetch(DEMO)).arrayBuffer())),j=JSON.parse(rename(strFromU8(z['project.json']))),blocks=j.targets[0].blocks;
  if(l==='ja')for(const x of Object.values(blocks)){const i=x.mutation?.blockInfo;if(i?.namedDefinition)i.text=i.text.replace('define','関数')+' を定義する'}
  edit(blocks,op=>Object.entries(blocks).filter(([,x])=>x.opcode===op||x.opcode===ID+op));z['project.json']=strToU8(JSON.stringify(j));return zipSync(z)};
 const remove=(blocks,id)=>{for(const [k,x] of Object.entries(blocks))if(x.parent===id)remove(blocks,k);delete blocks[id]};
 /** 作品のブロックの左上を、コード領域の左上から少し空けた位置に置く。 */
 const place=async(p,gap=40,top=gap)=>{await p.evaluate(({gap,top})=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace(),m=ws.getMetrics(),r=ws.getBlocksBoundingBox();ws.scrollbar.set(r.x*ws.scale-m.contentLeft-gap,r.y*ws.scale-m.contentTop-top)},{gap,top});await W(p)};
 /** 種類（と n 番目）で探したブロックの、左端の近くの座標。 */
 const spot=(p,type,n=0,dx=8)=>p.evaluate(({type,n,dx})=>{const r=(window.Blockly||window.ScratchBlocks).getMainWorkspace().getAllBlocks().filter(x=>x.type===type&&!(x.isShadow()&&!/namedArgument$/.test(type))).sort((a,b)=>a.getRelativeToSurfaceXY().y-b.getRelativeToSurfaceXY().y||a.getRelativeToSurfaceXY().x-b.getRelativeToSurfaceXY().x)[n].svgPath_.getBoundingClientRect();return {x:r.x+dx,y:r.y+r.height/2}},{type,n,dx});
 return {
 async 'clip-layout'(){const {c,p}=await start(sample('media',l));
  await p.evaluate(()=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),n=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`,op=(t,x,y)=>`<block type="operator_${t}"><value name="NUM1">${x}</value><value name="NUM2">${y}</value></block>`,pick=(a,z)=>`<block type="operator_random"><value name="FROM">${n(a)}</value><value name="TO">${n(z)}</value></block>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml"><block type="event_whenflagclicked" x="60" y="80"><next><block type="motion_glidesecstoxy"><value name="SECS">${n(1)}</value><value name="X">${n(0)}${op('add',n(0)+'<block type="motion_xposition"></block>',n(0)+pick(-50,50))}</value><value name="Y">${n(0)}${op('multiply',n(0)+'<block type="motion_yposition"></block>',n(2))}</value></block></next></block></xml>`,'text/xml').documentElement,ws)});
  await W(p);await place(p);const f=await film(p,WORK+'/film-layout-'+l,area(660));await f.hold(1.4);
  const choose=async t=>{const at=await spot(p,'motion_glidesecstoxy');await f.press({x:at.x+4,y:at.y},'right');await W(p,500);await f.hold(.5);
   const item=async t=>{const r=await p.getByText(t,{exact:true}).filter({visible:true}).last().boundingBox();return {x:r.x+Math.min(r.width/2,60),y:r.y+r.height/2}};
   await f.go(await item(s.layout));await W(p,600);await f.hold(.8);const to=await item(t);await f.go({x:to.x,y:(await item(s.layout)).y});await f.press(to);await W(p,1000)};
  await choose(s.external);await f.hold(3);await choose(s.inline);await f.hold(2);await f.save(out,'demo-layout',8);await c.close()},
 async 'clip-function'(){
  const {c,p}=await start(await demo((blocks,find)=>{for(const [id,x] of [...find('event_whenflagclicked'),...find('defineFunctionWithArguments')])if(!x.mutation?.blockInfo?.text.includes('add'))remove(blocks,id);
   for(const [id] of find('namedArgument'))if(!blocks[blocks[id].parent]?.mutation&&blocks[blocks[id].parent]?.opcode==='operator_add'){const up=blocks[blocks[id].parent];for(const k of Object.keys(up.inputs))if(up.inputs[k].includes(id))up.inputs[k]=[1,[4,'']];delete blocks[id]}
   for(const [,x] of find('defineFunctionWithArguments'))x.x=x.y=80},x=>x.replace(/\btotal\b/g,'a').replace(/\bitem\b/g,'b')));
  // 呼び出しのブロックは、読み込んだ定義からパレットに作られたものを置く。
  await p.evaluate(()=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),info=vm.runtime._blockInfo.find(x=>x.id==='kubohiroyanamedfunctions').blocks,xml=info.filter(x=>x.info.opcode==='callFunctionWithInputs'&&(x.info.namedFunction?.name==='add'||/add/.test(x.info.text))).at(-1).xml;let v=0;const r=ws.getBlocksBoundingBox();
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml">${xml.replace('<block ',`<block x="${r.x}" y="${r.y+(r.height??r.bottom-r.top)+50}" `).replace(/<field name="NUM">[^<]*<\/field>/g,()=>`<field name="NUM">${[3,5][v++]}</field>`)}</xml>`,'text/xml').documentElement,ws)});
  await W(p);await place(p,54);const f=await film(p,WORK+'/film-function-'+l,area(480));await f.hold(1.4);
  for(const n of [0,1]){const from=await spot(p,ID+'namedArgument',n,12),to=await p.evaluate(n=>{const x=(window.Blockly||window.ScratchBlocks).getMainWorkspace().getAllBlocks().find(x=>x.type==='operator_add');const r=x.getInputTargetBlock(['NUM1','NUM2'][n]).getSvgRoot().getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}},n);await f.drag(from,to);await W(p,700);await f.hold(.8)}
  await f.press(await spot(p,ID+'callFunctionWithInputs',0,10));await W(p,900);await f.hold(3);await f.save(out,'demo-function',1);await c.close()},
 async 'clip-map'(){
  const {c,p}=await start(await demo((blocks,find)=>{const [[flag]]=find('event_whenflagclicked');const at=blocks[flag];
   for(const [n,[op,list]] of [['filterList','[1,2,3,4,5]'],['mapList','[4,5]'],['reduceList','[8,10]']].entries()){const [[,x]]=find(op);const set=x.parent;x.parent=null;x.topLevel=true;x.x=at.x;x.y=at.y+n*110;x.inputs.LIST=[1,[10,list]];delete blocks[set]}
   delete blocks[flag];for(const [n,[,x]] of find('defineFunctionWithArguments').entries()){x.x=at.x+[0,310,600][n];x.y=at.y+370}}));
  await place(p);const f=await film(p,WORK+'/film-map-'+l,area(720));await f.hold(1.4);
  for(const op of ['filterList','mapList','reduceList']){await f.press(await spot(p,ID+op,0,10));await W(p,900);await f.hold(2.2)}
  await f.hold(.8);await f.save(out,'demo-map',1);await c.close()},
// 表のセルを直し、合わない値をメニューから選び直す。
 async 'clip-table'(){const t=LISTS[l],k=KINDS[l],n=PANES[l],{c,p}=await start(await limited(l));
  await p.waitForFunction(()=>vm.runtime.ext_kubohiroyanamedvalues?.getListDeclaration(vm.runtime.getTargetForStage().id,'enemies')?.schema,null,{timeout:30000});
  await p.locator('button:visible',{hasText:n.stage}).last().click();await W(p);await p.getByRole('tab',{name:n.props,exact:true}).filter({visible:true}).first().click();await W(p,1500);
  await p.locator(`input[aria-label="${n.inList(t.list)}"]:visible`).first().click();await W(p,1500);await btn(p,t.edit(t.list)).click();await W(p,1800);
  const table=p.locator('.tw-variable-table').filter({visible:true}).first(),cell=(r,x)=>table.locator(`[data-cell="${r}:${x}"]`),menu=table.locator('select.choice'),r=await table.boundingBox(),width=Math.min(r.width,540);
  const item=i=>p.evaluate(i=>JSON.parse(vm.runtime.getTargetForStage().variables.enemies.value[i]),i),marks=()=>table.locator('[aria-invalid=true]').count();if(await marks()!==1)throw Error('印の数が違う');
  const f=await film(p,WORK+'/film-table-'+l,{x:r.x,y:r.y,width,height:width*2/3});await f.go({x:r.x+width*.8,y:r.y+width*.55});await f.hold(1.4);
  await f.click(cell(0,2));await W(p,400);await f.hold(.6);await p.keyboard.press('ControlOrMeta+a');await f.type('25');await p.keyboard.press('Enter');await W(p,600);await f.hold(1.2);if((await item(0))[t.keys[1]]!==25)throw Error('数が入らない');
  await f.click(cell(2,1));await W(p,400);await f.hold(.8);
  // メニューは OS が描くので、ヘッドレスの撮影には写らない。実際の選択肢を、同じ位置に描く。
  const show=picked=>menu.evaluate((e,picked)=>{document.getElementById('film-menu')?.remove();const b=e.getBoundingClientRect(),m=document.createElement('div');m.id='film-menu';m.style.cssText=`position:fixed;z-index:2147483646;left:${b.x}px;top:${b.y}px;min-width:${b.width}px;box-sizing:border-box;padding:5px;border:1px solid #b8bec9;border-radius:8px;background:#fff;box-shadow:0 6px 18px #0004;font:13px/22px system-ui,sans-serif;color:#1b2433`;
   for(const [i,o] of [...e.options].entries()){const x=document.createElement('div');x.textContent=o.text;x.style.cssText='padding:0 10px;border-radius:5px;white-space:nowrap'+(i===picked?';background:#2f6fe4;color:#fff':'');m.append(x)}document.body.append(m);const v=m.children[Math.max(picked,0)].getBoundingClientRect();return {x:v.x+50,y:v.y+v.height/2}},picked);
  const last=k.values.length;await show(0);await f.hold(1.2);for(let i=1;i<=last;i++){await f.go(await show(i));await f.hold(.25)}await f.hold(.4);
  await p.evaluate(()=>document.getElementById('film-menu').remove());await menu.selectOption({label:k.values[last-1]});await W(p,300);await f.hold(.7);await p.keyboard.press('Enter');await W(p,600);
  if((await item(2))[k.key]!==k.values[last-1]||await marks())throw Error('選んだ値が入らない');await f.go({x:r.x+width*.8,y:r.y+width*.55});await f.hold(2.6);await f.save(out,'demo-table',1);await c.close()},
// 名前のない関数を map の関数の欄に差し込み、押して結果を見る。
 async 'clip-lambda'(){const {c,p}=await start(sample('media',l)),e=(await (await fetch('https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json')).json()).extensions.find(e=>e.id===ID.slice(0,-1));console.log(e.name,e.version);
  await p.evaluate(u=>vm.extensionManager.loadExtensionURL(u),e.extensionURL??e.url);await W(p,2500);
  await p.evaluate(ID=>{const B=window.Blockly||window.ScratchBlocks,ws=B.getMainWorkspace(),text=v=>`<shadow type="text"><field name="TEXT">${v}</field></shadow>`,num=v=>`<shadow type="math_number"><field name="NUM">${v}</field></shadow>`;
   const back=`<block type="${ID}returnValue"><value name="VALUE">${text('')}<block type="operator_multiply"><value name="NUM1">${num('')}<block type="${ID}functionArgument"><value name="PATH">${text('x')}</value></block></value><value name="NUM2">${num(2)}</value></block></value></block>`;
   B.Xml.domToWorkspace(new DOMParser().parseFromString(`<xml xmlns="http://www.w3.org/1999/xhtml"><block type="${ID}arrayWithFunction" x="60" y="80"><value name="LIST">${text('[1,2,3]')}</value><field name="METHOD">map</field><value name="FUNCTION"><shadow type="${ID}menu_functionValues"><field name="functionValues"></field></shadow></value></block><block type="${ID}anonymousFunction" x="100" y="210"><value name="PARAMETERS">${text('x')}</value><statement name="SUBSTACK">${back}</statement></block></xml>`,'text/xml').documentElement,ws)},ID);
  await W(p);await place(p,50,120);const f=await film(p,WORK+'/film-lambda-'+l,area(660));await f.hold(1.8);
  // 差し込み口と、つかむブロックの接続点を合わせる。
  const [from,to]=await p.evaluate(ID=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace(),all=ws.getAllBlocks(),map=all.find(x=>x.type===ID+'arrayWithFunction'),fn=all.find(x=>x.type===ID+'anonymousFunction'),a=fn.svgPath_.getBoundingClientRect(),o=fn.outputConnection,s=map.getInput('FUNCTION').connection,g={x:a.x+14,y:a.y+14};return [g,{x:g.x+(s.x_-o.x_)*ws.scale+6,y:g.y+(s.y_-o.y_)*ws.scale+4}]},ID);
  await f.drag(from,to);await W(p,900);if(!await p.evaluate(ID=>(window.Blockly||window.ScratchBlocks).getMainWorkspace().getAllBlocks().find(x=>x.type===ID+'anonymousFunction').getParent(),ID).then(Boolean))throw Error('差し込めていない');
  await f.hold(1.6);await f.press(await spot(p,ID+'arrayWithFunction',0,12));await W(p,1000);const bubble=await p.locator('.valueReportBox').innerText();if(bubble!=='[2,4,6]')throw Error('結果が違う: '+bubble);
  await f.hold(3.4);await f.save(out,'demo-lambda',1);await c.close()},
 }},2)};
export const scenes=['clip-layout','clip-function','clip-map','clip-table','clip-lambda'];
