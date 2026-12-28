// SPDX-License-Identifier: MPL-2.0
// Shared source: turbowarp-plus-guides-kamishibai-authoring/scripts/render-block-figures.mjs
// Draw block scripts for conversation figures as static SVG, from the real Plus Editor.
//
//   npm run figures:blocks [-- unit ...] [-- --pages] [-- --locale=en]
//
// The definitions are story/blocks/block-figures.yml or story/lessons/block-figures.yml
// (or BLOCK_FIGURE_SPEC). Playwright comes from this course's dependencies; a course without
// it can run `npm i --no-save playwright` first.
//
// The editor renders blocks as SVG. This copies the chosen scripts or blocks with their
// computed colours and fonts, turns block icons into nested SVG, and drops everything the
// Kamishibai figure viewer refuses (styles, scripts, external or raster images, url() refs).
// The definitions live in story/blocks/block-figures.yml (figures: conversation, pages: the
// whole exercise script for each unit page); the outputs are committed.
// Set BLOCK_FIGURE_CHROMIUM to use a Chromium other than Playwright's own.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import YAML from 'yaml';
import {translatedUnits} from './locale-lessons.mjs';
import {localeArgument, wording} from './locale.mjs';

const {chromium} = await import('playwright').catch(() => {
    // A course without Playwright can still use one found through NODE_PATH.
    try { return createRequire(import.meta.url)('playwright'); }
    catch { throw new Error('Playwright is needed: run `npm i --no-save playwright` in this course first.'); }
});
const root = fileURLToPath(new URL('../', import.meta.url));
const specFile = process.env.BLOCK_FIGURE_SPEC ||
    ['story/blocks/block-figures.yml', 'story/lessons/block-figures.yml'].find(file => existsSync(path.join(root, file)));
