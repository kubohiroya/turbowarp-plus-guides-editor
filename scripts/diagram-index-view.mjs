// SPDX-License-Identifier: MPL-2.0
// Shared markup for courses with different diagram sources. See scripts/diagrams/sync.mjs.
const esc = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
export function diagramIndex(index, byId, prefix = '') {
    const topics = [...new Set(index.map(item => item.topic).filter(Boolean))];
    const data = index.map(item => byId.get(item.id).map(diagram => ({
        ...diagram, src: prefix + diagram.src
    })));
    const categories = data[0].map(diagram => diagram.category);
    const tabs = categories.map((name,i) => `<button type="button" data-category="${i}" aria-pressed="${!i}">${esc(name)}</button>`);
    const filter = topics.length ? `<div class="di-filter">
        <label>分野 <select><option value="">すべての分野</option>${topics.map(topic => `<option>${esc(topic)}</option>`).join('')}</select></label>
        <input type="search" aria-label="単元を検索" placeholder="単元名やキーワードで検索">
        <span role="status"></span></div>` : '';
    const list = index.map((item, i) => {
        const n = String(i + 1).padStart(2,'0');
        const chapter = (prefix ? prefix + 'index.html' : '') + '#chapter-' + n;
        if (!item.launchHref) throw Error('Missing lesson destination: ' + item.id);
        const first = data[i][0];
        return `<li class="di-card" data-topic="${esc(item.topic || '')}">
            <div class="di-sub"><span>${n}</span>${esc(item.topic || item.title.split('：')[0])}</div>
            <h3>${esc(first.title)}</h3>
            <div class="di-view" hidden></div>
            <p class="di-desc">${esc(first.description)}</p>
            <ol hidden></ol>
            <div class="di-links">
                <a class="di-unit" href="${item.launchHref}" data-di-project="${esc(prefix + item.project)}" target="_blank" rel="noopener" aria-label="単元${n}　${esc(first.title)}を開く">単元${n}<span class="di-name" hidden>　${esc(first.title)}</span>を開く <span aria-hidden="true">↗</span></a>
                <a class="di-details" href="${esc(chapter)}" aria-label="単元${n}の説明を読む">説明を読む</a>
            </div>
        </li>`;
    });
    return `<link rel="stylesheet" href="${prefix}diagram-index.css">
    <section id="diagram-index" aria-labelledby="di-title">
        <h2 id="di-title">動く図解目次</h2>
        <div class="di-tools" hidden>
            <div role="group" aria-label="図解の切り口" class="di-tabs">${tabs.join('')}</div>${filter}
        </div>
        <ul class="di-grid">${list.join('\n')}</ul>
        <script type="application/json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
    </section>
    <script defer src="${prefix}diagram-index.js"></script>`;
}
