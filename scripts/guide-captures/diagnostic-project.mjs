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
function make(sha256){const files={...ball},p=JSON.parse(strFromU8(files['project.json']));delete files['tw-plus/workspace.json'];
 const s=p.targets[1];s.blocks={fixture:{opcode:'plusfixture_value',next:null,parent:null,inputs:{},fields:{},shadow:false,topLevel:true,x:40,y:40}};s.comments={};p.monitors=[];
 p.extensions=['plusfixture'];p.extensionURLs={};p.turboWarpPlus={schemaVersion:1,extensions:[{id:'plusfixture',execution:'unsandboxed',sha256,source:{type:'embedded-file',path:'extensions/plusfixture.js'}}]};
 files['project.json']=strToU8(JSON.stringify(p));files['extensions/plusfixture.js']=strToU8(source);return zipSync(files)}
export const project=()=>make(digest),bad=()=>make('0'.repeat(64));
