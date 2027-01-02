// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readCourse} from '../scripts/lesson-dsl.ts';
import {analyse, findTerms, lineAnchor, readGlossary, readGuidePages} from '@kubohiroya/turbowarp-plus-guides-template/src/glossary.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

test('講座と機能ガイドを順に読むと、用語は説明より前に使われない', async () => {
    const {lessons} = await readCourse(root);
    const glossary = await readGlossary(root);
    const guide = await readGuidePages(root, glossary.scope.guidePages ?? []);
    assert.deepEqual(analyse(glossary, lessons, guide).problems, []);
});

test('索引のリンク先が会話・台本・機能ガイドにある', async () => {
    const glossary = await readGlossary(root);
    const index = await readFile(path.join(root, 'docs/glossary.html'), 'utf8');
    const talk = await readFile(path.join(root, 'docs/talk-lessons/index.html'), 'utf8');
    for (const term of glossary.terms) {
        assert.ok(index.includes(`id="term-${term.id}"`), term.id);
        for (const ref of term.explained) {
            if ('unit' in ref) {
                assert.ok(talk.includes(`id="${lineAnchor(ref.unit, ref.line)}"`), term.id);
                const script = await readFile(path.join(root, `docs/talk-lessons/scripts/${ref.unit}.html`), 'utf8');
                const action = new RegExp(`<div class="action" id="${ref.line}">[\\s\\S]*?</div>`).exec(script);
                assert.ok(action, `${term.id}: 台本にセリフのアクションがない`);
                assert.match(action[0], new RegExp(`anchor: ${ref.line}\\n`));
            } else {
                const page = await readFile(path.join(root, 'docs/features', ref.page, 'index.html'), 'utf8');
                if (ref.anchor) assert.ok(page.includes(`id="${ref.anchor}"`), `${term.id}: ${ref.page}#${ref.anchor}`);
                assert.ok(page.includes(`#term-${term.id}"`), `${term.id}: ${ref.page} に索引へのリンクがない`);
            }
        }
    }
    for (const href of index.matchAll(/href="talk-lessons\/index\.html#([\w-]+)"/g)) assert.ok(talk.includes(`id="${href[1]}"`), href[1]);
    for (const href of index.matchAll(/href="features\/([\w-]*)\/?#([\w-]+)"/g)) {
        const page = await readFile(path.join(root, 'docs/features', href[1], 'index.html'), 'utf8');
        assert.ok(page.includes(`id="${href[2]}"`), href[0]);
    }
});

test('単元の題名と要約は、その単元かそれより前で説明する用語だけを使う', async () => {
    const {lessons} = await readCourse(root);
    const glossary = await readGlossary(root);
    const guide = await readGuidePages(root, glossary.scope.guidePages ?? []);
    const analysis = analyse(glossary, lessons, guide);
    const units = lessons.map((l: any) => l.manifest.id).filter((id: string) => !glossary.scope.units || glossary.scope.units.includes(id));
    const late: string[] = [];
    for (const lesson of lessons) {
        const at = units.indexOf(lesson.manifest.id);
        if (at < 0) continue;
        for (const hit of findTerms(`${lesson.manifest.title}\n${lesson.manifest.summary}`, glossary.terms)) {
            const first = analysis.explanations.get(hit.term)!.find(p => p.doc === 'course');
            if (!first || units.indexOf(first.unit) > at) late.push(`${lesson.manifest.id}: 「${hit.term.term}」（説明は ${first ? first.unit : 'なし'}）`);
        }
    }
    assert.deepEqual(late, []);
});
