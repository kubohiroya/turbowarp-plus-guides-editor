// SPDX-License-Identifier: MPL-2.0
// 「パネル」→「ペアプログラミング」の図と操作動画。プラとモコのアカウントは撮影用の架空のもので、GitHub へは何も送らない。
import {run,context,shot,shown,btn,WORK,REPO} from './browser.mjs';import {picker,openFolder} from './folder.mjs';import {fixture} from './git-project.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import {film} from './film.mjs';
const X={ja:{panel:'パネル',pair:'ペアプログラミング',drawer:'引出しで表示',manage:'アカウントの管理',add:'GitHubアカウントを追加',check:'認証完了を確認',start:'ペア作業を開始',swap:'役割を交代',time:'タイムライン',close:'閉じる',people:['プラ','モコ']},
en:{panel:'Panels',pair:'Pair programming',drawer:'Show in the drawer',manage:'Manage accounts',add:'Add GitHub account',check:'Check sign-in',start:'Start pair session',swap:'Swap roles',time:'Timeline',close:'Close',people:['Pura','Moko']}};
/** 架空の二人を、接続済みのアカウントとして返す。 */
async function accounts(c){
 const faces=await Promise.all(['pura','moko'].map(n=>fs.readFile(`${REPO}/story/assets/${n}-idle.svg`)));
 await c.route('https://avatars.githubusercontent.com/**',r=>r.fulfill({body:faces[r.request().url().includes('/u/9000001')?0:1],headers:{'content-type':'image/svg+xml','access-control-allow-origin':'*'}}));
 await c.route('https://api.github.com/**',r=>r.abort());
 await c.addInitScript(()=>{const people=[{id:9000001,login:'pura-demo'},{id:9000002,login:'moko-demo'}],slots=new Map(),session=s=>slots.has(s)?{connection:{mode:'desktop',proxyOrigin:'http://127.0.0.1:9'},account:slots.get(s),bearer:'x'.repeat(43),expiresAt:Date.now()+36e5}:null;
  const begin=async()=>({userCode:'TEST-CODE',verificationUri:'https://github.com/login/device',expiresAt:Date.now()+6e5}),none=async()=>null;
  Object.defineProperty(window,'EditorPreload',{value:{externalYaml:{open:none,async save(){throw Error()},async close(){}},localGit:{begin,async finish(){},authorizeRepository:none,getSession:none,async disconnect(){}},
   localGitAccounts:{async create(){const s='slot-'+(slots.size+1);slots.set(s,people[slots.size]);return s},begin,async finish(){},authorizeRepository:async s=>session(s),getSession:async s=>session(s),async disconnect(s){slots.delete(s)}}}})})}
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms),view=p=>p.locator('.tw-pair-panel');
 const show=async(p,click=x=>x.click())=>{await click(shown(p,s.panel).first());await W(p,500);await click(shown(p,s.pair).last());await W(p,500);await click(shown(p,s.drawer).last());await view(p).waitFor();await W(p)};
 return {
 async 'pair-start'(){const dir=await fixture(WORK+'/fx/pair',l,false),c=await context(b,l,{width:1440,height:960});await picker(c);const p=await openFolder(c,l,dir);await W(p,2500);await show(p);
  await p.mouse.move(700,700);await W(p);await shot(p,l,'pair-start',{clip:{x:0,y:0,width:1440,height:480}});await c.close()},
 async 'demo-pair'(){const dir=await fixture(WORK+'/fx/pair-demo',l,false),c=await context(b,l,{width:1200,height:800});c.setDefaultTimeout(30000);await picker(c);await accounts(c);const p=await openFolder(c,l,dir);await W(p,2500);
  // 二人の接続は動画に入れない。
  await p.locator('.tw-pair-account-trigger').click();await p.locator('.tw-pair-account-menu').getByRole('menuitem',{name:s.manage}).click();const d=p.locator('dialog[open]').last();await d.locator('summary').first().waitFor();await W(p);
  for(const [i,name] of s.people.entries()){if(!await d.getByRole('button',{name:s.add,exact:true}).isVisible())await d.locator('summary').first().click();await d.getByRole('button',{name:s.add,exact:true}).click();
   const card=d.locator('.tw-pair-account').nth(i);await card.waitFor();if(await card.getByRole('button',{name:s.check}).count()&&!await card.locator('input[type=email]').count())await card.getByRole('button',{name:s.check}).click();
   await card.locator('input:not([type])').first().fill(name);await card.locator('input[type=email]').fill(['pura','moko'][i]+'@example.invalid')}
  await d.getByRole('button',{name:s.close,exact:true}).first().click();await W(p);
  const f=await film(p,WORK+'/film-'+l);await f.hold(1);await show(p,f.click);await f.hold(1.5);
  const press=async n=>{await f.click(view(p).getByRole('button',{name:n,exact:true}));await W(p);await f.hold(2)};
  await press(s.start);await press(s.swap);
  // 引き継ぎの内容を尋ねられたら、そのまま進める。
  const ask=p.locator('dialog[open]');if(await ask.count()){await f.hold(1);await f.click(ask.last().locator('.tw-plus-dialog-actions button').last());await W(p);await f.hold(2)}
  await press(s.time);await f.hold(1);await f.save(path.join(WORK,'out',l==='en'?'en':''),'demo-pair');await c.close()},
 };
},2);
export const scenes=['pair-start','demo-pair'];
