// SPDX-License-Identifier: MPL-2.0
// The App version shown to readers follows app-release.json, so it cannot lag behind an upgrade.
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {projectRoot, readAppRelease} from './app-dependency.ts';

/** Hand-written pages that name the App release the SB3 is built from. */
export const appVersionLabelFiles = ['NOTICE.md', 'docs/index.html'];

const version = String.raw`\d+\.\d+\.\d+(?:-rc\.\d+)?`;
const labels = [
  new RegExp(String.raw`(Kamishibai App )${version}`, 'gu'),
  new RegExp(String.raw`(turbowarp-kamishibai-app/releases/tag/v)${version}`, 'gu'),
];

export function withAppVersion(text: string, appVersion: string): string {
  return labels.reduce((out, label) => out.replace(label, `$1${appVersion}`), text);
}

async function readLabelFile(root: string, file: string) {
  try {
    return await readFile(path.join(root, file), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

/** Rewrite the version labels; returns the files that changed. */
export async function syncAppVersionLabels(root = projectRoot): Promise<string[]> {
  const {version: appVersion} = await readAppRelease(root);
  const changed: string[] = [];
  for (const file of appVersionLabelFiles) {
    const text = await readLabelFile(root, file);
    if (text === undefined) continue;
    const next = withAppVersion(text, appVersion);
    if (next === text) continue;
    await writeFile(path.join(root, file), next);
    changed.push(file);
  }
  return changed;
}

/** Labels that name another App version than app-release.json. */
export async function staleAppVersionLabels(root = projectRoot): Promise<string[]> {
  const {version: appVersion} = await readAppRelease(root);
  const stale: string[] = [];
  for (const file of appVersionLabelFiles) {
    const text = await readLabelFile(root, file);
    if (text !== undefined && withAppVersion(text, appVersion) !== text) stale.push(file);
  }
  return stale;
}
