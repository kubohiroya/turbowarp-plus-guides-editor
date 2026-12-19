// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import omggif from 'omggif';
import {parseDiagrams} from '../diagram-index.mjs';
import {renderer, sha, targets} from './inputs.mjs';

const unique = new Set();

for (const target of targets) {
    const read = file => readFile(path.resolve(target, file));
    const source = await read('story/diagrams.tsv');
    const record = JSON.parse(await read('story/diagram-frames.json'));
    assert.equal(record.renderer, renderer, target);
    assert.equal(record.inputs, sha(source), target);
    const specs = [...parseDiagrams(source.toString()).values()].flat();
    assert.equal(Object.keys(record.files).length, specs.length);
    for (const spec of specs) {
        const {src} = spec;
        const data = await read('docs/talk-lessons/' + src);
        const {sha256, input, frames} = record.files[src];
        assert.equal(sha256, sha(data), src);
        assert.equal(input, sha(JSON.stringify(spec)), src);
        assert.ok(!unique.has(sha256), 'Repeated GIF: ' + src);
        unique.add(sha256);
        const gif = new omggif.GifReader(data);
        assert.deepEqual([gif.width, gif.height, gif.numFrames(), gif.loopCount()], [680,364,13,0], src);
        const scene = Buffer.alloc(gif.width * gif.height * 4);
        const plots = new Set(), captions = new Set();
        const split = gif.width * 272 * 4;
        let duration = 0;
        for (let i = 0; i < gif.numFrames(); i++) {
            gif.decodeAndBlitFrameRGBA(i, scene);
            duration += gif.frameInfo(i).delay;
            if (i % 6) continue;
            const [start, end] = frames[i / 6];
            const still = new omggif.GifReader(Buffer.concat([
                data.subarray(0, frames[0][0]), data.subarray(start, end), Buffer.from([59])
            ]));
            const pixels = Buffer.alloc(scene.length);
            still.decodeAndBlitFrameRGBA(0, pixels);
            assert.ok(pixels.equals(scene), src);
            plots.add(sha(scene.subarray(0, split)));
            captions.add(sha(scene.subarray(split)));
        }
        assert.deepEqual([plots.size, captions.size, duration], [3,3,720], src);
    }
    console.log(path.basename(target), specs.length, 'GIFs verified');
}
