// SPDX-License-Identifier: MPL-2.0
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const intro = fileURLToPath(new URL('../../', import.meta.url));
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const scripts = [createRequire(import.meta.url).resolve('omggif'),
    ...['illustrations.js', 'frames.js'].map(file => path.join(intro, 'scripts/diagrams', file))];
export const renderer = sha(Buffer.concat(await Promise.all(scripts.map(file => readFile(file)))));
export const targets = process.argv.length > 2 ? process.argv.slice(2) : [intro];
