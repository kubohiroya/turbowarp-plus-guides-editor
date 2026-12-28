// SPDX-License-Identifier: MPL-2.0
import {existsSync} from 'node:fs';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {addGuideNavigation as applyNavigation} from '@kubohiroya/turbowarp-plus-guides-template/src/guide-navigation.mjs';
import {readLocales} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {localePages} from './locale-pages.mjs';

const old = /<p data-language[^>]*>.*?<\/p>/g;

/** 共通の案内と、英語版のあるページの言語の切り替えを付ける。 */
export async function addGuideNavigation(root, course, locale) {
    await applyNavigation(root, course, {includeScripts: true, locale});
    const locales = await readLocales(root);
    for (const page of [...localePages, 'glossary.html']) {
        const file = path.join(root, 'docs', locale ?? '', page), up = '../'.repeat(page.split('/').length - 1);
        if (!existsSync(file)) continue;
        const link = locale ? `<a href="${up}../${page}" hreflang="ja" lang="ja">日本語</a>` :
            locales.includes('en') ? `<a href="${up}en/${page}" hreflang="en" lang="en">English</a>` : '';
        const html = (await readFile(file, 'utf8')).replace(old, '');
        const result = link ? html.replace(/<div role="navigation" [^>]*data-guide-up[^>]*>.*?<\/div>/s, nav =>
            `${nav}<p data-language style="margin:0 0 1rem;font:600 .92rem/1.6 system-ui,sans-serif">${link}</p>`) : html;
        if (link && !result.includes('data-language')) throw new Error('Missing navigation in ' + page);
        await writeFile(file, result);
    }
}
