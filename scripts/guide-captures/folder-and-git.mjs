// SPDX-License-Identifier: MPL-2.0
// 作品フォルダとローカル Git の場面。GitHub へは公開 PR の読み取りだけを送る。
import {run,context,shot,shown,btn,WORK,md5} from './browser.mjs';import {picker,openFolder} from './folder.mjs';import {fixture,G,projectJSON} from './git-project.mjs';import {film} from './film.mjs';import fs from 'node:fs/promises';import path from 'node:path';
const X={ja:{file:'ファイル',out:'書き出し・公開',rel:'リリース…',folder:'プロジェクトフォルダ',sprites:'スプライト一覧',git:'ローカル Git',save:'ファイルの保存',commit:'コミット',send:'GitHubへ送る',pr:'PRを作成',merge:'マージ',code:/^コード: 1/,msg:'コミットメッセージ',next:'次のページ',tabs:['概要','コミット','チェック','変更ファイル'],flag:'緑の旗が押されたとき',list:'PR一覧',filelist:'ファイル単位の一覧',run:'コミットの実行'},
en:{file:'File',out:'Export and Publish',rel:'Releases…',folder:'Project folder',sprites:'Sprites',git:'Local Git',save:'Save files',commit:'Commit',send:'Send to GitHub',pr:'Create PR',merge:'Merge',code:/^Code: 1/,msg:'Commit message',next:'Next page',tabs:['Overview','Commits','Checks','Files changed'],flag:'When green flag clicked',list:'Pull requests',filelist:'List by file',run:'Commit'}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],g=G[l],W=(p,ms=1300)=>p.waitForTimeout(ms),view={width:1440,height:960};
 const calm=async p=>{await p.mouse.move(800,20);await W(p,700)},step=(p,n)=>p.locator('.twgit-panel-tab').getByRole('button',{name:n,exact:true}).click(),tab=(p,n)=>p.getByRole('tab',{name:n,exact:true}).filter({visible:true}).first().click();
 const drag=async p=>{await tab(p,g.cat);await W(p,2000);const h=await p.locator('.blocklyBlockCanvas .blocklyDraggable:visible').first().boundingBox();await p.mouse.move(h.x+12,h.y+22);await p.mouse.down();await p.mouse.move(h.x+42,h.y+52,{steps:6});await p.mouse.up();await W(p,1500);await calm(p);await shot(p,l,'current-project-folder');};
 const S={
 async local(){const dir=await fixture(WORK+'/fx/local',l),c=await context(b,l,view);await picker(c);const p=await openFolder(c,l,dir);await W(p,3500);
  await p.locator('button:visible',{hasText:'12-neko-walk'}).first().click();await W(p,700);await shot(p,l,'git-branch-workspace');await p.keyboard.press('Escape');await W(p,500);
  await btn(p,s.folder).click();await W(p,1500);await shown(p,'project.source.json').first().click();await W(p,2500);await calm(p);await shot(p,l,'current-project-file');
  await shown(p,s.file).first().click();await W(p,700);await calm(p);await shot(p,l,'current-save-active-tab');await p.keyboard.press('Escape');await W(p,400);
  await shown(p,'README.md').first().click();await W(p,2000);await p.locator('.monaco-editor:visible,.cm-content:visible,textarea:visible').last().click();await p.keyboard.press('Meta+ArrowDown');await p.keyboard.press('Control+End');await p.keyboard.type(g.add+'\n');await W(p,1500);await calm(p);await shot(p,l,'current-project-file-states');
  await tab(p,s.git);await W(p,1500);await step(p,s.save);await W(p,1500);await p.locator('.twgit-panel-tab').getByText('README.md',{exact:true}).filter({visible:true}).first().click();await W(p,1200);await calm(p);await shot(p,l,'current-git-unsaved');
  await drag(p)},
 async commit(){const dir=await fixture(WORK+'/fx/commit',l),c=await context(b,l,view);await picker(c);const p=await openFolder(c,l,dir);await W(p,1500);await btn(p,s.folder).click();await W(p,1000);await shown(p,'project.source.json').first().click();await W(p,1500);await shown(p,'README.md').first().click();await W(p,2000);await p.locator('.monaco-editor:visible,.cm-content:visible,textarea:visible').last().click();await p.keyboard.press('Meta+ArrowDown');await p.keyboard.press('Control+End');await p.keyboard.type(g.add+'\n');await W(p,1500);await tab(p,s.git);await W(p,1500);
  await step(p,s.commit);await W(p,1500);await shown(p,s.code,false).last().click();await W(p,2500);await calm(p);await shot(p,l,'current-git-blocks');
  const panel=p.locator('.twgit-panel-tab');await panel.locator('input[type=checkbox]:visible').first().check();await panel.getByLabel(s.msg).fill(g.commit);await W(p,1200);await shot(p,l,'current-git-commit');
  await panel.getByText(s.filelist,{exact:true}).click();await W(p,600);await panel.getByRole('button',{name:/^project\.source\.json/}).first().click();await W(p,2000);await calm(p);await shot(p,l,'current-git-file');
  await step(p,s.send);await W(p,1500);await calm(p);await shot(p,l,'current-git-send');await step(p,s.pr);await W(p,1500);await calm(p);await shot(p,l,'current-git-create-pr');
  await btn(p,s.sprites).click();await tab(p,s.git);await W(p,1200);await step(p,s.commit);await W(p,1000);await panel.getByRole('button',{name:/^Initial example, /}).click();await W(p,2500);await calm(p);await shot(p,l,'current-git-history');
  await shown(p,s.file).first().click();await W(p,500);await shown(p,s.out).last().hover();await W(p,700);await shown(p,s.rel).last().click();await W(p,1500);await calm(p);await shot(p,l,'current-git-release-workflow')},
 async pr(){const dir=await fixture(WORK+'/fx/pr',l),c=await context(b,l,view);await fs.mkdir(WORK+'/github-api',{recursive:true});
  await c.route('https://api.github.com/**',async r=>{const u=r.request().url();if(r.request().method()!=='GET')return r.abort();const acc=(await r.request().allHeaders()).accept||'',f=WORK+'/github-api/'+md5(u+acc);let x;try{x=JSON.parse(await fs.readFile(f,'utf8'))}catch{const q=await fetch(u,{headers:{accept:acc,'user-agent':'docs-figure'}});x={s:q.status,h:Object.fromEntries([...q.headers].filter(([k])=>['content-type','link','etag'].includes(k))),b:Buffer.from(await q.arrayBuffer()).toString('base64')};if(q.ok)await fs.writeFile(f,JSON.stringify(x))}await r.fulfill({status:x.s,headers:{...x.h,'access-control-allow-origin':'*','access-control-expose-headers':'Link, ETag'},body:Buffer.from(x.b,'base64')})});
  await picker(c);const p=await openFolder(c,l,dir);await W(p,2500);await tab(p,s.git);await W(p,1200);await step(p,s.merge);await W(p,4000);
  const row=p.locator('.twgit-panel-tab').getByRole('button',{name:/^#219 /});for(let i=0;i<8&&!await row.count();i++){await p.getByRole('button',{name:s.next,exact:true}).click();await W(p,2500)}
  await row.scrollIntoViewIfNeeded();await calm(p);await shot(p,l,'current-git-remote');await row.click();await W(p,5000);
  const names=['current-pr-overview','current-pr-commits','current-pr-checks','current-pr-files-tab'];for(const [i,n] of names.entries()){await p.locator('.twgit-panel-tab').getByRole('tab',{name:new RegExp('^'+s.tabs[i])}).click();await W(p,i===3?5000:2000);await calm(p);await shot(p,l,n)}
  const d=p.locator('.twgit-panel-tab details').filter({hasText:s.flag}).first();await d.locator('summary').first().click();await W(p,2500);await d.evaluate(e=>e.scrollIntoView({block:'start'}));await W(p,2500);await calm(p);await shot(p,l,'current-pr-blocks')}
 ,async 'demo-git'(){const dir=await fixture(WORK+'/fx/demo-git',l,false);await fs.writeFile(dir+'/project.source.json',projectJSON(g,20));await fs.appendFile(dir+'/.git/config','[user]\n\tname = Documentation fixture\n\temail = fixture@example.invalid\n');const c=await context(b,l,{width:1200,height:800});await picker(c);const p=await openFolder(c,l,dir);await W(p,2500);
  // 作者を設定済みのリポジトリで、残っている1件の変更をコミットする。
  const f=await film(p,WORK+'/film-git-'+l);await f.hold(.8);await f.click(p.getByRole('tab',{name:s.git,exact:true}).filter({visible:true}).first());await W(p,1500);await f.hold(1);
  const panel=p.locator('.twgit-panel-tab');await f.click(panel.getByRole('button',{name:s.commit,exact:true}));await W(p,1500);await f.hold(1.2);
  await f.click(panel.locator('input[type=checkbox]:visible').first());await W(p,1000);await f.hold(1);
  await f.click(panel.getByLabel(s.msg));await f.type(g.commit);await f.hold(.6);await f.click(panel.locator('button[type=submit]:visible',{hasText:s.run}));await f.hold(.4);await W(p,3500);await f.hold(3);
  await f.save(path.join(WORK,'out',l==='en'?'en':''),'demo-git',1);await c.close()}
 };
 return S},3);
export const scenes=['local','commit','pr','demo-git'];
