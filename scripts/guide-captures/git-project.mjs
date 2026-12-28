// SPDX-License-Identifier: MPL-2.0
// 撮影用の作品フォルダ（Git リポジトリ）を作る。
import {execFileSync} from 'node:child_process';import {mkdir,readFile,writeFile,rm} from 'node:fs/promises';import path from 'node:path';import {md5} from './browser.mjs';
export const G={ja:{name:'ネコのさんぽ',cat:'ネコ',costume:'コスチューム1',m:['Initial example','ネコの動きを準備','歩く速さを確認'],readme:'# ネコのさんぽ\n\n- 緑の旗でネコが歩きます。\n- 変更はファイルに保存して確認します。\n',add:'次の変更: ネコが20歩進むようにする。',commit:'ネコが20歩進むようにする'},
 en:{name:'Cat Walk',cat:'Cat',costume:'costume1',m:['Initial example','Prepare cat movement','Check walking speed'],readme:'# Cat Walk\n\n- The cat walks when you click the green flag.\n- Save changes to files and review them.\n',add:'Next change: make the cat move 20 steps.',commit:'Make the cat move 20 steps'}};
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="22" fill="#ffab19"/></svg>';
export function projectJSON(g,steps,extra=true){const id=md5(svg),target={variables:{},lists:{},broadcasts:{},blocks:{},comments:{},costumes:[{name:g.costume,assetId:id,md5ext:id+'.svg',dataFormat:'svg',bitmapResolution:1,rotationCenterX:24,rotationCenterY:24}],sounds:[],currentCostume:0,volume:100};
 return JSON.stringify({targets:[{isStage:true,name:'Stage',...target,layerOrder:0},{isStage:false,name:g.cat,...target,blocks:{flag:{opcode:'event_whenflagclicked',next:'move',parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:40,y:40},move:{opcode:'motion_movesteps',next:null,parent:'flag',inputs:{STEPS:[1,[4,String(steps)]]},fields:{},shadow:false,topLevel:false}},layerOrder:1,visible:true,x:0,y:0,size:100,direction:90,draggable:false,rotationStyle:'all around'}],monitors:[],extensions:[],meta:{semver:'3.0.0'}},null,2)+'\n'}
export async function files(dir,g,steps){await mkdir(dir+'/assets',{recursive:true});const id=md5(svg);
 await writeFile(`${dir}/assets/${id}.svg`,svg);await writeFile(dir+'/embedded-extensions.json','{\n  "formatVersion": 1,\n  "extensions": []\n}\n');
 await writeFile(dir+'/sb3-source.json',JSON.stringify({formatVersion:1,project:'project.source.json',embeddedExtensions:'embedded-extensions.json',assetsDirectory:'assets',archiveEntries:['project.json',id+'.svg']},null,2)+'\n');
 await writeFile(dir+'/project.source.json',projectJSON(g,steps))}
function git(dir,a,date){return execFileSync('git',['-c','user.name=Documentation fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...a],{cwd:dir,encoding:'utf8',env:{...process.env,...date&&{GIT_AUTHOR_DATE:date,GIT_COMMITTER_DATE:date},GIT_CONFIG_GLOBAL:'/dev/null'}})}
/** dirty: 作業中の変更（20歩・削除・未追跡）を残す。 */
export async function fixture(root,l,dirty=true){const g=G[l],dir=path.join(root,g.name);await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});git(dir,['init','-q','-b','main']);
 const at=(d,m)=>{git(dir,['add','-A']);git(dir,['commit','-qm',m],d)};
 await files(dir,g,10);await writeFile(dir+'/README.md',g.readme.split('\n').slice(0,3).join('\n')+'\n');await writeFile(dir+'/old-notes.txt','old\n');await writeFile(dir+'/.gitignore','.DS_Store\n.tw-plus/\n');
 at('2026-12-26T10:00:00+0900',g.m[0]);git(dir,['switch','-qc','12-neko-walk']);await writeFile(dir+'/README.md',g.readme);at('2026-12-26T14:30:00+0900',g.m[1]);
 await writeFile(dir+'/old-notes.txt','old\nchecked\n');at('2026-12-27T11:15:00+0900',g.m[2]);git(dir,['remote','add','origin','https://github.com/kubohiroya/turbowarp-kamishibai-app.git']);
 if(dirty){await writeFile(dir+'/project.source.json',projectJSON(g,20));await rm(dir+'/old-notes.txt');await writeFile(dir+'/todo.txt','todo\n')}
 return dir}
/** main と feature で同じ歩数を変え、マージで競合する作品フォルダ。 */
export async function conflicting(root,l){const g=G[l],dir=path.join(root,g.name);await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});git(dir,['init','-q','-b','main']);await writeFile(dir+'/.gitignore','.DS_Store\n.tw-plus/\n');
 const blank='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"></svg>',id=md5(blank);
 // ネコの丸と紛れないように、背景は空の絵にする。
 const at=async(steps,day)=>{await files(dir,g,steps);await writeFile(`${dir}/assets/${id}.svg`,blank);for(const [f,edit] of [['project.source.json',j=>Object.assign(j.targets[0].costumes[0],{name:'backdrop',assetId:id,md5ext:id+'.svg',rotationCenterX:240,rotationCenterY:180})],['sb3-source.json',j=>j.archiveEntries.push(id+'.svg')]]){const j=JSON.parse(await readFile(dir+'/'+f,'utf8'));edit(j);await writeFile(dir+'/'+f,JSON.stringify(j,null,2)+'\n')}git(dir,['add','-A']);git(dir,['commit','-qm',`${steps}`],`2026-12-${day}T10:00:00+0900`)};
 await at(10,24);git(dir,['switch','-qc','feature']);await at(120,25);git(dir,['switch','-q','main']);await at(50,26);return dir}
