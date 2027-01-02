// SPDX-License-Identifier: MPL-2.0
// ステージの「プロパティ」で選んだ変数とリストを「変数一覧」に並べ、作品を動かす操作動画。
import {run,context,open,ready,shot,shown,btn,md5,zipSync,unzipSync,strToU8,strFromU8,WORK,REPO} from './browser.mjs';import fs from 'node:fs/promises';import path from 'node:path';import {film} from './film.mjs';
export const X={ja:{props:'プロパティ',stage:'ステージ',open:'実行画面の開き方',drawer:'引出しで表示',score:'スコア',time:'残り時間',best:'ハイスコア',player:'プレイヤー',rank:'ランキング',pura:'プラ',moko:'モコ',star:'星',inList:n=>`「${n}」を「変数一覧」に表示`},
en:{props:'Properties',stage:'Stage',open:'Run view opening options',drawer:'Show in the drawer',score:'score',time:'time left',best:'high score',player:'player',rank:'ranking',pura:'Pura',moko:'Moko',star:'Star',inList:n=>`Show ${n} in the variable list`}};
const NIGHT='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><path fill="#28286b" d="M0 0h480v360H0z"/><path fill="#2f8f63" d="M0 300q120-50 240-10t240-20v90H0z"/></svg>',STAR='<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><path fill="#ffc83d" stroke="#d99a1c" stroke-width="2" d="m30 4 8 17 18 2-13 13 3 19-16-9-16 9 3-19L4 23l18-2z"/></svg>';
export async function game(s){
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
export const L={ja:{list:'敵の一覧',rows:[['スライム',10,false,['草']],['コウモリ',14,false,[]],['ドラゴン',80,true,['剣','宝石']]],keys:['名前','体力','ボス','持ち物'],edit:n=>`「${n}」をタブで編集`,nested:'[2]',free:'自由配置',bad:[[['名前','スライム'],['体力',10],['ボス',false]],[['名前','コウモリ'],['体力',150],['ボス',false]],[['名前','ドラゴン'],['体力','強い'],['ボス',true]],[['名前','幽霊'],['体力',5],['色','白']]]},
en:{list:'enemies',rows:[['slime',10,false,['herb']],['bat',14,false,[]],['dragon',80,true,['sword','gem']]],keys:['name','health','boss','items'],edit:n=>`Edit ${n} in a tab`,nested:'[2]',free:'Free layout',bad:[[['name','slime'],['health',10],['boss',false]],[['name','bat'],['health',150],['boss',false]],[['name','dragon'],['health','strong'],['boss',true]],[['name','ghost'],['health',5],['color','white']]]}};
async function enemies(l){const {list,rows,keys}=L[l],z=unzipSync(await game(X[l])),j=JSON.parse(strFromU8(z['project.json']));j.targets[0].variables={};j.targets[0].blocks={};
 j.targets[0].lists={enemies:[list,rows.map(r=>JSON.stringify(Object.fromEntries(keys.map((k,i)=>[k,r[i]]))))]};z['project.json']=strToU8(JSON.stringify(j));return zipSync(z)}
// 同じリストに、項目の型の宣言を加える。extra は宣言するプロパティのブロック、items はリストの項目。
const F='kubohiroyanamedfunctions',N='kubohiroyanamedvalues',text=v=>[1,[10,v]];
const property=(id,name,type)=>[id,F+'_schemaProperty',{NAME:text(name)},{TYPE:type,PRESENCE:'required'}];
const putter=stage=>(x,y,...list)=>list.forEach(([id,opcode,inputs={},fields={}],i)=>{stage.blocks[id]={opcode,inputs,fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,Array.isArray(v)?v:[v,null]])),shadow:false,topLevel:!i,parent:list[i-1]?.[0]??null,next:list[i+1]?.[0]??null,...(i?{}:{x,y})}});
/** カタログの版の拡張を、作品に読み込ませる。 */
async function extend(j,...ids){const all=(await (await fetch('https://kubohiroya.github.io/turbowarp-plus-packages/extensions-v1.json')).json()).extensions,ext=ids.map(id=>all.find(e=>e.id===id));
 console.log(ext.map(e=>e.name+' '+e.version).join(', '));j.extensions=ids;j.extensionURLs=Object.fromEntries(ext.map(e=>[e.id,e.extensionURL??e.url]))}
