// SPDX-License-Identifier: MPL-2.0
// ステージの「プロパティ」で選んだ変数とリストを「変数一覧」に並べ、作品を動かす操作動画。
import {run,context,open,ready,shot,shown,btn,md5,zipSync,unzipSync,strToU8,strFromU8,WORK,REPO} from './browser.mjs';import fs from 'node:fs/promises';import path from 'node:path';import {film} from './film.mjs';
const X={ja:{props:'プロパティ',stage:'ステージ',open:'実行画面の開き方',drawer:'引出しで表示',score:'スコア',time:'残り時間',best:'ハイスコア',player:'プレイヤー',rank:'ランキング',pura:'プラ',moko:'モコ',star:'星',inList:n=>`「${n}」を「変数一覧」に表示`},
en:{props:'Properties',stage:'Stage',open:'Run view opening options',drawer:'Show in the drawer',score:'score',time:'time left',best:'high score',player:'player',rank:'ranking',pura:'Pura',moko:'Moko',star:'Star',inList:n=>`Show ${n} in the variable list`}};
const NIGHT='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><path fill="#28286b" d="M0 0h480v360H0z"/><path fill="#2f8f63" d="M0 300q120-50 240-10t240-20v90H0z"/></svg>',STAR='<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><path fill="#ffc83d" stroke="#d99a1c" stroke-width="2" d="m30 4 8 17 18 2-13 13 3 19-16-9-16 9 3-19L4 23l18-2z"/></svg>';
async function game(s){
 const files={},costume=(name,svg,x,y)=>{const id=md5(svg);files[id+'.svg']=strToU8(svg);return {name,bitmapResolution:1,dataFormat:'svg',assetId:id,md5ext:id+'.svg',rotationCenterX:x,rotationCenterY:y}};
 const num=v=>[1,[4,String(v)]],script=(...list)=>Object.fromEntries(list.map(([opcode,inputs={},fields={},parent],i)=>['b'+i,{opcode,inputs,fields,shadow:false,topLevel:!i,parent:i?parent??'b'+(i-1):null,next:null,...(i?{}:{x:40,y:40})}]));
 const chain=(blocks,...ids)=>{ids.forEach((id,i)=>{if(i)blocks[ids[i-1]].next=id});return blocks};
 const target=o=>({isStage:false,variables:{},lists:{},broadcasts:{},blocks:{},comments:{},currentCostume:0,sounds:[],volume:100,...o}),sprite=(name,svg,center,x,y,size,layerOrder,blocks={})=>target({name,costumes:[costume(name,svg,...center)],x,y,size,layerOrder,blocks,visible:true,direction:90,draggable:false,rotationStyle:'all around'});
 const count=chain(script(['event_whenflagclicked'],['data_setvariableto',{VALUE:num(0)},{VARIABLE:[s.score,'score']}],['data_setvariableto',{VALUE:num(30)},{VARIABLE:[s.time,'time']}],['control_repeat',{TIMES:[1,[6,'30']],SUBSTACK:[2,'b4']}],['control_wait',{DURATION:[1,[5,'1']]}],['data_changevariableby',{VALUE:num(-1)},{VARIABLE:[s.time,'time']}],['data_changevariableby',{VALUE:num(1)},{VARIABLE:[s.score,'score']}]),'b0','b1','b2','b3');chain(count,'b4','b5','b6');
 const fall=chain(script(['event_whenflagclicked'],['control_forever',{SUBSTACK:[2,'b2']}],['motion_gotoxy',{X:num(20),Y:num(140)}],['motion_glidesecstoxy',{SECS:num(1.7),X:num(20),Y:num(-90)}]),'b0','b1');chain(fall,'b2','b3');
 const person=async n=>{const svg=await fs.readFile(`${REPO}/story/assets/${n}-idle.svg`,'utf8'),[,,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number);return {svg,w,h}},pura=await person('pura'),moko=await person('moko');
 const targets=[target({isStage:true,name:'Stage',costumes:[costume('night',NIGHT,240,180)],variables:{score:[s.score,0],time:[s.time,30],best:[s.best,12],player:[s.player,s.pura]},lists:{rank:[s.rank,[s.pura+' 12',s.moko+' 9',s.star+' 5']]},blocks:count,layerOrder:0,tempo:60,videoTransparency:50,videoState:'on',textToSpeechLanguage:null}),
  sprite(s.pura,pura.svg,[pura.w/2,pura.h/2],-90,-70,Math.round(13000/pura.h),1),sprite(s.moko,moko.svg,[moko.w/2,moko.h/2],150,-80,Math.round(11000/moko.h),2),sprite(s.star,STAR,[30,30],20,140,100,3,fall)];
 return zipSync({...files,'project.json':strToU8(JSON.stringify({targets,monitors:[],extensions:[],meta:{semver:'3.0.0',vm:'0.2.0',agent:''}}))});
}
// 項目がオブジェクトのリスト。「持ち物」は入れ子の配列にする。
const L={ja:{list:'敵の一覧',rows:[['スライム',10,false,['草']],['コウモリ',14,false,[]],['ドラゴン',80,true,['剣','宝石']]],keys:['名前','体力','ボス','持ち物'],edit:n=>`「${n}」をタブで編集`,nested:'[2]'},
en:{list:'enemies',rows:[['slime',10,false,['herb']],['bat',14,false,[]],['dragon',80,true,['sword','gem']]],keys:['name','health','boss','items'],edit:n=>`Edit ${n} in a tab`,nested:'[2]'}};
async function enemies(l){const {list,rows,keys}=L[l],z=unzipSync(await game(X[l])),j=JSON.parse(strFromU8(z['project.json']));j.targets[0].variables={};j.targets[0].blocks={};
 j.targets[0].lists={enemies:[list,rows.map(r=>JSON.stringify(Object.fromEntries(keys.map((k,i)=>[k,r[i]]))))]};z['project.json']=strToU8(JSON.stringify(j));return zipSync(z)}
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);return {
 async 'demo-variables'(){const c=await context(b,l,{width:1200,height:800}),p=await open(c,l,await game(s));await ready(p);
  await p.locator('button:visible',{hasText:s.stage}).last().click();await W(p);await p.getByRole('tab',{name:s.props,exact:true}).filter({visible:true}).first().click();await W(p,1500);
  const f=await film(p,WORK+'/film-variables-'+l);await f.hold(1.5);
  for(const n of [s.score,s.time,s.rank]){await f.click(p.locator(`input[aria-label="${s.inList(n)}"]:visible`).first());await W(p,1200);await f.hold(1)}
  await f.click(btn(p,s.open));await W(p,500);await f.click(shown(p,s.drawer).last());await W(p,1800);await f.hold(1);
  await f.click(p.locator('[data-gui-stage-header] img:visible,[class*=green-flag]:visible').first());
  // 1秒ごとに変わる値を、実際の速さで写す。
  for(let i=0,from=Date.now();i<14;i++){await W(p,Math.max(0,from+i*250-Date.now()));await f.hold(.25)}
  await f.save(path.join(WORK,'out',l==='en'?'en':''),'demo-variables',.5);await c.close()},
// 「変数一覧」からリストを表で開き、続けて入れ子の値をツリーで開く。
 async 'list-table'(){const t=L[l],c=await context(b,l),p=await open(c,l,await enemies(l));await ready(p);
  await p.locator('button:visible',{hasText:s.stage}).last().click();await W(p);await p.getByRole('tab',{name:s.props,exact:true}).filter({visible:true}).first().click();await W(p,1500);
  await p.locator(`input[aria-label="${s.inList(t.list)}"]:visible`).first().click();await W(p,1500);await btn(p,t.edit(t.list)).click();await W(p,1800);await p.mouse.move(700,980);await W(p);await shot(p,l,'list-table');
  await shown(p,t.nested).first().click();await W(p,1500);await p.mouse.move(700,980);await W(p);await shot(p,l,'list-tree');await c.close()},
}},2);
export const scenes=['demo-variables','list-table'];
