// SPDX-License-Identifier: MPL-2.0
// 用語索引：正本 story/glossary.yml の用語を、講座の会話（と、設定があれば機能ガイド）から探し、
// (1) 順に読んだとき、用語が説明より前に使われていないかを検査し、
// (2) 会話ページ・機能ガイドの用語に索引へのリンクを付け、
// (3) 索引ページと、セリフのアクションへ飛べる台本ページを生成する。
// 共通実装の正本は turbowarp-plus-guides-git。各講座の更新は sync-glossary.mjs で行う。
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';


export const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** 説明のセリフより前でも、同じ場面の直前この行数以内なら「導入中」（「〜って何？」の問いかけなど）とみなす。 */
const leadIn = 2;

/** 講座のセリフ（unit・line）か、機能ガイドの節（page・anchor）。 */
export type Ref = {unit: string; line: string} | {page: string; anchor: string};
export type Term = {id: string; term: string; reading: string; match: string[]; definition: string;
    /** 用語を説明している箇所。複数可。講座・機能ガイドそれぞれで、読む順で最初のものが初めての説明。 */
    explained: (Ref & {note?: string})[];
    /** 本文が一致しても、この用語の意味ではない箇所。 */
    except?: (Ref & {reason: string})[];
    /** 説明とは別に案内する機能ガイドの節（別リポジトリから機能ガイドへ移るとき）。 */
    guide?: {page: string; anchor: string; label: string}[]};
export type Glossary = {
    title: string;
    /** guidePages の "" は機能ガイドの目次（docs/features/index.html）。 */
    scope: {units?: string[]; guidePages?: string[]};
    guideBase: string;
    related?: {label: string; url: string}[];
    terms: Term[]};
export type Hit = {term: Term; start: number; end: number};
export type Doc = 'course' | 'guide';
/**
 * 読む単位1つ。講座ではセリフ（unit=単元ID、line=anchor、scene=場面）、
 * 機能ガイドでは節（unit=ページ、line=節のid、scene=節）。order は文書ごとの通し番号、
 * step は場面の中の番号（会話ページの番号と同じ。機能ガイドでは0）。
 */
export type Place = {doc: Doc; unit: string; unitIndex: number; title: string; scene: string; sceneTitle: string;
    line: string; text: string; order: number; sceneOrder: number; step: number};

export const glossarySource = 'story/glossary.yml';
export const docLabel = (doc: Doc) => doc === 'course' ? '講座' : '機能ガイド';
const refDoc = (ref: any): Doc => 'page' in ref ? 'guide' : 'course';
const refKey = (ref: any) => 'page' in ref ? `guide:${ref.page}#${ref.anchor}` : `course:${ref.unit}/${ref.line}`;
const placeKey = (p: Place) => `${p.doc}:${p.doc === 'guide' ? p.unit + '#' + p.line : p.unit + '/' + p.line}`;
const refLabel = (ref: any) => 'page' in ref ? `機能ガイド ${ref.page}#${ref.anchor}` : `${ref.unit}/${ref.line}`;

