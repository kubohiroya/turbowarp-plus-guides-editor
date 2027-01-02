// SPDX-License-Identifier: MPL-2.0
// 共同編集。2人分のブラウザーを開き、カメラの代わりに相手の画面のQRコードを映してつなぐ。通信はこのパソコンの中だけ。
import {WORK,run,context,open,ready,shot,shown,md5,zipSync,strToU8} from './browser.mjs';
const X={ja:{menu:'パネル',panel:'友だちといっしょに作る',where:'引出しで表示',invite:'友だちを招待',join:'友だちの作品に参加',linked:'友だちとつながっています',cat:'ネコ',dog:'イヌ',give:'友だちに渡す',ask:'担当したいと頼む',asks:'を担当したいそうです'},
en:{menu:'Panels',panel:'Make together with a friend',where:'Show in the drawer',invite:'Invite a friend',join:"Join a friend's project",linked:'Connected to your friend',cat:'Cat',dog:'Dog',give:'Give to friend',ask:'Ask for it',asks:'asks to edit'}};
const face=(d,c)=>`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="${d}" fill="${c}"/><circle cx="30" cy="40" r="4"/><circle cx="50" cy="40" r="4"/></svg>`;
const CAT=face('M12 8l16 14h24L68 8v34a28 28 0 0 1-56 0z','#f5a623'),DOG=face('M6 20l18-6h32l18 6v26l-10-6a24 28 0 0 1-48 0l-10 6z','#b98a5e'),VIEW={width:1440,height:850},CLIP={x:1020,y:52,width:420,height:798};
const project=(a,b)=>{const target=(name,svg,i,blocks={})=>({isStage:!i,name,variables:{},lists:{},broadcasts:{},blocks,comments:{},currentCostume:0,costumes:[{name:'a',assetId:md5(svg),md5ext:md5(svg)+'.svg',dataFormat:'svg',rotationCenterX:40,rotationCenterY:40}],sounds:[],volume:100,layerOrder:i,...(!i?{tempo:60,videoTransparency:50,videoState:'off',textToSpeechLanguage:null}:{visible:true,x:i*120-180,y:0,size:100,direction:90,draggable:false,rotationStyle:'all around'})});
 const blocks={flag:{opcode:'event_whenflagclicked',next:'move',parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:60,y:60},move:{opcode:'motion_movesteps',next:null,parent:'flag',inputs:{STEPS:[1,[4,'10']]},fields:{},shadow:false,topLevel:false}},blank='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"/>';
 return zipSync({'project.json':strToU8(JSON.stringify({targets:[target('Stage',blank,0),target(a,CAT,1,blocks),target(b,DOG,2,blocks)],monitors:[],extensions:[],meta:{semver:'3.0.0',vm:'0.2.0',agent:''}})),...Object.fromEntries([blank,CAT,DOG].map(s=>[md5(s)+'.svg',strToU8(s)]))})};
/** 本物のカメラの代わり。see() に渡した絵を映し続ける。 */
function camera(){const canvas=Object.assign(document.createElement('canvas'),{width:1280,height:720}),g=canvas.getContext('2d');
 globalThis.figureCamera=async url=>{const image=new Image();if(url){image.src=url;await image.decode()}g.fillStyle='#665';g.fillRect(0,0,1280,720);if(url)g.drawImage(image,370,90,540,540)};
 navigator.mediaDevices.getUserMedia=async()=>{const stream=canvas.captureStream(20),flow=setInterval(()=>{g.fillStyle='#665';g.fillRect(0,0,1,1)},50),[track]=stream.getTracks(),stop=track.stop.bind(track);track.stop=()=>{clearInterval(flow);stop()};return stream}}
const facing=(a,b)=>{let on=true;const watch=async(from,to)=>{while(on){const url=await from.evaluate(()=>{const c=document.querySelector('.tw-plus-pairing__code');return c?.offsetParent?c.toDataURL():null});await to.evaluate(u=>globalThis.figureCamera(u),url);await new Promise(r=>setTimeout(r,80))}};for(const [x,y] of [[a,b],[b,a]])void watch(x,y).catch(()=>{});return()=>{on=false}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms),press=(p,t)=>p.getByRole('button',{name:t,exact:true}).filter({visible:true}).last().click();
 const person=async sb3=>{const c=await context(b,l,VIEW);await c.grantPermissions(['camera']);await c.addInitScript(camera);const p=await open(c,l,sb3);await ready(p);await shown(p,s.menu).first().click();await W(p,500);await shown(p,s.panel).last().hover();await W(p,500);await shown(p,s.where).last().click();await shown(p,s.invite).first().waitFor();return p};
 return {
 async 'co-creation'(){const [p,q]=await Promise.all([person(project(s.cat,s.dog)),person()]);
  await W(p);await shot(p,l,'co-start',{clip:{...CLIP,height:l==='ja'?372:400}});await press(p,s.invite);await p.locator('.tw-plus-pairing [data-way="rear"]').waitFor();await W(p);await p.locator('.tw-plus-pairing').screenshot({path:`${WORK}/out/${l==='en'?'en/':''}co-ways.png`});console.log('shot',l,'co-ways');await p.keyboard.press('Escape');await W(p);
  const stop=facing(p,q);try{await press(p,s.invite);await press(q,s.join);for(const x of [p,q])await x.locator('.tw-plus-pairing [data-way="face"]').click();
   for(const x of [p,q])await shown(x,s.linked,false).first().waitFor({timeout:60000});for(const x of [p,q])await x.locator('.tw-plus-pairing').waitFor({state:'detached'})}finally{stop()}
  await W(p,2000);await p.getByRole('button',{name:new RegExp(s.dog+'.*'+s.give)}).first().click();await W(p,1500);await W(q,500);
  await q.getByRole('button',{name:new RegExp(s.cat+'.*'+s.ask)}).first().click();await shown(p,s.asks,false).first().waitFor();await p.mouse.move(700,840);await p.getByRole('status').getByRole('button').or(p.getByRole('alert').getByRole('button')).filter({visible:true}).first().click({timeout:3000}).catch(()=>console.log(l,'お知らせは出ていない'));await W(p,1500);await shot(p,l,'co-owners',{clip:{x:0,y:0,width:1440,height:580}})}
}},1);
export const scenes=['co-creation'];
