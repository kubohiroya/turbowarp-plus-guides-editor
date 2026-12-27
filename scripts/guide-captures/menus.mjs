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
 };
 return Object.fromEntries(Object.entries(S).map(([n,f])=>[n,async()=>{const {viewport,clip}=records[(j?'':'en/')+n+'.png'];const c=await context(b,l,viewport),p=await open(c,l);await ready(p);const d=await f(p);
  await shot(d??p,l,n,d||!clip?{}:{clip});await c.close()}]));
});
export const scenes=['plus-workspace-current','code-menu','edit-menu','plus-menu','record-menu','stage-menu-current','layout-menu','panel-menu','new-project-dialog','save-as-dialog','extensions-dialog','project-data-dialog','export-dialog'];
