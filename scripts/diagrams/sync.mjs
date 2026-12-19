// SPDX-License-Identifier: MPL-2.0
// Copy the standalone player and the build helper to explicitly named sibling courses.
import {readFile, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const intro = fileURLToPath(new URL('../../', import.meta.url));
const shared = ['scripts/diagram-index.mjs', 'docs/talk-lessons/diagram-index.css',
    'docs/talk-lessons/diagram-index.js', 'story/diagrams.md'];
const supported = JSON.parse(await readFile(path.join(intro, 'story/specialist-courses.json'), 'utf8'));
for (const folder of process.argv.slice(2)) {
    const root = path.resolve(folder);
    const course = JSON.parse(await readFile(path.join(root, 'story/course.json'), 'utf8'));
    if (course.id === 'git' || !supported.some(entry => entry.id === course.id))
        throw Error('Unsupported course: ' + course.id);
    for (const file of shared) await copyFile(path.join(intro, file), path.join(root, file));
}
