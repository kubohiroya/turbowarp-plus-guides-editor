// SPDX-License-Identifier: MPL-2.0
// 完成した日本語のページとスクリプトから、文だけを差し替えて別の言語の版を作る。
// words(原文) は訳文を返す。訳がなければ undefined を返し、missing に記録する。
import {hasJapanese} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';

const inline = new Set(['a', 'b', 'strong', 'em', 'i', 'code', 'kbd', 'small', 'span', 'dfn', 'br', 'mark', 'time', 'output']);
const tagName = tag => /^<\/?([a-zA-Z][\w-]*)/.exec(tag)?.[1].toLowerCase();
const attribute = /(\s(?:alt|aria-label|title|placeholder|content|poster-label|data-label|value))="([^"]*)"/g;

/** 文と、文の中のタグを一つの単位にする。タグは <1>…</1> の番号に置き換えて訳の中で動かせる。 */
function mark(tokens) {
    const open = [], tags = [];
    const text = tokens.map(token => {
        if (token[0] !== '<') return token;
        if (token[1] === '/') return `</${open.pop()}>`;
        const n = tags.push(token);
        if (tagName(token) === 'br') return `<${n}/>`;
        open.push(n);
        return `<${n}>`;
    }).join('');
    return {text, tags, closed: !open.length};
}
const unmark = (text, tags) => {
    const used = new Set();
    const html = text.replace(/<(\/?)(\d+)(\/?)>/g, (all, close, n) => {
        const tag = tags[n - 1];
        if (!tag) throw new Error('Unknown tag in translation: ' + text);
        used.add(+n);
        return close ? `</${tagName(tag)}>` : tag;
    });
    if (used.size !== tags.length) throw new Error('Tags are missing in translation: ' + text);
    return html;
};

/** HTML の文と、読み上げ用などの属性を訳す。 */
export function translateHtml(html, words, script = source => source) {
    const kept = [];
    const keep = value => `\u0000${kept.push(value) - 1}\u0000`;
    html = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, keep)
        .replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g, (_, a, body, b) => keep(a + script(body) + b));
    const tokens = html.match(/<\/?[a-zA-Z!](?:[^>"']|"[^"]*"|'[^']*')*>|\u0000\d+\u0000|[^<\u0000]+|</g) ?? [];
    const attributes = tag => tag.replace(attribute, (all, name, value) => hasJapanese(value) ? `${name}="${words(value, 'attribute') ?? value}"` : all);
    let run = [], result = '';
    const flush = () => {
        // 外側の空白と、全体を囲むタグは単位に含めない。
        const before = [], after = [];
        for (;;) {
            if (run.length && !run[0].trim()) before.push(run.shift());
            else if (run.length && !run.at(-1).trim()) after.unshift(run.pop());
            else if (run.length > 1 && run[0][0] === '<' && run[0][1] !== '/' && run.at(-1)[0] === '<') {
                let depth = 0, end = -1;
                for (let i = 0; i < run.length && end < 0; i++) {
                    if (run[i][0] !== '<' || tagName(run[i]) === 'br') continue;
                    depth += run[i][1] === '/' ? -1 : 1;
                    if (!depth) end = i;
                }
                if (end !== run.length - 1) break;
                before.push(run.shift()); after.unshift(run.pop());
            } else break;
        }
        let body = run.join('');
        if (hasJapanese(run.filter(t => t[0] !== '<').join(''))) {
            const {text, tags, closed} = mark(run);
            const space = [/^\s*/.exec(text)[0], /\s*$/.exec(text)[0]];
            const whole = closed ? words(text.trim(), 'text', run.some(t => t[0] === '<')) : undefined;
            if (whole !== undefined) body = space[0] + unmark(whole, tags) + space[1];
            else if (run.length > 1) body = run.map(t => t[0] === '<' || !hasJapanese(t) ? t :
                t.replace(t.trim(), () => words(t.trim(), 'text') ?? t.trim())).join('');
        }
        result += before.join('') + body + after.join('');
        run = [];
    };
    for (const token of tokens) {
        const name = token[0] === '<' ? tagName(token) : token[0] === '\u0000' ? '\u0000' : undefined;
        if (name === undefined || inline.has(name)) run.push(name ? attributes(token) : token);
        else { flush(); result += name === '\u0000' ? token : attributes(token); }
    }
    flush();
    return result.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
}

/** JavaScript の文字列だけを訳す。`…${式}…` は {0} の印にして訳し、式の中も同じように訳す。 */
export function translateScript(source, words) {
    let i = 0, output = '', last = '';
    const literal = (body, quote) => {
        if (!hasJapanese(body)) return body;
        const whole = words(body, 'script', body.includes('<'));
        // 部品に分けて訳したときに残る全角の空白は、半角の一つにする。
        const text = (whole ?? (body.includes('<') ? translateHtml(body, words) : body)).replace(/ *\u3000 */g, ' ');
        if (quote !== '`' && new RegExp('(?<!\\\\)' + quote).test(text)) return text.replace(new RegExp('(?<!\\\\)' + quote, 'g'), '\\' + quote);
        return text;
    };
    const code = until => {
        let out = '';
        while (i < source.length) {
            const c = source[i];
            if (until && c === until) return out;
            if (c === '/' && source[i + 1] === '/') { const e = source.indexOf('\n', i); const end = e < 0 ? source.length : e; const text = source.slice(i, end); if (!hasJapanese(text)) out += text; i = end; continue; }
            if (c === '/' && source[i + 1] === '*') { const e = source.indexOf('*/', i) + 2; const text = source.slice(i, e); if (!hasJapanese(text)) out += text; i = e; continue; }
            if (c === '/' && /[=(,:;!&|?{}\[\n]$|^$|\b(?:return|typeof)$/.test(out.trimEnd().slice(-8))) {
                let j = i + 1, set = false;
                for (; source[j] !== '/' || set; j++) { if (source[j] === '\\') j++; else if (source[j] === '[') set = true; else if (source[j] === ']') set = false; }
                const text = source.slice(i, j + 1);
                out += hasJapanese(text) ? words(text, 'regexp') ?? text : text; i = j + 1; continue;
            }
            if (c === "'" || c === '"') {
                let j = i + 1; while (source[j] !== c) j += source[j] === '\\' ? 2 : 1;
                out += c + literal(source.slice(i + 1, j), c) + c; i = j + 1; continue;
            }
            if (c === '`') {
                i++; let text = ''; const values = [];
                while (source[i] !== '`') {
                    if (source[i] === '\\') { text += source.slice(i, i + 2); i += 2; }
                    else if (source[i] === '$' && source[i + 1] === '{') { i += 2; values.push(code('}')); i++; text += `{${values.length - 1}}`; }
                    else text += source[i++];
                }
                i++;
                const translated = literal(text, '`');
                out += '`' + translated.replace(/\{(\d+)\}/g, (_, n) => '${' + values[n] + '}') + '`'; continue;
            }
            if (until && c === '{') { i++; out += '{' + code('}') + '}'; i++; continue; }
            out += c; i++;
        }
        return out;
    };
    output = code();
    return output;
}
