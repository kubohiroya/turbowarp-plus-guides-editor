// SPDX-License-Identifier: MPL-2.0
await import('./build-talk-lessons.ts');
const {buildDslLessons} = await import('./build-dsl-lessons.ts');
await buildDslLessons();
