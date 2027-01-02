// SPDX-License-Identifier: MPL-2.0
// 操作動画の書き出し。ffmpeg が要る。
import fs from 'node:fs/promises';import {execFileSync} from 'node:child_process';
/** 画面の一部（最初は 1200x800、3:2）を 25 fps、1080x720 の動画にする。カーソルと押した位置を描き足す。 */
export async function film(p,dir,clip={x:0,y:0,width:1200,height:800}){await fs.rm(dir,{recursive:true,force:true});await fs.mkdir(dir,{recursive:true});let n=0,at={x:600,y:500};const list=[],W=1/25;
 /** カーソルを置く。別のページへ移ったあとにも呼ぶ。 */
 const arm=()=>p.evaluate(()=>{const c=document.createElement('div');c.id='film-cursor';c.style.cssText='position:fixed;z-index:2147483647;left:0;top:0;pointer-events:none;width:0;height:0';c.popover='manual';
  c.innerHTML='<svg width="26" height="34" style="position:absolute;left:0;top:0;overflow:visible"><circle r="16" fill="#ff4c4c" opacity="0"/><path d="M0 0V24L6 18.5L10 28L14 26.3L10 17H18Z" fill="#111" stroke="#fff" stroke-width="1.6"/></svg>';document.documentElement.append(c)});
 await arm();
 const put=down=>p.evaluate(({at,down})=>{const c=document.getElementById('film-cursor');if(c.matches(':popover-open'))c.hidePopover();c.showPopover();Object.assign(c.style,{inset:'auto',left:at.x+'px',top:at.y+'px',margin:0,border:0,padding:0,overflow:'visible',background:'none'});c.querySelector('circle').setAttribute('opacity',down?.35:0)},{at,down});
 /** 別ウィンドウ w を、この画面に重ねて写す。w がなければ消す。 */
 const over=async(w,box)=>{const src=w&&'data:image/png;base64,'+(await w.screenshot()).toString('base64');await p.evaluate(async({src,box})=>{let d=document.getElementById('film-window');if(!src)return d?.remove();
   if(!d){d=document.createElement('div');d.id='film-window';d.popover='manual';d.style.cssText=`position:fixed;inset:auto;left:${box.x}px;top:${box.y}px;width:${box.width}px;margin:0;padding:0;border:0;border-radius:10px;overflow:hidden;background:#e4e6ec;box-shadow:0 14px 50px #0008;pointer-events:none`;d.innerHTML='<div style="height:26px;display:flex;gap:8px;align-items:center;padding-left:12px">'+['#ff5f57','#febc2e','#28c840'].map(c=>`<i style="width:12px;height:12px;border-radius:50%;background:${c}"></i>`).join('')+'</div><img style="display:block;width:100%">';document.documentElement.append(d);d.showPopover()}
   const i=d.querySelector('img');i.src=src;await i.decode()},{src,box})};
 /** 作品の時計。clockwork を仕込んだ画面で呼ぶと、作品は動画に写した時間だけ進む。over=[window,box] なら、別ウィンドウも毎回写す。 */
 let clock=null;const setClock=async o=>{if(!clock)await p.evaluate(()=>filmStop());clock=o};
 const frame=async(s,down=false)=>{await put(down);if(clock)await over(...clock.over??[]);const f=`${dir}/${String(n++).padStart(4,'0')}.png`;await p.screenshot({path:f,clip});list.push(`file '${f}'\nduration ${s.toFixed(3)}`);if(clock)await p.evaluate(s=>filmRun(s*1000),s)};
 const go=async(to,down=false)=>{const from=at;for(let i=1;i<=12;i++){const k=i/12,e=k*k*(3-2*k);at={x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e};await p.mouse.move(at.x,at.y);await frame(W*1.5,down)}};
 /** 押しているキーを、左下に表示する。空の文字で消す。 */
 const key=text=>p.evaluate(({text,clip})=>{let k=document.getElementById('film-key');k?.remove();if(!text)return;k=document.createElement('div');k.id='film-key';k.popover='manual';k.textContent=text;k.style.cssText=`position:fixed;inset:auto;left:${clip.x+clip.width*.08}px;top:${clip.y+clip.height*.86}px;margin:0;border:0;padding:10px 18px;border-radius:10px;background:#1f2a44;color:#fff;font:bold 22px system-ui,sans-serif;z-index:2147483646;pointer-events:none`;document.documentElement.append(k);k.showPopover()},{text,clip});
 return {hold:s=>frame(s),go,key,arm,clock:setClock,
  /** 画面の座標を押す。 */
  async press(to,button='left'){await go(to);await frame(.2);await frame(.2,true);await p.mouse.click(to.x,to.y,{button})},
  async drag(from,to){await go(from);await frame(.2);await p.mouse.down();await go(to,true);await frame(.3,true);await p.mouse.up()},
  async click(x){const b=await x.boundingBox(),from=at,to={x:b.x+Math.min(b.width/2,60),y:b.y+b.height/2};for(let i=1;i<=12;i++){const k=i/12,e=k*k*(3-2*k);at={x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e};await p.mouse.move(at.x,at.y);await frame(W*1.5)}
   await frame(.2);await frame(.2,true);await x.click()},
  async type(text){for(const c of text){await p.keyboard.type(c);await frame(.12)}},
  async save(out,name,poster=3){await fs.mkdir(out,{recursive:true});list.push(list.at(-1).split('\n')[0]);await fs.writeFile(dir+'/list.txt',list.join('\n'));const mp4=`${out}/${name}.mp4`;
   execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',dir+'/list.txt','-vf','fps=25,scale=1080:720:flags=lanczos,format=yuv420p','-c:v','libx264','-crf','23','-preset','slow','-movflags','+faststart','-an',mp4]);
   execFileSync('ffmpeg',['-v','error','-y','-sseof',String(-poster),'-i',mp4,'-frames:v','1','-q:v','3',`${out}/${name}.jpg`]);console.log('film',mp4)}}}
/** 開く前の画面に、作品の時計を止めたり進めたりする仕組みを入れる。 */
export const clockwork=c=>c.addInitScript(()=>{const real=performance.now.bind(performance),date=Date.now.bind(Date);let lost=0,stopped=null;const gone=()=>lost+(stopped===null?0:real()-stopped);
 performance.now=()=>real()-gone();Date.now=()=>Math.round(date()-gone());
 window.filmStop=()=>{if(stopped===null){stopped=real();vm.runtime.frameLoop.stop()}};
 window.filmRun=async ms=>{lost+=real()-stopped;stopped=null;vm.runtime.frameLoop.start();await new Promise(r=>setTimeout(r,ms));filmStop()}});