/** 正本のYAMLを読み、項目の形を確かめてから返す。書き間違いはここで止める。 */
export async function readGlossary(root: string): Promise<Glossary> {
    const {default: YAML} = await import("yaml");
    const data = YAML.parse(await readFile(path.join(root, glossarySource), 'utf8'), {uniqueKeys: true});
    const fail = (where: string, message: string): never => { throw new Error(`${glossarySource}: ${where}: ${message}`); };
    const keys = (value: any, where: string, required: string[], optional: string[] = []) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) fail(where, 'マッピングが必要です');
        for (const key of required) if (!(key in value)) fail(where, `${key} がありません`);
        for (const key of Object.keys(value)) if (![...required, ...optional].includes(key)) fail(where, `知らない項目 ${key} があります`);
    };
    const text = (value: any, where: string, allowEmpty = false) => {
        if (typeof value !== 'string' || (!allowEmpty && !value.trim())) fail(where, '文字列が必要です');
    };
    const list = (value: any, where: string) => { if (!Array.isArray(value) || !value.length) fail(where, '並びが必要です'); };
    keys(data, '最上位', ['title', 'scope', 'guideBase', 'terms'], ['related']);
    text(data.title, 'title');
    keys(data.scope, 'scope', [], ['units', 'guidePages']);
    for (const key of ['units', 'guidePages']) if (key in data.scope) {
        list(data.scope[key], 'scope.' + key);
        data.scope[key].forEach((v: any, i: number) => text(v, `scope.${key}[${i}]`, key === 'guidePages'));
    }
    text(data.guideBase, 'guideBase');
    if (data.related !== undefined) {
        list(data.related, 'related');
        data.related.forEach((r: any, i: number) => { keys(r, `related[${i}]`, ['label', 'url']); text(r.label, `related[${i}].label`); text(r.url, `related[${i}].url`); });
    }
    if (!Array.isArray(data.terms)) fail('terms', '用語の並びが必要です');
    const refs = (items: any, where: string, extra: string[], optional: string[]) => {
        list(items, where);
        items.forEach((ref: any, j: number) => {
            const w = `${where}[${j}]`;
            const pair = ref && typeof ref === 'object' && 'page' in ref ? ['page', 'anchor'] : ['unit', 'line'];
            keys(ref, w, [...pair, ...extra], optional);
            for (const key of [...pair, ...extra, ...optional.filter(k => k in ref)]) text(ref[key], `${w}.${key}`, key === 'anchor' || key === 'page');
            if (pair[0] === 'unit' && data.scope.units && !data.scope.units.includes(ref.unit)) fail(w + '.unit', `scope.units にない単元 ${ref.unit} です`);
            if (pair[0] === 'page' && !data.scope.guidePages?.includes(ref.page)) fail(w + '.page', `scope.guidePages にないページ「${ref.page}」です`);
        });
    };
    data.terms.forEach((term: any, i: number) => {
        const at = `terms[${i}]${term?.id ? ` (${term.id})` : ''}`;
        keys(term, at, ['id', 'term', 'reading', 'match', 'definition', 'explained'], ['except', 'guide']);
        if (typeof term.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(term.id)) fail(at + '.id', '英小文字・数字・ハイフンで書きます');
        for (const key of ['term', 'reading', 'definition']) text(term[key], `${at}.${key}`);
        if (!/^[ぁ-ゖー]+$/.test(term.reading)) fail(at + '.reading', 'ひらがなで書きます');
        list(term.match, at + '.match');
        term.match.forEach((m: any, j: number) => {
            text(m, `${at}.match[${j}]`);
            try { new RegExp(m, 'u'); } catch (error) { fail(`${at}.match[${j}]`, `正規表現が正しくありません：${(error as Error).message}`); }
        });
        refs(term.explained, at + '.explained', [], ['note']);
        if (term.except !== undefined) refs(term.except, at + '.except', ['reason'], []);
        for (const ref of term.except ?? []) if (term.explained.some((e: any) => refKey(e) === refKey(ref))) fail(at + '.except', `${refLabel(ref)} は explained にもあります`);
        if (new Set(term.explained.map(refKey)).size !== term.explained.length) fail(at + '.explained', '同じ箇所が重複しています');
        if (term.guide !== undefined) {
            list(term.guide, at + '.guide');
            term.guide.forEach((g: any, j: number) => {
                keys(g, `${at}.guide[${j}]`, ['page', 'anchor', 'label']);
                text(g.page, `${at}.guide[${j}].page`, true); text(g.anchor, `${at}.guide[${j}].anchor`, true); text(g.label, `${at}.guide[${j}].label`);
            });
        }
    });
    return data as Glossary;
}
export const lineAnchor = (unit: string, line: string) => `${unit}--${line}`;

const patterns = new Map<Term, RegExp>();
const patternOf = (term: Term) => {
    if (!patterns.has(term)) patterns.set(term, new RegExp(term.match.join('|'), 'gu'));
    return patterns.get(term)!;
};

/** 本文の中の用語。長い一致を優先し、重ならないように選ぶ。 */
export function findTerms(text: string, terms: Term[]): Hit[] {
    const all: Hit[] = [];
    for (const term of terms) for (const m of text.matchAll(patternOf(term))) if (m[0]) all.push({term, start: m.index!, end: m.index! + m[0].length});
    all.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    const hits: Hit[] = [];
    for (const hit of all) if (!hits.length || hit.start >= hits[hits.length - 1].end) hits.push(hit);
    return hits;
}

/** 講座の会話を順に並べた一覧。units を省略すると全単元。 */
export function places(lessons: any[], units?: string[]): Place[] {
    const result: Place[] = [];
    let order = 0, sceneOrder = 0;
    lessons.forEach(({entry, manifest}: any, unitIndex: number) => {
        if (units && !units.includes(entry.id)) return;
        for (const section of manifest.sections) {
            sceneOrder++;
            section.steps.forEach((step: any, i: number) => result.push({doc: 'course', unit: entry.id, unitIndex, title: manifest.title, scene: section.id,
                sceneTitle: section.title, line: step.id, text: step.text, order: order++, sceneOrder, step: i + 1}));
        }
    });
    return result;
}

