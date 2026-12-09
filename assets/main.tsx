/* Mounts the React Bits Pro <AuraBlob> behind the hero of whichever page is on screen.
   - One fixed, full-viewport layer behind the page (z-index -1), so the blob sits behind
     all hero text, buttons and images and never takes clicks (pointer-events: none).
   - It fades out as the current hero scrolls away and unmounts nothing (cheap).
   - Colours follow the site's tokens and re-read when the Light/Dark theme changes. */
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
// The CLI prints where it put the component; adjust this path/name if it differs.
import AuraBlob from '@/components/AuraBlob';

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const theme = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

/* Your configuration from the React Bits docs configurator. Colours: exact values you
   chose, or swap in tokens, e.g. color: css('--color-brand-primary-500'). */
const CONFIG = {
  speed: 0.15, layers: 3, stagger: 0, radius: 3, density: 1.45, softness: 0.076,
  warp: 0.66, warpScale: 0.7, gain: 2.6, exposure: 20, contrast: 3,
  cameraDistance: 11.4, focal: 0.85,
  color: '#2b58a8', midColor: '#0c0006', deepColor: '#cb3a29',
  hueDrift: 0, pulse: 0.09, pulseRate: 0.2, grain: 0.03, opacity: 1,
  cursorInteraction: true, cursorTilt: 0.35,
};

function useHeroFade() {
  const [fade, setFade] = useState(1);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const hero = document.querySelector<HTMLElement>('.route:not([hidden]) .h3hero, .route:not([hidden]) .v3hero');
      if (!hero) return setFade(0);
      const r = hero.getBoundingClientRect();
      setFade(1 - Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.85))));
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    addEventListener('hashchange', () => setTimeout(req, 600));
    update();
    return () => { removeEventListener('scroll', req); removeEventListener('resize', req); };
  }, []);
  return fade;
}

function useTheme() {
  const [t, setT] = useState(theme());
  useEffect(() => {
    const mo = new MutationObserver(() => setT(theme()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return t;
}

function HeroAura() {
  const fade = useHeroFade();
  const t = useTheme();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: -1, pointerEvents: 'none', opacity: fade, visibility: fade < 0.01 ? 'hidden' : 'visible' }}
    >
      <AuraBlob
        key={t}
        className="h-full w-full"
        {...CONFIG}
        backgroundColor={css('--background-primary') || (t === 'dark' ? '#0C0F18' : '#ffffff')}
        paused={reduce || fade < 0.01}
      />
    </div>
  );
}

function mount() {
  // hide the site's own CSS/WebGL blobs: this replaces them
  document.documentElement.classList.add('has-aura-island');
  const host = document.createElement('div');
  host.id = 'aura-island';
  document.body.prepend(host);
  createRoot(host).render(<StrictMode><HeroAura /></StrictMode>);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