async function declared(l,items,...properties){const z=unzipSync(await enemies(l)),j=JSON.parse(strFromU8(z['project.json'])),stage=j.targets[0],chain=putter(stage);
 chain(40,40,['schema',F+'_defineSchema',{NAME:text('Enemy'),VERSION:text('1.0.0')}],...properties,['closed',F+'_schemaAdditionalProperties',{},{ALLOW:'no'}]);
 chain(40,460,['declare',N+'_declareList',{LIST:[3,[13,L[l].list,'enemies'],[10,'']],SCHEMA:text('Enemy')}]);
 stage.lists.enemies[1]=items.map(r=>JSON.stringify(Object.fromEntries(r)));await extend(j,F,N);z['project.json']=strToU8(JSON.stringify(j));return zipSync(z)}
/** 型違いの項目を持つリスト。 */
const misfits=l=>{const {keys,bad}=L[l];return declared(l,bad,property('p0',keys[0],'string'),property('p1',keys[1],'number'),['limit',F+'_schemaConstraint',{VALUE:[1,[4,'100']]},{KEYWORD:'maximum'}],property('p2',keys[2],'boolean'))};
// 「属性」の値を「許可する値」で3つに限る。最後の項目だけ、許可した値にない。
export const K={ja:{key:'属性',values:['草','炎','水'],items:[['スライム','草',10],['コウモリ','炎',14],['ゴーレム','石',50]],keep:'石（選択肢にない値）',other:'ほかの値を入力…'},
en:{key:'kind',values:['grass','fire','water'],items:[['slime','grass',10],['bat','fire',14],['golem','stone',50]],keep:'stone (not one of the choices)',other:'Enter another value…'}};
export const limited=l=>{const {keys}=L[l],{key,values,items}=K[l];return declared(l,items.map(([n,k,h])=>[[keys[0],n],[key,k],[keys[1],h]]),property('p0',keys[0],'string'),property('p1',key,'string'),['allowed',F+'_schemaAllowedValues',{VALUES:text(values.join(', '))}],property('p2',keys[1],'number'))};
// 選択肢に名前を付け、変数の値に選ぶ作品。
const C={ja:{set:'方向',values:'北,東,南,西',pick:'東',variable:'向き',ok:'方向として正しい'},en:{set:'direction',values:'north,east,south,west',pick:'east',variable:'heading',ok:'a valid direction'}};
async function chosen(l){const {set,values,pick,variable,ok}=C[l],z=unzipSync(await game(X[l])),j=JSON.parse(strFromU8(z['project.json'])),stage=j.targets[0],read=[3,[12,variable,'heading'],[10,'']];
 stage.variables={heading:[variable,'']};stage.lists={};stage.blocks={};const chain=putter(stage);
 chain(40,40,['choices',N+'_defineChoices',{NAME:text(set),TEXT:text(values),SEPARATOR:text(',')}]);
 chain(40,120,['of',N+'_declareVariable',{VARIABLE:read},{CHOICES:set}]);
 chain(40,260,['flag','event_whenflagclicked'],['set','data_setvariableto',{VALUE:[3,'pick',[10,'']]},{VARIABLE:[variable,'heading']}],['if','control_if',{CONDITION:[2,'test'],SUBSTACK:[2,'say']}]);
 const inner=(id,parent,opcode,inputs,fields)=>{chain(0,0,[id,opcode,inputs,fields]);Object.assign(stage.blocks[id],{topLevel:false,parent})};
 inner('pick','set',N+'_choice',{},{CHOICE:`${set}: ${pick}`});inner('test','if',N+'_isChoice',{VALUE:read},{CHOICES:set});inner('say','if','looks_say',{MESSAGE:text(ok)},{});
 await extend(j,N);z['project.json']=strToU8(JSON.stringify(j));return zipSync(z)}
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
// スマートフォンの画面で、「変数一覧」からリストの表を画面いっぱいに開く。閉じて「変数一覧」に戻ることも確かめる。
 async 'list-phone'(){const t=L[l],ja=l==='ja',c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:ja?'ja-JP':'en-US',timezoneId:'Asia/Tokyo'});c.setDefaultTimeout(15000);
  const p=await open(c,l,await enemies(l));await ready(p);
  await p.locator('button:visible',{hasText:s.stage}).last().tap();await W(p);await p.getByRole('tab',{name:s.props,exact:true}).filter({visible:true}).first().tap();await W(p);await p.getByText(s.props,{exact:true}).filter({visible:true}).last().tap();await W(p,1500);await p.locator(`input[aria-label="${s.inList(t.list)}"]:visible`).first().tap();await W(p,1500);
  const menu=await p.evaluate(name=>{let e=[...document.querySelectorAll('body *')].find(e=>!e.children.length&&e.textContent.trim()===name);while(e&&!e.getBoundingClientRect().width)e=e.parentElement;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},ja?'パネル':'Panels');await p.touchscreen.tap(...menu);await W(p);await p.getByText(ja?/^変数一覧$/:/^Variable list$/i).filter({visible:true}).last().tap();await W(p);await p.getByText(s.drawer,{exact:true}).filter({visible:true}).last().tap();await W(p,1500);
  await btn(p,ja?`「${t.list}」を編集`:`Edit ${t.list}`).tap();await W(p,1800);await shot(p,l,'list-phone');
  await p.locator('[data-screen-sheet]').getByRole('button',{name:ja?'閉じる':'Close',exact:true}).first().tap();await W(p);if(await p.locator('[data-screen-sheet]').count()||!await btn(p,ja?`「${t.list}」を編集`:`Edit ${t.list}`).isVisible())throw Error('変数一覧に戻らない');await c.close()},
