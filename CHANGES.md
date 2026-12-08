# SOFSCRIPT v4 enhancement layer

Load order: tokens.css → site.css → editorial.css → v3.css → **v4.css** ; site.js → **v4.js**.
tokens, site.css, editorial.css, v3.css and site.js are unchanged.

## New files
- assets/v4.css: hero aura, brand patterns, product UI visuals, product tab redesign, micro-interactions, responsive and reduced-motion rules
- assets/v4.js: scroll dissolve + parallax (one rAF per frame, IntersectionObserver-gated), product tab indicator, image-reveal fix

## index.html edits
- Aura markup in all 21 heroes (`.aura`)
- 41 product photo slots now hold live illustrative UI (HMIS, LIS, LITE desktop; Mobile and Inventory Basket phone; totEM and Slate tablet), labelled "Sample data". Original slot comments kept; replace with real screenshots when available.
- 22 people/place photo slots kept as art-directed placeholders with their briefs
- Product "In detail" tabs: numbered tabs, sliding indicator, text + interface panels, cross-fade (labels and copy unchanged)
- Product visual under each "What X solves" heading
- 134 feature-card icons; bed-range scales on Industries; topic glyphs on Resources; outcome panels on Solutions
- Pattern layers in dark sections, CTAs, the bed-scale section, the home close and the footer
- Solution-page hero frames changed from 4:3 to 21:9 to match the product pages
- Design-system Motion table documents the new motion

## Fixed in passing
v3 image reveals ([data-reveal-img]) never fired in Chrome: a fully clip-path'd element is reported as non-intersecting. v4.js reveals them from their box position instead.

## To replace before release
- Pattern SVGs in v4.css (--pat-network / -modular / -flow / -signal) are reconstructions; swap for the official guideline tiles.
- Illustrative UI uses sample data; swap for approved screenshots if preferred.

## v4.1
- Hero background: `assets/aura-blob.js`, an original vanilla WebGL "glowing blob with shifting aura" (not the React Bits Pro component; see below). It replaces the CSS blobs, which stay as the fallback when WebGL is unavailable. Tuning lives in the OPTIONS object at the top of the file (names follow the React Bits prop names). Colours: `--blob-core / --blob-mid / --blob-deep / --blob-alpha` in v4.css, per theme.
- Patterns removed from every section (dark sections, CTAs, home bed-scale and close sections, footer, photo slots, UI backdrops, resource cards).
- Photo slots now hold `<img src="assets/img/<slot>.jpg">` dummy images (AI-generated in Figma, marked with a "Dummy image" chip; delete the `.ph--photo::after` rule once real photos are in).

### Full-resolution dummy images
The files in `assets/img/` are 1024 px upscales of 256 px previews. The full-size originals are in the Figma file "SOFSCRIPT website · dummy photos" (https://www.figma.com/design/Kgk6I6PJkJClYpbZOyadPZ). Export each frame as JPG and overwrite the file of the same name:

| Figma node | File |
|---|---|
| 1:2 | hero.jpg |
| 1:3 | team.jpg |
| 1:4 | client.jpg |
| 1:5 | contact.jpg |
| 1:6 | about.jpg |
| 1:7 | industries.jpg |
| 1:8 | sol-hospital-operations.jpg |
| 1:9 | sol-clinical-documentation.jpg |
| 1:10 | sol-laboratory.jpg |
| 1:11 | sol-pharmacy-inventory.jpg |
| 1:12 | sol-billing-revenue.jpg |
| 1:13 | sol-interoperability.jpg |
| 1:14 | blog-0.jpg |
| 1:15 | blog-1.jpg |
| 1:16 | blog-2.jpg |

### React Bits Pro "Aura Blob" (not installed)
`npx shadcn@latest add @reactbits-starter/aura-blob-tw` needs a React + Tailwind project with `components.json` and a REACTBITS_LICENSE_KEY. This site is static HTML, and neither the key nor pro.reactbits.dev was reachable from the build environment. If the site moves to React, add the registry from https://pro.reactbits.dev/docs/installation to components.json, run the command, and render `<AuraBlob>` inside each hero in place of `.aura`.

## v4.2
- Aura blob is pinned to the centre of the viewport at every screen size: one fixed, full-screen canvas behind the page (`.aura__gl--fixed`). It fades and shrinks as the current hero scrolls away and stops rendering once the hero is off screen.

## v4.3 (readability)
- Blob softened and widened: core weight lowered, radius 0.24 of the shorter screen side; light theme uses the 200 tints at 70%; dark theme core moved from coral to Mulberry 500 with Indigo/Navy aura at 75%, so no bright core sits behind white text.
- Outline buttons in heroes get a page-coloured fill with a light blur, so their labels never sit directly on the glow.
- Not yet measured: a WCAG contrast pass of hero text over the glow was started and stopped.

## v4.4
- Hero visual is now a glowing ring (open centre, colour-shifting rim, faint halo), matching the React Bits Aura Blob reference.
- `assets/aura-blob.js` OPTIONS hold the supplied React Bits configuration. Used directly: color #2b58a8, midColor #0c0006, deepColor #cb3a29, speed 0.15, warp 0.66, warpScale 0.7, softness 0.076, contrast 3 (applied to the rim), pulse 0.09, pulseRate 0.2, hueDrift 0, grain 0.03, opacity 1, cursorInteraction, cursorTilt 0.35, paused false. Kept for reference only (3D renderer props with no 2D equivalent): layers, stagger, radius, density, gain, exposure, cameraDistance, focal. backgroundColor #ffffff matches the light theme; the canvas stays transparent so dark mode keeps its own background.
- The real component was not installed: `npx shadcn@latest add @reactbits-starter/aura-blob-tw` fails in this environment (ui.shadcn.com and pro.reactbits.dev blocked, no licence key, no React/components.json).