// ---- 機能ガイド（手書きのHTML）----

const glossaryMarkup = /<a class="term" data-glossary href="[^"]*" title="[^"]*">([\s\S]*?)<\/a>|<dfn data-glossary id="[^"]*">([\s\S]*?)<\/dfn>/g;
/** 前回のビルドで付けた用語リンクを外す。 */
export const stripGlossaryMarkup = (html: string) => { let prev; do { prev = html; html = html.replace(glossaryMarkup, (_m, a, b) => a ?? b); } while (html !== prev); return html; };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_m, e) => ({amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' '} as any)[e]);
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** 読まない部分（目次・分野別の目次の要約・パンくず・講座への入口、data-glossary-skip を付けた一覧表など）。 */
const hidden = (tag: string, attrs: string) => ['script', 'style', 'nav', 'template', 'svg', 'title', 'head'].includes(tag)
    || /\bclass="[^"]*\b(breadcrumb|eyebrow|guide-lesson|guide-lesson-link|pager|topic-card)\b/.test(attrs) || /\sdata-glossary-skip\b/.test(attrs);
/** 読むがリンクを付けない部分。 */
const unlinkable = (tag: string) => ['a', 'code', 'pre', 'kbd', 'samp', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button', 'summary', 'label', 'option', 'figcaption', 'dfn'].includes(tag);

type GuideToken = {raw: string; text: boolean; segment: number; visible: boolean; linkable: boolean};
type GuideSegment = {anchor: string; heading: string; text: string};
/** ページを、idを持つ section・h2・h3 ごとの節に分ける。最初の節（anchor ''）はページの冒頭。 */
export function parseGuide(html: string) {
    const source = stripGlossaryMarkup(html);
    const tokens: GuideToken[] = [];
    const segments: GuideSegment[] = [{anchor: '', heading: '', text: ''}];
    const stack: {tag: string; hidden: boolean; unlinkable: boolean; heading: boolean}[] = [];
    let inMain = !/<main[\s>]/.test(source), inBlock = false, segment = 0;
    for (const raw of source.split(/(<!--[\s\S]*?-->|<[^>]+>)/)) {
        if (!raw) continue;
        const isHidden = () => inBlock || !inMain || stack.some(s => s.hidden);
        if (raw.startsWith('<!--')) {
            if (raw.includes('lesson-block:start')) inBlock = true;
            if (raw.includes('lesson-block:end')) inBlock = false;
            tokens.push({raw, text: false, segment, visible: false, linkable: false}); continue;
        }
        const tag = /^<\/?([a-zA-Z][\w-]*)([^>]*)>$/.exec(raw);
        if (tag) {
            const name = tag[1].toLowerCase(), attrs = tag[2];
            if (raw.startsWith('</')) {
                if (name === 'main') inMain = false;
                const at = stack.map(s => s.tag).lastIndexOf(name);
                if (at >= 0) stack.length = at;
            } else {
                if (name === 'main') inMain = true;
                const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
                if (id && ['section', 'h2', 'h3', 'article'].includes(name) && inMain && !isHidden()) {
                    segments.push({anchor: id, heading: '', text: ''});
                    segment = segments.length - 1;
                }
                if (!voidTags.has(name) && !raw.endsWith('/>')) stack.push({tag: name, hidden: hidden(name, attrs), unlinkable: unlinkable(name), heading: /^h[1-3]$/.test(name)});
            }
            tokens.push({raw, text: false, segment, visible: false, linkable: false}); continue;
        }
        const visible = !isHidden();
        const linkable = visible && !stack.some(s => s.unlinkable);
        if (visible) {
            const text = decode(raw);
            segments[segment].text += text;
            if (stack.some(s => s.heading) && !segments[segment].heading) segments[segment].heading = text.trim();
        }
        tokens.push({raw, text: true, segment, visible, linkable});
    }
    for (const s of segments) s.text = s.text.replace(/\s+/g, ' ').trim();
    return {tokens, segments};
}

export type GuidePage = {page: string; title: string; html: string; file: string};
export async function readGuidePages(root: string, pages: string[]): Promise<GuidePage[]> {
    return Promise.all(pages.map(async page => {
        const file = path.join(root, 'docs/features', page, 'index.html');
        const html = await readFile(file, 'utf8');
        const title = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1].replace(/<[^>]+>/g, '').trim() ?? page;
        return {page, title, html, file};
    }));
}