// 左のコードで項目の型を宣言し、右の表で合わない値の印を見る。拡張はカタログの版を使う。
 async 'list-schema'(){const t=L[l],c=await context(b,l),p=await open(c,l,await misfits(l));await ready(p);
  await p.waitForFunction(()=>vm.runtime.ext_kubohiroyanamedvalues?.getListDeclaration(vm.runtime.getTargetForStage().id,'enemies')?.schema,null,{timeout:30000});
  await p.locator('button:visible',{hasText:s.stage}).last().click();await W(p);const pane=p.getByRole('tab',{name:s.props,exact:true}).filter({visible:true}).first();await pane.click();await W(p,1500);
  await p.locator(`input[aria-label="${s.inList(t.list)}"]:visible`).first().click();await W(p,1500);await btn(p,t.edit(t.list)).click();await W(p,1800);
  const marks=await p.locator('.tw-variable-table [aria-invalid=true]').count();if(marks!==4)throw Error('印の数: '+marks);
  await p.getByRole('tab',{name:t.free,exact:true}).filter({visible:true}).first().click();await W(p,2000);await p.mouse.move(700,980);await W(p);await shot(p,l,'list-schema');await c.close()},
// 許可した値を宣言した列のセルを開き、メニューから選ぶ。メニューの中身と、選んだ値がリストに入ることを確かめる。
 async 'list-choices'(){const t=L[l],k=K[l],c=await context(b,l),p=await open(c,l,await limited(l));await ready(p);
  await p.waitForFunction(()=>vm.runtime.ext_kubohiroyanamedvalues?.getListDeclaration(vm.runtime.getTargetForStage().id,'enemies')?.schema,null,{timeout:30000});
  await p.locator('button:visible',{hasText:s.stage}).last().click();await W(p);await p.getByRole('tab',{name:s.props,exact:true}).filter({visible:true}).first().click();await W(p,1500);
  await p.locator(`input[aria-label="${s.inList(t.list)}"]:visible`).first().click();await W(p,1500);await btn(p,t.edit(t.list)).click();await W(p,1800);
  await p.getByRole('tab',{name:t.free,exact:true}).filter({visible:true}).first().click();await W(p,2000);
  const cell=p.locator('.tw-variable-table [data-cell="2:1"]'),menu=p.locator('.tw-variable-table select.choice'),value=()=>p.evaluate(()=>JSON.parse(vm.runtime.getTargetForStage().variables.enemies.value[2]));
  await cell.click();const names=await menu.locator('option').allInnerTexts();if(names.join()!==[k.keep,...k.values,k.other].join())throw Error('メニューが違う: '+names);
  await p.mouse.move(700,980);await W(p);await shot(p,l,'list-choices');
  await menu.selectOption({label:k.values[2]});await p.keyboard.press('Enter');await W(p);if((await value())[k.key]!==k.values[2])throw Error('値が入らない');await c.close()},
// 選択肢に名前を付け、ブロックのメニューから選んだ値を変数に入れる。
 async choices(){const t=C[l],c=await context(b,l),p=await open(c,l,await chosen(l));await ready(p);
  await p.locator('button:visible',{hasText:s.stage}).last().click();await W(p,1500);await p.evaluate(()=>vm.greenFlag());await W(p,1500);
  const got=await p.evaluate(()=>[vm.runtime.getTargetForStage().variables.heading.value,vm.runtime.ext_kubohiroyanamedvalues.isChoice({VALUE:vm.runtime.getTargetForStage().variables.heading.value,CHOICES:vm.runtime.getTargetForStage().blocks._blocks.test.fields.CHOICES.value})].join());if(got!==t.pick+',true')throw Error('結果が違う: '+got);
  await p.mouse.move(1000,900);await W(p);await shot(p,l,'choices',{clip:{x:116,y:48,width:720,height:480}});await c.close()},
}},2);
export const scenes=['demo-variables','list-table','list-phone','list-schema','list-choices','choices'];
