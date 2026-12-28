// SPDX-License-Identifier: MPL-2.0
// 「作品の診断」を開くための、埋め込み拡張を使う作品。bad() はハッシュが合わない作品。
import {unzipSync,zipSync,strFromU8,strToU8,REPO} from './browser.mjs';import {createHash} from 'node:crypto';import fs from 'node:fs/promises';
const source=`
globalThis.__plusFixtureStarted=(globalThis.__plusFixtureStarted||0)+1;
Scratch.vm.runtime.__plusFixtureStarted=(Scratch.vm.runtime.__plusFixtureStarted||0)+1;
Scratch.extensions.register({
 getInfo(){return {id:'plusfixture',name:'Plus fixture',blocks:[{opcode:'value',blockType:Scratch.BlockType.REPORTER,text:'verified Plus value'}]};},
 value(){return Scratch.extensions.unsandboxed && Scratch.vm.runtime ? 'verified VM' : 'wrong mode';}
});`;
const ball=unzipSync(await fs.readFile(REPO+'/docs/features/ball-demo/Ball Demo Plus.sb3'));
export const digest=createHash('sha256').update(source).digest('hex');
/** 拡張を1つ埋め込み、そのブロックを1つだけ置いた作品。 */
export function embedded(id,code,block,name='fixture',sha256=createHash('sha256').update(code).digest('hex')){const files={...ball},p=JSON.parse(strFromU8(files['project.json']));delete files['tw-plus/workspace.json'];
 const s=p.targets[1];s.blocks={[name]:{next:null,parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:40,y:40,...block}};s.comments={};p.monitors=[];
 p.extensions=[id];p.extensionURLs={};p.turboWarpPlus={schemaVersion:1,extensions:[{id,execution:'unsandboxed',sha256,source:{type:'embedded-file',path:`extensions/${id}.js`}}]};
 files['project.json']=strToU8(JSON.stringify(p));files[`extensions/${id}.js`]=strToU8(code);return zipSync(files)}
const make=sha256=>embedded('plusfixture',source,{opcode:'plusfixture_value'},'fixture',sha256);
export const project=()=>make(digest),bad=()=>make('0'.repeat(64));
