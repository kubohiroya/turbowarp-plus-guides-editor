// SPDX-License-Identifier: MPL-2.0
import {inspectorSprite} from './inspector-practice.ts';
import {drawingSize} from './cast-art.ts';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {strFromU8, strToU8, unzipSync, zipSync} from 'fflate';
import {type Catalog, localizeSprite} from '@kubohiroya/turbowarp-plus-guides-template/src/i18n.mjs';

const hash = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('hex');

export async function buildTalkAssets(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons'), assets = path.join(output, 'assets');
    await mkdir(assets, {recursive: true});
    const zip = (files: any) => zipSync(files, {mtime: new Date(1980, 0, 1)});
    for (const [actor, name, initial] of [['Pura', 'プラ（講座）', 'Explain'], ['Moko', 'モコ（講座）', 'Think']]) {
        const files: Record<string, Uint8Array> = {};
        const costumes = [];
        for (const pose of new Set([initial, 'Idle', 'Explain', 'Think', 'Celebrate', 'Surprise'])) {
            const filename = actor.toLowerCase() + '-' + pose.toLowerCase() + '.svg';
            const image = await readFile(path.join(root, 'story/assets', filename));
            const [width, height] = drawingSize(image);
            const assetId = hash(image), md5ext = assetId + '.svg';
            files[md5ext] = image;
            costumes.push({assetId, name: actor + pose, md5ext, dataFormat: 'svg', bitmapResolution: 1,
                rotationCenterX: width / 2, rotationCenterY: height / 2});
            if (pose === initial || actor === 'Moko' && pose === 'Celebrate') await writeFile(path.join(assets, filename), image);
        }
        const first = costumes[0];
        const target = {isStage: false, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
            currentCostume: 0, costumes, sounds: [], volume: 100,
            visible: false, x: 0, y: 0, size: 4500 / Math.max(first.rotationCenterX, first.rotationCenterY), direction: 90,
            draggable: false, rotationStyle: "don't rotate"};
        files['sprite.json'] = strToU8(JSON.stringify(target));
        await writeFile(path.join(assets, actor.toLowerCase() + '.sprite3'), zip(files));
    }
    for (const {entry, document} of lessons) {
        for (const [id, asset] of Object.entries(document.assets) as [string, any][]) {
            if (asset.kind !== 'image') continue;
            if (!/^[A-Za-z0-9_-]+$/.test(id) || !/^figures\/(?:results\/)?[A-Za-z0-9_-]+\.svg$/.test(asset.file)) throw new Error('Invalid figure path');
            await copyFile(path.join(root, 'story', path.dirname(entry.source), asset.file), path.join(assets, id + '.svg'));
        }
    }
    if (course.id === 'intro') {
        await writeFile(path.join(assets, 'inspector-practice.sprite3'), inspectorSprite());
        await copyFile(path.join(root, 'story/assets/editor-screen-annotated.svg'), path.join(assets, 'editor-screen-annotated.svg'));
        for (const file of ['functions-practice.sprite3', 'layout-practice.sprite3', 'keyword-search.sprite3']) {
            await copyFile(path.join(root, 'exercises/talk', file), path.join(assets, file));
        }
        return;
    }
    const {createPractice} = await import(pathToFileURL(path.join(root, 'exercises/talk/practice.ts')).href);
    const art = strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="m50 4 13 30 33 3-25 22 8 33-29-17-29 17 8-33L4 37l33-3z" fill="#ffd45b" stroke="#9a6429" stroke-width="3"/></svg>');
    const artId = hash(art), checks = [];
    for (const {entry, manifest} of lessons) {
        const practice = createPractice(entry.unit, manifest.title.slice(manifest.title.indexOf('：') + 1));
        practice.target.costumes = [{name: '星', assetId: artId, md5ext: artId + '.svg', dataFormat: 'svg', bitmapResolution: 1,
            rotationCenterX: 50, rotationCenterY: 50}, ...(practice.extraCostumes ?? [])];
        await writeFile(path.join(output, manifest.sprite), zip({'sprite.json': strToU8(JSON.stringify(practice.target)),
            [artId + '.svg']: art, ...(practice.files ?? {})}));
        checks.push({id: manifest.id, fixture: manifest.sprite, ...practice.check});
    }
    await writeFile(path.join(output, 'practice-checks.json'), JSON.stringify(checks, null, 2) + '\n');
}

/** The same sprites with translated names, and the figures of the translated units. The Japanese ones have to be built first. */
export async function translateTalkAssets(root: string, locale: string, lessons: any[], storyRoot: string, catalog: Catalog) {
    const from = path.join(root, 'docs/talk-lessons'), to = path.join(root, 'docs', locale, 'talk-lessons');
    await mkdir(path.join(to, 'assets'), {recursive: true});
    for (const file of new Set(['assets/pura.sprite3', 'assets/moko.sprite3', ...lessons.map(({manifest}) => manifest.sprite)])) {
        const archive = unzipSync(await readFile(path.join(from, file)));
        const sprite = localizeSprite(JSON.parse(strFromU8(archive['sprite.json'])), catalog);
        // 文字を描いたコスチュームは、文字を訳して別の素材にする。
        for (const costume of sprite.costumes.filter((c: any) => c.dataFormat === 'svg')) {
            const drawing = strFromU8(archive[costume.md5ext]);
            const translated = drawing.replace(/(<text\b[^>]*>)([^<]*)(<\/text>)/g, (_, open, text, close) => open + catalog.text(text) + close);
            if (translated === drawing) continue;
            delete archive[costume.md5ext];
            const data = strToU8(translated);
            costume.assetId = hash(data); costume.md5ext = costume.assetId + '.svg'; archive[costume.md5ext] = data;
        }
        archive['sprite.json'] = strToU8(JSON.stringify(sprite));
        await writeFile(path.join(to, file), zipSync(archive, {mtime: new Date(1980, 0, 1)}));
    }
    for (const file of ['pura-explain.svg', 'moko-think.svg', 'moko-celebrate.svg']) await copyFile(path.join(from, 'assets', file), path.join(to, 'assets', file));
    for (const {entry, document} of lessons) for (const [id, asset] of Object.entries(document.assets) as [string, any][])
        if (asset.kind === 'image') await copyFile(path.join(storyRoot, path.dirname(entry.source), asset.file), path.join(to, 'assets', id + '.svg'));
}
