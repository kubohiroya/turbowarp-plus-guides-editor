// SPDX-License-Identifier: MPL-2.0
// Copy the standalone player and the build helper to explicitly named sibling courses.
import {readFile, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const intro = fileURLToPath(new URL('../../', import.meta.url));
const player = ['docs/talk-lessons/diagram-index.css', 'docs/talk-lessons/diagram-index.js'];
const supported = JSON.parse(await readFile(path.join(intro, 'story/specialist-courses.json'), 'utf8'));
for (const folder of process.argv.slice(2)) {
    const root = path.resolve(folder);
    const course = JSON.parse(await readFile(path.join(root, 'story/course.json'), 'utf8'));
    if (course.id === 'git' || !supported.some(entry => entry.id === course.id))
        throw Error('Unsupported course: ' + course.id);
    // Vibe Coding builds docs/ from scratch and authors its figures in exercises/units.
    const generated = course.id === 'vibe-coding';
    const shared = generated ? ['scripts/diagram-index-view.mjs'] :
        ['scripts/diagram-index-view.mjs', 'scripts/diagram-index.mjs', 'story/diagrams.md'];
    for (const file of shared) await copyFile(path.join(intro, file), path.join(root, file));
    for (const file of player) {
        const target = generated ? path.join('scripts', path.basename(file)) : file;
        await copyFile(path.join(intro, file), path.join(root, target));
    }
}
