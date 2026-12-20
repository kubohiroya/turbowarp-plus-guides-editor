// SPDX-License-Identifier: MPL-2.0
import {glob, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const guides = 'https://kubohiroya.github.io/turbowarp-plus-guides-intro/';
const project = 'https://kubohiroya.github.io/turbowarp-plus-packages/';

// Write ordinary links so a bookmarked page works without JavaScript or browser history.
function navigation(file, intro) {
    const prefix = '../'.repeat(file.split('/').length - 1);
    const links = [];
    const add = (url, title) => {
        const local = url.startsWith('https:') ? '' : ' data-catalog';
        const label = links.length ? title : '↑ 上へ　' + title;
        links.push(`<a${local} href="${url}">${label}</a>`);
    };
    if (file.startsWith('blocks/') && file !== 'blocks/index.html') add('index.html', 'ブロック台本編の目次');
    if (file.startsWith('work/') || file === 'talk-lessons/environment.html') {
        add(prefix + 'talk-lessons/index.html', '単元の目次');
    }
    if (!intro) {
        if (file !== 'index.html') add(prefix + 'index.html', '講座トップ');
        add(guides + 'talk-lessons/specialists.html', '専門講座の目次');
        add(guides, 'プラとモコの講座一覧');
    } else if (file !== 'index.html') {
        add(prefix + 'index.html', 'プラとモコの講座一覧');
    }
    add(project, 'TurboWarp Plus プロジェクト');
    return `<div role="navigation" aria-label="上位の目次" data-guide-up style="display:flex;flex-wrap:wrap;gap:.25rem 1rem;align-items:center;margin:0 0 1rem;font:600 .92rem/2 system-ui,sans-serif">${links.join('')}</div>`;
}

export async function addGuideNavigation(root, course) {
    const docs = path.join(root, 'docs');
    for await (const file of glob('**/*.html', {cwd: docs, exclude: ['features/**']})) {
        const filename = path.join(docs, file);
        const original = await readFile(filename, 'utf8');
        const clean = original.replace(/<div role="navigation" aria-label="上位の目次" data-guide-up[^>]*>.*?<\/div>/g, '');
        const anchor = clean.includes('<main') ? /<main\b[^>]*>/ : /<body\b[^>]*>/;
        if (!anchor.test(clean)) throw new Error('Missing guide container in ' + file);
        const result = clean.replace(anchor, tag => tag + navigation(file.replaceAll('\\', '/'), course === 'intro'));
        if (result !== original) await writeFile(filename, result);
    }
}
