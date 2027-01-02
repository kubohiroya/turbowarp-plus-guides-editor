// SPDX-License-Identifier: MPL-2.0
// パレット・ハット・タブ・呼び出し関係・実行画面の操作動画。プラ、モコ、星の小さなゲームを使う。
import path from 'node:path';
import {run,context,open,ready,shown,btn,WORK,zipSync,unzipSync,strToU8,strFromU8} from './browser.mjs';import {film,clockwork} from './film.mjs';import {game,X as GAME} from './variables.mjs';import {stack,num,define,call,flag} from './samples.mjs';
const X={ja:{prepare:'準備する',place:'位置をそろえる',play:'ゲームを進める',jump:'ジャンプする',cheer:'おうえんする',edit:'編集',calls:'呼び出し関係',layout:'編集パネルのレイアウト',below:'パネルを縦に分割',open:'実行画面の開き方',display:'実行画面の表示',drawer:'引出しで表示',tab:'タブで表示',window:'別ウィンドウで表示'},
en:{prepare:'get ready',place:'line up',play:'play the game',jump:'jump',cheer:'cheer',edit:'Edit',calls:'Calls',layout:'Editor panel layout',below:'Split below',open:'Run view opening options',display:'Run view display',drawer:'Show in the drawer',tab:'Show in a tab',window:'Show in a separate window'}};
/** C 型のブロックの中身。 */
const body=(...list)=>(out,parent)=>{const before=new Set(Object.keys(out));stack(out,0,0,list);const first=Object.keys(out).find(k=>!before.has(k)&&out[k].topLevel);Object.assign(out[first],{topLevel:false,parent});return [2,first]};
const times=(n,...list)=>['control_repeat',{TIMES:[1,[6,String(n)]],SUBSTACK:body(...list)}],wait=n=>['control_wait',{DURATION:[1,[5,String(n)]]}];
async function work(l){const s=X[l],z=unzipSync(await game(GAME[l])),j=JSON.parse(strFromU8(z['project.json'])),[stage,pura,moko]=j.targets,size=v=>['looks_changesizeby',{CHANGE:num(v)}],up=v=>['motion_changeyby',{DY:num(v)}];
 const key=(x,y,name,...list)=>stack(pura.blocks,x,y,[['event_whenkeypressed',{},{KEY_OPTION:[name,null]}],...list]);pura.blocks={};
 key(60,60,'right arrow',['motion_changexby',{DX:num(20)}]);key(60,240,'left arrow',['motion_changexby',{DX:num(-20)}]);key(60,420,'space',times(8,up(10)),times(8,up(-10)));
 key(500,60,'up arrow',times(10,size(5)),wait(1),times(10,size(-5)));key(500,520,'down arrow',times(10,size(-5)),wait(1),times(10,size(5)));
 moko.blocks={};stack(moko.blocks,60,60,[flag,call(s.prepare),['control_forever',{SUBSTACK:body(call(s.play))}]]);
 stack(moko.blocks,60,420,[define(s.prepare),['looks_show'],call(s.place)]);stack(moko.blocks,60,700,[define(s.place),['motion_gotoxy',{X:num(150),Y:num(-80)}]]);
 stack(moko.blocks,500,60,[define(s.play),call(s.jump),call(s.cheer)]);stack(moko.blocks,500,340,[define(s.jump),times(6,up(5)),times(6,up(-5))]);
 stack(moko.blocks,900,60,[define(s.cheer),times(2,['motion_turnright',{DEGREES:num(10)}]),times(2,['motion_turnleft',{DEGREES:num(10)}])]);
 // 30秒で止めず、動画のあいだスコアが増え続けるようにする。
 Object.values(stage.blocks).find(x=>x.opcode==='control_repeat').inputs.TIMES=[1,[6,'300']];
 j.monitors=[{id:'score',mode:'default',opcode:'data_variable',params:{VARIABLE:GAME[l].score},spriteName:null,value:0,width:0,height:0,x:5,y:5,visible:true,sliderMin:0,sliderMax:100,isDiscrete:true}];
 z['project.json']=strToU8(JSON.stringify(j));return zipSync(z)}
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],g=GAME[l],W=(p,ms=800)=>p.waitForTimeout(ms),out=path.join(WORK,'out',l==='en'?'en':'');
 const start=async(sprite,scale=.7,width=1200,timed=false)=>{const c=await context(b,l,{width,height:width*2/3},1.5);if(timed)await clockwork(c);const p=await open(c,l,await work(l));await ready(p);if(sprite){const r=(await Promise.all((await shown(p,sprite).all()).map(x=>x.boundingBox()))).sort((a,b)=>a.x-b.x)[0];await p.mouse.click(r.x+r.width/2,r.y-20);await W(p,1500)}await view(p,scale);return {c,p}};
 /** 表示倍率を決め、最初のスクリプトを左上に出す。 */
 const view=async(p,scale)=>{await p.evaluate(scale=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace();ws.setScale(scale);const m=ws.getMetrics(),r=ws.getBlocksBoundingBox();ws.scrollbar.set(r.x*ws.scale-m.contentLeft-40,r.y*ws.scale-m.contentTop-40)},scale);await W(p,1200)};
 const want=(ok,what)=>{if(!ok)throw Error(what)},tab=(p,name)=>p.locator('.dv-tab:visible').filter({hasText:name}).first(),middle=async x=>{const r=await x.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
 /** いちばん右のパネルの「編集パネルのレイアウト」。 */
 const last=async p=>{const list=await p.locator(`[title="${s.layout}"]:visible,[aria-label="${s.layout}"]:visible`).all(),boxes=await Promise.all(list.map(x=>x.boundingBox()));return list[boxes.reduce((m,r,i)=>r.x>boxes[m].x?i:m,0)]};
 return {
 async 'demo-palette'(){const {c,p}=await start(g.pura),f=await film(p,WORK+'/film-palette-'+l);await f.hold(1);await f.click(p.locator('.tw-palette-menu-button:visible').first());await W(p,500);await f.hold(.6);await f.click(shown(p,s.edit).last());await W(p,1500);await f.hold(1);
  await f.click(p.locator('.tw-bpe-add-tab:visible').first());await W(p);await f.hold(.6);const list=p.locator('.tw-bpe-tab-content:visible .tw-bpe-layout');
  for(const [i,id] of ['motion','events','looks'].entries()){const to=await list.boundingBox();await f.go(await middle(p.locator(`.tw-bpe-source-tile[data-group-id="${id}"]:visible`).first()));await W(p,300);await p.mouse.down();await W(p,400);await f.go({x:to.x+to.width*(.17+i*.33),y:to.y+30},true);await W(p,400);await f.hold(.3);await p.mouse.up();await W(p,700);want(await list.locator('.tw-bpe-tile').count()===i+1,id+'を入れられていない');await f.hold(.6)}
  await f.go({x:600,y:770});await f.hold(2);await f.save(out,'demo-palette',1);await c.close()},
 async 'demo-hat'(){const {c,p}=await start(g.pura,.6),f=await film(p,WORK+'/film-hat-'+l,{x:115,y:60,width:840,height:560});await f.hold(1);await f.key('Shift');await p.keyboard.down('Shift');await f.hold(.5);
  const hats=await p.evaluate(()=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace();return ws.getTopBlocks(true).map(x=>{const r=x.svgPath_.getBoundingClientRect();return {left:r.x,x:r.x+r.width-30,y:r.y+r.height/2+4}}).sort((a,b)=>Math.round(a.left-b.left)||a.y-b.y)});
  for(const h of hats.slice(0,3)){await f.go(h);await W(p);want(await p.locator('[data-tw-plus-placement="hat"]').count()===1,'ハットが拡大されない');await f.hold(1.3)}
  await p.keyboard.up('Shift');await f.key('');await W(p);await f.hold(1.5);await f.save(out,'demo-hat',4);await c.close()},
 async 'demo-tabs'(){const {c,p}=await start(g.pura);for(const n of [g.star,g.moko]){await tab(p,n).click();await W(p,1000)}await view(p,.5);const f=await film(p,WORK+'/film-tabs-'+l);await f.hold(1);
  const from=await middle(tab(p,g.moko));await f.go(from);await p.mouse.down();await f.go({x:1080,y:460},true);await W(p,500);await f.hold(.6);await p.mouse.up();await W(p,1500);await f.hold(.8);
  await f.press(await middle(tab(p,g.pura)));await W(p,1500);await f.hold(1.4);want(await p.locator('.blocklyMainBackground:visible').count()>=2,'2つ並んでいない');
  await f.click(await last(p));await W(p,500);await f.hold(.6);await f.click(shown(p,s.below).last());await W(p,1800);await f.hold(1);
  const pan={x:960,y:740};await f.go(pan);for(let i=0;i<8;i++){await p.mouse.wheel(0,34);await W(p,60);await f.hold(.08)}await W(p,600);await f.hold(2);await f.save(out,'demo-tabs',1);await c.close()},
 async 'demo-calls'(){const {c,p}=await start(g.moko,.6,960),f=await film(p,WORK+'/film-calls-'+l,{x:0,y:0,width:960,height:640});await f.hold(1.2);await f.click(btn(p,s.calls));await W(p,1800);await f.hold(1.8);
  await f.press(await middle(shown(p,s.jump).last()));await W(p,2200);await f.hold(3);await f.save(out,'demo-calls',1);await c.close()},
 async 'demo-stage'(){const {c,p}=await start(g.pura,.7,1200,true),f=await film(p,WORK+'/film-stage-'+l),play=async n=>{for(let i=0;i<n;i++)await f.hold(.1)},menu=async(x,t)=>{await f.click(x);await W(p,500);for(let i=0;i<7;i++)await f.hold(.1);await f.click(shown(p,t).last())};await f.hold(.8);
  await menu(btn(p,s.open),s.drawer);await W(p,1800);await f.hold(.6);await f.click(p.locator('[data-gui-stage-header] img:visible,[class*=green-flag]:visible').first());await f.clock({});await play(28);
  await menu(btn(p,s.display),s.tab);await W(p,1500);await play(20);const popup=c.waitForEvent('page',{timeout:90000});popup.catch(()=>{});await menu(await last(p),s.window);const w=await popup;await w.setViewportSize({width:600,height:500});await W(p,2500);await f.clock({over:[w,{x:560,y:150,width:560}]});await play(30);
  await f.save(out,'demo-stage',.5);await c.close()}}},3);
export const scenes=['palette','hat','tabs','calls','stage'].map(n=>'demo-'+n);
