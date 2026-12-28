// SPDX-License-Identifier: MPL-2.0
// 「パネル」→「ペアプログラミング」の図と操作動画。プラとモコのアカウントは撮影用の架空のもので、GitHub へは何も送らない。
// 動画の書き出しには ffmpeg が要る。
import {run,context,shot,shown,btn,WORK,REPO} from './browser.mjs';import {picker,openFolder} from './folder.mjs';import {fixture} from './git-project.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import {execFileSync} from 'node:child_process';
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
/** 1200x800 の画面を 25 fps、1080x720 の動画にする。カーソルと押した位置を描き足す。 */
async function film(p,dir){await fs.rm(dir,{recursive:true,force:true});await fs.mkdir(dir,{recursive:true});let n=0,at={x:600,y:500};const list=[],W=1/25;
 await p.evaluate(()=>{const c=document.createElement('div');c.id='film-cursor';c.style.cssText='position:fixed;z-index:2147483647;left:0;top:0;pointer-events:none;width:0;height:0';c.popover='manual';
  c.innerHTML='<svg width="26" height="34" style="position:absolute;left:0;top:0;overflow:visible"><circle r="16" fill="#ff4c4c" opacity="0"/><path d="M0 0V24L6 18.5L10 28L14 26.3L10 17H18Z" fill="#111" stroke="#fff" stroke-width="1.6"/></svg>';document.documentElement.append(c)});
 const put=down=>p.evaluate(({at,down})=>{const c=document.getElementById('film-cursor');if(c.matches(':popover-open'))c.hidePopover();c.showPopover();Object.assign(c.style,{inset:'auto',left:at.x+'px',top:at.y+'px',margin:0,border:0,padding:0,overflow:'visible',background:'none'});c.querySelector('circle').setAttribute('opacity',down?.35:0)},{at,down});
 const frame=async(s,down=false)=>{await put(down);const f=`${dir}/${String(n++).padStart(4,'0')}.png`;await p.screenshot({path:f,clip:{x:0,y:0,width:1200,height:800}});list.push(`file '${f}'\nduration ${s.toFixed(3)}`)};
 return {hold:s=>frame(s),
  async click(x){const b=await x.boundingBox(),from=at,to={x:b.x+Math.min(b.width/2,60),y:b.y+b.height/2};for(let i=1;i<=12;i++){const k=i/12,e=k*k*(3-2*k);at={x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e};await p.mouse.move(at.x,at.y);await frame(W*1.5)}
   await frame(.2);await frame(.2,true);await x.click()},
  async save(out){await fs.mkdir(out,{recursive:true});list.push(list.at(-1).split('\n')[0]);await fs.writeFile(dir+'/list.txt',list.join('\n'));const mp4=out+'/demo-pair.mp4';
   execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',dir+'/list.txt','-vf','fps=25,scale=1080:720:flags=lanczos,format=yuv420p','-c:v','libx264','-crf','23','-preset','slow','-movflags','+faststart','-an',mp4]);
   execFileSync('ffmpeg',['-v','error','-y','-sseof','-3','-i',mp4,'-frames:v','1','-q:v','3',out+'/demo-pair.jpg']);console.log('film',mp4)}}}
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
  await press(s.time);await f.hold(1);await f.save(path.join(WORK,'out',l==='en'?'en':''));await c.close()},
 };
},2);
export const scenes=['pair-start','demo-pair'];
