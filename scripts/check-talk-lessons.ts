// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {unzipSync} from 'fflate';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'docs/talk-lessons');
const read = async (file: string) => JSON.parse(await readFile(file, 'utf8'));
const index = await read(path.join(output, 'index.json'));
assert.equal(index.lessons.length, 56);
const courses = await read(path.join(root, 'story/specialist-courses.json'));
const units = courses.reduce((total: number, item: {units: number, blockUnits?: number}) => total + item.units + (item.blockUnits ?? 0), 0);
const label = `専門${courses.reduce((sum: number,item: any)=>sum+(item.routes?.length??1),0)}講座・${units}単元`;
const catalog = await readFile(path.join(output, 'specialists.html'), 'utf8');
assert.equal(new Set(courses.map((item: {id: string}) => item.id)).size, courses.length);
assert.equal(courses.find((item: {id: string}) => item.id === 'vibe-coding')?.units, 15);
assert.equal(catalog.match(/data-course="/g)?.length, courses.reduce((sum:number,item:any)=>sum+(item.routes?.length??1),0));
assert.ok(catalog.includes('href="https://kubohiroya.github.io/turbowarp-plus-guides-kamishibai-authoring/blocks/">第7〜25単元　ブロック台本編</a>'));
for (const {id, routes, units} of courses) {
    if (routes) {
        assert.equal(routes.reduce((sum:number,r:any)=>sum+r.units,0),units);
        for (const route of routes) assert.ok(catalog.includes(`href="https://kubohiroya.github.io/turbowarp-plus-guides-${id}/talk-lessons/${route.file}"`), id + route.file);
    } else assert.ok(catalog.includes(`href="https://kubohiroya.github.io/turbowarp-plus-guides-${id}/talk-lessons/"`), id);
}
for (const file of ['../index.html', 'index.html', 'specialists.html']) {
    const page = await readFile(path.join(output, file), 'utf8');
    assert.ok(page.includes(label), file);
    const nav = page.match(/data-guide-up[^>]*>(.*?)<\/div>/s)?.[1];
    assert.ok(nav, file);
    // The breadcrumb runs from the whole project down to this page's parent.
    const order = ['href="https://kubohiroya.github.io/turbowarp-plus-packages/">TurboWarp Plus プロジェクト</a>',
        'href="https://kubohiroya.github.io/turbowarp-plus-packages/courses.html">全講座一覧</a>',
        ...(file === 'index.html' ? ['href="../index.html">入門講座トップ</a>'] : [])];
    const at = order.map(link => nav.indexOf(link));
    assert.ok(at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1])), file);
}
const referenceFiles = new Map<string, string>();
const sprites = new Set<string>();
const costumes = new Map<string, Set<string>>();
let references = 0, steps = 0;
for (const item of index.lessons) {
    const lesson = await read(path.join(output, item.file));
    assert.equal(item.id, lesson.id); assert.equal(item.title, lesson.title); assert.equal(item.summary, lesson.summary);
    assert.deepEqual(lesson.sections.map((section: any) => section.id), ['motivation', 'feature', 'practice', 'more']);
    assert.deepEqual(lesson.sections[0].steps.slice(0, 3).map((step: any) => step.actor), ['moko', 'pura', 'moko']);
    assert.ok(lesson.sections[1].steps.some((step: any) => step.actor === 'moko' && /[？?]|教えて/.test(step.text)));
    const seen = new Set(); sprites.add(lesson.sprite);
    for (const actor of Object.values(lesson.actors) as any[]) {
        sprites.add(actor.sprite); await readFile(path.join(output, actor.icon));
    }
    for (const section of lesson.sections) {
        assert.ok(section.steps.length, item.file);
        for (const step of section.steps) {
            assert.ok(!seen.has(step.id), item.file + ':' + step.id); seen.add(step.id); steps++;
            assert.ok(step.text && lesson.actors[step.actor]);
            for (const actor of ['pura', 'moko']) {
                assert.ok(step.placement[actor]?.target);
                const sprite = lesson.actors[actor].sprite;
                if (!costumes.has(sprite)) costumes.set(sprite, new Set());
                costumes.get(sprite)!.add(step.costumes[actor]);
            }
            assert.deepEqual(step.placement.pura, step.placement.moko, item.file + ': companions must share an anchor');
            if (step.figure) {
                assert.ok(step.figure.alt && /^assets\/[A-Za-z0-9_-]+\.svg$/.test(step.figure.src));
                const image = await readFile(path.join(output, step.figure.src), 'utf8');
                assert.match(image, /<svg\b/);
            }
            if (step.textRuns) {
                assert.equal(step.textRuns.map((run: any) => typeof run === 'string' ? run : run.span?.text ?? run.ruby.base).join(''), step.text);
            }
            if (step.stamp) {assert.ok(step.stamp.alt); await readFile(path.join(output, step.stamp.src));}
            for (const link of step.links || []) {
                references++;
                if (link.url.startsWith('https://')) continue;
                const [name, id] = link.url.split('#');
                const file = path.resolve(output, name, name.endsWith('/') ? 'index.html' : '');
                if (!referenceFiles.has(file)) referenceFiles.set(file, await readFile(file, 'utf8'));
                assert.ok(!id || referenceFiles.get(file)!.includes('id="' + id + '"'), `${item.file}: ${link.url}`);
            }
        }
    }
}
for (const sprite of sprites) {
    const files = unzipSync(await readFile(path.join(output, sprite)));
    const target = JSON.parse(new TextDecoder().decode(files['sprite.json']));
    assert.equal(target.isStage, false); assert.ok(target.name);
    for (const name of costumes.get(sprite) ?? []) {
        assert.ok(target.costumes.some((costume: any) => costume.name === name), sprite + ': ' + name);
    }
    for (const asset of [...target.costumes, ...target.sounds]) assert.ok(files[asset.md5ext]?.length, sprite);
}
const manifest = await read(path.join(output, 'build-manifest.json'));
for (const [base, records] of [[root, manifest.sources], [output, manifest.files]] as const) {
    for (const [file, hash] of Object.entries(records)) {
        assert.equal(createHash('sha256').update(await readFile(path.join(base, file))).digest('hex'), hash, file);
    }
}
console.log(JSON.stringify({lessons: index.lessons.length, sections: index.lessons.length * 4, steps, references, sprites: sprites.size,
    scope: '教材データ・画像・sprite3・内部参照・生成物の照合。全章の実操作を検証した記録ではない。'}, null, 2));
