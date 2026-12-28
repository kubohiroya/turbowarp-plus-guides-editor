// SPDX-License-Identifier: MPL-2.0
// Ball Demo の案内（docs/features/ball-demo/images、出力は tutorial/<言語>-<名前>）のうちメニューバー全体が写る6場面と「プロパティ」が写る場面、録画の設定、データ構造の観察。
import {run,context,open,ready,shot,shown,btn,REPO,SITE} from './browser.mjs';import fs from 'node:fs/promises';
const X={ja:{vars:'プロパティ',edit:'編集',code:'コード',layout:'コードの表示方法',script:'スクリプト全体',copy:'コピー',dup:'複製',paste:/^貼り付け/,arrange:'スクリプトを一列に並べる…',part:'画面の一部を録画',rec:'録画',ball2:'ボール2',stage:'ステージ',add:'新しいスプライト変数を追加',list:'リスト',listName:'新しいリスト名:',create:'作成',item:'項目を追加',save:'保存',editList:'リストを編集：',route:'チェックポイント',items:['スタート','橋','ゴール'],open:'実行画面の開き方',drawer:'引出しで表示',up:'項目 3 を上に移動',editButton:/^(編集|リストを編集)/},
en:{vars:'Properties',edit:'Edit',code:'Code',layout:'Code layout',script:'Entire Script',copy:'Copy',dup:'duplicate',paste:/^Paste/,arrange:'Arrange scripts in one row or column…',part:'Record part of the screen',rec:'Record',ball2:'ボール2',stage:'Stage',add:'Add a new sprite variable',list:'List',listName:'New list name:',create:'Create',item:'Add item',save:'Save',editList:'Edit list: ',route:'Checkpoints',items:['Start','Bridge','Finish'],open:'Run view opening options',drawer:'Show in the drawer',up:'Move item 3 up',editButton:/^Edit/}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms),name=n=>`tutorial/${l}-${n}`;
 const demo=async(width,height)=>{const c=await context(b,l,{width,height}),p=await open(c,l,await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));await ready(p);return p},end=p=>p.context().close();
 const vars=async p=>{await p.getByRole('tab',{name:s.vars,exact:true}).filter({visible:true}).first().click();await W(p,1500)};
 // スペースキーのハット（作品で最後に置かれたスクリプト）を右クリックする。
 const space=async p=>{const id=await p.evaluate(()=>Object.values(vm.editingTarget.blocks._blocks).find(x=>x.opcode==='event_whenkeypressed'&&x.fields.KEY_OPTION.value==='space').id),h=await p.locator(`.blocklyBlockCanvas [data-id="${id}"]:visible`).first().boundingBox();await p.mouse.click(h.x+h.width-14,h.y+22,{button:'right'});await W(p)};
 const at=async(width,height,scale=1)=>{const c=await context(b,l,{width,height},scale),p=await open(c,l,await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));await ready(p);await vars(p);return p};
 const field=(p,n)=>p.getByRole('textbox',{name:n,exact:true}).filter({visible:true}).first(),row=(p,n)=>p.locator('tr:visible').filter({has:p.getByText(n,{exact:true})}).first(),dialog=p=>p.locator('dialog[open]').last(),press=(p,n)=>dialog(p).getByRole('button',{name:n,exact:true}).click();
 const S={
 async 'tutorial-variables'(){const p=await demo(1440,900);await vars(p);await p.mouse.move(700,800);await W(p);await shot(p,l,name('variables'));
  await p.getByText('route',{exact:true}).filter({visible:true}).first().hover();await W(p);await shot(p,l,name('list-table'));await end(p)},
 // 「プロパティ」の節。値は手順どおりに変える。
 async 'tutorial-direction'(){const p=await at(1360,475);const dial=await p.locator('.tw-sprite-properties__dial').boundingBox(),mid=[dial.x+dial.width/2,dial.y+dial.height/2],r=dial.width/2-4;
  await p.mouse.move(mid[0]+r,mid[1]);await p.mouse.down();await p.mouse.move(mid[0]+r*.7,mid[1]-r*.7,{steps:6});await p.mouse.move(mid[0],mid[1]-r,{steps:6});await p.mouse.up();
  if(await p.evaluate(()=>vm.editingTarget.direction)!==0)throw Error('向きが 0 でない');await p.mouse.move(700,20);await W(p);await shot(p,l,name('direction'));await end(p);},
 async 'tutorial-variable-reads'(){const p=await at(1360,560);await row(p,'speed').getByText('1',{exact:true}).first().click();await W(p,1500);await shot(p,l,name('variable-reads'));await end(p);},
 async 'tutorial-global-variables'(){const p=await at(1360,520);await p.locator('button:visible',{hasText:s.stage}).last().click();await W(p);await vars(p);await row(p,'rounds').locator('input[type=checkbox]').nth(1).click();await p.waitForFunction(()=>[...vm.runtime.getMonitorState().values()].some(m=>m.visible&&m.params.VARIABLE==='rounds'));await W(p);await p.mouse.move(700,480);await W(p);await shot(p,l,name('global-variables'));await end(p);},
 async 'tutorial-lists'(){const p=await at(1280,720,2);await row(p,'route').hover();await row(p,'route').getByRole('button',{name:s.editButton}).click();await dialog(p).waitFor();await W(p);
  await dialog(p).locator('textarea').first().fill('checkpoint');await dialog(p).getByRole('button',{name:s.up}).click();await W(p);await shot(p,l,name('list-edit'));await press(p,s.save);await W(p);await row(p,'route').hover();await W(p);await shot(p,l,name('list-saved'));
  await p.mouse.move(700,20);await W(p);await shot(p,l,name('list-create-01-open-panel'));
  await p.getByRole('button',{name:s.add,exact:true}).click();await dialog(p).waitFor();await dialog(p).getByRole('tab',{name:s.list,exact:true}).click();await dialog(p).locator('input[type=text]:visible,input:not([type]):visible').first().fill(s.route);await W(p);
  const clip=async(n,box)=>shot(p,l,name(n),{clip:box});await clip('list-create-02-create-list',await dialog(p).boundingBox());await press(p,s.create);await W(p);
  // 見出しの行と「チェックポイント」の行を含む表の下側を写す。
  const table=async()=>{const x=await row(p,s.route).boundingBox();return {x:x.x,y:x.y+x.height-164,width:x.width,height:164}};
  await row(p,s.route).hover();await W(p);await clip('list-create-03-empty-list',await table());await row(p,s.route).getByRole('button',{name:s.editButton}).click();await dialog(p).waitFor();
  for(const [i,x] of s.items.entries()){await press(p,s.item);await dialog(p).locator('textarea').nth(i).fill(x)}await W(p);await clip('list-create-04-add-items',await dialog(p).boundingBox());await press(p,s.save);await W(p);await row(p,s.route).hover();await W(p);await clip('list-create-05-saved-list',await table());await end(p);},
 async 'tutorial-clone'(){const p=await at(1360,665);await btn(p,s.open).click();await W(p,500);await shown(p,s.drawer).last().click();await W(p,1500);await p.evaluate(()=>{Object.values(vm.editingTarget.variables).find(v=>v.name==='route').value=['checkpoint','bridge','turn','gate','hill','finish']});
  const g=await p.locator('[data-gui-stage] canvas').first().boundingBox();await p.mouse.click(g.x+20,g.y+g.height-20);await p.keyboard.press('c');await p.waitForFunction(()=>vm.runtime.targets.some(t=>!t.isOriginal));await W(p,2600);
  await p.locator('button:visible',{hasText:/^1$/}).first().click();await W(p);await shot(p,l,name('clone'));await end(p)},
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
export const scenes=['tutorial-variables','tutorial-direction','tutorial-variable-reads','tutorial-global-variables','tutorial-lists','tutorial-clone','tutorial-layout-menu','tutorial-rearrange','tutorial-copy','screen-recording','data-inspector'];
