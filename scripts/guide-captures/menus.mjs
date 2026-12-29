// SPDX-License-Identifier: MPL-2.0
// 初期画面から開くメニューとダイアログ。切り抜く範囲は撮影記録に合わせる。
import {run,context,open,ready,shot,shown,btn,REPO} from './browser.mjs';import fs from 'node:fs/promises';
const {additionalCaptures:records}=JSON.parse(await fs.readFile(REPO+'/docs/features/images/capture.json','utf8'));
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const j=l==='ja',t=(a,b)=>j?a:b,W=(p,ms=900)=>p.waitForTimeout(ms);
 const menu=async(p,n)=>{await shown(p,n).first().click();await W(p,600)},sub=async(p,n)=>{await shown(p,n).last().hover();await W(p,800)},pick=async(p,n)=>{await shown(p,n).last().click();await W(p,1500)};
 const F=t('ファイル','File'),dlg=p=>p.locator('dialog[open]').last();
 const S={
 'plus-workspace-current':async p=>{},'code-menu':p=>menu(p,t('コード','Code')),'edit-menu':p=>menu(p,t('編集','Edit')),'plus-menu':async p=>{await p.mouse.click(24,20);await W(p)},
 'record-menu':async p=>{await btn(p,t('録画','Record')).click();await W(p)},'stage-menu-current':async p=>{await btn(p,t('実行画面の開き方','Run view opening options')).click();await W(p)},
 'layout-menu':async p=>{await btn(p,t('編集パネルのレイアウト','Editor panel layout')).click();await W(p)},
 'panel-menu':async p=>{await menu(p,t('パネル','Panels'));await sub(p,t('デバッガー','Debugger'))},
 'new-project-dialog':async p=>{await menu(p,F);await pick(p,t('新しいプロジェクトを作成…','Create New Project…'));return dlg(p)},
 'save-as-dialog':async p=>{await menu(p,F);await pick(p,t('プロジェクトのコピーを保存…','Save a Copy of the Project…'));return dlg(p)},
 'extensions-dialog':async p=>{await menu(p,F);await sub(p,t('作品の設定','Project Settings'));await pick(p,t('機能拡張…','Extensions…'));return dlg(p)},
 'project-data-dialog':async p=>{await menu(p,F);await sub(p,t('作品の設定','Project Settings'));await pick(p,t('組み込みデータ…','Project Data…'));return dlg(p)},
 'export-dialog':async p=>{await menu(p,F);await sub(p,t('書き出し・公開','Export and Publish'));await pick(p,t('書き出し…','Export…'));return dlg(p)},
 'openability-dialog':async p=>{await p.waitForFunction(()=>window.vm.runtime._blockInfo.some(x=>x.id==='kubohiroyakamishibai4'),null,{timeout:60000});await W(p,3000);
  await menu(p,F);await sub(p,t('作品の設定','Project Settings'));await pick(p,t('この作品を開ける環境…','Where This Project Opens…'));const d=dlg(p);await d.locator('li[data-environment="turbowarp"][data-opens="false"]').waitFor();return d},
 };
 // 作品を開いて撮る場面。第1単元の機能拡張は配信元から取得する形で保存してある。カタログで信頼済みなら、許可の確認は出ない。
 const works={'openability-dialog':t('docs/work/','docs/en/work/')+'chapter_01-4.0.sb3'};
 return Object.fromEntries(Object.entries(S).map(([n,f])=>[n,async()=>{const {viewport,clip}=records[(j?'':'en/')+n+'.png'];const c=await context(b,l,viewport),p=await open(c,l,works[n]&&await fs.readFile(REPO+'/'+works[n]));if(works[n])await p.getByRole('button',{name:t('すべて有効にして実行','Enable all and run'),exact:true}).click({timeout:20000}).catch(()=>{});await ready(p);const d=await f(p);
  await shot(d??p,l,n,d||!clip?{}:{clip});await c.close()}]));
});
export const scenes=['plus-workspace-current','code-menu','edit-menu','plus-menu','record-menu','stage-menu-current','layout-menu','panel-menu','new-project-dialog','save-as-dialog','extensions-dialog','project-data-dialog','export-dialog','openability-dialog'];