/** 機能ガイドの節を、ページの順・節の順に並べた一覧。 */
export function guidePlaces(guide: GuidePage[]): Place[] {
    const result: Place[] = [];
    let order = 0;
    guide.forEach(({page, title, html}, unitIndex) => {
        for (const s of parseGuide(html).segments) {
            if (!s.text) continue;
            result.push({doc: 'guide', unit: page, unitIndex, title, scene: s.anchor, sceneTitle: s.heading || title, line: s.anchor, text: s.text, order, sceneOrder: order, step: 0});
            order++;
        }
    });
    return result;
}

// ---- 検査 ----

export type Analysis = {
    /** 用語を説明している箇所（講座、機能ガイドの順。それぞれ読む順）。 */
    explanations: Map<Term, (Place & {note?: string})[]>;
    /** 用語が出てくる箇所（読む順。except を除く）。 */
    occurrences: Map<Term, Place[]>;
    /** その箇所で探す用語（except で外した用語を除く）。 */
    termsAt: (p: Place) => Term[];
    /** 単元の最初の場面の直前までの場面数（会話ページの場面の通し番号の基準）。 */
    sceneBase: Map<string, number>;
    problems: string[];
};

export function analyse(glossary: Glossary, lessons: any[], guide: GuidePage[] = []): Analysis {
    const list = [...places(lessons, glossary.scope.units), ...guidePlaces(guide)];
    const byKey = new Map(list.map(p => [placeKey(p), p]));
    const find = (ref: any) => byKey.get(refKey(ref));
    const explanations = new Map<Term, (Place & {note?: string})[]>(), occurrences = new Map<Term, Place[]>(), problems: string[] = [];
    const ids = new Set<string>();
    const excluded = new Map<string, Set<Term>>();
    for (const term of glossary.terms) {
        if (ids.has(term.id)) problems.push(`${term.id}: 用語IDが重複しています`);
        ids.add(term.id);
        for (const ref of term.except ?? []) {
            const place = find(ref);
            if (!place) problems.push(`${term.id}: except の ${refLabel(ref)} がありません`);
            else if (!findTerms(place.text, [term]).length) problems.push(`${term.id}: except の ${refLabel(ref)} に「${term.term}」が出てきません（不要な except）`);
            excluded.set(refKey(ref), new Set([...(excluded.get(refKey(ref)) ?? []), term]));
        }
    }
    const termsAt = (p: Place) => {
        const out = excluded.get(placeKey(p));
        return out ? glossary.terms.filter(t => !out.has(t)) : glossary.terms;
    };
    // 同じ文字列に二つの用語が一致したら、どちらの意味かを except で決めてもらう。
    for (const place of list) {
        const spans = new Map<string, Term>();
        for (const term of termsAt(place)) for (const m of place.text.matchAll(patternOf(term))) {
            const span = `${m.index}:${m[0].length}`, other = spans.get(span);
            if (other && other !== term) problems.push(`${placeKey(place)}: 「${m[0]}」が ${other.id} と ${term.id} の両方に一致します。違う方の except に書いてください`);
            spans.set(span, term);
        }
    }
    const hitsAt = new Map<Place, Hit[]>(list.map(p => [p, findTerms(p.text, termsAt(p))]));
    for (const term of glossary.terms) {
        occurrences.set(term, list.filter(p => hitsAt.get(p)!.some(h => h.term === term)));
        const found: (Place & {note?: string})[] = [];
        for (const ref of term.explained) {
            const place = find(ref);
            if (!place) { problems.push(`${term.id}: 説明の箇所 ${refLabel(ref)} がありません`); continue; }
            if (!hitsAt.get(place)!.some(h => h.term === term)) problems.push(`${term.id}: 説明の箇所 ${refLabel(ref)} に「${term.term}」が出てきません`);
            found.push({...place, ...(ref.note ? {note: ref.note} : {})});
        }
        for (const doc of ['course', 'guide'] as Doc[]) {
            const declared = term.explained.filter(r => refDoc(r) === doc).map(refKey).filter(k => byKey.has(k));
            const sorted = found.filter(p => p.doc === doc).sort((a, b) => a.order - b.order);
            if (sorted.map(placeKey).join() !== declared.join())
                problems.push(`${term.id}: explained の${docLabel(doc)}の箇所は読む順に書いてください（最初は ${sorted[0] && placeKey(sorted[0])}）`);
            const uses = occurrences.get(term)!.filter(p => p.doc === doc);
            if (!uses.length) continue;
            const first = sorted[0];
            if (!first) {
                problems.push(`${term.id}: 「${term.term}」は${docLabel(doc)}の ${placeKey(uses[0])} で使われていますが、${docLabel(doc)}に説明がありません`);
                continue;
            }
            for (const use of uses) {
                if (use.order >= first.order) break;
                const leading = use.sceneOrder === first.sceneOrder && first.order - use.order <= leadIn;
                if (!leading) problems.push(`${term.id}: 「${term.term}」が初めての説明（${placeKey(first)}）より前の ${placeKey(use)} で使われています：${use.text.slice(0, 120)}`);
            }
        }
        explanations.set(term, found.sort((a, b) => (a.doc === b.doc ? a.order - b.order : a.doc === 'course' ? -1 : 1)));
    }
    const sceneBase = new Map<string, number>();
    for (const p of list) if (p.doc === 'course' && !sceneBase.has(p.unit)) sceneBase.set(p.unit, p.sceneOrder - 1);
    return {explanations, occurrences, termsAt, sceneBase, problems};
}

