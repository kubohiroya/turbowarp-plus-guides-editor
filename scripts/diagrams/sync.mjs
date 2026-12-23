// SPDX-License-Identifier: MPL-2.0
// Copy the standalone player and its documentation to explicitly named sibling courses.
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
    // Each course owns its imports of the template's diagram helpers.
    if (!generated) await copyFile(path.join(intro, 'story/diagrams.md'), path.join(root, 'story/diagrams.md'));
    for (const file of player) {
        const target = generated ? path.join('scripts', path.basename(file)) : file;
        await copyFile(path.join(intro, file), path.join(root, target));
    }
}
