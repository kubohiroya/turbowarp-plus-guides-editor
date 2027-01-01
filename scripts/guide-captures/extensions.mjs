// SPDX-License-Identifier: MPL-2.0
// 機能拡張を追加する画面（TurboWarp Plus）と、作品を開く前の確認画面。
import {createHash} from 'node:crypto';
import {run,context,open,ready,shot,shown,SITE,zipSync,strToU8} from './browser.mjs';
const X={ja:{edit:'編集',manage:'機能拡張セットの管理',next:'追加内容を確認',on:'ブロックを有効にした版',review:'機能拡張を個別に確認',trust:'信頼してサンドボックスなしで動かす'},
en:{edit:'Edit',manage:'Manage extension set',next:'Review selection',on:'With its blocks turned on',review:'Review each extension',trust:'Trust and run without the sandbox'}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);
 const library=async()=>{const c=await context(b,l),p=await open(c,l);await ready(p);await p.locator('.tw-palette-menu-button:visible').first().click();await W(p,600);await shown(p,s.edit).last().click();await W(p,1500);
  await p.locator(`[title*="${s.manage}"]:visible,[aria-label*="${s.manage}"]:visible`).first().click();await W(p,2500);await p.getByText('TurboWarp Plus',{exact:true}).filter({visible:true}).last().click();await p.locator('.twextsec-choice-row').first().waitFor({timeout:30000});await W(p,1500);return {c,p}};
 const choice=(p,id)=>p.locator(`.twextsec-choice-row[data-id="${id}"]`);
 return {
// 一覧から Markdown を選ぶ。追加はしない。
 async 'catalog-current'(){const {c,p}=await library();await choice(p,'kubohiroyamarkdown').locator('input').check();await choice(p,'kubohiroyahtml').scrollIntoViewIfNeeded();await p.getByRole('button',{name:s.next}).scrollIntoViewIfNeeded();await W(p,1500);await p.mouse.move(60,900);await W(p);await shot(p,l,'catalog-current');await c.close()},
// 既定ではブロックが出ない Document Data で、有効にした版を選ぶ。
 async 'catalog-startup'(){const {c,p}=await library();await choice(p,'kubohiroyadocumentdata').locator('input').check();await p.getByRole('button',{name:s.next}).click();const r=p.locator('.twextsec-row').filter({has:p.getByText('kubohiroyadocumentdata',{exact:true})}).last();await r.waitFor();await r.getByText(s.on,{exact:true}).click();await p.locator('.twextsec-warning-close:visible').click().catch(()=>{});await r.scrollIntoViewIfNeeded();await W(p,1200);await p.mouse.move(60,900);await W(p);await shot(r,l,'catalog-startup');await c.close()},
// 説明用の拡張を埋め込んだ作品を開き、個別確認モードにする。
 async 'review-dialog'(){const sample=await fetch(SITE+'static/extensions/block-editor.js');if(!sample.ok)throw Error('見本の拡張がない');const code=Buffer.from(await sample.arrayBuffer()),sha256=createHash('sha256').update(code).digest('hex'),id='blockeditordemo',file='extensions/'+id+'.js';
  const target=(name,isStage)=>({isStage,name,variables:{},lists:{},broadcasts:{},blocks:{},comments:{},currentCostume:0,costumes:[{name:'a',assetId:'cd21514d0531fdffb22204e0ec5ed84a',md5ext:'cd21514d0531fdffb22204e0ec5ed84a.svg',dataFormat:'svg',rotationCenterX:0,rotationCenterY:0}],sounds:[],volume:100,layerOrder:isStage?0:1,...(isStage?{tempo:60,videoTransparency:50,videoState:'off',textToSpeechLanguage:null}:{visible:true,x:0,y:0,size:100,direction:90,draggable:false,rotationStyle:'all around'})});
  const project={targets:[target('Stage',true),target('Cat',false)],monitors:[],extensions:[id],meta:{semver:'3.0.0',vm:'2.1.46',agent:''},turboWarpPlus:{schemaVersion:1,extensions:[{id,source:{type:'embedded-file',path:file},execution:'unsandboxed',sha256,capabilities:[],dependencies:[]}]}};
  const sb3=zipSync({'project.json':strToU8(JSON.stringify(project)),'cd21514d0531fdffb22204e0ec5ed84a.svg':strToU8('<svg version="1.1" width="2" height="2" viewBox="-1 -1 2 2" xmlns="http://www.w3.org/2000/svg"></svg>'),[file]:new Uint8Array(code)});
  const c=await context(b,l,{width:1440,height:1150}),p=await open(c,l,sb3);await p.getByRole('button',{name:s.review,exact:true}).click({timeout:60000});await W(p);await p.getByRole('button',{name:s.trust,exact:true}).click();await W(p);await p.locator('.twextsec-warning-close:visible').click().catch(()=>{});await W(p);
  await p.mouse.move(60,1100);await W(p);const d=p.locator('dialog[open],[role=dialog]').filter({has:p.locator('.twextsec-review')}).last();await shot(d,l,'review-dialog');await c.close()},
}},2);
export const scenes=['catalog-current','catalog-startup','review-dialog'];
