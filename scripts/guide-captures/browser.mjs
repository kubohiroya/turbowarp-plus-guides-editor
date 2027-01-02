// SPDX-License-Identifier: MPL-2.0
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
export {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
export const REPO=fileURLToPath(new URL('../..',import.meta.url)).replace(/\/$/,'');
export const SITE='https://kubohiroya.github.io/turbowarp-plus-editor/';
/** 出力と控えの置き場所（Git の管理外）。 */
export const WORK=REPO+'/.tmp/guide-captures';
export const md5=b=>createHash('md5').update(b).digest('hex');
// Mac では GPU で描く。ソフトウェアで描くより、1コマが10倍ほど速い。
const GPU=process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
export async function launch(){const b=await chromium.launch({headless:true,args:[...GPU,'--enable-experimental-web-platform-features']});return b}
export async function context(b,lang,viewport={width:1440,height:1000},deviceScaleFactor=1){
 const c=await b.newContext({viewport,locale:lang==='ja'?'ja-JP':'en-US',timezoneId:'Asia/Tokyo',deviceScaleFactor});c.setDefaultTimeout(15000);await cached(c);return c}
export async function ready(p){await p.waitForFunction(()=>window.vm?.runtime.targets.length>0&&document.querySelector('.blocklyBlockCanvas'),null,{timeout:60000});await p.waitForTimeout(2500)}
export async function open(c,lang,sb3,name='project.sb3',site=SITE){
 const p=await c.newPage();const u=new URL(site+'editor.html');u.searchParams.set('lang',lang);
 if(sb3){await p.route('https://figure.invalid/**',r=>r.fulfill({body:Buffer.from(sb3),headers:{'access-control-allow-origin':'*'}}));u.searchParams.set('project_url','https://figure.invalid/'+encodeURIComponent(name))}
 await p.goto(u.href,{waitUntil:'domcontentloaded'});return p}
export const shown=(p,t,exact=true)=>p.getByText(t,{exact}).filter({visible:true});
export const btn=(p,t)=>p.locator(`[title="${t}"]:visible,[aria-label="${t}"]:visible`).first();
export async function shot(p,lang,name,opt={}){const f=path.join(WORK,'out',lang==='en'?'en':'',name+'.png');await fs.mkdir(path.dirname(f),{recursive:true});await p.screenshot({path:f,...opt});console.log('shot',lang,name)}
export const rest=async p=>{const s=p.viewportSize();await p.mouse.move(s.width-400,s.height-15);await p.waitForTimeout(700)};
/** 失敗したときの画面を残す。 */
export async function failed(b,name,l,e){console.error('FAIL',l,name,e.message.slice(0,900));process.exitCode=1;await fs.mkdir(WORK+'/failed',{recursive:true});for(const c of b.contexts())for(const [i,p] of c.pages().entries())await p.screenshot({path:`${WORK}/failed/${name}-${l}-${i}.png`}).catch(()=>{})}
/** 選ばれた場面を、言語ごとに別のブラウザーで順に操作する。 */
export async function run(wanted,langs,scenes,n=4){await Promise.all(langs.map(async l=>{const b=await launch();try{const S=scenes(b,l);await pool(wanted.map(k=>async()=>{try{await S[k]()}catch(e){await failed(b,k,l,e)}}),n)}finally{await b.close()}}))}

/** 公開中の配布ファイルを版ごとに保存し、変更せずに返す。 */
export const info=await (await fetch(SITE+'build-info.json',{cache:'no-store'})).json();
export const CACHE=WORK+'/cache/'+info.siteRevision;const mem=new Map();
export function fetchFile(u){const k=u.origin+u.pathname;if(!mem.has(k))mem.set(k,(async()=>{const f=CACHE+'/'+md5(k);try{return JSON.parse(await fs.readFile(f+'.json','utf8')).status===200&&{type:JSON.parse(await fs.readFile(f+'.json','utf8')).type,body:await fs.readFile(f)}}catch{}
 const r=await fetch(k);if(!r.ok)return {status:r.status,body:Buffer.alloc(0),type:'text/plain'};const body=Buffer.from(await r.arrayBuffer()),type=r.headers.get('content-type');await fs.mkdir(CACHE,{recursive:true});await fs.writeFile(f,body);await fs.writeFile(f+'.json',JSON.stringify({k,type,status:200}));return {body,type}})());return mem.get(k)}
async function cached(c){await c.route(SITE+'**',async r=>{if(r.request().method()!=='GET')return r.continue();const x=await fetchFile(new URL(r.request().url()));await r.fulfill({status:x.status??200,body:x.body,headers:{'content-type':x.type,'access-control-allow-origin':'*'}}).catch(()=>{})})}
export async function pool(jobs,n=4){const q=[...jobs];await Promise.all(Array.from({length:n},async()=>{for(let j;(j=q.shift());)await j()}))}
