/* SOFSCRIPT v4 — scroll-linked motion and the product tab redesign. No dependencies.
   One passive scroll listener drives everything through a single rAF per frame,
   and only for elements an IntersectionObserver reports as near the viewport. */
{
  const d = document;
  const reduceQ = matchMedia('(prefers-reduced-motion: reduce)');
  const smallQ = matchMedia('(max-width: 800px)');
  const hasIO = 'IntersectionObserver' in window;

  /* ---------- hero aura dissolve + parallax ---------- */
  const near = new Set();
  const watch = hasIO ? new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) near.add(en.target); else near.delete(en.target);
    en.target.classList.toggle('is-off', !en.isIntersecting);
  }), { rootMargin: '20% 0px' }) : null;

  const tracked = [...d.querySelectorAll('.aura, [data-px], .cta')];
  if (watch) tracked.forEach((el) => watch.observe(el));
  else tracked.forEach((el) => near.add(el));

  /* Image reveals: v3 starts each [data-reveal-img] fully clipped, and Chrome's
     IntersectionObserver reports a fully clipped element as never intersecting, so
     those images stayed hidden. Reveal them from their box position instead. */
  let pending = [...d.querySelectorAll('[data-reveal-img]:not(.is-in)')];
  const reveal = (vh) => {
    if (!pending.length) return;
    pending = pending.filter((f) => {
      if (!f.offsetParent) return true;
      const r = f.getBoundingClientRect();
      if (r.top < vh * 0.9 && r.bottom > 0) { f.classList.add('is-in'); return false; }
      return true;
    });
  };

  let queued = false;
  const frame = () => {
    queued = false;
    const vh = window.innerHeight;
    reveal(vh);
    if (reduceQ.matches) return;
    const k = smallQ.matches ? 0.5 : 1;
    near.forEach((el) => {
      if (el.classList.contains('aura')) {
        const r = el.parentElement.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.85)));
        el.style.setProperty('--hp', p.toFixed(3));
      } else if (el.dataset.px) {
        /* measure the frame, not the moving layer, so the value never feeds back on itself */
        const r = el.parentElement.getBoundingClientRect();
        const offset = r.top + r.height / 2 - vh / 2;
        el.style.translate = `0 ${(-offset * parseFloat(el.dataset.px) * k).toFixed(1)}px`;
      }
    });
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  addEventListener('hashchange', () => setTimeout(request, 560));
  const clearMotion = () => {
    if (!reduceQ.matches) return request();
    tracked.forEach((el) => { el.style.removeProperty('--hp'); el.style.translate = ''; });
  };
  if (reduceQ.addEventListener) reduceQ.addEventListener('change', clearMotion);
  /* preview build: re-measure whenever the router shows a route */
  const routeWatch = new MutationObserver(() => { request(); setTimeout(request, 120); });
  d.querySelectorAll('.route').forEach((r) => routeWatch.observe(r, { attributes: true, attributeFilter: ['hidden'] }));
  addEventListener('load', request);
  request();
  setTimeout(request, 150);

  /* ---------- one-shot "live" states for chart bars and handwriting ---------- */
  const live = [...d.querySelectorAll('.mk__bars, .mk__ink')];
  if (hasIO && !reduceQ.matches) {
    const once = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-live'); once.unobserve(en.target); }
    }), { threshold: 0.3 });
    live.forEach((el) => once.observe(el));
  } else live.forEach((el) => el.classList.add('is-live'));

  /* ---------- product "In detail" tabs: sliding indicator, direction, overflow ---------- */
  d.querySelectorAll('.dtabs').forEach((box) => {
    const list = box.querySelector('[role="tablist"]');
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const ink = d.createElement('span');
    ink.className = 'dtabs__ink is-instant';
    ink.setAttribute('aria-hidden', 'true');
    list.appendChild(ink);
    let current = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));

    const edges = () => {
      const max = list.scrollWidth - list.clientWidth;
      list.classList.toggle('has-l', list.scrollLeft > 4);
      list.classList.toggle('has-r', max > 4 && list.scrollLeft < max - 4);
    };
    const place = (animate) => {
      const t = tabs[current];
      if (!t || !t.offsetWidth) return;
      ink.classList.toggle('is-instant', !animate);
      ink.style.setProperty('--ink-x', `${t.offsetLeft}px`);
      ink.style.setProperty('--ink-w', `${t.offsetWidth}px`);
      if (list.scrollWidth > list.clientWidth + 4) {
        const target = t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2;
        list.scrollTo({ left: Math.max(0, target), behavior: animate && !reduceQ.matches ? 'smooth' : 'auto' });
      }
      edges();
    };
    const observer = new MutationObserver(() => {
      const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      if (i < 0 || i === current) return;
      box.dataset.dir = i > current ? 'next' : 'prev';
      current = i;
      place(true);
    });
    tabs.forEach((t) => observer.observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
    list.addEventListener('scroll', edges, { passive: true });
    /* the route is hidden until visited: place the ink once it has a size */
    if ('ResizeObserver' in window) new ResizeObserver(() => place(false)).observe(list);
    addEventListener('resize', () => place(false));
    place(false);
  });
}
