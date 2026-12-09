/* SOFSCRIPT aura blob: a soft glowing ring with an open centre and a shifting,
   colour-travelling rim (the look of the React Bits "Aura Blob" reference).
   Original vanilla WebGL implementation for this static site (no React, no deps).
   Option names follow the React Bits Pro "Aura Blob" props so that, if the site
   moves to React with a licence, the component can be swapped in with the same tuning.

   One shared full-viewport canvas sits behind the page with the blob pinned to the
   centre of the screen; it fades out as the current hero scrolls away, renders only
   while that hero is visible, lowers its pixel ratio if frames run long, draws a single
   still frame for reduced motion, and leaves the CSS blobs in place without WebGL.
   Colours come from tokens (--blob-core / --blob-mid / --blob-deep in v4.css). */
(() => {
  /* Your React Bits configuration. Props this 2D ring can render are used as given;
     the 3D-camera props (layers, stagger, radius, density, gain, exposure,
     cameraDistance, focal) have no direct equivalent and are kept for reference. */
  const OPTIONS = {
    speed: 0.5, layers: 3, stagger: 10, radius3d: 3, density: 4, softness: 0.09,
    warp: 1, warpScale: 0.05, gain: 5, exposure: 1, contrast: 1, cameraDistance: 1, focal: 5,
    color: '#416fbe', midColor: '#5a1c3b', deepColor: '#df4a39',
    hueDrift: 15, pulse: 0.1, pulseRate: 0.25, grain: 0.1, grainRate: 0,
    backgroundColor: '#ffffff', // light theme page background; the canvas stays transparent so dark mode keeps its own background
    opacity: 0.5, cursorInteraction: true, cursorTilt: 0.35, paused: false,
    radius: 0.3,                // ring radius as a share of the shorter screen side
    dpr: 5, targetFps: 60,
  };


  const d = document, root = d.documentElement;
  const reduceQ = matchMedia('(prefers-reduced-motion: reduce)');
  const smallQ = matchMedia('(max-width: 800px)');
  const canvas = d.createElement('canvas');
  canvas.className = 'aura__gl aura__gl--fixed';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return; // CSS blobs stay as the fallback

  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform vec2 uCenter; uniform float uRadius; uniform float uTime;
uniform vec3 uCore; uniform vec3 uMid; uniform vec3 uDeep; uniform float uAlpha;
uniform vec2 uTilt; uniform float uShrink; uniform float uGrainT;
uniform float uPulse; uniform float uPulseRate; uniform float uHue; uniform float uWarp; uniform float uWarpScale;
uniform float uStagger; uniform float uGrain; uniform float uLayers; uniform float uSoft; uniform float uContrast;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){
  vec2 frag=gl_FragCoord.xy; frag.y=uRes.y-frag.y;
  float t=uTime;
  float pulse=1.+uPulse*.25*sin(t*6.2832*uPulseRate);
  float R=uRadius*(1.-.3*uShrink)*pulse;
  vec2 q=(frag-uCenter)/R;
  q-=uTilt*.12*q;
  float ang=atan(q.y,q.x);
  /* the rim wobbles a little, like a soap bubble */
  float wob=(fbm(vec3(q*uWarpScale,t*.3))-.5)*uWarp*.35;
  float r=length(q)+wob;
  float d=r-1.;
  /* rim thickness and brightness travel around the ring */
  float thick=uSoft*1.1+.035*sin(ang*2.+t*.7);
  float rim=exp(-(d*d)/(thick*thick*2.));
  float outer=exp(-max(d,0.)*4.)*.1;
  float inner=exp(-max(-d,0.)*6.)*.07;
  float travel=.35+.65*smoothstep(-.6,1.,cos(ang-t*.35));
  float glow=rim*travel;
  float haze=(outer+inner)*travel;
  /* colour shifts around the rim between the three brand tones */
  float a1=ang+t*.25*uHue;
  float w1=.5+.5*cos(a1), w2=.5+.5*cos(a1-2.094), w3=.5+.5*cos(a1+2.094);
  vec3 col=(uDeep*w1*w1+uCore*w2*w2+uMid*w3*w3)/(w1*w1+w2*w2+w3*w3);
  float a=clamp((1.-exp(-glow*uContrast*.9))*.85+haze,0.,1.);
  float g=h(vec3(floor(frag),uGrainT))-.5;
  a=clamp(a+g*uGrain*a,0.,1.)*uAlpha;
  gl_FragColor=vec4(col*a,a);
}`;

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uCenter', 'uRadius', 'uTime', 'uCore', 'uMid', 'uDeep', 'uAlpha', 'uTilt', 'uShrink', 'uGrainT', 'uPulse', 'uPulseRate', 'uHue', 'uWarp', 'uWarpScale', 'uStagger', 'uGrain', 'uLayers', 'uSoft', 'uContrast']
    .forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  gl.uniform1f(U.uPulse, OPTIONS.pulse); gl.uniform1f(U.uPulseRate, OPTIONS.pulseRate); gl.uniform1f(U.uHue, OPTIONS.hueDrift);
  gl.uniform1f(U.uWarp, OPTIONS.warp); gl.uniform1f(U.uWarpScale, OPTIONS.warpScale); gl.uniform1f(U.uStagger, OPTIONS.stagger);
  gl.uniform1f(U.uGrain, OPTIONS.grain); gl.uniform1f(U.uSoft, OPTIONS.softness); gl.uniform1f(U.uContrast, OPTIONS.contrast);

  /* colours from tokens, re-read when the theme changes */
  const hex = (v) => { const c = d.createElement('i'); c.style.color = v; d.body.appendChild(c); const m = getComputedStyle(c).color.match(/[\d.]+/g); c.remove(); return m ? m.slice(0, 3).map((x) => x / 255) : [1, 1, 1]; };
  const readColours = () => {
    const cs = getComputedStyle(root);
    /* colours from OPTIONS when set, otherwise from the theme tokens */
    gl.uniform3fv(U.uCore, hex(OPTIONS.color || cs.getPropertyValue('--blob-core').trim()));
    gl.uniform3fv(U.uMid, hex(OPTIONS.midColor || cs.getPropertyValue('--blob-mid').trim()));
    gl.uniform3fv(U.uDeep, hex(OPTIONS.deepColor || cs.getPropertyValue('--blob-deep').trim()));
    gl.uniform1f(U.uAlpha, OPTIONS.opacity ?? (parseFloat(cs.getPropertyValue('--blob-alpha')) || 0.8));
    drawOnce();
  };
  new MutationObserver(readColours).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* state */
  let host = null, running = false, raf = 0, last = 0, t = 0, dpr = Math.min(window.devicePixelRatio || 1, OPTIONS.dpr);
  let slow = 0, tilt = [0, 0], tiltTarget = [0, 0];
  const visible = new IntersectionObserver((es) => es.forEach((e) => { if (host && e.target === host.parentElement) { canvas.style.visibility = e.isIntersecting ? '' : 'hidden'; e.isIntersecting ? start() : stop(); } }));

  const size = () => {
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uCenter, canvas.width / 2, canvas.height / 2);
    gl.uniform1f(U.uRadius, Math.min(canvas.width, canvas.height) * OPTIONS.radius * (smallQ.matches ? 1.2 : 1));
    gl.uniform1f(U.uLayers, smallQ.matches ? Math.min(5, OPTIONS.layers) : OPTIONS.layers);
  };

  const render = () => {
    tilt[0] += (tiltTarget[0] - tilt[0]) * 0.06; tilt[1] += (tiltTarget[1] - tilt[1]) * 0.06;
    gl.uniform1f(U.uTime, t * OPTIONS.speed * 2);
    gl.uniform2f(U.uTilt, tilt[0] * OPTIONS.cursorTilt, tilt[1] * OPTIONS.cursorTilt);
    const hero = host.parentElement.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -hero.top / Math.max(1, hero.height * 0.85)));
    canvas.style.opacity = (1 - p).toFixed(3);
    gl.uniform1f(U.uShrink, p);
    gl.uniform1f(U.uGrainT, Math.floor(t * OPTIONS.grainRate));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  function drawOnce() { if (host) render(); }
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = last ? (now - last) / 1000 : 0; last = now;
    if (dt > 0 && dt < 0.25) t += dt;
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
    visible.observe(host.parentElement);
    size(); drawOnce();
  };
  d.querySelectorAll('.route').forEach((r) => new MutationObserver(attach).observe(r, { attributes: true, attributeFilter: ['hidden'] }));
  addEventListener('resize', () => { size(); drawOnce(); });
  if (smallQ.addEventListener) smallQ.addEventListener('change', size);
  if (reduceQ.addEventListener) reduceQ.addEventListener('change', () => (reduceQ.matches ? (stop(), drawOnce()) : start()));
  addEventListener('pointermove', (e) => {
    if (!host || !OPTIONS.cursorInteraction || e.pointerType === 'touch') return;
    const r = host.getBoundingClientRect();
    if (e.clientY > r.bottom) return;
    tiltTarget = [(e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2];
  }, { passive: true });
  /* scroll changes the shrink value; redraw when still (reduced motion) */
  addEventListener('scroll', () => { if (!running) drawOnce(); }, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); host && host.classList.remove('has-gl'); });

  size();
  attach();
  readColours();
})();
