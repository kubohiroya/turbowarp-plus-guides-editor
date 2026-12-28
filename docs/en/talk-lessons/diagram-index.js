// SPDX-License-Identifier: MPL-2.0
// Shared source: turbowarp-plus-guides-editor. See story/diagrams.md.
(() => {
    const root = document.getElementById('diagram-index');
    const units = JSON.parse(root.querySelector('script').textContent);
    const tabs = [...root.querySelectorAll('[data-category]')];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const topic = root.querySelector('select');
    const search = root.querySelector('input');
    const colors = ['#5937a6','#006b75','#205da3','#ac452b'];
    const tints = ['#efeaff','#d8f5ef','#e1efff','#ffeddf'];
    const normalize = s => s.normalize('NFKC').toLowerCase();
    let mode = 0;

    // Some courses use the three captions in sequence as the description.
    function setTranscript(card, item, show) {
        card.transcript.hidden = !show;
        card.description.hidden = show && item.description === item.captions.join(' → ');
    }

    // Keep the unit link live when the diagram is unavailable. Draw only the
    // first frame for reduced motion, and expose all captions in reading order.
    function display(card) {
        const {view, node} = card;
        view.replaceChildren();
        if (!card.visible || node.hidden) return;
        const item = units[card.index][mode];
        const image = new Image(680,364);
        image.alt = item.captions.join(' → ');
        image.decoding = 'async';
        image.hidden = motion.matches;
        image.onerror = () => {
            if (!view.contains(image)) return;
            view.textContent = "The picture can't be loaded, so its captions are shown.";
            setTranscript(card, item, true);
        };
        image.onload = () => {
            if (!view.contains(image) || !motion.matches) return;
            const still = document.createElement('canvas');
            still.width = image.naturalWidth;
            still.height = image.naturalHeight;
            still.setAttribute('aria-hidden','true');
            still.getContext('2d').drawImage(image, 0, 0);
            image.replaceWith(still);
        };
        view.append(image);
        image.src = item.src;
    }

    // Preview the local SB3 without forwarding the preview URL to a public editor.
    const local = url => ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    const editor = new URL(location.href).searchParams.get('editor');
    if (editor && local(location) && URL.canParse(editor, location.href)) {
        const base = new URL(editor, location.href);
        if (local(base) && ['http:', 'https:'].includes(base.protocol)) {
            for (const link of root.querySelectorAll('a')) {
                const url = new URL(link.href);
                if (link.dataset.diProject) {
                    const preview = new URL(base);
                    for (const key of ['mode','readonly','tutorial_url','twPlusLesson','twPlusTutorialPanel'])
                        preview.searchParams.delete(key);
                    for (const [key, value] of url.searchParams) preview.searchParams.set(key, value);
                    preview.searchParams.set('project_url', new URL(link.dataset.diProject, location.href).href);
                    link.href = preview.href;
                } else if (url.origin === location.origin) {
                    url.searchParams.set('editor', base.href);
                    link.href = url.href;
                }
            }
        }
    }

    const cards = [...root.querySelectorAll('.di-card')].map((node,index) => {
        const link = node.querySelector('.di-unit');
        const text = units[index].flatMap(item => [item.title,item.description,...item.captions]);
        const view = node.querySelector('.di-view');
        view.hidden = false;
        return {node, index, view, link, visible: false, transcript: node.querySelector('ol'),
            description: node.querySelector('.di-desc'), words: normalize(text.join(' '))};
    });

    function select(index) {
        mode = index;
        root.style.setProperty('--di-accent', colors[mode]);
        root.style.setProperty('--di-tint', tints[mode]);
        tabs.forEach((tab,i) => tab.setAttribute('aria-pressed', String(mode === i)));
        for (const card of cards) {
            const {node, transcript, link} = card;
            const item = units[card.index][mode];
            node.querySelector('h3').textContent = item.title;
            card.description.textContent = item.description;
            link.querySelector('.di-name').hidden = mode === 0 || mode === 2;
            setTranscript(card, item, motion.matches);
            transcript.replaceChildren(...item.captions.map(caption => {
                const li = document.createElement('li');
                li.textContent = caption;
                return li;
            }));
            display(card);
        }
    }
    function filter() {
        const term = normalize(search.value.trim());
        for (const card of cards) {
            card.node.hidden = Boolean((topic.value && topic.value !== card.node.dataset.topic) ||
                (term && !card.words.includes(term)));
        }
        const count = cards.filter(c => !c.node.hidden).length;
        root.querySelector('.di-filter span').textContent = count ? count + " units" : "No units match";
    }
    tabs.forEach((tab,i) => tab.addEventListener('click', () => select(i)));
    topic?.addEventListener('change', filter);
    search?.addEventListener('input', filter);
    motion.addEventListener('change', () => select(mode));
    root.querySelector('.di-tools').hidden = false;
    select(0);
    if (topic) filter();

    // Intro includes 56 units. Only visible GIFs should be loaded and animated.
    const lookup = new Map(cards.map(card => [card.node,card]));
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const card = lookup.get(entry.target);
            card.visible = entry.isIntersecting;
            display(card);
        }
    });
    for (const card of cards) observer.observe(card.node);
})();
