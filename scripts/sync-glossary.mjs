// SPDX-License-Identifier: MPL-2.0
// Use a reviewed checkout of turbowarp-plus-guides-git. Never fetch code during a build.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const spec = 'glossary.lock.json';
const source = process.argv[2];
const files = ['glossary.ts', 'sync-glossary.mjs'];
if (JSON.parse(readFileSync('story/course.json')).id !== 'intro') files.push('specialist-glossary.mjs','load-specialist.mjs');
if (source) {
    const read = file => readFileSync(join(source, file));
    assert.equal(JSON.parse(read('package.json')).name, 'turbowarp-plus-guides-git');
    const revision = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], {encoding:'utf8'}).trim();
    const hashes = {};
    for (const name of files) {
        const file = 'scripts/' + name;
        const bytes = execFileSync('git', ['-C', source, 'show', revision + ':' + file]);
        hashes[name] = createHash('sha256').update(bytes).digest('hex');
        writeFileSync(file, bytes);
    }
    writeFileSync(spec, JSON.stringify({source:'kubohiroya/turbowarp-plus-guides-git', revision, hashes}, null, 2) + '\n');
} else {
    const lock = JSON.parse(readFileSync(spec));
    assert.match(lock.revision, /^[0-9a-f]{40}$/);
    for (const name of files) assert.ok(lock.hashes[name], name);
    for (const [name, hash] of Object.entries(lock.hashes)) {
        assert.equal(createHash('sha256').update(readFileSync('scripts/' + name)).digest('hex'), hash, name + ' differs from ' + lock.revision);
    }
}