// ---- リンク ----

const termLink = (term: Term, word: string, toIndex: string) => `<a class="term" data-glossary href="${toIndex}#term-${term.id}" title="索引：${escape(term.term)}">${word}</a>`;

/**
 * 会話ページの1セリフ分のHTML。説明のセリフでは用語を <dfn> にし、
 * その場面で説明していない用語は、場面で最初に出てきた箇所を索引へリンクする。
 */
export function linkTerms(text: string, unit: string, line: string, sceneOrder: number, seen: Set<string>, glossary: Glossary, analysis: Analysis, toIndex: string) {
    let html = '', at = 0;
    const place = {doc: 'course', unit, line} as Place;
    for (const hit of findTerms(text, analysis.termsAt(place))) {
        const all = analysis.explanations.get(hit.term) ?? [];
        const explained = all.filter(p => p.doc === 'course');
        html += escape(text.slice(at, hit.start)).replaceAll('\n', '<br>');
        const word = escape(text.slice(hit.start, hit.end));
        if (explained.some(p => p.unit === unit && p.line === line) && !seen.has('dfn:' + hit.term.id)) {
            html += `<dfn data-glossary id="dfn-${unit}--${hit.term.id}">${termLink(hit.term, word, toIndex)}</dfn>`;
            seen.add('dfn:' + hit.term.id); seen.add(hit.term.id);
        } else if (all.length && !seen.has(hit.term.id) && !explained.some(p => p.unit === unit && p.sceneOrder === sceneOrder)) {
            html += termLink(hit.term, word, toIndex);
            seen.add(hit.term.id);
        } else html += word;
        at = hit.end;
    }
    return html + escape(text.slice(at)).replaceAll('\n', '<br>');
}

/** 機能ガイドのページに用語リンクを付ける。節ごとに最初に出てきた用語をリンクし、説明している節では <dfn> にする。 */
export function linkGuidePage(page: GuidePage, analysis: Analysis, toIndex: string) {
    const {tokens, segments} = parseGuide(page.html);
    const seen = new Map<number, Set<string>>();
    const ids = new Set<string>();  // 同じページの2つの節で説明する用語にも、重ならない id を付ける
    return tokens.map(token => {
        if (!token.text || !token.linkable) return token.raw;
        const anchor = segments[token.segment].anchor;
        const place = {doc: 'guide', unit: page.page, line: anchor} as Place;
        const done = seen.get(token.segment) ?? new Set<string>();
        seen.set(token.segment, done);
        let html = '', at = 0;
        for (const hit of findTerms(token.raw, analysis.termsAt(place))) {
            const all = analysis.explanations.get(hit.term) ?? [];
            const here = all.some(p => p.doc === 'guide' && p.unit === page.page && p.line === anchor);
            html += token.raw.slice(at, hit.start);
            const word = token.raw.slice(hit.start, hit.end);
            if (done.has(hit.term.id) || !all.length) html += word;
            else if (here) {
                const id = ids.has('dfn-' + hit.term.id) ? `dfn-${hit.term.id}-${anchor}` : 'dfn-' + hit.term.id;
                ids.add(id);
                html += `<dfn data-glossary id="${id}">${termLink(hit.term, word, toIndex)}</dfn>`;
            }
            else html += termLink(hit.term, word, toIndex);
            done.add(hit.term.id);
            at = hit.end;
        }
        return html + token.raw.slice(at);
    }).join('');
}

