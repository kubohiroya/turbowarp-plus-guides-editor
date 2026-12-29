// SPDX-License-Identifier: MPL-2.0
// 操作動画の書き出し。ffmpeg が要る。
import fs from 'node:fs/promises';import {execFileSync} from 'node:child_process';
/** 画面の一部（最初は 1200x800、3:2）を 25 fps、1080x720 の動画にする。カーソルと押した位置を描き足す。 */
export async function film(p,dir,clip={x:0,y:0,width:1200,height:800}){await fs.rm(dir,{recursive:true,force:true});await fs.mkdir(dir,{recursive:true});let n=0,at={x:600,y:500};const list=[],W=1/25;
 await p.evaluate(()=>{const c=document.createElement('div');c.id='film-cursor';c.style.cssText='position:fixed;z-index:2147483647;left:0;top:0;pointer-events:none;width:0;height:0';c.popover='manual';
  c.innerHTML='<svg width="26" height="34" style="position:absolute;left:0;top:0;overflow:visible"><circle r="16" fill="#ff4c4c" opacity="0"/><path d="M0 0V24L6 18.5L10 28L14 26.3L10 17H18Z" fill="#111" stroke="#fff" stroke-width="1.6"/></svg>';document.documentElement.append(c)});
 const put=down=>p.evaluate(({at,down})=>{const c=document.getElementById('film-cursor');if(c.matches(':popover-open'))c.hidePopover();c.showPopover();Object.assign(c.style,{inset:'auto',left:at.x+'px',top:at.y+'px',margin:0,border:0,padding:0,overflow:'visible',background:'none'});c.querySelector('circle').setAttribute('opacity',down?.35:0)},{at,down});
 const frame=async(s,down=false)=>{await put(down);const f=`${dir}/${String(n++).padStart(4,'0')}.png`;await p.screenshot({path:f,clip});list.push(`file '${f}'\nduration ${s.toFixed(3)}`)};
 const go=async(to,down=false)=>{const from=at;for(let i=1;i<=12;i++){const k=i/12,e=k*k*(3-2*k);at={x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e};await p.mouse.move(at.x,at.y);await frame(W*1.5,down)}};
 return {hold:s=>frame(s),go,
  /** 画面の座標を押す。 */
  async press(to,button='left'){await go(to);await frame(.2);await frame(.2,true);await p.mouse.click(to.x,to.y,{button})},
  async drag(from,to){await go(from);await frame(.2);await p.mouse.down();await go(to,true);await frame(.3,true);await p.mouse.up()},
  async click(x){const b=await x.boundingBox(),from=at,to={x:b.x+Math.min(b.width/2,60),y:b.y+b.height/2};for(let i=1;i<=12;i++){const k=i/12,e=k*k*(3-2*k);at={x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e};await p.mouse.move(at.x,at.y);await frame(W*1.5)}
   await frame(.2);await frame(.2,true);await x.click()},
  async type(text){for(const c of text){await p.keyboard.type(c);await frame(.12)}},
  async save(out,name,poster=3){await fs.mkdir(out,{recursive:true});list.push(list.at(-1).split('\n')[0]);await fs.writeFile(dir+'/list.txt',list.join('\n'));const mp4=`${out}/${name}.mp4`;
   execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',dir+'/list.txt','-vf','fps=25,scale=1080:720:flags=lanczos,format=yuv420p','-c:v','libx264','-crf','23','-preset','slow','-movflags','+faststart','-an',mp4]);
   execFileSync('ffmpeg',['-v','error','-y','-sseof',String(-poster),'-i',mp4,'-frames:v','1','-q:v','3',`${out}/${name}.jpg`]);console.log('film',mp4)}}}
