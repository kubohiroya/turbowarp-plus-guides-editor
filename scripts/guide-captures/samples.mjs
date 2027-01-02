// SPDX-License-Identifier: MPL-2.0
// 説明用の作例（ネコとボール）。公開版の初期作品を土台にする。
import {CACHE,context,launch,open,ready,unzipSync,zipSync,strToU8,strFromU8,md5} from './browser.mjs';import fs from 'node:fs/promises';
async function initial(){const file=CACHE+'/initial.sb3';try{return await fs.readFile(file)}catch{}
 const b=await launch();try{const p=await open(await context(b,'ja'),'ja');await ready(p);const bytes=Buffer.from(await p.evaluate(async()=>[...new Uint8Array(await vm.saveProjectSb3('arraybuffer'))]));await fs.mkdir(CACHE,{recursive:true});await fs.writeFile(file,bytes);return bytes}finally{await b.close()}}
let base;
/** sample() の前に一度呼ぶ。 */
export async function prepare(){base??=unzipSync(await initial())}
export const BALL='<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="30" fill="#855cd6"/></svg>';
export const T={ja:{title:'プロジェクト',cat:'ネコ',ball:'ボール',speed:'速さ',start:'開始',over:'ゲームオーバー',jump:'ジャンプする',say:'スタート！',pop:'ポーン',prep:'準備する',costume:'コスチューム1',space:'スペース'},
 en:{title:'Project',cat:'Cat',ball:'Ball',speed:'speed',start:'start',over:'game over',jump:'jump',say:'Go!',pop:'Pop',prep:'prepare scene',costume:'costume1'}};
let n=0;
/** stack([x,y], blocks...) — block: [opcode, inputs, fields, extra] */
export function stack(out,x,y,list){let prev=null;list.forEach(([opcode,inputs={},fields={},extra={}],i)=>{const id='b'+(++n);out[id]={opcode,next:null,parent:prev,inputs:{},fields,shadow:false,topLevel:i===0,...(i===0?{x,y}:{}),...extra};
 for(const [k,v] of Object.entries(inputs))out[id].inputs[k]=typeof v==='function'?v(out,id):v;
 if(prev)out[prev].next=id;prev=id})}
export const num=v=>[1,[4,String(v)]],str=v=>[1,[10,v]],variable=(name,id)=>[3,[12,name,id],[4,'10']],msg=(name,id)=>[1,[11,name,id]];
export const define=(name)=>['procedures_definition',{custom_block:(out,parent)=>{const id='p'+(++n);out[id]={opcode:'procedures_prototype',next:null,parent,inputs:{},fields:{},shadow:true,topLevel:false,mutation:{tagName:'mutation',children:[],proccode:name,argumentids:'[]',argumentnames:'[]',argumentdefaults:'[]',warp:'false'}};return [1,id]}}];
export const call=name=>['procedures_call',{},{},{mutation:{tagName:'mutation',children:[],proccode:name,argumentids:'[]',warp:'false'}}];
export const flag=['event_whenflagclicked'];
const recv=(t,id)=>['event_whenbroadcastreceived',{},{BROADCAST_OPTION:[t,id]}];
function wav(){const rate=44100,len=Math.round(rate*.3),b=Buffer.alloc(44+len*2);b.write('RIFF',0);b.writeUInt32LE(36+len*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(len*2,40);for(let i=0;i<len;i++)b.writeInt16LE(Math.round(26000*Math.exp(-i/rate*7)*Math.sin(2*Math.PI*440*i/rate)),44+i*2);return {b,len,rate}}
export function sample(kind,l){
 const t=T[l],p=JSON.parse(strFromU8(base['project.json'])),files={};for(const [k,v] of Object.entries(base))if(k.endsWith('.svg'))files[k]=v;
 const [stage,cat]=p.targets;stage.variables={};stage.broadcasts={};if(p.turboWarpPlusProject)p.turboWarpPlusProject.title=t.title;p.targets=[stage,cat];
 cat.name=t.cat;cat.costumes[0].name=t.costume;stage.costumes[0].name=l==='ja'?'背景1':'backdrop1';
 const ballOf=()=>{const id=md5(BALL);files[id+'.svg']=strToU8(BALL);const b={...structuredClone(cat),name:t.ball,blocks:{},layerOrder:2,x:120,y:0,costumes:[{name:t.ball,bitmapResolution:1,dataFormat:'svg',assetId:id,md5ext:id+'.svg',rotationCenterX:32,rotationCenterY:32}]};p.targets.push(b);return b};
 if(kind==='main'||kind==='functions'){
  stage.variables={sp:[t.speed,0]};stage.broadcasts={st:t.start,go:t.over};const ball=ballOf();
  if(kind==='main'){
   stack(cat.blocks,60,60,[flag,['data_setvariableto',{VALUE:str('8')},{VARIABLE:[t.speed,'sp']}],call(t.jump),['event_broadcast',{BROADCAST_INPUT:msg(t.start,'st')}]]);
   stack(cat.blocks,420,60,[define(t.jump),['motion_movesteps',{STEPS:variable(t.speed,'sp')}],['motion_turnright',{DEGREES:num(15)}]]);
   stack(cat.blocks,1000,1500,[recv(t.start,'st'),['looks_sayforsecs',{MESSAGE:str(t.say),SECS:num(2)}]]);
  }else{
   stack(cat.blocks,60,60,[flag,call(t.jump)]);
   stack(cat.blocks,60,260,[['event_whenkeypressed',{},{KEY_OPTION:['space',null]}],['looks_show']]);
   stack(cat.blocks,420,60,[define(t.jump),['motion_movesteps',{STEPS:num(40)}]]);
  }
  stack(ball.blocks,60,60,[recv(t.start,'st'),['event_broadcast',{BROADCAST_INPUT:msg(t.over,'go')}]]);
  stack(stage.blocks,60,60,[recv(t.over,'go'),['looks_cleargraphiceffects']]);
 }
 if(kind==='calls'){stage.broadcasts={r:'ready'};
  stack(cat.blocks,60,60,[flag,call(t.prep),['event_broadcast',{BROADCAST_INPUT:msg('ready','r')}],['event_broadcastandwait',{BROADCAST_INPUT:msg('ready','r')}]]);
  stack(cat.blocks,420,60,[recv('ready','r'),['looks_show']]);stack(cat.blocks,420,240,[define(t.prep),['looks_show']]);}
 if(kind==='media'){const {b,len,rate}=wav(),id=md5(b);files[id+'.wav']=b;cat.sounds=[{name:t.pop,assetId:id,dataFormat:'wav',format:'',rate,sampleCount:len,md5ext:id+'.wav'}]}
 files['project.json']=strToU8(JSON.stringify(p));return zipSync(files);
}
