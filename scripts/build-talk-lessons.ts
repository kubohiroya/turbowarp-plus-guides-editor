// SPDX-License-Identifier: MPL-2.0
import {readFile, writeFile, mkdir, copyFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {zipSync, unzipSync, strToU8} from 'fflate';
import assert from 'node:assert/strict';
import {readLibrary} from './build-plus-library.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'docs/talk-lessons');
const assets = path.join(output, 'assets');
await mkdir(assets, {recursive: true});

function archive(name: string, image: Uint8Array, format: 'png' | 'svg', width: number, height: number,
    extra: Record<string, unknown> = {}) {
    const assetId = createHash('md5').update(image).digest('hex');
    const target = {isStage: false, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
        currentCostume: 0, costumes: [{assetId, name, md5ext: `${assetId}.${format}`, dataFormat: format,
            bitmapResolution: 1, rotationCenterX: width / 2, rotationCenterY: height / 2}], sounds: [], volume: 100,
        visible: true, x: 0, y: 0, size: 30, direction: 90, draggable: false, rotationStyle: 'don\'t rotate', ...extra};
    return zipSync({'sprite.json': strToU8(JSON.stringify(target)), [`${assetId}.${format}`]: image}, {mtime: new Date(1980, 0, 1)});
}
for (const [actor, art, name] of [['pura', 'pura-explain.png', 'プラ（講座）'], ['moko', 'moko-think.png', 'モコ（講座）']]) {
    const image = await readFile(path.join(root, 'story/assets', art));
    await copyFile(path.join(root, 'story/assets', art), path.join(assets, art));
    await writeFile(path.join(assets, actor + '.sprite3'), archive(name, image, 'png', image.readUInt32BE(16), image.readUInt32BE(20), {visible: false}));
}
await copyFile(path.join(root, 'story/assets/moko-celebrate.png'), path.join(assets, 'moko-celebrate.png'));
const block = (opcode: string, next: string | null, parent: string | null, inputs = {}, fields = {}) =>
    ({opcode, next, parent, inputs, fields, shadow: false, topLevel: parent === null, ...(parent === null ? {x: 40, y: 40} : {})});
const practiceArt = strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="140"><rect width="240" height="140" rx="24" fill="#eee8ff"/><text x="120" y="65" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#584087">キーワード検索</text><text x="120" y="103" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#584087">点数</text></svg>');
await writeFile(path.join(assets, 'keyword-search.sprite3'), archive('講座：作品全体からのキーワード検索', practiceArt, 'svg', 240, 140,
    {size: 60, variables: {lessonScore: ['点数', 0]}, blocks: {
        flag: block('event_whenflagclicked', 'reset', null),
        reset: block('data_setvariableto', 'forever', 'flag', {VALUE: [1, [4, '0']]}, {VARIABLE: ['点数', 'lessonScore']}),
        forever: block('control_forever', null, 'reset', {SUBSTACK: [2, 'change']}),
        change: block('data_changevariableby', 'wait', 'forever', {VALUE: [1, [4, '1']]}, {VARIABLE: ['点数', 'lessonScore']}),
        wait: block('control_wait', null, 'change', {DURATION: [1, [4, '1']]})
    }}));
// Reuse the lesson's authored practice sprite without importing its stage or replacing the learner's project.
const libraryArchive = unzipSync(await readFile(path.join(root, 'docs/work/plus-library-4.0.sb3')));
const libraryProject = JSON.parse(new TextDecoder().decode(libraryArchive['project.json']));
const practice = libraryProject.targets.find((target: {name: string}) => target.name === '関数れんしゅう');
assert.ok(practice, 'Missing authored practice sprite');
practice.variables = {...practice.variables, lessonScore: ['点数', 0], lessonRemaining: ['残り時間', 10]};
const practiceFiles: Record<string, Uint8Array> = {'sprite.json': strToU8(JSON.stringify(practice))};
for (const asset of [...practice.costumes, ...practice.sounds]) practiceFiles[asset.md5ext] = libraryArchive[asset.md5ext];
await writeFile(path.join(assets, 'functions-practice.sprite3'), zipSync(practiceFiles, {mtime: new Date(1980, 0, 1)}));

const {chapters, topics} = await readLibrary(path.join(root, 'story'));
const overrides = JSON.parse(await readFile(path.join(root, 'story/lesson-overrides.json'), 'utf8'));
const motivations = (await readFile(path.join(root, 'story/lesson-motivations.txt'), 'utf8')).split(/\r?\n/)
    .filter(line => line && !line.startsWith('#')).map(line => line.split('｜'));
assert.equal(motivations.length, chapters.length);
const index = [];
for (const original of chapters) {
    const chapter = {...original, ...overrides[original.number]};
    const [number, summary, confirm, answer] = motivations[chapter.number - 1];
    assert.equal(Number(number), chapter.number); assert.ok(summary && confirm && answer);
    const primary = [1, 24, 25, 53].includes(chapter.number) ? 'project.search' :
        [4, 20, 21, 22, 23, 26, 27, 28].includes(chapter.number) ? 'sprite.list' : 'code.workspace';
    const line = (id: string, actor: string, text: string, extra: Record<string, unknown> = {}) => {
        const placement = {pura: {target: primary, side: 'bottom'}, moko: {target: primary, side: 'bottom'}};
        return {id, actor, text, placement, ...extra};
    };
    const guideLinks = chapter.references.map((ref: string, i: number) => ({label: '詳しい操作手順 ' + (i + 1),
        url: ref.startsWith('https://') ? ref : '../features/' + ref}));
    const source = {version: 1, id: chapter.id, title: chapter.title, summary, sprite: 'assets/functions-practice.sprite3',
        actors: {pura: {name: 'プラ', icon: 'assets/pura-explain.png', sprite: 'assets/pura.sprite3'},
            moko: {name: 'モコ', icon: 'assets/moko-think.png', sprite: 'assets/moko.sprite3'}},
        sections: [
            {id: 'motivation', title: '動機', steps: [line('want', 'moko', chapter.question, {stamp: {src: 'assets/moko-think.png', alt: 'やりたいことを考えるモコ'}}),
                line('clarify', 'pura', confirm), line('answer', 'moko', answer)]},
            {id: 'feature', title: '機能', steps: [line('capability', 'pura', summary), line('example', 'pura', chapter.example),
                line('how', 'moko', '「' + chapter.title + '」の操作方法を教えて。自分でもエディタを操作して確かめたいな。')]},
            {id: 'practice', title: '使い方', steps: [line('prepare', 'pura', 'とびだすガイドをオンにすると、実際の作品に「関数れんしゅう」と案内役のスプライトを追加するよ。既に編集中の作品を保存してから練習しよう。'),
                line('entry', 'pura', chapter.entry, {links: guideLinks}), line('try', 'moko', chapter.practice.replaceAll('紙芝居の', 'エディタの').replaceAll('紙芝居へ', '講座へ'))]},
            {id: 'more', title: '補足', steps: [line('check', 'pura', chapter.result),
                line('review', 'moko', '操作した場所と結果を自分で確かめるね。条件が合わないときは、機能ガイドを読み直してから練習に戻ろう。',
                    {stamp: {src: 'assets/moko-celebrate.png', alt: '確認するポイントを整理したモコ'}, links: guideLinks})]}
        ]};
    const file = chapter.number === 24 ? 'keyword-search.json' : chapter.id + '.json';
    if (chapter.number !== 24) await writeFile(path.join(output, file), JSON.stringify(source, null, 2) + '\n');
    index.push({id: chapter.number === 24 ? 'keyword-search' : source.id, title: source.title, summary, file, topic: topics[chapter.topic - 1].title});
}
for (const file of await readdir(path.join(root, 'story/talk-lessons'))) {
    if (!file.endsWith('.json')) continue;
    const source = JSON.parse(await readFile(path.join(root, 'story/talk-lessons', file), 'utf8'));
    await writeFile(path.join(output, file), JSON.stringify(source, null, 2) + '\n');
}
await writeFile(path.join(output, 'index.json'), JSON.stringify({version: 1, lessons: index}, null, 2) + '\n');
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const specialists = JSON.parse(await readFile(path.join(root, 'story/specialist-courses.json'), 'utf8'));
await writeFile(path.join(output, 'specialists.html'), `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>専門11講座 — プラとモコの講座</title><link rel="stylesheet" href="../features/guide.css"><main><h1>プラとモコの専門講座</h1><p>11講座・66単元を、動機・機能・使い方・補足の順に学びます。各単元には、現在の作品へ追加して操作する練習スプライトがあります。「とびだすガイド」で、プラとモコが実際のエディタの操作場所を案内します。</p><nav><a href="index.html">入門56単元</a> · <a href="../features/">機能ガイド</a></nav>${specialists.map((course: any) => `<article><h2>${escape(course.title)} — ${course.units}単元</h2><p>${escape(course.summary)}</p><a data-course="${escape(course.id)}" href="https://kubohiroya.github.io/turbowarp-plus-guides-${escape(course.id)}/talk-lessons/">講座を選ぶ</a></article>`).join('\n')}</main><script>if(['localhost','127.0.0.1'].includes(location.hostname)){const editor=new URL(location.href).searchParams.get('editor');if(editor){for(const link of document.querySelectorAll('[data-course]')){const url=new URL('../specialists/'+link.dataset.course+'/talk-lessons/',location.href);url.searchParams.set('editor',new URL(editor,location.href).href);link.href=url.href;}const back=document.querySelector('a[href="index.html"]');back.href='index.html?editor='+encodeURIComponent(editor);}}</script></html>`);
await writeFile(path.join(output, 'index.html'), `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>プラとモコの講座</title>
<link rel="stylesheet" href="../features/guide.css"><main><h1>プラとモコの講座</h1><p>講座は実際のPlus Editor内で開きます。「とびだすガイド」をオンにすると、その作品へ練習用スプライトとプラ・モコを追加します。会話はスクロールして読み返せます。</p><nav><a data-specialists href="specialists.html">専門11講座・66単元</a> · <a href="../features/">機能ガイド</a></nav>
${index.map((lesson, i) => `<article id="chapter-${String(i + 1).padStart(2, '0')}"><h2>${escape(lesson.title)}</h2><p>${escape(lesson.summary)}</p><a data-lesson="${escape(lesson.file)}" href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?locale=ja&amp;twPlusStandardLayout=1&amp;twPlusLesson=${encodeURIComponent('https://kubohiroya.github.io/turbowarp-plus-guides-intro/talk-lessons/' + lesson.file)}">エディタで講座を開く</a></article>`).join('\n')}</main>
<script>if(['127.0.0.1','localhost'].includes(location.hostname)){const editor=new URL(location.href).searchParams.get('editor');if(editor)document.querySelector('[data-specialists]').href='specialists.html?editor='+encodeURIComponent(editor);for(const link of document.querySelectorAll('[data-lesson]')){if(!editor)continue;const url=new URL(editor,location.href);if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))continue;url.searchParams.set('locale','ja');url.searchParams.set('twPlusStandardLayout','1');url.searchParams.set('twPlusLesson',new URL(link.dataset.lesson,location.href).href);link.href=url.href;}}</script></html>`);
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const inputs = ['story/plus-library-chapters.txt', 'story/lesson-motivations.txt', 'story/lesson-overrides.json', 'story/talk-lessons/keyword-search.json',
    'scripts/build-talk-lessons.ts', 'story/specialist-courses.json', 'docs/work/plus-library-4.0.sb3'];
const outputs = ['index.json', 'index.html', 'specialists.html', ...index.map(lesson => lesson.file), ...(await readdir(assets)).map(file => 'assets/' + file)];
await writeFile(path.join(output, 'build-manifest.json'), JSON.stringify({version: 1, lessons: index.length,
    issue: 'kubohiroya/turbowarp-plus-guides-intro#5',
    sources: Object.fromEntries(await Promise.all(inputs.map(async file => [file, sha256(await readFile(path.join(root, file)))]))),
    files: Object.fromEntries(await Promise.all(outputs.map(async file => [file, sha256(await readFile(path.join(output, file)))])))}, null, 2) + '\n');
console.log('Built talk lessons and their real sprite3 assets:', output);
