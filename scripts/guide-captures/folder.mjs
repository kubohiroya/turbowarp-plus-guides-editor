// SPDX-License-Identifier: MPL-2.0
// OS のフォルダ選択を使わず、ドラッグで受け取ったフォルダを「フォルダを選ぶ」に渡す。
import {ready,shown,SITE} from './browser.mjs';
export async function picker(c){await c.addInitScript(()=>{let d;for(const t of ['dragenter','dragover','drop'])window.addEventListener(t,async e=>{e.preventDefault();e.stopImmediatePropagation();if(t==='drop')d=await e.dataTransfer.items[0].getAsFileSystemHandle()},{capture:true});Object.defineProperty(window,'showDirectoryPicker',{value:async()=>d});Object.defineProperty(window,'figureDir',{get:()=>d?.kind==='directory'})})}
export async function supply(p,dir){const s=await p.context().newCDPSession(p);for(const type of ['dragEnter','dragOver','drop'])await s.send('Input.dispatchDragEvent',{type,x:100,y:100,data:{items:[],files:[dir],dragOperationsMask:1}});await s.detach();await p.waitForFunction(()=>window.figureDir)}
export async function openFolder(c,l,dir,site=SITE){const ja=l==='ja',p=await c.newPage();await p.goto(`${site}editor.html?lang=${l}`);await ready(p);await supply(p,dir);
 await shown(p,ja?'ファイル':'File').first().click();await p.waitForTimeout(500);await shown(p,ja?'別の場所から開く':'Open from Another Location').last().hover();await p.waitForTimeout(700);
 const next=c.waitForEvent('page',{timeout:4000}).catch(()=>null);await shown(p,ja?'フォルダを開く…':'Open Folder…').last().click();const q=await next;
 if(!q){await p.waitForTimeout(3000);return p}
 await q.waitForLoadState();await q.waitForTimeout(3000);const choose=q.getByRole('button',{name:ja?'フォルダを選ぶ':'Choose a folder',exact:true});if(await choose.isVisible()){await supply(q,dir);await choose.click()}
 await q.waitForTimeout(4000);await p.close();return q}
