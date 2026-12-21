// Arrow keys navigate only inside the guide's section index.
for (const nav of document.querySelectorAll('.page-toc')) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    nav.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const index = links.indexOf(event.target);
        if (index < 0) return;
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next++;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next--;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = links.length - 1;
        // Enter activates the current link and keeps subsequent arrow keys in this index.
        else if (event.key !== 'Enter') return;
        event.preventDefault();
        const link = links[Math.max(0, Math.min(links.length - 1, next))];
        link.click(); link.focus({preventScroll: true});
    });
}
