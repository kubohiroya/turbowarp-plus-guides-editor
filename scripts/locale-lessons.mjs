// SPDX-License-Identifier: MPL-2.0
// 英語版の会話。日本語の台本（story/lessons）に story/locales/<言語>/<単元>.yml の訳を当てる。
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {readLocale} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';
import {lessonManifest} from './lesson-dsl.ts';
import {wording} from './locale.mjs';

/** 訳のある単元を、講座の順に返す（course.json の lessons の形）。 */
export async function translatedUnits(root, locale) {
    const {lessons} = JSON.parse(await readFile(path.join(root, 'story/course.json'), 'utf8'));
    return lessons.filter(lesson => existsSync(path.join(root, 'story/locales', locale, lesson.id + '.yml')));
}

/** 機能ガイドへのリンクを英語のページに替える。docs/en は日本語版より一段深い。 */
export const guideLink = (root, url) => url.replace(/^\.\.\/features\/((?:[\w-]+\/)?)(?=#|$)/, (all, folder) => {
    if (!existsSync(path.join(root, 'docs/features', folder, 'index.en.html'))) throw new Error('No English guide page: ' + url);
    return `../../features/${folder}index.en.html`;
});

export async function readTranslation(root, locale, lessons, options = {}) {
    const translation = await readLocale(root, locale, lessons, {...options, toManifest: lessonManifest});
    const t = await wording(root, locale, ['sprites']);
    for (const lesson of translation.lessons) {
        // コピー先のスプライトは、操作の判定（event:copy.スプライト名.…）でも名前で指定する。
        for (const wait of Object.values(lesson.presentation.operationWaits)) wait.action = wait.action.replace(/^(event:copy\.)([^.]+)/, (_, copy, name) => copy + t(name));
        for (const note of Object.values(lesson.presentation.annotations)) for (const link of note.links ?? []) link.url = guideLink(root, link.url);
        lesson.manifest = lessonManifest(lesson.document, lesson.presentation);
    }
    return translation;
}
