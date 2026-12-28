// SPDX-License-Identifier: MPL-2.0
// frames.js の後に読み込み、英語の図解に合わせる。日本語の図解の記録（renderer）を変えないよう、別のファイルに分ける。
// 決まった言葉を英語にし、字幕と用語の説明を単語の切れ目で折り返す。
{
    const fixed = {'操作の順番': 'Order of steps', '理由': 'Why', '答え・確認': 'What to do',
        // scenes.js の絵に直接書かれた言葉。
        'グローバル変数は一つを共有': 'All share one global variable', '残り時間は星ごとに持つ': 'Each star has its own time left',
        '残り 2秒': '2 s left', '残り 4秒': '4 s left', '得点　1': 'score 1', 'どちらから読んでも 1': 'Both read 1',
        '間隔は60のまま': 'The gap stays 60', '前  5個': 'Before  5', '後  6個': 'After  6',
        '作り替えたい！': 'I want to remix it!', 'ブロックを編集するには？': 'What do I need to edit blocks?', '編集用の SB3 を渡す': 'Give them the SB3 for editing',
        '作り替える': 'Remix it', '遊ぶだけ': 'Just play it', '編集用 SB3': 'SB3 for editing', '再生用 HTML': 'HTML for playing',
        '受け手は何をしたい？': 'What will they do with it?', '遊ぶ → HTML': 'Play → HTML', '改造 → SB3': 'Remix → SB3',
        '共有先': 'Shared', '取得済み': 'Fetched', '手元の枝': 'Your branch', '手元の作品': 'Your project', 'C を記録して push': 'record C, then push',
        'fetch の前': 'Before fetch', 'fetch で履歴を取得': 'Fetch gets the history', '手元のファイルはそのまま': 'Your files stay as they are'};
    const drawJapanese = draw, plainLabel = label;
    let captions, shown;
    const font = size => '700 ' + size + 'px "Hiragino Sans","Noto Sans CJK JP",system-ui,sans-serif';
    /** 幅に入る一番大きい文字で、2行までに分ける。2行のときは、長さがそろう所で折り返す。 */
    const wrap = (text, sizes, width) => {
        const words = text.split(' ');
        for (const size of sizes) {
            ctx.font = font(size);
            const measure = line => ctx.measureText(line).width;
            if (size === sizes[0] && measure(text) <= width) return {size, lines: [text]};
            const choices = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
            const longest = lines => Math.max(...lines.map(measure));
            const lines = choices.sort((a, b) => longest(a) - longest(b))[0];
            if (lines && longest(lines) <= width) return {size, lines};
        }
        throw Error('Shorten caption: ' + text);
    };
    const paragraph = (text, x, middle, sizes, width) => {
        const {size, lines} = wrap(text, sizes, width);
        lines.forEach((line, i) => plainLabel(line, x, middle + (i - (lines.length - 1) / 2) * (size + 5), size, width + 1, ink, 'left'));
    };
    draw = (item, step, t) => { captions = item; shown = step; return drawJapanese(item, step, t); };
    label = (text, x, y, maxSize, width, color, align) => {
        // 字幕：1行なら y=159、2行に分けるときは y=150 と 168 に来る。
        if (x === 64 && [159, 150, 168].includes(y)) return y === 168 ? undefined : paragraph(captions.captions[shown], x, 159, [14, 13, 12, 11], 269);
        if (captions.mode === 1 && !captions.layout && x === 129) {
            if (y === 37) return plainLabel(captions.term, x, y, maxSize, width, color, align);
            return y === 82 ? undefined : paragraph(captions.captions[1], x, 72, [14, 13, 12], 192);
        }
        // キーの絵には、一緒に押すキーの最初だけを書く。
        if (/^(?:Shift|Ctrl)\+/.test(text) && width < 62) text = text.split('+')[0];
        text = fixed[text] ?? text;
        if (/[\u3041-\u30ff\u4e00-\u9fff]/.test(text)) throw Error('Translate in locale-frames.js: ' + text);
        // 1行に入らない名前は、小さな文字で2行に分ける。
        ctx.font = font(10);
        if (ctx.measureText(text).width > width && text.includes(' ')) {
            const {size, lines} = wrap(text, [11, 10], width);
            return lines.forEach((line, i) => plainLabel(line, x, y + (i ? 6 : -6), size, width + 1, color, align));
        }
        return plainLabel(text, x, y, maxSize, width, color, align);
    };
}
