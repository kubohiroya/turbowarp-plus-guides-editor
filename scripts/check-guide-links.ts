import {existsSync, readdirSync, statSync} from 'node:fs';
import {extname, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parse, type DefaultTreeAdapterMap} from 'parse5';
import {features, read} from './audit/lib.ts';

function walk(dir: string): string[] {
    return readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
        const path = resolve(dir, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
    });
}
function extract(html: string) {
    const anchors = new Set<string>();
    const links: string[] = [];
    const errors: string[] = [];
    const visit = (node: DefaultTreeAdapterMap['node']) => {
        if ('attrs' in node) {
            for (const {name, value} of node.attrs) {
                if (name === 'id' || (node.tagName === 'a' && name === 'name')) {
                    if (anchors.has(value)) errors.push('Duplicate anchor #' + value);
                    anchors.add(value);
                }
                if (name === 'src' || name === 'href') links.push(value);
            }
        }
        if ('childNodes' in node) node.childNodes.forEach(visit);
    };
    visit(parse(html, {onParseError: error => {
        // A stray quote can truncate alt text while leaving a nonempty attribute.
        if (error.code.includes('attribute')) errors.push(`line ${error.startLine} ${error.code}`);
    }}));
    return {anchors, links, errors};
}
export function checkLinks(root: string) {
    const base = resolve(root, 'docs');
    const files = walk(resolve(root, features)).filter(p => p.endsWith('.html'));
    const cache = new Map<string, ReturnType<typeof extract>>();
    const page = (file: string) => {
        if (!cache.has(file)) cache.set(file, extract(read(file)));
        return cache.get(file)!;
    };
    const errors: string[] = [];
    let checked = 0;
    for (const file of files) {
        const html = page(file);
        const label = relative(root, file);
        errors.push(...html.errors.map(e => label + ' ' + e));
        for (const raw of html.links) {
            try {
                const url = new URL(raw, pathToFileURL(file));
                if (url.protocol !== 'file:' || url.hostname) continue;
                let target = fileURLToPath(url);
                if (target !== base && !target.startsWith(base + sep)) throw new Error('Outside docs');
                if (existsSync(target) && statSync(target).isDirectory()) target = resolve(target, 'index.html');
                if (!existsSync(target)) throw new Error('Missing file');
                if (url.hash && extname(target) === '.html' && !page(target).anchors.has(decodeURIComponent(url.hash.slice(1))))
                    throw new Error('Missing anchor');
                checked++;
            } catch (error) {
                errors.push(label + ' -> ' + raw + ' ' + (error as Error).message);
            }
        }
    }
    return {files:files.length, checked, errors};
}
if (import.meta.main) {
    const result = checkLinks(fileURLToPath(new URL('../', import.meta.url)));
    console.log(JSON.stringify(result, null, 2));
    if (result.errors.length) process.exitCode = 1;
}
