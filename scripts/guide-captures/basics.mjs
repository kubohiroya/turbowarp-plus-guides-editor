// SPDX-License-Identifier: MPL-2.0
// 作例と Ball Demo を開いて撮る場面。
import {run,context,open,ready,shot,shown,btn,REPO} from './browser.mjs';import {prepare,sample,T} from './samples.mjs';import fs from 'node:fs/promises';
const L={ja:{split:'パネルを横に分割',layout:'編集パネルのレイアウト',calls:'呼び出し関係',msg:'メッセージ',cos:'コスチューム画像',snd:'音',fn:'ハット・関数一覧',vars:'プロパティ',stage:'ステージ',how:'コードの表示方法',z:/行順で縦に表示/,runMenu:'実行画面の開き方',tab:'タブで表示',list:'変数一覧',panel:'パネル',codeMenu:'コード',zMenu:/行順で縦に表示/},
en:{split:'Split right',layout:'Editor panel layout',calls:'Calls',msg:'Messages',cos:'Costumes',snd:'Sounds',fn:'Hats and functions',vars:'Properties',stage:'Stage',how:'Code layout',z:/View by row/,runMenu:'Run view opening options',tab:'Show in a tab',list:'Variable list',panel:'Panels',codeMenu:'Code',zMenu:/View by row/}};
export const capture=async(wanted,langs)=>{await prepare();await run(wanted,langs,(b,l)=>{const s=L[l],t=T[l],W=(p,ms=1300)=>p.waitForTimeout(ms);
 const view=(p,n,i=0)=>p.getByRole('tab',{name:n,exact:true}).filter({visible:true}).nth(i).click();
 const sprite=async(p,name)=>{await p.locator(`[title="${name}"]:visible`).last().click();await W(p)};
 const split=async p=>{await btn(p,s.layout).click();await W(p,500);await shown(p,s.split).last().click();await W(p,2000)};
 const wheel=async(p,x,y,dx,dy)=>{await p.mouse.move(x,y);await p.mouse.wheel(dx,dy);await W(p)};
 const calm=async p=>{await p.mouse.move(950,20);await W(p,700)};
 const S={
 async minimap(c){const p=await open(c,l,sample('main',l));await ready(p);await wheel(p,900,600,-60,-70);await p.mouse.move(700,560);await W(p);await shot(p,l,'minimap-current');
  await shown(p,s.codeMenu).first().click();await W(p,500);await shown(p,s.zMenu).last().click();await W(p,1500);await p.mouse.move(900,700);await W(p);await shot(p,l,'zn-layout')},
 async messages(c){const p=await open(c,l,sample('main',l));await ready(p);await sprite(p,t.ball);await view(p,s.msg);await W(p,1500);await calm(p);await shot(p,l,'messages-sprite');
  await p.locator(`button:visible`,{hasText:s.stage}).last().click();await W(p);await view(p,s.msg);await W(p,1500);await calm(p);await shot(p,l,'messages-stage')},
 async calls(c){const p=await open(c,l,sample('calls',l));await ready(p);await view(p,s.calls);await W(p,2500);await p.mouse.move(700,600);await W(p);await shot(p,l,'call-graph-current')},
 async functions(c){const p=await open(c,l,sample('functions',l));await ready(p);await view(p,s.fn,0);await W(p,1500);await shown(p,t.jump).first().click();await W(p,2000);await calm(p);await shot(p,l,'sprite-functions')},
 async media(c){const p=await open(c,l,sample('media',l));await ready(p);await split(p);await view(p,s.cos,0);await W(p);await view(p,s.snd,1);await W(p,1500);await calm(p);await shot(p,l,'media-panes');
  const q=await open(await context(b,l),l,sample('media',l));await q.setViewportSize({width:1920,height:1000});await ready(q);await split(q);await view(q,s.snd,1);await W(q);await view(q,s.cos,0);await W(q,1500);await calm(q);await shot(q,l,'local-media-panes')},
 async ball(c){const p=await open(c,l,await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));await ready(p);
  await btn(p,s.runMenu).click();await W(p,500);await shown(p,s.tab).last().click();await W(p,2500);await calm(p);await shot(p,l,'local-stage-workspace');
  const ls=p.locator(`[title="${s.layout}"]:visible`);await ls.last().click();await W(p,800);await shot(p,l,'stage-tab')},
 async props(c){const p=await open(c,l,await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));await ready(p);await split(p);await view(p,s.vars,0);await W(p,1500);await calm(p);await shot(p,l,'properties-variables')},
 async varpanel(c){if(l!=='ja')return;const p=await open(c,l,await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));await ready(p);await split(p);await view(p,s.vars,0);await W(p,1500);
  for(const v of ['speed','route']){await p.locator(`input[aria-label="「${v}」を「変数一覧」に表示"]:visible`).first().click();await W(p,1500);}
  await shown(p,s.panel).first().click();await W(p,500);await shown(p,s.list).first().hover();await W(p,700);await shown(p,s.tab).last().click();await W(p,2000);
  await btn(p,s.runMenu).click();await W(p,500);await shown(p,s.tab).last().click();await W(p,2500);await calm(p);await shot(p,l,'variable-panel',{clip:{x:0,y:0,width:1440,height:790}})},
 async menu(c){const p=await open(c,l);await ready(p);await shown(p,l==='ja'?'ファイル':'File').first().click();await W(p,500);await shown(p,l==='ja'?'別の場所から開く':'Open from Another Location').last().hover();await W(p,900);await shot(p,l,'current-open-folder',{clip:{x:0,y:0,width:1440,height:960}})},
 async guide(c){if(l!=='ja')return;const p=await open(c,l,await fs.readFile(REPO+'/docs/features/samples/editor-guide.sb3'));await p.setViewportSize({width:1700,height:1100});await ready(p);
  await p.evaluate(()=>vm.greenFlag());await W(p,2500);await shot(p,l,'editor-guide-search');
  await p.getByRole('combobox',{name:'作品全体を検索'}).click();await W(p,3500);await p.keyboard.press('Escape');await p.mouse.click(1300,900);await W(p,500);await p.keyboard.press('g');await W(p,2500);await p.mouse.move(1300,900);await W(p,900);await shot(p,l,'editor-guide-workspace')},
 async diag(c){const {project,bad}=await import('./diagnostic-project.mjs');const ja=l==='ja';
  const run=async p=>{await p.getByRole('button',{name:ja?'すべて有効にして実行':'Enable all and run',exact:true}).click();await W(p,5000)};
  const p=await open(c,l,project());await run(p);await shown(p,ja?'ファイル':'File').first().click();await W(p,500);await shown(p,ja?'作品の設定':'Project Settings').last().hover();await W(p,900);
  await shown(p,ja?'作品のプロパティ':'Project Properties').last().click();await W(p,1200);await p.getByRole('button',{name:ja?/作品の診断/:/Diagnostics/}).click();await W(p,1200);
  await shown(p,'plusfixture').last().click();await W(p,800);await shot(p,l,'project-diagnostics');
  const q=await open(await context(b,l),l,bad());await run(q);await q.getByRole('button',{name:ja?'詳細ログを表示':'View detailed log'}).click();await W(q,1200);
  await q.locator('dialog[open],[role=dialog]').last().locator('li summary').first().click();await W(q,500);await shot(q,l,'project-diagnostics-failure')},
 // 変数に値を入れるブロックの直前で止め、「スレッド」を表示する。ブロックの並びが出るように、コンパイラーを切る。
 async debugger(c){if(l!=='ja')return;const p=await open(c,l,await fs.readFile(REPO+'/docs/features/samples/editor-guide.sb3'));await p.setViewportSize({width:1440,height:960});await ready(p);
  await p.evaluate(()=>vm.setCompilerOptions({enabled:false}));await shown(p,s.panel).first().click();await W(p,500);await shown(p,'デバッガー').first().hover();await W(p,700);await shown(p,s.tab).last().click();await W(p,2500);
  const at=await p.evaluate(()=>{const ws=(window.Blockly||window.ScratchBlocks).getMainWorkspace(),r=ws.getTopBlocks(true).find(b=>b.type==='event_whenflagclicked').getNextBlock().getSvgRoot().getBoundingClientRect();return [r.x+12,r.y+40]});
  await p.mouse.click(...at,{button:'right'});await W(p);await shown(p,'このブロックにブレークポイントを設定').last().click();await W(p);await p.evaluate(()=>vm.greenFlag());await W(p,2000);await shown(p,'スレッド').first().click();await W(p,1000);
  await p.mouse.move(760,20);await W(p,700);await shot(p,l,'debugger-tab-046')},
 };
 return Object.fromEntries(Object.entries(S).map(([k,f])=>[k,async()=>{const c=await context(b,l);await f(c);await c.close()}]));
})};
export const scenes=['minimap','messages','calls','functions','media','ball','props','varpanel','menu','guide','diag','debugger'];
