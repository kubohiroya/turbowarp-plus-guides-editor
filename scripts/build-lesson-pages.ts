// SPDX-License-Identifier: MPL-2.0
import {addGuideNavigation} from './guide-navigation.mjs';
import {readFile, writeFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {prepareDiagrams} from './diagram-index.mjs';
import {guideOutline} from './guide-structure.ts';
import {createHash} from 'node:crypto';
import {analyse, glossaryPage, lineAnchor, linkGuidePage, linkTerms, readGlossary, readGuidePages, targetScript, targetStyle, writeScriptPages} from '@kubohiroya/turbowarp-plus-guides-template/src/glossary.mjs';
import template from '@kubohiroya/turbowarp-plus-guides-template/package.json' with {type: 'json'};
type Analysis = ReturnType<typeof analyse>;
type Glossary = Awaited<ReturnType<typeof readGlossary>>;
export const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Colors are variables so the same pages follow the reader's light or dark setting.
const theme = ':root{color-scheme:light dark;--page:#f3f5fa;--ink:#263044;--card:#fff;--line:#d8dce7;--link:#584087;--soft:#eee8ff;--muted:#6b7389;--quote:#f7f5fc;--hit:#fff3c4}@media (prefers-color-scheme:dark){:root{--page:#172037;--ink:#edf2ff;--card:#222e47;--line:#435371;--link:#cabaff;--soft:#3e386b;--muted:#a3adc6;--quote:#2a3552;--hit:#5b4b12}}';
export const style = theme + 'body{font:16px/1.8 system-ui,sans-serif;background:var(--page);color:var(--ink);margin:0}main{max-width:1760px;margin:auto;padding:clamp(12px,4vw,24px);overflow-wrap:anywhere}article{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px;margin:18px 0}h1{font-size:26px}h2{font-size:20px}a{color:var(--link)}a:focus-visible,summary:focus-visible{outline:3px solid #7051b5;outline-offset:3px}article:target{outline:2px solid #7956d8;scroll-margin-top:12px}.unit-flow{display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}.unit-flow a{display:inline;margin:0}dl dt{font-weight:700}dl dd{margin:0 0 .7rem}summary{cursor:pointer;font-weight:650}nav,a[data-project]{display:block;margin:12px 0}a[data-project]{padding:8px 12px;background:var(--soft);border-radius:6px}details{margin-top:12px}li{margin:6px 0}#contents{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 20px 16px}#contents h3{font-size:17px;margin:18px 0 4px}';
export const editorHref = (project: string) => 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;autoplay=1&amp;screen=editor&amp;project_url=' + encodeURIComponent(project);
const localLinks = `<script>const editor=new URL(location.href).searchParams.get('editor');if(editor&&['127.0.0.1','localhost'].includes(location.hostname)){const base=new URL(editor,location.href);if(base.protocol==='http:'&&['127.0.0.1','localhost'].includes(base.hostname)){for(const a of document.querySelectorAll('[data-project],[data-lesson]')){const u=new URL(base);u.searchParams.set('lang','ja');if(a.dataset.project){u.searchParams.set('autoplay','1');u.searchParams.set('screen','editor');}u.searchParams.set(a.dataset.project?'project_url':'twPlusLesson',new URL(a.dataset.project||a.dataset.lesson,location.href).href);a.href=u.href;}for(const a of document.querySelectorAll('[data-catalog]'))a.href=a.href+(a.href.includes('?')?'&':'?')+'editor='+encodeURIComponent(base.href);for(const a of document.querySelectorAll('[data-course]')){const u=new URL('../specialists/'+a.dataset.course+'/talk-lessons/',location.href);u.searchParams.set('editor',base.href);a.href=u.href;}}}</script>`;
const page = (title: string, body: string) => `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title><style>${style}${targetStyle}</style><main>${body}</main>${body.includes('data-course-path=') ? localLinks.replace("a.dataset.course+'/talk-lessons/'", "a.dataset.course+'/talk-lessons/'+(a.dataset.coursePath||'')") : localLinks}${targetScript}</html>\n`;
const figureDialog = `<dialog id="lesson-figure-dialog" aria-label="図版の拡大表示" style="max-width:95vw;max-height:95vh;padding:12px;border:1px solid #aaa;border-radius:10px"><form method="dialog" style="text-align:right"><button>閉じる</button></form><img alt="" style="display:block;max-width:88vw;max-height:82vh;object-fit:contain"></dialog><script>document.querySelectorAll('[data-lesson-figure]').forEach(a=>a.addEventListener('click',e=>{const d=document.getElementById('lesson-figure-dialog');if(!d?.showModal)return;e.preventDefault();const image=d.querySelector('img');image.src=a.href;image.alt=a.querySelector('img').alt;d.showModal()}));const d=document.getElementById('lesson-figure-dialog');d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});</script>`;
export const figure = (step: any) => {
    const f = step.figure ?? (step.stamp?.src.endsWith('.svg') ? step.stamp : undefined);
    return f ? '<figure><a href="' + escape(f.src) + '" data-lesson-figure target="_blank" rel="noopener"><img style="max-width:100%;width:480px;height:auto" src="' + escape(f.src) + '" alt="' + escape(f.alt) + '"></a><figcaption>' + escape(f.caption ?? 'クリックして拡大表示') + '</figcaption></figure>' : '';
};
const plain = (text: string) => escape(text).replaceAll('\n', '<br>');
export const speech = (step: any, fmt: (text: string) => string = plain) => !step.textRuns ? fmt(step.text) : step.textRuns.map((run: any) => {
    if (typeof run === 'string') return fmt(run);
    if (run.ruby) return '<ruby>' + escape(run.ruby.base) + '<rt>' + escape(run.ruby.ruby ?? run.ruby.reading ?? '') + '</rt></ruby>';
    const css = (run.style.color ? 'color:' + run.style.color + ';' : '') + (run.style.fontWeight ? 'font-weight:' + run.style.fontWeight : '');
    return '<span style="' + escape(css) + '">' + fmt(run.span.text) + '</span>';
}).join('');
const transcript = (sections: any[], withLinks = true, unit = '', terms?: {glossary: Glossary; analysis: Analysis}) => {
    const inScope = terms && (!terms.glossary.scope.units || terms.glossary.scope.units.includes(unit));
    // 場面ごとに、最初に出てきた用語を索引へリンクする（途中の場面から読む人のため）。
    return sections.map((s, i, _all, seen = new Set<string>()) => `<h3>${escape(s.title)}</h3><ol>${s.steps.map((step: any) => `<li${inScope ? ` id="${escape(lineAnchor(unit, step.id))}"` : ''}><strong>${step.actor === 'pura' ? 'プラ' : 'モコ'}</strong>：${inScope ? speech(step, text => linkTerms(text, unit, step.id, (terms!.analysis.sceneBase.get(unit) ?? 0) + i + 1, seen, terms!.glossary, terms!.analysis, '../glossary.html')) : speech(step)}${figure(step)}${withLinks && step.links?.length ? '<p>' + step.links.map((link: any) => `<a href="${escape(link.url)}">${escape(link.label)}</a>`).join(' · ') + '</p>' : ''}</li>`).join('')}</ol>`).join('');
};

export async function buildLessonPages(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons');
    const publicRoot = 'https://kubohiroya.github.io/turbowarp-plus-guides-editor';
    const index = lessons.map(({entry, manifest}: any) => ({...entry, title: manifest.title, summary: manifest.summary,
        project: '../work/' + entry.id + '-4.0.sb3', script: '../work/' + entry.id + '.k4.yml'}));
    await writeFile(path.join(output, 'index.json'), JSON.stringify({version: 1, course: course.id, title: course.title, lessons: index}, null, 2) + '\n');
    const diagrams = await prepareDiagrams(root, index.map(item => ({
        ...item, launchHref: editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')
    })));
    for (const {entry, manifest} of lessons) await writeFile(path.join(output, entry.file),
        JSON.stringify({...manifest, diagrams: diagrams.byId.get(entry.id)}, null, 2) + '\n');
    const instructions = '<p>作品を開くと、練習用スプライトのコードと実行画面が並び、プラとモコの会話が始まります。ステージをクリックして次のセリフへ進みます。ステージにポインターを置いて Space キーを押すと、一時停止と再生を切り替えられます。会話の指示に沿って、練習用スプライトのコードで操作を試してください。プラとモコはPlus Editorの新レイアウトで案内します。旧レイアウトで開いたときは「切り替えて続ける」を選びます。通常は左右の矢印キーで説明を、上下の矢印キーで場面を移動できます。コードの編集中は、ステージをクリックして会話を進めてください。説明を飛ばしても、練習の操作は完了になりません。</p>';
    const layoutHelp = course.id === 'intro' ?
        '<section id="layout-practice"><h3>第11〜11-16単元の進め方</h3>' +
        '<p>各単元の「基本練習」で手順を覚え、「応用練習」で別の相手や複数のスクリプトを扱います。第11-2・11-3単元には、星のスプライト「練習相手」が入っています。第11-4単元では、GキーとHキーの二本を使います。第11-6単元では矢印の表示を戻します。第11-7単元ではコピーの内容が置き換わります。第11-8単元では練習作品の下の二本だけを削除して戻します。</p>' +
        '<p>第11-9単元では変更をロックして錠を外します。第11-10単元では紙芝居の「星空」への参照をたどります。第11-11単元では使用中の関数を削除しようとしたときの警告を読みます。第11-12単元ではつながる三本を選び、定義を固定して配置し、一回で戻します。</p>' +
        '<p>第11-13単元では途中と先頭のブロックを一つずつ切り取り、そのたびに元に戻します。第11-14単元ではロック中に青いブロックをコピーし、解除後に同じブロックを切り取って戻します。どちらも練習作品を使い、クリップボードの内容が置き換わります。</p>' +
        '<p>第11-15単元では同じ青いブロックから普通にドラッグしたときと、Shiftを押してドラッグしたときの違いを試します。第11-16単元では二本のうち一本をロックし、もう一本だけを削除して戻します。</p>' +
        '<p>第11単元で選択を解除するときは、青い輪郭が見える状態でEscを押します。第11-3単元で別のスプライトに移動して会話が隠れたら、「実行画面」タブを開きます。</p>' +
        '<p>右矢印（→）と下矢印（↓）は、この16単元では使えません。ステージをクリックして進めましょう。</p>' +
        '<ol><li>右下に「やってみよう」が出たら、案内に沿って「配置練習」のコードを操作します。成功すると次の指示か会話が出ます。</li>' +
        '<li>「もう一度試そう」が出たら、対象と操作を確認し、同じ課題をやり直します。選びすぎたら、空白をクリックして選び直せます。</li>' +
        '<li>案内の「×」で練習を終了します。途中の状態は保存されません。やり直すときは、同じ単元をもう一度開いてください。</li></ol>' +
        '<p><a href="#chapter-11">第11単元から始める</a> · <a href="../features/blocks/#script-selection">操作一覧と動画を見る</a></p></section>' : '';
    const glossary = await readGlossary(root);
    const guidePages = glossary.scope.guidePages ?? [];
    const analysis = analyse(glossary, lessons, await readGuidePages(root, guidePages));
    if (analysis.problems.length) console.warn('用語索引の検査：\n  ' + analysis.problems.join('\n  '));
    const terms = {glossary, analysis};
    const native = (item: any) => `<a data-project="${escape(item.project)}" href="${editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')}">「${escape(item.title)}」を開いて始める</a>`;
    const chapterHref = (i: number) => '#chapter-' + String(index[i].number ?? i + 1).padStart(2, '0');
    const flow = (i: number) => '<nav class="unit-flow" aria-label="単元間の移動">' +
        (i > 0 ? '<a href="' + chapterHref(i - 1) + '">← 前の単元</a>' : '') +
        '<a href="#diagram-index">図解目次に戻る</a>' +
        (i + 1 < index.length ? '<a href="' + chapterHref(i + 1) + '">次の単元 →</a>' : '<a href="../index.html">講座トップへ →</a>') + '</nav>';
    const assessments: Record<string, string> = JSON.parse(await readFile(path.join(root, 'story/assessment-checks.json'), 'utf8'));
    if (Object.keys(assessments).length !== index.length || index.some(item => !assessments[item.id]?.trim())) throw new Error('Each unit must have a specific assessment check');
    const transfer: Record<string, {task:string, record:string}> = JSON.parse(await readFile(path.join(root, 'story/transfer-checks.json'), 'utf8'));
    for (const [id, check] of Object.entries(transfer)) {
        if (!Object.hasOwn(assessments,id) || !check.task?.trim() || !check.record?.trim()) throw new Error('Invalid transfer task: '+id);
    }
    const practice = (id: string) => transfer[id] ?
        '<dt id="transfer-' + escape(id) + '">応用課題（練習用コピーで試そう）</dt><dd>' + escape(transfer[id].task) +
        '</dd><dt>記録すること</dt><dd>' + escape(transfer[id].record) + '</dd>' : '';
    const conditions = (item: any, manifest: any) => '<dl><dt>開始条件</dt><dd>単元専用の作品を開く。自分の作品で試すときは先に保存し、コピーで練習する。</dd><dt>終了条件</dt><dd>' + escape(item.summary) + ' 下の実習の確認ポイントを、自分の作品で実際に確かめられたら完了。</dd><dt>実習の確認ポイント（会話より）</dt><dd>' + escape(manifest.sections.find((section: any) => section.id === 'practice').steps.at(-1).text) + '</dd><dt>自分で確かめる課題</dt><dd>' + escape(assessments[item.id]) + '</dd>' + practice(item.id) + '</dl>';
    const practiceHint = (i: number) => index[i].id === 'chapter_16_2' ?
        '<p>単元専用の作品で練習します。会話をクリックして進み、案内が出たら実際に操作します。<a href="../features/screen/#data-inspector">配列の例とやり直し方</a></p>' : layoutHelp && Object.values(lessons[i].presentation.operationWaits).some(
        (wait: any) => wait.target === 'code.layout') ?
        '<p>ステージをクリックして「やってみよう」が出たら操作します。<a href="#layout-practice">進め方・やり直し方</a></p>' : '';
    const cards = index.map((item: any, i: number) => `<article id="chapter-${String(index[i].number ?? i + 1).padStart(2, '0')}"><h2>${item.number ?? i + 1}　${escape(item.title)}</h2><p>${escape(item.summary)}</p>${practiceHint(i)}${native(item)}${conditions(item, lessons[i].manifest)}<details class="alt-use"><summary>この教材を別の形で利用する</summary><ul><li><a href="${escape(item.script)}">DSL台本</a></li><li><a href="${escape(item.project)}" download>作品を保存</a></li><li><a data-lesson="${escape(item.file)}" href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;twPlusLesson=${encodeURIComponent(publicRoot + '/talk-lessons/' + item.file)}">今の作品で会話ガイドを開く</a></li></ul></details><details><summary>会話と操作手順を読む</summary>${transcript(lessons[i].manifest.sections, true, item.id, terms)}</details>${flow(i)}</article>`).join('\n');
    const nav = course.id === 'intro' ? '<nav><a href="../features/">機能ガイド</a> <a href="../glossary.html">用語索引</a></nav>' : '<nav><a href="../index.html">講座の補足資料</a></nav>';
    // The page opens with the course's table of contents, grouped by topic; each unit's work and
    // conversation follow below under the same #chapter-NN anchors that other pages link to.
    const topics: {topic: string, items: {item: any, number: string | number}[]}[] = [];
    index.forEach((item: any, i: number) => {
        const last = topics.at(-1);
        if (last && last.topic === item.topic) last.items.push({item, number: item.number ?? i + 1});
        else topics.push({topic: item.topic, items: [{item, number: item.number ?? i + 1}]});
    });
    const chapter = (number: string | number) => 'chapter-' + String(number).padStart(2, '0');
    const toc = `<section id="contents" aria-labelledby="contents-heading"><h2 id="contents-heading">目次</h2>${topics.map(({topic, items}) =>
        `<h3>${escape(topic)}</h3><ol style="list-style:none;padding:0">${items.map(({item, number}) =>
            `<li><a href="#${chapter(number)}">${number}　${escape(item.title)}</a>：${escape(item.summary)}</li>`).join('')}</ol>`).join('')}` +
        '</section>';
    const back = '<a href="#diagram-index">目次に戻る</a>';
    await writeFile(path.join(output, 'index.html'), page(course.title, `<header><h1>${escape(course.title)}</h1><p>${escape(course.summary)}</p></header>${nav}${diagrams.html()}<p><a href="../practice-guide.html">練習環境・短縮コース・確認票</a> · <a href="../learning-path.html">学習の道しるべ</a></p><details><summary>文字の目次</summary>${toc}</details><h2>使い方</h2>${instructions}${layoutHelp}<p>「動機 → 機能 → 使い方 → 補足」の4場面で学びます。会話ガイドではスクロールして会話を読み返せます。</p>${cards}${course.id === 'intro' ? figureDialog : ''}`));
    const unitLinks = (items: any[], offset = 0) => '<ol style="list-style:none;padding:0">' + items.map((item, n) =>
        '<li><a href="talk-lessons/index.html' + chapterHref(offset + n) + '">' + (item.number ?? offset+n+1) + '　' + escape(item.title) + '</a>：' + escape(item.summary) + '</li>').join('') + '</ol>';
    const half = Math.ceil(index.length / 2);
    await writeFile(path.join(root, 'docs/practice-guide.html'), page(course.title + '｜練習環境・確認票',
        '<header><h1>練習環境・短縮コース・確認票</h1><p>' + escape(course.title) + '</p></header>' +
        '<article><h2>練習前の準備</h2><ol><li>Plus Editorを開けるか確認する。</li><li>単元別SB3を開き、自分の作品と分けて作業する。</li><li>認証や権限を必要とする操作は許可された環境だけで行う。できない場合は図解で結果を予測する。</li></ol><h2>短縮コース</h2><p>まず最初の3単元を順に進め、その後は図解目次で興味のある分野を選ぶ。</p>' + unitLinks(index.slice(0, 3)) +
        (layoutHelp ? '<p><a href="talk-lessons/index.html#layout-practice">自由配置の練習の進め方・やり直し方</a></p>' : '') + '</article>' +
        '<article><h2>確認票</h2><p>各単元の終了条件に対して、操作・観察結果・理由を記録する。未実施・図解のみ・実機確認済みを区別し、会話の閲覧だけで実技完了にしない。</p>' + '<table style="width:100%;border-collapse:collapse"><thead><tr><th scope="col" style="width:55%">単元・終了条件</th><th scope="col">確認状況・結果・理由</th></tr></thead><tbody>' + index.map((item, i) => '<tr><th scope="row" style="border:1px solid var(--line);text-align:left;padding:.5rem"><a href="talk-lessons/index.html' + chapterHref(i) + '">' + escape(item.title) + '</a><p>' + escape(assessments[item.id]) + '</p></th><td style="border:1px solid var(--line);padding:.5rem;min-width:8em"><label><input type="checkbox">未実施</label><br><label><input type="checkbox">図解のみ</label><br><label><input type="checkbox">実機確認済み</label><p><textarea aria-label="単元' + (item.number ?? i+1) + 'の記録" rows="3" style="width:100%;box-sizing:border-box"></textarea></p></td></tr>').join('') + '</tbody></table><p>入力内容は自動保存されません。必要に応じて印刷または別の記録に転記してください。</p><p><a href="learning-path.html">次の学びへ</a></p></article>' ));
    await writeFile(path.join(root, 'docs/learning-path.html'), page(course.title + '｜学習の道しるべ',
        '<header><h1>学習の道しるべ</h1><p><a href="programming/">はじめてのプログラミング　星を1個取ったのに、もう2点？（40分）</a></p><p>' + escape(course.summary) + '</p></header><article><h2>まずは基礎から</h2>' +
        unitLinks(index.slice(0, half)) + '<h2>さらに理解を深める</h2>' + unitLinks(index.slice(half), half) +
        '<h2>作品制作に生かす</h2><p>別の小さな作品を使い、同じ考え方を適用する。変更前と変更後を比較し、結果と理由を説明する。</p><p><a href="https://kubohiroya.github.io/turbowarp-plus-guides-editor/features/">Plus Editorの機能ガイド</a> · <a href="https://kubohiroya.github.io/turbowarp-plus-packages/courses.html">全講座一覧</a></p><p>この教材の学習効果は学習者による評価で継続して確認する。</p></article>'));
    const workLinks = index.map(item => `<li>${native({...item, project: item.id + '-4.0.sb3'})}</li>`).join('');
    await writeFile(path.join(root, 'docs/index.html'), page(course.title,
        `<header><h1>${escape(course.title)}</h1><p>${escape(course.summary)}</p></header>
        <nav><a href="features/">機能ガイドを開く</a> <a href="features/index.en.html" lang="en" hreflang="en">Read the feature guide in English</a>
        <a data-catalog href="talk-lessons/index.html">${index.length}単元の会話と操作手順</a> <a href="glossary.html">用語索引</a></nav>
        ${diagrams.html('talk-lessons/')}<p><a href="practice-guide.html">練習環境・短縮コース・確認票</a> · <a href="learning-path.html">学習の道しるべ</a></p>`));
    if (course.id === 'intro') await linkFeatureGuide(root, lessons, index, publicRoot);
    // 用語索引：台本ページ、索引ページ、機能ガイドの用語リンク。
    const unitHref = (unit: string) => editorHref(publicRoot + '/work/' + unit + '-4.0.sb3').replaceAll('&amp;', '&');
    const chapterOf = (unit: string) => {
        const i = index.findIndex((item: any) => item.id === unit);
        return index[i]?.number ?? i + 1;
    };
    await writeScriptPages(root, lessons, glossary, unitHref, style);
    const guide = await readGuidePages(root, guidePages);
    await writeFile(path.join(root, 'docs/glossary.html'), glossaryPage(glossary, analysis, unitHref, chapterOf, style, guide.filter(g => g.page !== 'words'))
        // 「このガイドで使うことば」（words）は分野ではないので、番号を付けない。索引は全講座で共通のため、ここで直す。
        .replaceAll('機能ガイド 0. ', '機能ガイド：'));
    for (const page of guide) await writeFile(page.file, linkGuidePage(page, analysis, page.page ? '../../glossary.html' : '../glossary.html'));
    await writeFile(path.join(root, 'docs/work', course.legacyName + '-index.html'), page(course.title,
        `<h1>${escape(course.title)}</h1>${instructions}<a data-catalog href="../talk-lessons/">単元ごとの会話と操作手順</a><ol>${workLinks}</ol><a data-project="${course.legacyName}-4.0.sb3" href="${editorHref(publicRoot + '/work/' + course.legacyName + '-4.0.sb3')}">${course.id === 'intro' ? '講座の進め方を開く（第1単元のみ）' : '全単元を続けて開く'}</a>`));
    if (course.id === 'intro') {
        const url = 'https://kubohiroya.github.io/turbowarp-plus-packages/courses.html';
        await writeFile(path.join(output, 'specialists.html'), `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>講座一覧へ移動</title><link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0;url=${url}"><body><p>講座一覧を統合しました。<a href="${url}">全講座一覧へ</a></p></body></html>\n`);
    } else {
        const file = path.join(root, 'docs/index.html');
        let doc = (await readFile(file, 'utf8')).replace(/<!-- talk-lessons:start -->[\s\S]*?<!-- talk-lessons:end -->\s*/g, '');
        const detail = `<!-- talk-lessons:start --><section id="talk-lessons"><h2>単元ごとの会話</h2><p><a href="talk-lessons/">6単元の会話を開く</a></p>${instructions}${lessons.map(({entry, manifest}: any) => `<article id="talk-${entry.unit}"><h3>${escape(manifest.title)}</h3><p>${escape(manifest.summary)}</p>${transcript(manifest.sections.filter((s: any) => ['practice', 'more'].includes(s.id)), false)}</article>`).join('')}</section><!-- talk-lessons:end -->`;
        doc = doc.replace(/(<main\b[^>]*>)/, '$1' + detail);
        if (!doc.includes('<!-- talk-lessons:start -->')) doc = doc.replace(/(<body\b[^>]*>)/, '$1' + detail);
        await writeFile(file, doc);
    }
}

export async function recordTalkBuild(root: string, course: any, lessons: any[]) {
    await addGuideNavigation(root, course.id);
    const output = path.join(root, 'docs/talk-lessons');
    const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
    const sources = ['story/assessment-checks.json', 'story/transfer-checks.json', 'scripts/guide-navigation.mjs', 'story/diagrams.tsv', 'story/diagram-frames.json', 'scripts/diagram-index.mjs', 'scripts/diagram-index-view.mjs',
        ...['inputs.mjs', 'render.mjs', 'frames.js', 'illustrations.js', 'sync.mjs', 'check.mjs'].map(s => 'scripts/diagrams/' + s),
        'story/course.json', 'story/glossary.yml', ...lessons.flatMap(({entry, document}: any) => ['story/' + entry.source, 'story/' + entry.presentation,
            ...Object.values(document.assets).filter((asset: any) => asset.kind === 'image').map((asset: any) =>
                path.posix.join('story', path.posix.dirname(entry.source), asset.file))]),
        ...['build-talk-lessons.ts', 'build-talk-assets.ts', 'cast-art.ts', 'build-lesson-pages.ts', 'guide-structure.ts', 'lesson-dsl.ts'].map(s => 'scripts/' + s),
        ...['pura', 'moko'].flatMap(actor => ['explain', 'idle', 'think', 'celebrate', 'surprise']
            .map(pose => 'story/assets/' + actor + '-' + pose + '.svg')),
        ...(course.id === 'intro' ? ['story/assets/editor-screen-annotated.svg', 'exercises/talk/functions-practice.sprite3', 'exercises/talk/layout-practice.sprite3', 'scripts/inspector-practice.ts', 'exercises/talk/keyword-search.sprite3'] :
            ['scripts/talk-sprite-builder.ts', 'scripts/talk-star-practice.ts', 'exercises/talk/practice.ts', ...course.extraSources])];
    const glossary = await readGlossary(root);
    const files = ['../practice-guide.html', '../learning-path.html', 'diagram-index.js', 'diagram-index.css', 'index.json', 'index.html', '../glossary.html', ...lessons.filter(({entry}: any) => !glossary.scope.units || glossary.scope.units.includes(entry.id)).map(({entry}: any) => 'scripts/' + entry.id + '.html'),
        ...(glossary.scope.guidePages ?? []).map(page => '../features/' + page + '/index.html'), ...(course.id === 'intro' ? ['specialists.html', '../index.html'] : ['../index.html', 'practice-checks.json']),
        ...lessons.map(({entry}: any) => entry.file), ...(await readdir(path.join(output, 'assets'))).map(file => 'assets/' + file)];
    await writeFile(path.join(output, 'build-manifest.json'), JSON.stringify({version: 1, issue: 'kubohiroya/turbowarp-plus-guides-editor#5',
        course: course.id, lessons: lessons.length, template: template.version,
        sources: Object.fromEntries(await Promise.all(sources.map(async file => [file, sha(await readFile(path.join(root, file)))]))),
        files: Object.fromEntries(await Promise.all(files.map(async file => [file, sha(await readFile(path.join(output, file)))])))}, null, 2) + '\n');
}

// Each feature guide section that a unit teaches ends with the same block: open the unit, read its
// conversation, and, folded away, the other ways to use it. The block is regenerated on every build.
async function linkFeatureGuide(root: string, lessons: any[], index: any[], publicRoot: string) {
    const features = path.join(root, 'docs/features');
    const pages = new Map<string, string>();
    const marker = /<!-- lesson-block:start -->[\s\S]*?<!-- lesson-block:end -->/g;
    for (const name of await readdir(features)) {
        const file = path.join(features, name, 'index.html');
        const html = await readFile(file, 'utf8').catch(() => null);
        if (html !== null) pages.set(name, html.replace(marker, ''));
    }
    const up = (href: string) => path.posix.normalize('../../talk-lessons/' + href);
    const inserts = new Map<string, {at: number, html: string}[]>();
    const outlines = new Map<string, ReturnType<typeof guideOutline>>();
    for (const [i, {entry}] of lessons.entries()) {
        const presentation = JSON.parse(await readFile(path.join(root, 'story', entry.presentation), 'utf8'));
        const first = [presentation.annotations?.entry, ...Object.values(presentation.annotations ?? {})]
            .flatMap((note: any) => note?.links ?? []).map((link: any) => link.url).find((url: string) => url.startsWith('../features/'));
        const match = /^\.\.\/features\/([^/]+)\/#(.+)$/.exec(first ?? '');
        if (!match) throw new Error(`${entry.id}: the first entry link must point into the feature guide`);
        const [, name, anchor] = match;
        const html = pages.get(name);
        if (html && !outlines.has(name)) outlines.set(name, guideOutline(html));
        const at = outlines.get(name)?.entries.find(section => section.id === anchor)?.end;
        if (at === undefined) throw new Error(`${entry.id}: missing feature anchor ${first}`);
        const item = index[i];
        const chapter = '../../talk-lessons/index.html#chapter-' + String(index[i].number ?? i + 1).padStart(2, '0');
        const block = '<!-- lesson-block:start --><div class="guide-lesson">' +
            `<p><a class="guide-lesson-open" href="${editorHref(publicRoot + '/work/' + item.id + '-4.0.sb3')}">プラとモコの講座「${escape(item.title)}」を開いて始める</a>` +
            ` · <a href="${chapter}">会話と解説</a></p>` +
            '<details class="alt-use"><summary>この教材を別の形で利用する</summary><ul>' +
            `<li><a href="${up(item.script)}">DSL台本</a></li><li><a href="${up(item.project)}" download>作品を保存</a></li>` +
            `<li><a href="https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&amp;twPlusLesson=${encodeURIComponent(publicRoot + '/talk-lessons/' + item.file)}">今の作品で会話ガイドを開く</a></li>` +
            '</ul></details></div><!-- lesson-block:end -->';
        inserts.set(name, [...(inserts.get(name) ?? []), {at, html: block}]);
    }
    for (const [name, html] of pages) {
        // Insert from the end so earlier positions stay valid; units at the same place keep their order.
        const list = (inserts.get(name) ?? []).map((v, order) => ({...v, order})).sort((a, b) => b.at - a.at || b.order - a.order);
        let out = html;
        for (const {at, html: block} of list) out = out.slice(0, at) + block + out.slice(at);
        await writeFile(path.join(features, name, 'index.html'), out);
    }
}
