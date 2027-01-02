// SPDX-License-Identifier: MPL-2.0
// 機能ガイドの図を公開中の Plus Editor で撮る：npm run figures:guide [-- 場面 ...]
//
// 出力は .tmp/guide-captures/out（英語は out/en）。docs/ は書き換えない。LANGS=ja,en で言語を選ぶ。--list で場面の一覧を出す。
// 失敗した場面の画面は .tmp/guide-captures/failed に残る。
import {info,SITE,WORK} from './browser.mjs';
import * as basics from './basics.mjs';
import * as menus from './menus.mjs';
import * as folder from './folder-and-git.mjs';
import * as connected from './connected.mjs';
import * as pair from './pair.mjs';
import * as tutorial from './tutorial.mjs';
import * as palette from './palette.mjs';
import * as forms from './forms.mjs';
import * as variables from './variables.mjs';
import * as clips from './clips.mjs';
import * as extensions from './extensions.mjs';
import * as panels from './panels.mjs';
import * as chat from './chat.mjs';
import * as coCreation from './co-creation.mjs';
import * as demos from './demos.mjs';
import * as freeLayout from './free-layout.mjs';
const groups=[basics,menus,folder,connected,pair,tutorial,palette,forms,variables,clips,extensions,panels,chat,coCreation,demos,freeLayout],args=process.argv.slice(2),all=groups.flatMap(g=>g.scenes);
if(args.includes('--list')){console.log(all.join('\n'));process.exit()}
const unknown=args.filter(a=>!all.includes(a));if(unknown.length)throw Error('場面がない: '+unknown.join(', '));
const langs=(process.env.LANGS||'ja,en').split(',');
console.log('siteRevision',info.siteRevision,'guiRevision',info.revision);
for(const g of groups){const wanted=g.scenes.filter(s=>!args.length||args.includes(s));if(wanted.length)await g.capture(wanted,langs)}
const after=(await (await fetch(SITE+'build-info.json',{cache:'no-store'})).json()).siteRevision;
if(after!==info.siteRevision)throw Error('撮影中に公開版が変わった: '+after);
console.log('保存先',WORK+'/out');
