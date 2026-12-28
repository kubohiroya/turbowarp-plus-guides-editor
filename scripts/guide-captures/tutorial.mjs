// SPDX-License-Identifier: MPL-2.0
// Ball Demo の案内（docs/features/ball-demo/images、出力は tutorial/<言語>-<名前>）のうちメニューバー全体が写る6場面と、録画の設定、データ構造の観察。
import {run,context,open,ready,shot,shown,btn,REPO,SITE} from './browser.mjs';import fs from 'node:fs/promises';
const X={ja:{vars:'変数',edit:'編集',code:'コード',layout:'コードの表示方法',script:'スクリプト全体',copy:'コピー',dup:'複製',paste:/^貼り付け/,arrange:'スクリプトを一列に並べる…',part:'画面の一部を録画',rec:'録画',ball2:'ボール2'},
en:{vars:'Variables',edit:'Edit',code:'Code',layout:'Code layout',script:'Entire Script',copy:'Copy',dup:'duplicate',paste:/^Paste/,arrange:'Arrange scripts in one row or column…',part:'Record part of the screen',rec:'Record',ball2:'ボール2'}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms),name=n=>`tutorial/${l}-${n}`;
 const demo=async(width,height)=>{const c=await context(b,l,{width,height}),p=await open(c,l,await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));await ready(p);return p},end=p=>p.context().close();
 const vars=async p=>{await p.getByRole('tab',{name:s.vars,exact:true}).filter({visible:true}).first().click();await W(p,1500)};
 // スペースキーのハット（作品で最後に置かれたスクリプト）を右クリックする。
 const space=async p=>{const id=await p.evaluate(()=>Object.values(vm.editingTarget.blocks._blocks).find(x=>x.opcode==='event_whenkeypressed'&&x.fields.KEY_OPTION.value==='space').id),h=await p.locator(`.blocklyBlockCanvas [data-id="${id}"]:visible`).first().boundingBox();await p.mouse.click(h.x+h.width-14,h.y+22,{button:'right'});await W(p)};
 const S={
 async 'tutorial-variables'(){const p=await demo(1440,900);await vars(p);await p.mouse.move(700,800);await W(p);await shot(p,l,name('variables'));
  await p.getByText('route',{exact:true}).filter({visible:true}).first().hover();await W(p);await shot(p,l,name('list-table'));await end(p)},
 async 'tutorial-layout-menu'(){const p=await demo(1520,900);await p.mouse.click(620,700,{button:'right'});await W(p);await shown(p,s.layout).last().hover();await W(p);await shot(p,l,name('layout-menu'));await end(p)},
 async 'tutorial-rearrange'(){const p=await demo(1360,850);await shown(p,s.code).first().click();await W(p,600);await shown(p,s.arrange).last().click();await W(p,1500);const d=p.locator('dialog[open],[role=dialog]:visible').last();await d.locator('select').first().selectOption({index:1});await W(p,1500);await shot(p,l,name('rearrange'));await end(p)},
 async 'tutorial-copy'(){const p=await demo(1520,900);await space(p);await shown(p,s.script).last().hover();await W(p);await shown(p,s.copy).last().hover();await W(p);await shot(p,l,name('copy'));await shown(p,s.copy).last().click();await W(p);
  await p.locator('[title="ボール"]:visible').first().click({button:'right'});await W(p);const dup=shown(p,s.dup).last();await dup.hover();await dup.click();await W(p,2500);
  await p.mouse.click(620,700,{button:'right'});await W(p);await p.getByText(s.paste).filter({visible:true}).last().hover();await W(p);await shot(p,l,name('paste'));await end(p)},
 async 'screen-recording'(){const c=await context(b,l,{width:1024,height:768}),p=await c.newPage(),u=new URL(SITE+'editor.html?lang='+l);
  if(l==='en'){u.searchParams.set('record','gif');u.searchParams.set('record_seconds','8')}
  await p.route('https://figure.invalid/**',async r=>r.fulfill({body:await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'),headers:{'access-control-allow-origin':'*'}}));u.searchParams.set('project_url','https://figure.invalid/project.sb3');
  await p.goto(u.href,{waitUntil:'domcontentloaded'});await ready(p);if(l==='ja'){await btn(p,s.rec).click();await W(p);await shown(p,s.part,false).last().click()}await W(p,1500);await shot(p,l,'screen-recording');await c.close()},
 // 第16-2単元の操作待ちに沿って、配列の記録を終えるまで進める。図は日英で共用する。
 async 'data-inspector'(){if(l!=='ja')return;const c=await context(b,l,{width:1366,height:768}),p=await c.newPage(),u=new URL(SITE+'editor.html?lang=ja&autoplay=1&screen=editor');c.setDefaultTimeout(40000);
  await p.route('https://figure.invalid/**',async r=>r.fulfill({body:await fs.readFile(REPO+'/docs/work/chapter_16_2-4.0.sb3'),headers:{'access-control-allow-origin':'*'}}));u.searchParams.set('project_url','https://figure.invalid/chapter_16_2-4.0.sb3');await p.goto(u.href,{waitUntil:'domcontentloaded'});
  await p.locator('.plus-tutorial-toolbar:visible').first().waitFor();const {operationWaits}=JSON.parse(await fs.readFile(REPO+'/story/lessons/chapter_16_2.presentation.json','utf8')),prompts=Object.values(operationWaits),aside=p.locator('[data-inspector-practice]');
  // 撮影用の配信元から自動再生したときの案内を閉じる。
  const notice=p.getByText('figure.invalid',{exact:false}).last();await notice.waitFor();await notice.locator('xpath=ancestor-or-self::*[descendant::button][1]').locator('button').last().click();
  for(let n=1;n<=7;n++){await p.waitForFunction(n=>!document.querySelector('[data-inspector-practice]')&&document.body.innerText.includes('('+n+'/11)'),n);const g=await p.locator('[data-gui-stage] canvas').first().boundingBox();await p.mouse.click(g.x+16,g.y+g.height*.43)}
  await aside.getByText(prompts[0].message,{exact:false}).waitFor();await shown(p,'パネル').first().click();await W(p,600);await shown(p,'データ構造の観察').last().click();await W(p,600);await p.getByRole('menuitemradio',{name:'タブで表示',exact:true}).click();
  const i=p.locator('#tw-operation-history');if((await i.locator('#target').innerText()).trim()!=='Lab'||await i.locator('#name').inputValue()!=='numbers')throw Error('観察の対象が違う');await i.locator('#record').click();
  await aside.getByText(prompts[1].message,{exact:false}).waitFor();await i.locator('#values .cell').nth(2).waitFor();await i.locator('#record').click();
  await p.waitForFunction(()=>!document.querySelector('[data-inspector-practice]')&&document.body.innerText.includes('(8/11)'));await W(p,2500);
  const cells=await i.locator('#values .cell').evaluateAll(x=>x.map(c=>c.title));if(cells.join()!=='2,1,3')throw Error('配列が違う: '+cells);await shot(p,l,'data-inspector');await c.close()},
 };
 return S},2);
export const scenes=['tutorial-variables','tutorial-layout-menu','tutorial-rearrange','tutorial-copy','screen-recording','data-inspector'];
