/* SOFSCRIPT website — behaviour. No dependencies. */
{
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Header shadow on scroll ---------- */
  const header = $('.header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Desktop dropdown / mega menus ---------- */
  const triggers = $$('[data-menu]');
  const closeMenus = (except) => triggers.forEach((t) => {
    if (t === except) return;
    t.setAttribute('aria-expanded', 'false');
    const m = document.getElementById(t.dataset.menu);
    if (m) m.classList.remove('is-open');
  });
  triggers.forEach((t) => {
    const menu = document.getElementById(t.dataset.menu);
    let timer;
    const open = () => { clearTimeout(timer); closeMenus(t); t.setAttribute('aria-expanded', 'true'); menu.classList.add('is-open'); };
    const close = () => { timer = setTimeout(() => { t.setAttribute('aria-expanded', 'false'); menu.classList.remove('is-open'); }, 160); };
    t.addEventListener('click', (e) => { e.stopPropagation(); t.getAttribute('aria-expanded') === 'true' ? close() : open(); });
    const item = t.closest('.nav__item');
    item.addEventListener('mouseenter', () => window.matchMedia('(hover: hover)').matches && open());
    item.addEventListener('mouseleave', () => window.matchMedia('(hover: hover)').matches && close());
    item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) close(); });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav__item')) closeMenus(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openT = triggers.find((t) => t.getAttribute('aria-expanded') === 'true');
    closeMenus(); if (openT) openT.focus();
    closeDrawer(); closeModal();
  });

  /* ---------- Mobile drawer ---------- */
  const burger = $('.burger'), drawer = $('#drawer');
  const closeDrawer = () => { if (!drawer) return; drawer.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); const bt = burger.querySelector('.burger__t'); if (bt) bt.textContent = 'Menu'; document.body.style.overflow = ''; };
  if (burger && drawer) {
    burger.addEventListener('click', () => {
      const open = !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      const bt = burger.querySelector('.burger__t'); if (bt) bt.textContent = open ? 'Close' : 'Menu';
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) { const f = drawer.querySelector('summary, a'); f && f.focus(); }
    });
    drawer.addEventListener('click', (e) => { if (e.target.closest('a')) closeDrawer(); });
  }

  /* ---------- Tabs (ARIA, arrow keys) ---------- */
  $$('[role="tablist"]').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) { p.hidden = !on; if (on && !reduce) { p.classList.remove('is-in'); void p.offsetWidth; p.classList.add('is-in'); } }
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const vertical = list.getAttribute('aria-orientation') === 'vertical';
        const next = vertical ? 'ArrowDown' : 'ArrowRight', prev = vertical ? 'ArrowUp' : 'ArrowLeft';
        if (e.key === next) { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
        if (e.key === prev) { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  });

  /* ---------- Accordion ---------- */
  $$('.acc__btn').forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    b.closest('.acc__item').classList.toggle('is-open', open);
  }));

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = 'IntersectionObserver' in window && !reduce
    ? new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revealObserver.unobserve(en.target); }
      }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    : null;
  const armReveal = (root = document) => $$('.reveal:not(.is-in)', root).forEach((el) => revealObserver ? revealObserver.observe(el) : el.classList.add('is-in'));

  /* ---------- Jump links (in-page, works in both builds) ---------- */
  document.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jump]');
    if (!j) return;
    const target = document.getElementById(j.dataset.jump);
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
  });

  /* ---------- Edition finder ---------- */
  const finder = $('#finder');
  if (finder) {
    const out = $('#finder-out', finder);
    const data = JSON.parse($('#finder-data').textContent);
    const btns = $$('[data-beds]', finder);
    const show = (k) => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.beds === k)));
      const d = data[k];
      out.innerHTML = '';
      const h = document.createElement('p'); h.className = 'eyebrow'; h.textContent = d.tag;
      const n = document.createElement('h3'); n.className = 't-h3'; n.textContent = d.name; n.style.marginTop = '12px';
      const p = document.createElement('p'); p.className = 'muted'; p.textContent = d.text; p.style.marginTop = '8px';
      const a = document.createElement('a'); a.className = 'link-arrow'; a.href = d.href; a.textContent = d.cta + ' →'; a.style.marginTop = '16px'; a.style.display = 'inline-flex';
      out.append(h, n, p, a);
      if (!reduce) { out.classList.remove('is-in'); void out.offsetWidth; out.classList.add('tabpanel', 'is-in'); }
    };
    btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.beds)));
  }

  /* ---------- Contact form validation ---------- */
  $$('form[data-validate]').forEach((form) => {
    const ok = document.getElementById(form.dataset.ok);
    const rules = {
      required: (v) => v.trim().length > 0,
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
      phone: (v) => v.trim() === '' || /^[+()\d\s-]{7,20}$/.test(v.trim()),
    };
    const check = (field) => {
      const input = field.querySelector('input, select, textarea');
      if (!input) return true;
      const v = input.type === 'checkbox' ? (input.checked ? 'y' : '') : input.value;
      let valid = true;
      if (input.required && !rules.required(v)) valid = false;
      if (valid && input.type === 'email' && v) valid = rules.email(v);
      if (valid && input.type === 'tel') valid = rules.phone(v);
      field.classList.toggle('is-invalid', !valid);
      input.setAttribute('aria-invalid', String(!valid));
      return valid;
    };
    $$('.field', form).forEach((f) => {
      const input = f.querySelector('input, select, textarea');
      input && input.addEventListener('blur', () => f.classList.contains('was-touched') || input.value ? (f.classList.add('was-touched'), check(f)) : null);
      input && input.addEventListener('input', () => f.classList.contains('is-invalid') && check(f));
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = $$('.field', form);
      const results = fields.map(check);
      const firstBad = fields[results.indexOf(false)];
      if (firstBad) { firstBad.querySelector('input, select, textarea').focus(); return; }
      const btn = form.querySelector('[type="submit"]');
      btn.classList.add('is-loading');
      setTimeout(() => {
        btn.classList.remove('is-loading');
        form.hidden = true;
        if (ok) { ok.classList.add('is-on'); ok.setAttribute('tabindex', '-1'); ok.focus(); }
      }, reduce ? 0 : 700);
    });
  });
  $$('[data-reset-form]').forEach((b) => b.addEventListener('click', () => {
    const form = document.getElementById(b.dataset.resetForm);
    form.reset(); form.hidden = false; b.closest('.form-ok').classList.remove('is-on');
    $$('.field', form).forEach((f) => f.classList.remove('is-invalid', 'was-touched'));
  }));

  /* ---------- Modal (design-system demo) ---------- */
  let lastFocus = null;
  const closeModal = () => { const m = $('.modal.is-open'); if (m) { m.classList.remove('is-open'); lastFocus && lastFocus.focus(); } };
  $$('[data-modal]').forEach((b) => b.addEventListener('click', () => {
    const m = document.getElementById(b.dataset.modal); lastFocus = b; m.classList.add('is-open');
    const f = m.querySelector('button, a, input'); f && f.focus();
  }));
  $$('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  $$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) closeModal(); }));

  /* ---------- Highlight moment: markers draw once when the statement is on screen ---------- */
  const lit = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-lit'); lit.unobserve(e.target); }
  }), { threshold: 0.45 }) : null;
  $$('[data-moment="highlight"]').forEach((s) => (lit && !reduce) ? lit.observe(s) : s.classList.add('is-lit'));

  /* ---------- Pause controls for looping media ---------- */
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>';
  const setBtn = (b, paused) => { b.innerHTML = paused ? PLAY : PAUSE; b.setAttribute('aria-pressed', String(paused)); b.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + (b.dataset.video ? 'video' : 'animation')); };
  $$('[data-video]').forEach((b) => {
    const v = document.getElementById(b.dataset.video);
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); setBtn(b, true); }
    b.addEventListener('click', () => { if (v.paused) { v.play(); setBtn(b, false); } else { v.pause(); setBtn(b, true); } });
  });
  $$('[data-svg]').forEach((b) => {
    const s = document.getElementById(b.dataset.svg);
    if (reduce && s.pauseAnimations) { s.pauseAnimations(); setBtn(b, true); }
    b.addEventListener('click', () => { if (s.animationsPaused()) { s.unpauseAnimations(); setBtn(b, false); } else { s.pauseAnimations(); setBtn(b, true); } });
  });

  /* ---------- Hash router (preview build only) ---------- */
  if (document.body.dataset.spa !== undefined) {
    const routes = $$('.route');
    const titles = JSON.parse($('#route-titles').textContent);
    const curtain = document.createElement('div'); curtain.className = 'v3curtain'; curtain.setAttribute('aria-hidden', 'true'); document.body.appendChild(curtain);
    const swap = (first) => {
      const id = (location.hash || '#home').slice(1);
      const target = document.getElementById('r-' + id) || document.getElementById('r-home');
      routes.forEach((r) => { r.hidden = r !== target; });
      if (!first && !reduce) { target.classList.remove('is-entering'); void target.offsetWidth; target.classList.add('is-entering'); }
      const key = target.id.slice(2);
      document.title = titles[key] || 'SOFSCRIPT';
      const top = target.dataset.top;
      $$('.nav__link[data-top]').forEach((l) => l.dataset.top === top ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
      closeMenus(); closeDrawer();
      if (!first) window.scrollTo({ top: 0, behavior: 'auto' });
      armReveal(target);
      const h1 = target.querySelector('h1'); if (!first && h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    };
    const go = (first) => {
      const id = (location.hash || '#home').slice(1);
      if (first || reduce || !document.getElementById('r-' + id)) return swap(first);
      curtain.className = 'v3curtain is-cover';
      setTimeout(() => { swap(false); requestAnimationFrame(() => { curtain.className = 'v3curtain is-leave'; setTimeout(() => { curtain.className = 'v3curtain'; }, 600); }); }, 460);
    };
    window.addEventListener('hashchange', () => go(false));
    go(true);
  } else {
    armReveal();
  }

  /* ================= v3 motion ================= */
  /* split headings into masked words */
  $$('[data-split]').forEach((h) => {
    let i = 0;
    const walk = (n) => Array.from(n.childNodes).forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const inner = document.createElement('span'); inner.textContent = t; inner.style.setProperty('--i', i++); w.appendChild(inner); frag.appendChild(w);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g, ' '));
    walk(h);
  });
  const once = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); once.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }) : null;
  $$('[data-split], [data-reveal-img], .h3scale').forEach((el) => once ? once.observe(el) : el.classList.add('is-in'));

  /* workflow tabs (vertical on desktop, horizontal on tablet) */
  $$('.h3tabs').forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const pick = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        p.hidden = !on; p.classList.remove('is-swap');
        if (on && !reduce) { void p.offsetWidth; p.classList.add('is-swap'); }
      });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        const k = e.key; let n = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === 'Home') n = tabs[0]; if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); pick(n, true); }
      });
    });
  });

  /* product index: preview follows the cursor */
  if (window.matchMedia('(hover: hover) and (min-width: 901px)').matches) {
    $$('.h3index').forEach((idx) => {
      const wrap = idx.parentElement.querySelector('.h3pvs'); if (!wrap) return;
      let x = 0, y = 0, cx = 0, cy = 0, cur = null, raf = 0;
      const tick = () => { cx += (x - cx) * (reduce ? 1 : .16); cy += (y - cy) * (reduce ? 1 : .16); wrap.style.transform = `translate(${cx + 28}px, ${cy - 110}px)`; raf = requestAnimationFrame(tick); };
      idx.addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; });
      idx.addEventListener('mouseenter', (e) => { x = cx = e.clientX; y = cy = e.clientY; raf = requestAnimationFrame(tick); });
      idx.addEventListener('mouseleave', () => { cancelAnimationFrame(raf); if (cur) cur.classList.remove('is-on'); cur = null; });
      $$('.h3prod', idx).forEach((r) => r.addEventListener('mouseenter', () => {
        const p = document.getElementById(r.dataset.preview); if (cur && cur !== p) cur.classList.remove('is-on'); cur = p; p.classList.add('is-on');
      }));
    });
  }

  /* bed-count scale */
  $$('.h3scale').forEach((sc) => {
    const segs = $$('.h3seg', sc); const box = sc.parentElement.querySelector('.h3eds');
    segs.forEach((b) => b.addEventListener('click', () => {
      segs.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $$('.h3ed', box).forEach((d) => { d.hidden = d.id !== 'ed-' + b.dataset.ed; });
    }));
  });
}

/* ---------- Light / Dark theme toggle (no motion added) ---------- */
{
  const root = document.documentElement;
  const btns = Array.from(document.querySelectorAll('[data-theme-toggle]'));
  const sync = () => {
    const dark = root.getAttribute('data-theme') === 'dark';
    btns.forEach((b) => { b.setAttribute('aria-pressed', String(dark)); b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); });
  };
  btns.forEach((b) => b.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('sofscript-theme', next); } catch (e) { /* storage unavailable: theme still applies for this visit */ }
    sync();
  }));
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const follow = (e) => { let saved = null; try { saved = localStorage.getItem('sofscript-theme'); } catch (err) {} if (!saved) { root.setAttribute('data-theme', e.matches ? 'dark' : 'light'); sync(); } };
  if (mq.addEventListener) mq.addEventListener('change', follow);
  sync();
}
