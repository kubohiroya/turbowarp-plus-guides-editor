// SPDX-License-Identifier: MPL-2.0
import {parse, type DefaultTreeAdapterMap} from 'parse5';

// A subsection can start inside a section that also has its own lesson.
// Keep offsets into the original HTML so inserting links preserves the authored markup.
export function guideOutline(html: string) {
    const entries: {id: string, start: number, end: number}[] = [];
    const anchors: string[] = [];
    const toc: string[] = [];
    const visit = (node: DefaultTreeAdapterMap['node'], end: number, inToc: boolean) => {
        if ('attrs' in node) {
            const attr = (name: string) => node.attrs.find(a => a.name === name)?.value;
            const loc = node.sourceCodeLocation;
            if (node.tagName === 'nav' && attr('class')?.split(/\s+/).includes('page-toc')) inToc = true;
            const href = attr('href');
            if (inToc && node.tagName === 'a' && href?.startsWith('#')) toc.push(decodeURIComponent(href.slice(1)));
            if (loc && ['main', 'section'].includes(node.tagName)) end = loc.endTag?.startOffset ?? loc.endOffset;
            const id = attr('id');
            if (id !== undefined) anchors.push(id);
            if (loc && id && ['section', 'h2', 'h3', 'h4'].includes(node.tagName)) {
                const previous = entries.at(-1);
                if (previous) previous.end = Math.min(previous.end, loc.startOffset);
                entries.push({id, start: loc.startOffset, end});
            }
        }
        if ('childNodes' in node) for (const child of node.childNodes) visit(child, end, inToc);
    };
    visit(parse(html, {sourceCodeLocationInfo:true}), html.length, false);
    return {anchors, entries, toc};
}
