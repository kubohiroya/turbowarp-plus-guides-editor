// SPDX-License-Identifier: MPL-2.0
// 作った図を、台本（YAML）の台詞に付ける。
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import YAML from 'yaml';
/** 図のSVGが会話の画面で使えるかを確かめて保存し、台詞に付ける。 */
export async function publish({course,lesson,anchor,svg,figure,locale}){
 assert.ok(!/url\(|<style|<script|data:|<image/.test(svg),lesson.id+' unsupported SVG content');
 const short=lesson.id.startsWith(course.id+'-')?lesson.id.slice(course.id.length+1):lesson.id,file=`figures/results/${short}-${anchor}.svg`;
 // 英語版などの図は story/locales に置く。台詞・説明の訳は対訳表にあり、台本は書き換えない。
 // エディターの拡大ボタンの全角「＋」は、日本語の残りと区別できるように半角にする。
 if(locale){const out=`story/locales/${locale}/${file}`;await fs.mkdir('story/locales/'+locale+'/figures/results',{recursive:true});await fs.writeFile(out,svg.replaceAll('＋','+'));return}
 await fs.mkdir('story/lessons/figures/results',{recursive:true});await fs.writeFile('story/lessons/'+file,svg);
 await attach('story/'+lesson.source,anchor,'result_'+short.replaceAll('-','_')+'_'+anchor.replaceAll('-','_'),file,figure);
}
/** 図の説明。locale があれば、story/locales の対訳表から台詞の図の訳を取る。 */
export async function describe(locale,id,anchor,f){
 if(!locale)return f;
 const own=YAML.parse(await fs.readFile(`story/locales/${locale}/${id}.yml`,'utf8')).lines[anchor].figure;
 for(const k of ['alt','caption'])assert.equal(own[k].ja,f[k],`${locale} ${id} ${anchor}: ${k}`);
 return {...f,alt:own.alt.en,caption:own.caption.en};
}
/** コメントや書き方を残すため、YAMLは行で書き換える。 */
async function attach(path,anchor,asset,file,f){
 let lines=(await fs.readFile(path,'utf8')).split('\n');
 const at=lines.findIndex(l=>l.trim()==='anchor: '+anchor);assert.ok(at>=0,path+' '+anchor);
 const pad=lines[at].match(/^ */)[0];
 let end=at;while(lines[end].startsWith(pad))end++;
 let begin=at;while(lines[begin-1].startsWith(pad))begin--;
 const own=lines.slice(begin,end),old=own.findIndex(l=>l===pad+'figure:');
 if(old>=0){
  let to=old+1;while(own[to]?.startsWith(pad+'  '))to++;
  const [gone]=own.splice(old,to-old).filter(l=>l.trim().startsWith('asset:')).map(l=>l.trim().slice(7));
  lines.splice(begin,end-begin,...own);
  // 置き換えた図の定義（block-figures.yml）からこの台詞を外し、素材をほかで使っていなければ登録も外す。
  if(gone!==asset&&gone.startsWith('blocks_'))await release(gone,anchor);
  if(gone!==asset&&!lines.some(l=>l.trim()==='asset: '+gone)){
   const a=lines.indexOf('  '+gone+':');assert.ok(a>0,gone);let b=a+1;while(lines[b]?.startsWith('    '))b++;
   const svg=lines.slice(a,b).find(l=>l.trim().startsWith('file:')).trim().slice(6);
   lines.splice(a,b-a);await fs.rm('story/lessons/'+svg,{force:true});await forget(svg.replace('figures/blocks/',''));
  }
 }
 const here=lines.findIndex(l=>l===pad+'anchor: '+anchor);let wait=here;while(lines[wait]!==pad+'waitFor: advance')wait++;
 const q=s=>JSON.stringify(s);
 lines.splice(wait,0,pad+'figure:',pad+'  asset: '+asset,pad+'  alt: '+q(f.alt),pad+'  caption: '+q(f.caption));
 if(!lines.includes('  '+asset+':')){const a=lines.indexOf('assets:');assert.ok(a>0);lines.splice(a+1,0,'  '+asset+':','    kind: image','    file: '+file,'    delivery: embedded')}
 await fs.writeFile(path,lines.join('\n'));
}
/** 使わなくなった図の定義を block-figures.yml からも外す。 */
async function forget(name){
 const path='story/lessons/block-figures.yml',lines=(await fs.readFile(path,'utf8')).split('\n'),i=lines.findIndex(l=>l.trim()==='file: '+name);
 if(i<0)return;
 let a=i;while(!/^    - /.test(lines[a]))a--;let b=a+1;while(/^      /.test(lines[b]))b++;
 // 単元に一つだけなら、見出しの行も外す。
 if(/^  \S.*:$/.test(lines[a-1])&&!/^    - /.test(lines[b]??''))a--;
 lines.splice(a,b-a);
 const top=lines.indexOf('figures:');if(top>=0&&!/^  \S/.test(lines[top+1]??''))lines[top]='figures: {}';
 await fs.writeFile(path,lines.join('\n'));
}
/** 定義の anchors から台詞を一つ外す。 */
async function release(asset,anchor){
 const path='story/lessons/block-figures.yml',lines=(await fs.readFile(path,'utf8')).split('\n');
 const i=lines.findIndex(l=>l.trim().startsWith('file: ')&&'blocks_'+l.trim().slice(6).replace(/\.svg$/,'').replaceAll('-','_')===asset);
 if(i<0)return;let a=i;while(!lines[a].includes('anchors: ['))a--;
 const [,head,list]=lines[a].match(/^(.*anchors: )\[(.*)\]$/);
 lines[a]=head+'['+list.split(/,\s*/).filter(x=>x!==anchor).join(', ')+']';await fs.writeFile(path,lines.join('\n'));
}
