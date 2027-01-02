// SPDX-License-Identifier: MPL-2.0
// チャット。公開中の中継サーバーに試しの部屋を作り、最後に2人とも退出して消す。
import {run,context,open,ready,shot,shown,md5,zipSync,strToU8} from './browser.mjs';
const X={ja:{menu:'パネル',chat:'チャット',where:'引出しで表示',name:'表示する名前',a:'さくら',b:'そら',title:'部屋の名前',room:'ネコのゲーム',create:'新しい部屋を作る',join:'参加を申し込む',link:'招待リンク（もらったときだけ）',copy:'招待リンクをコピー',admit:'入れる',field:'メッセージ',send:'送信',say:'ネコの動きが速すぎるかも',cat:'ネコ',block:'歩動かす',show:'選んだブロックを見てもらう',ask:'このブロックを見てくれる？',reply:'いいね！ 10歩を5歩にしてみよう',leave:'退出'},
en:{menu:'Panels',chat:'Chat',where:'Show in the drawer',name:'Name to show',a:'Sakura',b:'Sky',title:'Name of the room',room:'Cat game',create:'Create a room',join:'Ask to join',link:'Invitation link (if you were sent one)',copy:'Copy invitation link',admit:'Let in',field:'Message',send:'Send',say:'The cat may move too fast',cat:'Cat',block:'steps',show:'Show them the selected block',ask:'Can you look at this block?',reply:'Nice! Let us try 5 steps, not 10',leave:'Leave'}};
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="M12 8l16 14h24L68 8v34a28 28 0 0 1-56 0z" fill="#f5a623"/><circle cx="30" cy="40" r="4"/><circle cx="50" cy="40" r="4"/></svg>',asset=md5(svg),VIEW={width:1440,height:850},CLIP={x:1020,y:52,width:420,height:798};
const project=name=>{const target=(name,isStage,blocks={})=>({isStage,name,variables:{},lists:{},broadcasts:{},blocks,comments:{},currentCostume:0,costumes:[{name:'a',assetId:asset,md5ext:asset+'.svg',dataFormat:'svg',rotationCenterX:40,rotationCenterY:40}],sounds:[],volume:100,layerOrder:isStage?0:1,...(isStage?{tempo:60,videoTransparency:50,videoState:'off',textToSpeechLanguage:null}:{visible:true,x:0,y:0,size:100,direction:90,draggable:false,rotationStyle:'all around'})});
 const blocks={flag:{opcode:'event_whenflagclicked',next:'move',parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:60,y:60},move:{opcode:'motion_movesteps',next:null,parent:'flag',inputs:{STEPS:[1,[4,'10']]},fields:{},shadow:false,topLevel:false}};
 return zipSync({'project.json':strToU8(JSON.stringify({targets:[target('Stage',true),target(name,false,blocks)],monitors:[],extensions:[],meta:{semver:'3.0.0',vm:'0.2.0',agent:''}})),[asset+'.svg']:strToU8(svg)})};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms),press=(p,t)=>p.getByRole('button',{name:t,exact:true}).filter({visible:true}).last().click();
 const person=async()=>{const c=await context(b,l,VIEW);await c.grantPermissions(['clipboard-read','clipboard-write']);const p=await open(c,l,project(s.cat));await ready(p);await shown(p,s.menu).first().click();await W(p,500);await shown(p,s.chat).last().hover();await W(p,500);await shown(p,s.where).last().click();await p.getByLabel(s.name).waitFor();return p};
 const leave=async p=>{await press(p,s.leave);await W(p,500);await press(p,s.leave);await W(p,1200)};
 return {
 async 'chat-room'(){const [p,q]=await Promise.all([person(),person()]);
  await p.getByLabel(s.name).fill(s.a);await p.getByLabel(s.title).fill(s.room);await W(p);await shot(p,l,'chat-start',{clip:CLIP});
  try{await press(p,s.create);await p.getByRole('textbox',{name:s.field,exact:true}).waitFor();await press(p,s.copy);await W(p,500);const link=await p.evaluate(()=>navigator.clipboard.readText());
   await q.getByLabel(s.link).fill(link);await q.getByLabel(s.name).fill(s.b);await press(q,s.join);await p.getByRole('button',{name:s.admit,exact:true}).waitFor();await W(p);await shot(p,l,'chat-knock',{clip:{...CLIP,height:202}});
   await press(p,s.admit);const f=q.getByRole('textbox',{name:s.field,exact:true});await f.waitFor();await f.fill(s.say);await press(q,s.send);await p.getByText(s.say).waitFor();
   await p.locator('.blocklyText').filter({hasText:s.block,visible:true}).last().click();await W(p,500);await press(p,s.show);await p.getByRole('textbox',{name:s.field,exact:true}).fill(s.ask);await press(p,s.send);await q.getByText(s.ask).waitFor();await f.fill(s.reply);await press(q,s.send);await p.getByText(s.reply).waitFor();await p.mouse.move(700,800);await W(p);await shot(p,l,'chat-room',{clip:CLIP});
   console.log(l,'place',await q.locator('.tw-chat-place').allInnerTexts());await q.locator('.tw-chat-place').last().click();await W(q,1500);console.log(l,'選択',await q.evaluate(()=>document.querySelectorAll('.blocklySelected').length))}
  finally{await leave(q).catch(e=>console.error('退出できない',e.message.slice(0,200)));await leave(p).catch(e=>console.error('退出できない',e.message.slice(0,200)))}}
}},1);
export const scenes=['chat-room'];
