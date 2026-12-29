// SPDX-License-Identifier: MPL-2.0
// ブロックの新しい機能の操作動画。ダッシュボードのトップページの紹介にも使う。Named Functions の公開デモを短く作り替えて開く。
import {run,context,open,ready,WORK,zipSync,unzipSync,strToU8,strFromU8} from './browser.mjs';import {prepare,sample} from './samples.mjs';import {film} from './film.mjs';import path from 'node:path';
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
 const place=async(p,gap=40)=>{await p.evaluate(gap=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace(),m=ws.getMetrics(),r=ws.getBlocksBoundingBox();ws.scrollbar.set(r.x*ws.scale-m.contentLeft-gap,r.y*ws.scale-m.contentTop-gap)},gap);await W(p)};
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
 }},2)};
export const scenes=['clip-layout','clip-function','clip-map'];
