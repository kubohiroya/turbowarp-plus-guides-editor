// SPDX-License-Identifier: MPL-2.0
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {sha} from '../locale-diagrams.mjs';
import {renderer} from './inputs.mjs';

export const localeFrames = fileURLToPath(new URL('./locale-frames.js', import.meta.url));
/** 英語の図解を描くスクリプト全体の版。変わったら、英語の図解をすべて描き直す。 */
export const localeRenderer = async () => sha(renderer + sha(await readFile(localeFrames)));
