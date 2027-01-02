// SPDX-License-Identifier: MPL-2.0
const {syncAppVersionLabels} = await import('@kubohiroya/turbowarp-plus-guides-template/src/app-version-labels.mjs');
await syncAppVersionLabels();
await import('./build-talk-lessons.ts');
const {buildDslLessons} = await import('./build-dsl-lessons.ts');
await buildDslLessons();
// 英語版は、できた日本語版から作る。
const {buildLocales} = await import('./locales.mjs');
await buildLocales();
