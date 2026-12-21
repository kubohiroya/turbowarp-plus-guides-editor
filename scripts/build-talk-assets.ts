// SPDX-License-Identifier: MPL-2.0
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {zipSync, strToU8} from 'fflate';

export async function buildTalkAssets(root: string, course: any, lessons: any[]) {
    const output = path.join(root, 'docs/talk-lessons'), assets = path.join(output, 'assets');
    await mkdir(assets, {recursive: true});
    const hash = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('hex');
    const zip = (files: any) => zipSync(files, {mtime: new Date(1980, 0, 1)});
    for (const [actor, filename, name] of [['pura', 'pura-explain.png', 'プラ（講座）'], ['moko', 'moko-think.png', 'モコ（講座）']]) {
        const image = await readFile(path.join(root, 'story/assets', filename));
        const assetId = hash(image), width = image.readUInt32BE(16), height = image.readUInt32BE(20);
        const target = {isStage: false, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
            currentCostume: 0, costumes: [{assetId, name, md5ext: assetId + '.png', dataFormat: 'png',
                bitmapResolution: 2, rotationCenterX: width / 2, rotationCenterY: height / 2}], sounds: [], volume: 100,
            visible: false, x: 0, y: 0, size: 18000 / Math.max(width, height), direction: 90,
            draggable: false, rotationStyle: "don't rotate"};
        await copyFile(path.join(root, 'story/assets', filename), path.join(assets, filename));
        await writeFile(path.join(assets, actor + '.sprite3'), zip({'sprite.json': strToU8(JSON.stringify(target)), [assetId + '.png']: image}));
    }
    await copyFile(path.join(root, 'story/assets/moko-celebrate.png'), path.join(assets, 'moko-celebrate.png'));
    for (const {entry, document} of lessons) {
        for (const [id, asset] of Object.entries(document.assets) as [string, any][]) {
            if (asset.kind !== 'image') continue;
            if (!/^[A-Za-z0-9_-]+$/.test(id) || !/^figures\/[A-Za-z0-9_-]+\.svg$/.test(asset.file)) throw new Error('Invalid figure path');
            await copyFile(path.join(root, 'story', path.dirname(entry.source), asset.file), path.join(assets, id + '.svg'));
        }
    }
    if (course.id === 'intro') {
        await copyFile(path.join(root, 'story/assets/editor-screen-annotated.svg'), path.join(assets, 'editor-screen-annotated.svg'));
        for (const file of ['functions-practice.sprite3', 'keyword-search.sprite3']) {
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
