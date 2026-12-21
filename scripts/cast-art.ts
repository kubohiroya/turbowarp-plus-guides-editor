// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';

/** Size of a character drawing. The SVG must carry its own shapes, because costumes cannot load anything else. */
export function drawingSize(svg: Uint8Array): [number, number] {
    const source = Buffer.from(svg).toString('utf8');
    assert.doesNotMatch(source, /<image|<script|<style|href=|url\(/, 'Draw the character with paths only');
    const size = source.match(/^<svg [^>]*?width="(\d+)" height="(\d+)"/);
    assert.ok(size, 'The character drawing needs a width and a height');
    // The App centres a costume by its viewBox, and the talk builder by its size.
    assert.ok(source.includes(`viewBox="0 0 ${size[1]} ${size[2]}"`), 'The viewBox must match the size');
    return [Number(size[1]), Number(size[2])];
}
