/* SOFSCRIPT aura: a soft glowing ring that breathes red → pink → violet, with a faint
   grey haze behind it and a gentle drift away from the cursor. Recreated frame by frame
   from the reference video (colour timing, ring profile and drift were measured from it).
   Vanilla WebGL, no dependencies. Replaces the earlier React Bits-style blob; the site
   wiring is unchanged, so index.html and the CSS need no edits.

   One shared full-viewport canvas sits behind the page with the ring at the centre of the
   screen. It follows the visible route's hero, fades and shrinks as that hero scrolls away,
   renders only while the hero is on screen, lowers its pixel ratio if frames run long,
   draws a single still frame for reduced motion, and leaves the CSS blobs in place when
   WebGL is unavailable. The canvas is transparent, so it works in both Light and Dark. */
(() => {
  const OPTIONS = {
    radius: 0.25,            // ring radius as a share of the shorter screen side (0.144 matches the video's framing)
    smallScale: 1.2,        // radius multiplier at 800px and below
    period: 5.6,            // seconds for one red → violet → red cycle (measured from the video)
    colors: ['#F90009', '#F80080', '#9800F7'], // red, pink, violet hues of the ring
    strength: [0.169, 0.094, 0.073],           // how far each tints the white page at the rim (from the video)
    intensity: 1,           // light theme: 1 = as pale as the video
    intensityDark: 2,       // dark theme: the glow needs a little more strength to read on navy-black
    haze: 1,                // faint grey smoke behind the ring (light theme only; 0 hides it)
    cursorInteraction: true,
    parallax: 0.1,          // horizontal drift away from the cursor (share of its distance from centre)
    parallaxY: 0.07,        // vertical drift
    follow: 1,              // how quickly the ring eases into place (higher = snappier)
    dpr: 2, targetFps: 60, paused: false,
  };

  const d = document, root = d.documentElement;
  const reduceQ = matchMedia('(prefers-reduced-motion: reduce)');
  const smallQ = matchMedia('(max-width: 800px)');
  const darkQ = matchMedia('(prefers-color-scheme: dark)');
  const canvas = d.createElement('canvas');
  canvas.className = 'aura__gl aura__gl--fixed';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return; // CSS blobs stay as the fallback

  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uCenter; uniform float uR; uniform float uTime; uniform float uPeriod;
uniform vec3 uInk0; uniform vec3 uInk1; uniform vec3 uInk2;
uniform float uIntensity; uniform float uHaze;
const float TAU = 6.2831853;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int k = 0; k < 4; k++) { v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return v; }

/* 0 = red, 1 = violet: red holds longer, violet passes quickly */
float phase(float t){ return pow(.5 - .5 * cos(TAU * t / uPeriod), 1.5); }
vec3 inkAt(float t){
  float s = phase(t);
  vec3 c = mix(uInk0, uInk1, smoothstep(0., .5, s));
  return mix(c, uInk2, smoothstep(.4, 1., s));
}
/* brightness across the orb, rho = distance / radius (1 = rim) */
float profile(float rho){
  float d = rho - 1.;
  if (d < 0.) return .30 + .70 * exp(d / .212);             // tinted fill rising to the rim
  return .78 * exp(-d / .121) + .22 * exp(-d / .833);       // crisp edge, then a long glow
}

void main(){
  vec2 q = (gl_FragCoord.xy - uCenter) / uR;
  float rho = length(q);

  /* the colour change sweeps across the ring: one side runs ahead, and that side slowly turns */
  float ang = uTime * .07;
  float x = dot(q, vec2(cos(ang), sin(ang)));
  float lead = .4 * x / sqrt(1. + .6 * x * x);
  vec3 k = inkAt(uTime + lead) * profile(rho) * uIntensity;

  /* faint grey smoke: a tall band while red, two side lobes while violet */
  if (uHaze > 0.) {
    vec2 w = q + 3.2 * (vec2(fbm(q * .22 + vec2(uTime * .06, 0.)), fbm(q * .22 + vec2(3.1, uTime * .05))) - .5)
               + .9 * (vec2(fbm(q * .7 - vec2(0., uTime * .1)), fbm(q * .7 + vec2(7.7, uTime * .08))) - .5);
    float band = exp(-(w.x * w.x / 8. + w.y * w.y / 49.));
    float lx = abs(w.x) - 3.2;
    float lobes = exp(-(lx * lx / 4.4 + w.y * w.y / 7.));
    k += smoothstep(.3, .6, mix(band, lobes, smoothstep(.3, .9, phase(uTime)))) * (2. / 255.) * uHaze;
  }

  /* tiny dither so the very soft gradients do not band */
  k = max(k + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255., 0.);

  /* k is what the glow takes away from a white page. As premultiplied colour + alpha this
     gives exactly that on white, and a matching coloured glow on dark backgrounds. */
  float a = clamp(max(max(k.r, k.g), k.b), 0., 1.);
  gl_FragColor = vec4(vec3(a) - k, a);
}`;

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  let U = {};
  const program = () => {
    const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    U = {};
    ['uCenter', 'uR', 'uTime', 'uPeriod', 'uInk0', 'uInk1', 'uInk2', 'uIntensity', 'uHaze'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1f(U.uPeriod, OPTIONS.period);
    return true;
  };
  if (!program()) return;

  /* colours: any CSS colour works in OPTIONS.colors; the ring's ink is (1 - colour) × strength */
  const rgb = (v) => { const c = d.createElement('i'); c.style.color = v; d.body.appendChild(c); const m = getComputedStyle(c).color.match(/[\d.]+/g); c.remove(); return m ? m.slice(0, 3).map((x) => x / 255) : [1, 1, 1]; };
  const isDark = () => { const t = root.getAttribute('data-theme'); return t ? t === 'dark' : darkQ.matches; };
  const readColours = () => {
    ['uInk0', 'uInk1', 'uInk2'].forEach((u, i) => {
      const c = rgb(OPTIONS.colors[i]), s = OPTIONS.strength[i];
      gl.uniform3f(U[u], (1 - c[0]) * s, (1 - c[1]) * s, (1 - c[2]) * s);
    });
    const dark = isDark();
    gl.uniform1f(U.uIntensity, dark ? OPTIONS.intensityDark : OPTIONS.intensity);
    gl.uniform1f(U.uHaze, dark ? 0 : OPTIONS.haze);
    drawOnce();
  };
  new MutationObserver(readColours).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  if (darkQ.addEventListener) darkQ.addEventListener('change', readColours);

  /* state */
  let host = null, running = false, raf = 0, last = 0, t = 0, dpr = Math.min(window.devicePixelRatio || 1, OPTIONS.dpr);
  let slow = 0, vw = 1, vh = 1;
  const offset = [0, 0], target = [0, 0];
  const visible = new IntersectionObserver((es) => es.forEach((e) => { if (host && e.target === host.parentElement) { canvas.style.visibility = e.isIntersecting ? '' : 'hidden'; e.isIntersecting ? start() : stop(); } }));

  const size = () => {
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.max(1, Math.round(vw * dpr)); canvas.height = Math.max(1, Math.round(vh * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const render = () => {
    const hero = host.parentElement.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -hero.top / Math.max(1, hero.height * 0.85)));
    canvas.style.opacity = (1 - p).toFixed(3);
    const r = Math.min(vw, vh) * OPTIONS.radius * (smallQ.matches ? OPTIONS.smallScale : 1) * (1 - 0.3 * p);
    const cx = vw / 2 + offset[0], cy = vh / 2 + offset[1];
    gl.uniform2f(U.uCenter, cx * dpr, (vh - cy) * dpr);
    gl.uniform1f(U.uR, r * dpr);
    gl.uniform1f(U.uTime, t);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  function drawOnce() { if (host && !gl.isContextLost()) render(); }
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = last ? (now - last) / 1000 : 0; last = now;
    if (dt > 0 && dt < 0.25) {
      t += dt;
      const k = 1 - Math.exp(-OPTIONS.follow * dt);
      offset[0] += (target[0] - offset[0]) * k; offset[1] += (target[1] - offset[1]) * k;
    }
    /* adaptive quality: step the pixel ratio down if frames keep running long */
    if (dt > 1.6 / OPTIONS.targetFps) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 45 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); slow = 0; size(); }
    render();
  };
  function start() { if (running || reduceQ.matches || OPTIONS.paused) { drawOnce(); return; } running = true; last = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  /* follow the visible route's hero */
  const attach = () => {
    const aura = d.querySelector('.route:not([hidden]) .aura') || d.querySelector('.aura');
    if (!aura || aura === host) return;
    if (host) { visible.unobserve(host.parentElement); host.classList.remove('has-gl'); }
    host = aura; host.classList.add('has-gl');
    if (!canvas.isConnected) d.body.prepend(canvas);
    offset[0] = offset[1] = target[0] = target[1] = 0;
    visible.observe(host.parentElement);
    size(); drawOnce();
  };
  d.querySelectorAll('.route').forEach((r) => new MutationObserver(attach).observe(r, { attributes: true, attributeFilter: ['hidden'] }));
  addEventListener('resize', () => { size(); drawOnce(); });
  if (smallQ.addEventListener) smallQ.addEventListener('change', () => { size(); drawOnce(); });
  if (reduceQ.addEventListener) reduceQ.addEventListener('change', () => {
    if (reduceQ.matches) { stop(); t = 0; offset[0] = offset[1] = target[0] = target[1] = 0; drawOnce(); } else start();
  });

  /* cursor: the ring eases away from the pointer while it is over the hero, and back to centre when it leaves */
  const recentre = () => { target[0] = target[1] = 0; };
  addEventListener('pointermove', (e) => {
    if (!host || !OPTIONS.cursorInteraction || e.pointerType === 'touch' || reduceQ.matches) return;
    const r = host.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) return recentre();
    target[0] = -(e.clientX - vw / 2) * OPTIONS.parallax;
    target[1] = -(e.clientY - vh / 2) * OPTIONS.parallaxY;
  }, { passive: true });
  d.addEventListener('mouseout', (e) => { if (!e.relatedTarget) recentre(); });
  addEventListener('blur', recentre);

  /* scroll changes the fade; redraw when still (reduced motion) */
  addEventListener('scroll', () => { if (!running) drawOnce(); }, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); if (host) host.classList.remove('has-gl'); });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!program()) return;
    readColours();
    if (host) { host.classList.add('has-gl'); start(); }
  });

  size();
  attach();
  readColours();
})();
