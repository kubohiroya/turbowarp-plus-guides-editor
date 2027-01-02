// SPDX-License-Identifier: MPL-2.0
// 「画面を操作した後」の図を作り、台詞に付ける：npm run figures:screens [-- 単元ID ...] [-- --locale=en]
//
// 定義は scripts/screen-figures.mjs。実際の Plus Editor で steps の操作をして、出た画面を ui-svg.mjs でSVGに写す。
// text は図の中に出ているはずの文字。出ていなければ、図を作らずに止まる。
// 先に npm i --no-save playwright が要る。PLUS_EDITOR_URL と CHROMIUM で使うものを変えられる。
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {screensFor} from './screen-figures.mjs';
import {screen} from './ui-svg.mjs';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
import {describe,publish} from '@kubohiroya/turbowarp-plus-guides-template/src/attach-figure.mjs';
import {translatedUnits} from './locale-lessons.mjs';
import {localeArgument,wording} from './locale.mjs';
const {chromium}=await import('playwright').catch(()=>createRequire(import.meta.url)('playwright'));
const editor=process.env.PLUS_EDITOR_URL||'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html';
// 英語版は、英語の画面で docs/en の作品を操作する。画面の言葉は対訳表（practice/figures.yml）にある。
const locale=localeArgument(process.argv),t=await wording(process.cwd(),locale,['sprites','figures']),screens=screensFor(t);
const translated=locale&&new Set((await translatedUnits(process.cwd(),locale)).map(l=>l.id));
const only=new Set(process.argv.slice(2).filter(a=>!a.startsWith('--'))),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const course=JSON.parse(await fs.readFile('story/course.json','utf8'));
const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});
/** 会話用の作品から、練習用スプライトだけの作品を作る（open に practice:単元ID と書く）。extension は、作品が使う見本の機能拡張。 */
async function practice(id,extension){
 // Scene references need the bundled extension and its relation metadata.
 if(id==='chapter_11_10')return fs.readFile(`docs/${locale?locale+'/':''}work/${id}-4.0.sb3`);
 const files=unzipSync(await fs.readFile(`docs/${locale?locale+'/':''}work/${id}-4.0.sb3`)),project=JSON.parse(strFromU8(files['project.json'])),[stage,...sprites]=project.targets,sprite=sprites.find(t=>Object.keys(t.blocks).length);
 Object.assign(stage,{blocks:{},comments:{},variables:{},lists:{},broadcasts:stage.broadcasts});Object.assign(sprite,{layerOrder:1,visible:true});
 const targets=[stage,sprite];
 // 作品で使っていない機能拡張は読み込まれないので、ブロックを一つ置く。
 if(extension)sprite.blocks.extension={opcode:`${extension.id}_${extension.opcode}`,next:null,parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:0,y:600};
 if(id==='chapter_11_2'||id==='chapter_11_3'){
  const partner=sprites.find(s=>s.name===t('練習相手'));
  targets.push({...partner,layerOrder:2});
 }
 const keep=new Set(targets.flatMap(t=>[...t.costumes,...t.sounds]).map(a=>a.md5ext));
 return Buffer.from(zipSync({...Object.fromEntries(Object.entries(files).filter(([n])=>keep.has(n))),'project.json':strToU8(JSON.stringify({targets,monitors:[],extensions:extension?[extension.id]:[],...(extension?.url?{extensionURLs:{[extension.id]:extension.url}}:{}),meta:{semver:'3.0.0',vm:'0.2.0',agent:'screen figure'}}))}));
}
/** 部品（または四角）を全部含む範囲。 */
async function around(list,pad=0){
 const boxes=await Promise.all([list].flat().map(async x=>{x=await x;return typeof x?.boundingBox==='function'?await x.boundingBox():x}));assert.ok(boxes.every(Boolean),'not visible');
 const x=Math.min(...boxes.map(b=>b.x))-pad,y=Math.min(...boxes.map(b=>b.y))-pad;
 return {x,y,width:Math.max(...boxes.map(b=>b.x+b.width))+pad-x,height:Math.max(...boxes.map(b=>b.y+b.height))+pad-y};
}
try{
 for(const [id,byAnchor] of Object.entries(screens)){
  if(only.size&&!only.has(id)||translated&&!translated.has(id))continue;
  const lesson=course.lessons.find(l=>l.id===id);assert.ok(lesson,id);
  // 同じ単元の図は、同じ画面で続けて操作して作る。
  let page,context;
  for(const [anchor,original] of Object.entries(byAnchor)){
   const f=await describe(locale,id,anchor,original);
   if(!page||f.open){
    await context?.close();context=await browser.newContext({viewport:f.viewport??{width:1280,height:800},locale:locale??'ja'});
    // どの機械で作っても、メニューのキーを Ctrl で写す。
    await context.addInitScript(()=>{Object.defineProperty(navigator,'platform',{get:()=>'Win32'});Object.defineProperty(navigator,'userAgentData',{get:()=>undefined});const ua=navigator.userAgent.replace(/\(Mac[^)]*\)/,'(Windows NT 10.0; Win64; x64)');Object.defineProperty(navigator,'userAgent',{get:()=>ua})});
    if(process.env.FIGURE_ROUTES)await (await import(process.env.FIGURE_ROUTES)).routes(context);
    page=await context.newPage();
    const url=new URL(editor);url.searchParams.set('lang',locale??'ja');
    if(f.open&&f.open!==true){const bytes=f.open.startsWith('practice:')?await practice(f.open.slice(9),f.extension):await fs.readFile(f.open);await page.route('https://result-figure.invalid/**',r=>r.fulfill({body:bytes,headers:{'access-control-allow-origin':'*'}}));url.searchParams.set('project_url','https://result-figure.invalid/'+encodeURIComponent(f.open.startsWith('practice:')?t('練習')+'.sb3':f.open.split('/').pop()))}
    if(f.extension?.url)await page.route(f.extension.url,r=>r.fulfill({body:f.extension.source,contentType:'text/javascript; charset=utf-8',headers:{'access-control-allow-origin':'*'}}));
    await f.before?.(page);
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(ask=>(window.vm?.runtime.targets.length>1&&document.querySelector('.blocklyBlockCanvas'))||document.body?.innerText.includes(ask),t('この作品は機能拡張を使います'),{timeout:180000});await page.waitForTimeout(2500);
   }
   const shots=[f.steps].flat(),parts=[],done=[];
   for(const step of shots){
    const s=await step(page);if(s.done)done.push(s.done);if(s.page)page=s.page;await page.waitForTimeout(s.wait??500); // 新しいタブで開いたら、以後はそのタブを写す。
    const clip=await around(s.clip,s.pad??0),marks=await Promise.all((s.marks??[]).map(m=>around(m)));
    const r=await page.evaluate(screen,{clip,marks});if(process.env.FIGURE_CHECK)await page.screenshot({path:process.env.FIGURE_CHECK+'/'+id+'-'+anchor+'-'+parts.length+'.png',clip});
    if(r.skipped.length)console.log('  写せない部品:',[...new Set(r.skipped)].join(' / '));
    const solid=x=>x.replace(/\s/g,''),plain=solid(r.svg.replace(/<[^>]*>/g,''));for(const x of s.text??[])assert.ok(plain.includes(solid(t(x))),`${id} ${anchor}: 「${t(x)}」がない`);
    parts.push({...r,label:s.label&&t(s.label)});
   }
   for(const s of done)await s();
   let y=0,body='';const w=Math.ceil(Math.max(...parts.map(p=>p.width))+8);
   for(const p of parts){y+=4;if(p.label){body+=`<text x="6" y="${y+16}" font-family="sans-serif" font-size="16" font-weight="bold" fill="#24384a">${esc(p.label)}</text>`;y+=24}
    body+=p.svg.replace(/^<svg xmlns="[^"]*" /,`<svg x="4" y="${y}" `);y+=p.height+4}
   const h=Math.ceil(y),svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(f.alt)}"><title>${esc(f.caption)}</title><rect width="${w}" height="${h}" fill="#f9f9f9"/>${body}</svg>\n`;
   await publish({course,lesson,anchor,svg,figure:f,locale});console.log(id,anchor,w+'x'+h,Math.round(svg.length/1024)+'KB');
  }
  await context.close();
 }
}finally{await browser.close()}