const spec = YAML.parse(await readFile(path.join(root, specFile), 'utf8'));
// --locale=en draws the same figures from the translated practice projects (docs/en/work).
const locale = localeArgument(process.argv);
const outputRoot = path.join(root, locale ? `story/locales/${locale}` : path.dirname(specFile), spec.output);
if (locale) {
    const t = await wording(root, locale, ['sprites', 'figures']), units = new Set((await translatedUnits(root, locale)).map(lesson => lesson.id));
    for (const id of Object.keys(spec.figures)) if (!units.has(id)) delete spec.figures[id];
    // Targets and selector labels are names in the project; captions and alt texts belong to the lines.
    for (const f of Object.values(spec.figures ?? {}).flat()) {
        f.project = f.project.replace(/^docs\//, `docs/${locale}/`);
        if (f.target) f.target = t(f.target);
        f.parts = t.all(f.parts);
        if (f.highlight) f.highlight = t.all(f.highlight);
    }
}
const editor = spec.editor || 'https://kubohiroya.github.io/turbowarp-plus-editor/editor.html';
const pagesOnly = process.argv.includes('--pages');
const only = new Set(process.argv.slice(2).filter(a => !a.startsWith('--')));

/** Extensions come from jsDelivr. Where it is unreachable, read the same npm package. */
const packages = path.join(tmpdir(), 'block-figure-npm');
async function npmFile(name, file) {
    const dir = path.join(packages, name.replace(/[/@]/g, '_'));
    try { return await readFile(path.join(dir, 'package', file)); } catch {}
    await mkdir(dir, {recursive: true});
    const tgz = execFileSync('npm', ['pack', '-q', name, '--pack-destination', dir], {encoding: 'utf8'}).trim().split('\n').pop();
    execFileSync('tar', ['xzf', path.join(dir, tgz), '-C', dir]);
    return readFile(path.join(dir, 'package', file));
}

const browser = await chromium.launch(process.env.BLOCK_FIGURE_CHROMIUM ? {executablePath: process.env.BLOCK_FIGURE_CHROMIUM} : {});
let written = 0;
try {
    const units = new Set([...Object.keys(spec.figures ?? {}), ...Object.keys(spec.pages ?? {})]);
    for (const unit of units) {
        if (only.size && !only.has(unit)) continue;
        const whole = spec.pages?.[unit];
        const figures = [...pagesOnly ? [] : spec.figures?.[unit] ?? [], ...whole ? [{...whole, file: `page-${unit}.svg`}] : []];
        const byProject = new Map();
        for (const figure of figures) byProject.set(figure.project, [...byProject.get(figure.project) ?? [], figure]);
        for (const [project, list] of byProject) {
            const page = await browser.newPage({viewport: {width: 1600, height: 1000}});
            await page.route('https://block-figure.invalid/**', async route => route.fulfill({
                body: await readFile(path.join(root, project)), headers: {'access-control-allow-origin': '*'}}));
            await page.route('https://cdn.jsdelivr.net/npm/**', async route => {
                try { return await route.fulfill({response: await route.fetch()}); } catch {}
                const m = new URL(route.request().url()).pathname.match(/^\/npm\/((?:@[^/]+\/)?[^/@]+@[^/]+)\/(.+)$/);
                await route.fulfill({body: await npmFile(m[1], m[2]),
                    headers: {'access-control-allow-origin': '*', 'content-type': 'text/javascript'}});
            });
            const url = new URL(editor);
            url.searchParams.set('locale', locale ?? 'ja'); url.searchParams.set('project_url', 'https://block-figure.invalid/project.sb3');
            await page.goto(url.href, {waitUntil: 'domcontentloaded'});
            await page.waitForFunction(() => window.vm?.editingTarget && document.querySelector(
                '.injectionDiv > svg.blocklySvg .blocklyBlockCanvas > .blocklyDraggable'), null, {timeout: 180000});
            await page.waitForTimeout(2000);
            for (const figure of list) {
                await page.evaluate(name => {
                    const target = vm.runtime.targets.find(t => t.isOriginal && (name === 'Stage' ? t.isStage : t.getName() === name));
                    if (!target) throw new Error('Missing target: ' + name);
                    if (vm.editingTarget !== target) vm.setEditingTarget(target.id);
                }, figure.target ?? 'Stage');
                await page.waitForTimeout(1200);
                const result = await page.evaluate(render, figure);
                const file = path.join(outputRoot, figure.file);
                await mkdir(path.dirname(file), {recursive: true});
                await writeFile(file, result.svg + '\n');
                written++;
                console.log(`${unit}: ${figure.file} ${result.width}x${result.height} ${result.svg.length} bytes`);
            }
            await page.close();
        }
    }
} finally {
    await browser.close();
}
console.log(`${written} block figures`);

/** Runs in the editor page. */
async function render(figure) {
    const NS = 'http://www.w3.org/2000/svg';
    const blocks = vm.editingTarget.blocks._blocks;
    const canvas = document.querySelector('.injectionDiv > svg.blocklySvg .blocklyBlockCanvas');
    const short = opcode => opcode.replace(/^.*__/, '');
    const values = block => {
        const out = Object.values(block.fields ?? {}).map(f => String(f.value));
        for (const input of Object.values(block.inputs ?? {})) {
            const shadow = blocks[input.shadow];
            if (shadow) out.push(...Object.values(shadow.fields ?? {}).map(f => String(f.value)));
        }
        return out;
    };
    const tops = Object.values(blocks).filter(b => b.topLevel && !b.shadow)
        .sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0));
    const ordered = [];
    // Stack blocks, the blocks inside C-shaped ones and the round or pointed blocks placed in
    // inputs, in reading order, each with its kamishibai scene and the hat of its script.
    const walk = (id, scene, hat = blocks[id]) => {
        for (; id; id = blocks[id].next) {
            const block = blocks[id];
            const own = short(block.opcode) === 'scene' ? values(block)[0] : scene;
            ordered.push({block, scene: own, hat});
            for (const input of Object.values(block.inputs ?? {}))
                if (input.block && input.block !== input.shadow) walk(input.block, own, hat);
        }
    };
    for (const top of tops) walk(top.id);
    // An opcode can be named in full (event_whenkeypressed), without its category (whenkeypressed)
    // or, for extension blocks, by the name after "__".
    const matches = (block, selector) => (!selector.opcode || [block.opcode, short(block.opcode), block.opcode.replace(/^[^_]+_/, '')].includes(selector.opcode)) &&
        (selector.label === undefined || values(block).includes(selector.label)) &&
        (selector.has === undefined || values(block).some(v => v.includes(selector.has)));
    function find(selector, what) {
        const found = ordered.filter(({block, scene, hat}) => matches(block, selector) &&
            (selector.scene === undefined || scene === selector.scene) &&
            (selector.hat === undefined || matches(hat, selector.hat)))[selector.nth ?? 0];
        if (!found) throw new Error(`No ${what}: ${JSON.stringify(selector)}`);
        return found.block;
    }
    // Some icons (dropdown arrows) are SVG files on the editor's site: read them once.
    const fetched = new Map();
    for (const image of canvas.querySelectorAll('image')) {
        const href = image.getAttribute('href') ?? image.getAttribute('xlink:href') ?? '';
        if (href.startsWith('data:') || fetched.has(href) || !/\.svg(\?|$)/.test(href)) continue;
        const response = await fetch(new URL(href, location.href));
        if (response.ok) fetched.set(href, await response.text());
    }
    const group = id => canvas.querySelector(`g[data-id="${CSS.escape(id)}"]`);
    const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin',
        'font-family', 'font-size', 'font-weight', 'font-style', 'opacity', 'dominant-baseline', 'text-anchor', 'visibility'];
    const warnings = [];
    function copy(source, skip, parentStyle) {
        if (source.nodeType === 3) return document.createTextNode(source.textContent.replace(/\u00a0/g, ' '));
        if (source.nodeType !== 1) return null;
        const tag = source.localName;
        if (source.getAttribute?.('data-id') && skip.has(source.getAttribute('data-id'))) return null;
        if (['script', 'style', 'foreignObject', 'title', 'desc'].includes(tag)) return null;
        const style = source.ownerDocument === document ? getComputedStyle(source) : null;
        if (style?.display === 'none') return null;
        if (tag === 'image') {
            const href = source.getAttribute('href') ?? source.getAttribute('xlink:href') ?? '';
            const m = fetched.has(href) ? [href, ';text', fetched.get(href)] : href.match(/^data:image\/svg\+xml(;base64)?,(.*)$/s);
            if (!m) { warnings.push('Dropped a non-SVG image: ' + href.slice(0, 80) + ' in ' + source.closest('[data-id]')?.getAttribute('data-id')); return null; }
            const inner = new DOMParser().parseFromString(m[1] === ';text' ? m[2] : m[1] ? atob(m[2]) : decodeURIComponent(m[2]), 'image/svg+xml').documentElement;
            if (inner.localName !== 'svg') return null;
            const nested = copy(inner, skip, {});
            for (const name of ['x', 'y', 'width', 'height']) if (source.getAttribute(name)) nested.setAttribute(name, source.getAttribute(name));
            if (!inner.getAttribute('viewBox') && inner.getAttribute('width'))
                nested.setAttribute('viewBox', `0 0 ${parseFloat(inner.getAttribute('width'))} ${parseFloat(inner.getAttribute('height'))}`);
            if (!source.getAttribute('transform')) return nested;
            const wrap = document.createElementNS(NS, 'g');
            wrap.setAttribute('transform', source.getAttribute('transform'));
            wrap.append(nested);
            return wrap;
        }
        const element = document.createElementNS(NS, tag);
        for (const attribute of source.attributes) {
            const name = attribute.localName.toLowerCase(), value = attribute.value;
            if (['class', 'style', 'id', 'filter', 'src', 'mask', 'clip-path'].includes(name) || name.startsWith('on') || name.startsWith('data-') ||
                name.startsWith('aria-') || (name === 'href' && !value.startsWith('#')) || /url\(|@import/i.test(value)) continue;
            element.setAttribute(name === 'href' ? 'href' : attribute.name, value);
        }
        const own = {};
        if (style) for (const name of PROPS) {
            const value = style.getPropertyValue(name);
            own[name] = value;
            if (!value || /url\(/.test(value) || parentStyle[name] === value) continue;
            if (name === 'visibility' && value === 'visible' && !parentStyle[name]) continue;
            element.setAttribute(name, value);
        }
        for (const child of source.childNodes) {
            const copied = copy(child, skip, style ? own : parentStyle);
            if (copied) element.append(copied);
        }
        return element;
    }
    const layer = document.createElementNS(NS, 'g');
    const marks = [];
    let offset = 0, width = 0;
    const gap = 24;
    for (const part of figure.parts) {
        const block = part.script ? find(part.script.opcode ? part.script : {opcode: 'kamishibai', label: '', ...part.script}, 'script') : find(part.block, 'block');
        const skip = new Set(part.block && block.next ? [block.next] : []);
        const source = group(block.id);
        // The editor hides scripts that are scrolled out of view.
        for (const node of [source, ...source.querySelectorAll('g')]) if (node.style.display === 'none') node.style.display = '';
        const box = source.getBBox();
        if (skip.size) {
            const next = group(block.next).getBBox(), m = group(block.next).transform.baseVal.consolidate()?.matrix;
            box.height = Math.min(box.height, (m?.f ?? next.y) - box.y + 8);
        }
        const copied = copy(source, skip, {});
        if (!copied) throw new Error(`Cannot copy ${JSON.stringify(part)}: ${source.outerHTML.slice(0, 200)} display=${getComputedStyle(source).display}`);
        copied.setAttribute('transform', `translate(${-box.x},${offset - box.y})`);
        layer.append(copied);
        for (const selector of figure.highlight ?? []) {
            const hit = find(selector, 'highlight');
            let node = group(hit.id), inside = false;
            for (let p = node; p; p = p.parentNode) if (p === source) inside = true;
            if (!inside || [...skip].some(id => group(id)?.contains(node))) continue;
            const path = [...node.children].find(c => c.localName === 'path');
            const shape = path.getBBox();
            const matrix = source.getCTM().inverse().multiply(path.getCTM());
            const a = new DOMPoint(shape.x, shape.y).matrixTransform(matrix), b = new DOMPoint(shape.x + shape.width, shape.y + shape.height).matrixTransform(matrix);
            const isC = Object.keys(hit.inputs ?? {}).some(n => n.startsWith('SUBSTACK'));
            const h = isC ? Math.min(b.y - a.y, 48) : b.y - a.y;
            marks.push({x: a.x - box.x - 4, y: offset + a.y - box.y - 4, width: b.x - a.x + 8, height: h + 8,
                text: node.textContent.replace(/\s+/g, ' ').trim()});
        }
        offset += box.height + gap;
        width = Math.max(width, box.width);
    }
    if (marks.length !== (figure.highlight ?? []).length) throw new Error(`Only ${marks.length} of ${figure.highlight.length} highlights are inside the figure`);
    const pad = 10, w = Math.ceil(width + pad * 2), h = Math.ceil(offset - gap + pad * 2);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('xmlns', NS); svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('role', 'img');
    const background = document.createElementNS(NS, 'rect');
    background.setAttribute('width', w); background.setAttribute('height', h); background.setAttribute('fill', '#f9f9f9');
    layer.setAttribute('transform', `translate(${pad},${pad})`);
    svg.append(background, layer);
    for (const mark of marks) {
        const rect = document.createElementNS(NS, 'rect');
        for (const [k, v] of Object.entries({x: mark.x + pad, y: mark.y + pad, width: mark.width, height: mark.height, rx: 8,
            fill: 'none', stroke: '#e5243b', 'stroke-width': 4})) rect.setAttribute(k, typeof v === 'number' ? Math.round(v * 10) / 10 : v);
        svg.append(rect);
    }
    if (warnings.length) throw new Error(warnings.join('; '));
    return {svg: new XMLSerializer().serializeToString(svg), width: w, height: h, marks: marks.map(m => m.text)};
}
