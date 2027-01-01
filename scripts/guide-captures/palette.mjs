// SPDX-License-Identifier: MPL-2.0
// ブロックパレットの編集画面と、別ウィンドウのブロックパレットエディタ。
import {run,context,open,ready,shot,shown} from './browser.mjs';
const X={ja:{panel:'パネル',editor:'ブロックパレットエディタ',window:'別ウィンドウで表示',edit:'編集',search:'ブロックを検索',word:'もし',groups:['動き','音','イベント','制御']},
en:{panel:'Panels',editor:'Block palette editor',window:'Show in a separate window',edit:'Edit',search:'Search blocks',word:'if',groups:['Motion','Sound','Events','Control']}};
export const capture=(wanted,langs)=>run(wanted,langs,(b,l)=>{const s=X[l],W=(p,ms=900)=>p.waitForTimeout(ms);return {
 async 'palette-popout'(){const c=await context(b,l),p=await open(c,l);await ready(p);await shown(p,s.panel).first().click();await W(p,500);await shown(p,s.editor).last().click();await W(p,600);
  const [w]=await Promise.all([c.waitForEvent('page'),shown(p,s.window).last().click()]);await w.setViewportSize({width:795,height:710});await W(w,3500);await w.locator('[data-group-id=motion]:visible,[title="'+s.groups[0]+'"]:visible,[aria-label="'+s.groups[0]+'"]:visible').last().click();await W(w,1500);await w.mouse.move(700,690);await W(w,500);await shot(w,l,'palette-popout');await c.close()},
// 自分のパレットを足し、4つのグループをドラッグして、右のパレットで制御を開く。
 async 'palette-menu'(){const c=await context(b,l),p=await open(c,l);await ready(p);await p.locator('.tw-palette-menu-button:visible').first().click();await W(p,600);await shown(p,l==='ja'?'ブロックパレットを切り替える':'Switch the block palette').last().hover();await W(p,800);await shot(p,l,'palette-menu',{clip:{x:780,y:55,width:660,height:570}});await c.close()},
 async 'block-palette-editor'(){const c=await context(b,l),p=await open(c,l);await ready(p);await p.locator('.tw-palette-menu-button:visible').first().click();await W(p,600);await shown(p,s.edit).last().click();await W(p,1500);
  await p.locator('.tw-bpe-add-tab:visible').first().click();await W(p);
  const list=p.locator('.tw-bpe-tab-content:visible .tw-bpe-layout');
  for(const [i,id] of ['motion','sound','events','control'].entries()){const x=await p.locator(`.tw-bpe-source-tile[data-group-id="${id}"]:visible`).first().boundingBox(),to=await list.boundingBox();await p.mouse.move(x.x+x.width/2,x.y+x.height/2);await p.mouse.down();await W(p,400);await p.mouse.move(to.x+to.width*(.17+(i%3)*.33),to.y+30+Math.floor(i/3)*70,{steps:10});await W(p,300);await p.mouse.up();await W(p,600)}
  if(await list.locator('.tw-bpe-tile').count()!==4)throw Error('グループが4つ並んでいない');
  await shown(p,s.groups[3]).last().click();await W(p,1500);await p.mouse.move(600,820);await W(p);await shot(p,l,'block-palette-editor',{clip:{x:116,y:50,width:1324,height:690}});await c.close()},
// 「動き」の小窓で「もし」を検索する。
 async 'palette-search'(){const c=await context(b,l),p=await open(c,l);await ready(p);await shown(p,s.groups[0]).first().click();await W(p,1500);const q=p.getByPlaceholder(s.search).filter({visible:true}).last();await q.fill(s.word);await W(p,1500);await shot(p,l,'palette-search',{clip:{x:100,y:50,width:660,height:555}});await c.close()},
}},2);
export const scenes=['palette-popout','palette-menu','block-palette-editor','palette-search'];