/** Reveal collapsed ancestors. Align chapters at the top and individual lines in the center. */
export const targetScript = '<script>function twOpenTarget(){const id=decodeURIComponent(location.hash.slice(1));const t=id&&document.getElementById(id);if(!t)return;for(let e=t.parentElement;e;e=e.parentElement)if(e.tagName==="DETAILS")e.open=true;t.scrollIntoView({block:t.matches("article[id^=chapter-]")?"start":"center"});}addEventListener("hashchange",twOpenTarget);twOpenTarget();</script>';
export const targetStyle = 'li:target,div.action:target{background:var(--hit,#fff3c4);outline:3px solid #f0c24b;border-radius:6px}a.term{color:inherit;text-decoration:underline dotted var(--link,#7051b5) 2px;text-underline-offset:3px}dfn{font-style:normal;font-weight:bold}';

// ---- 台本ページ ----

/** 台本（.k4.yml）を行番号付きで表示し、各セリフのアクションを anchor で開けるページ。 */
export function scriptPage(entry: any, manifest: any, source: string, editorHref: string, style: string, conversation = 'index.html') {
    const lines = source.replace(/\n$/, '').split('\n');
    const blocks: {start: number; end: number; id: string}[] = [];
    const scenes = new Map<number, string>();
    let inScenes = false;
    for (let i = 0; i < lines.length; i++) {
        if (/^\S/.test(lines[i])) inScenes = lines[i].startsWith('scenes:');
        const scene = inScenes && /^  ([\w-]+):\s*$/.exec(lines[i]);
        if (scene) scenes.set(i, scene[1]);
        const say = /^( +)(?:- (?:Pura|Moko)\.say:|"(?:Pura|Moko)\.say": \{)/.exec(lines[i]);
        if (!say) continue;
        let end = i + 1;
        while (end < lines.length && /^ +\S/.test(lines[end]) && lines[end].search(/\S/) > say[1].length) end++;
        if (lines[i].trim().endsWith('": {')) end++;
        const id = lines.slice(i, end).map(l => /^\s+"?anchor"?:\s*"?([\w-]+)"?,?\s*$/.exec(l)?.[1]).find(Boolean);
        if (id) blocks.push({start: i, end, id});
    }
    const sceneTitle = (id: string) => manifest.sections.find((s: any) => s.id === id)?.title ?? id;
    let body = '';
    for (let i = 0; i < lines.length; i++) {
        const block = blocks.find(b => b.start === i);
        if (block) body += `<div class="action" id="${escape(block.id)}"><a class="say" href="../${escape(conversation)}#${escape(lineAnchor(entry.id, block.id))}">会話で読む</a>`;
        const scene = scenes.get(i);
        body += `<span class="ln" id="L${i + 1}">${i + 1}</span>${scene ? `<span id="scene-${scene}"></span>` : ''}${escape(lines[i])}\n`;
        if (blocks.find(b => b.end === i + 1)) body += '</div>';
    }
    const sceneNav = [...scenes.values()].map(s => `<a href="#scene-${s}">${escape(sceneTitle(s))}</a>`).join(' · ');
    return `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>台本：${escape(manifest.title)}</title>` +
        `<style>${style}pre{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 0;overflow-x:auto;font:13px/1.6 ui-monospace,monospace}span.ln{display:inline-block;width:4em;padding-right:1em;text-align:right;color:var(--muted);user-select:none}div.action{position:relative}a.say{position:absolute;right:12px;font:12px system-ui,sans-serif}${targetStyle}</style>` +
        `<main><nav><a href="../../glossary.html">用語索引</a> · <a href="../index.html">講座一覧</a> · <a href="${editorHref}">作品をエディターで開く</a></nav>` +
        `<h1>台本：${escape(manifest.title)}</h1><p>作品に入っている紙芝居の台本（<code>${escape(entry.id)}.k4.yml</code>）です。黄色の枠は、索引から選んだセリフを表示するシーンのアクションです。場面：${sceneNav}</p>` +
        `<pre>${body}</pre>` +
        `<script>const t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView({block:"center"});</script></main></html>\n`;
}

// ---- 索引ページ ----

const rows: [string, string][] = [['あ', 'あ-お'], ['か', 'か-ご'], ['さ', 'さ-ぞ'], ['た', 'た-ど'], ['な', 'な-の'], ['は', 'は-ぽ'], ['ま', 'ま-も'], ['や', 'ゃ-よ'], ['ら', 'ら-ろ'], ['わ', 'ゎ-ん']];
const rowOf = (reading: string) => {
    const first = reading.normalize('NFKC')[0];
    for (const [label, range] of rows) if (new RegExp(`[${range}]`).test(first)) return label;
    return '英数字';
};
/** 機能ガイドの節へのリンク。機能ガイドを同じサイトに持つときは相対パス。 */
const guideHref = (glossary: Glossary, g: {page: string; anchor: string}) =>
    (glossary.scope.guidePages ? 'features/' : glossary.guideBase) + (g.page ? g.page + '/' : '') + (g.anchor ? '#' + g.anchor : '');
/** 節の本文から、用語を含む一文を引用する。 */
const sentenceWith = (text: string, term: Term) => {
    const hit = findTerms(text, [term])[0];
    if (!hit) return text.slice(0, 120);
    const start = Math.max(text.lastIndexOf('。', hit.start) + 1, 0), end = text.indexOf('。', hit.end);
    return text.slice(start, end < 0 ? undefined : end + 1).trim();
};

/** 索引ページ。用語 → 説明（講座のセリフ・台本のアクション・機能ガイドの節）と、出てくるところ。 */
export function glossaryPage(glossary: Glossary, analysis: Analysis, editorHref: (unit: string) => string, chapterOf: (unit: string) => number, style: string, guide: GuidePage[] = [], conversation = (_unit: string) => 'index.html') {
    const terms = [...glossary.terms].sort((a, b) => a.reading.localeCompare(b.reading, 'ja'));
    const groups = new Map<string, Term[]>();
    for (const term of terms) groups.set(rowOf(term.reading), [...(groups.get(rowOf(term.reading)) ?? []), term]);
    const order = [...rows.map(r => r[0]), '英数字'].filter(r => groups.has(r));
    // 機能ガイドの目次（page ""）は番号を付けず、各分野は 1. から数える。
    const chapterOfPage = (page: string) => guide.filter(g => g.page).findIndex(g => g.page === page) + 1;
    const unitLabel = (p: Place) => p.doc === 'course' ? `第${chapterOf(p.unit)}単元「${escape(p.title)}」` : p.unit ? `機能ガイド ${chapterOfPage(p.unit)}. ${escape(p.title)}` : '機能ガイドの目次';
    const placeHref = (p: Place) => p.doc === 'course' ? `talk-lessons/${conversation(p.unit)}#${lineAnchor(p.unit, p.line)}` : guideHref(glossary, {page: p.unit, anchor: p.line});
    const placeName = (p: Place) => p.doc === 'course' ? `${escape(p.sceneTitle)} ${p.step}` : escape(p.sceneTitle);
    const entries = (term: Term) => {
        const all = analysis.explanations.get(term) ?? [];
        const explained = (doc: Doc) => all.filter(p => p.doc === doc).map((p, i) =>
            `<li><strong>${i === 0 ? '初めての説明' : '詳しい説明'}</strong>${p.note ? `（${escape(p.note)}）` : ''}：${unitLabel(p)} › ${placeName(p)}` +
            `<blockquote>${escape(doc === 'course' ? p.text : sentenceWith(p.text, term)).replaceAll('\n', '<br>')}</blockquote>` +
            (doc === 'course'
                ? `<a href="${placeHref(p)}">会話で読む</a> · <a href="talk-lessons/scripts/${p.unit}.html#${encodeURIComponent(p.line)}">台本のアクションを見る</a> · <a href="${escape(editorHref(p.unit))}">作品をエディターで開く</a>`
                : `<a href="${escape(placeHref(p))}">機能ガイドで読む</a>`) + '</li>').join('');
        const uses = (doc: Doc) => {
            const byUnit = new Map<string, Place[]>();
            for (const p of (analysis.occurrences.get(term) ?? []).filter(p => p.doc === doc)) byUnit.set(p.unit, [...(byUnit.get(p.unit) ?? []), p]);
            const isExplanation = (p: Place) => all.some(e => e.doc === p.doc && e.order === p.order);
            return [...byUnit.values()].map(ps => `<li>${unitLabel(ps[0])}：` + ps.map(p =>
                `<a href="${escape(placeHref(p))}" title="${escape(p.doc === 'course' ? p.text : sentenceWith(p.text, term))}">${placeName(p)}${isExplanation(p) ? '（説明）' : ''}</a>`).join('、') + '</li>').join('');
        };
        const count = (doc: Doc) => (analysis.occurrences.get(term) ?? []).filter(p => p.doc === doc).length;
        const links = (term.guide ?? []).map(g => `<li><a href="${escape(guideHref(glossary, g))}">機能ガイド：${escape(g.label)}</a></li>`).join('');
        const section = (doc: Doc) => (explained(doc) ? `<dt>${docLabel(doc)}で説明しているところ</dt><dd><ul>${explained(doc)}</ul></dd>` : '');
        const where = (doc: Doc) => (count(doc) ? `<dt>${docLabel(doc)}で出てくるところ（${count(doc)}か所）</dt><dd><ul class="uses">${uses(doc)}</ul></dd>` : '');
        return `<article id="term-${term.id}"><h3>${escape(term.term)} <small>（${escape(term.reading)}）</small></h3><p>${escape(term.definition)}</p>` +
            `<dl>${section('course')}${section('guide')}${links ? `<dt>機能ガイド</dt><dd><ul>${links}</ul></dd>` : ''}${where('course')}${where('guide')}</dl></article>`;
    };
    const nav = order.map(r => `<a href="#row-${r}">${r}</a>`).join(' ');
    const related = (glossary.related ?? []).map(r => ` · <a href="${escape(r.url)}">${escape(r.label)}</a>`).join('');
    const units = analysis.sceneBase.size;
    const sources = guide.length ? `講座の全${units}単元の会話と、機能ガイドの全${guide.filter(g => g.page).length}分野` : `講座の全${units}単元の会話`;
    return `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>用語索引｜${escape(glossary.title)}</title>` +
        `<style>${style}article:target{outline:3px solid #f0c24b}blockquote{margin:6px 0;padding:6px 12px;border-left:4px solid #b9a7e6;background:var(--quote)}dt{font-weight:bold;margin-top:8px}dd{margin-left:1em}nav.rows a{display:inline-block;padding:2px 10px;margin:2px;border:1px solid var(--line);border-radius:6px;background:var(--card)}h2{margin-top:28px}</style>` +
        `<main><nav><a href="index.html">目次</a> · <a href="talk-lessons/index.html">単元ごとの会話と解説</a>${guide.length ? ' · <a href="features/">機能ガイド</a>' : ''}${related}</nav><h1>用語索引</h1>` +
        `<p>${escape(glossary.title)}に出てくる用語を、五十音順に並べています。「会話で読む」はその用語を説明しているセリフ、「台本のアクションを見る」は作品の台本の中でそのセリフを表示するアクションへ移動します。「出てくるところ」の場面名と番号は、会話ページの番号と同じです。会話のページ${guide.length ? 'と機能ガイド' : ''}では、その場面で説明していない用語に点線の下線が付き、この索引へ移動できます。</p>` +
        `<p>（${sources}から${glossary.terms.length}語を探しています。）</p>` +
        `<nav class="rows" aria-label="五十音">${nav}</nav>` +
        order.map(r => `<section id="row-${r}"><h2>${r}</h2>${groups.get(r)!.map(entries).join('')}</section>`).join('') + `</main></html>\n`;
}

/** 別リポジトリの機能ガイドへのリンク（guide）が実在するかを確かめる。チェックアウトがなければ省略する。 */
export async function checkGuideAnchors(glossary: Glossary, introRoot: string) {
    const problems: string[] = [];
    if (!existsSync(path.join(introRoot, 'docs/features'))) return {checked: false, problems};
    for (const term of glossary.terms) for (const g of term.guide ?? []) {
        const file = path.join(introRoot, 'docs/features', g.page, 'index.html');
        if (!existsSync(file)) { problems.push(`${term.id}: 機能ガイドのページ ${g.page || '(目次)'} がありません`); continue; }
        if (g.anchor && !(await readFile(file, 'utf8')).includes(`id="${g.anchor}"`)) problems.push(`${term.id}: 機能ガイド ${g.page}#${g.anchor} がありません`);
    }
    return {checked: true, problems};
}

export async function writeScriptPages(root: string, lessons: any[], glossary: Glossary, editorHref: (unit: string) => string, style: string, conversation = (_unit: string) => 'index.html') {
    const dir = path.join(root, 'docs/talk-lessons/scripts');
    await mkdir(dir, {recursive: true});
    const written: string[] = [];
    for (const {entry, manifest, source} of lessons) {
        if (glossary.scope.units && !glossary.scope.units.includes(entry.id)) continue;
        await writeFile(path.join(dir, entry.id + '.html'), scriptPage(entry, manifest, source, editorHref(entry.id), style, conversation(entry.id)));
        written.push('scripts/' + entry.id + '.html');
    }
    return written;
}
