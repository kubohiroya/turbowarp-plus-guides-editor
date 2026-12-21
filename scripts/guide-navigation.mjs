// SPDX-License-Identifier: MPL-2.0
import {glob, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const guides = 'https://kubohiroya.github.io/turbowarp-plus-guides-intro/';
const project = 'https://kubohiroya.github.io/turbowarp-plus-packages/';

// Write ordinary links so a bookmarked page works without JavaScript or browser history.
// The links read as a breadcrumb: from the whole project down to the nearest parent of this page.
function navigation(file, intro) {
    const prefix = '../'.repeat(file.split('/').length - 1);
    const links = [];
    const add = (url, title) => {
        const local = url.startsWith('https:') ? '' : ' data-catalog';
        links.push(`<a${local} href="${url}">${title}</a>`);
    };
    add(project, 'TurboWarp Plus プロジェクト');
    add(project + 'courses.html', '全講座一覧');
    if (!intro) add(guides + 'talk-lessons/specialists.html', '専門講座一覧');
    if (file !== 'index.html' && file !== 'talk-lessons/specialists.html') {
        add(prefix + 'index.html', intro ? '入門講座トップ' : '講座トップ');
    }
    if (file.startsWith('work/') || file === 'talk-lessons/environment.html') {
        add(prefix + 'talk-lessons/index.html', '単元の目次');
    }
    if (file.startsWith('blocks/') && file !== 'blocks/index.html') add('index.html', 'ブロック台本編の目次');
    const separator = '<span aria-hidden="true" style="opacity:.6">›</span>';
    return `<div role="navigation" aria-label="上位の目次" data-guide-up style="display:flex;flex-wrap:wrap;gap:.25rem .6rem;align-items:center;margin:0 0 1rem;font:600 .92rem/2 system-ui,sans-serif">${links.join(separator)}</div>`;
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
