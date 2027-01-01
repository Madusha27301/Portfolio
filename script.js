'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Photo galleries ---------- */
const IMG = 'assets/img/';
const GALLERY = {
  cba25: [7, 'Colombo Business Analytics Forum 2025'], cba24: [7, 'Colombo Business Analytics Forum 2024'],
  paper: [7, 'ICBI 2025 conference'], dx: [4, 'DataXplore 2025'], env: [5, 'Envision’24'],
  codegen: [3, 'CodeGen International visit'], mas: [2, 'MAS Intimates Thurulie visit'], link: [2, 'Link Natural Products visit'],
  teejay: [1, 'Teejay Lanka visit'], toyota: [2, 'Toyota Lanka visit'], soba: [1, 'SOBA executive board 2025'],
  powerbi: [1, 'Power BI sales dashboard'], tableau: [1, 'Tableau Superstore dashboard'], reviews: [1, 'Review word cloud'],
};
// Height is fixed in the strips, so the browser needs each ratio up front to avoid jumps.
const RATIO = { cba25: [1.5, 1.5, 1.5, 1.5, 1.78, 1.5, .667], cba24: [1.5, 1.78, 1.78, 1.5, 1.57, 1.78, 1.86] };

for (const strip of $$('[data-strip]')) {
  const k = strip.dataset.strip, p = document.createElement('p');
  p.textContent = strip.dataset.label; strip.append(p);
  for (let i = 1; i <= GALLERY[k][0]; i++) {
    const b = document.createElement('button'), im = new Image();
    b.type = 'button'; b.dataset.g = k; b.dataset.i = i - 1;
    b.style.aspectRatio = RATIO[k][i - 1];
    im.loading = 'lazy'; im.alt = `${GALLERY[k][1]}, photo ${i}`; const r = RATIO[k][i - 1];
    im.sizes = `max(${240 * r | 0}px, ${34 * r | 0}vw)`;
    im.srcset = `${IMG}${k}-${i}-s.webp ${r < 1 ? 667 : 800}w, ${IMG}${k}-${i}.webp ${r < 1 ? 1067 : 1600}w`;
    b.append(im); strip.append(b);
  }
  // Drag to scroll with a mouse; touch and trackpads already scroll natively.
  let x0 = null, s0 = 0, moved = false;
  strip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { x0 = e.clientX; s0 = strip.scrollLeft; moved = false; } });
  addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 5) moved = true; strip.scrollLeft = s0 - d; });
  addEventListener('pointerup', () => { x0 = null; });
  strip.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

const box = $('#box'), boxImg = $('#box-img');
let gKey = '', gI = 0;
function showPhoto(i) {
  const [n, title] = GALLERY[gKey];
  gI = (i + n) % n;
  boxImg.src = `${IMG}${gKey}-${gI + 1}.webp`;
  boxImg.alt = `${title}, photo ${gI + 1} of ${n}`;
  $('#box-n').textContent = n > 1 ? `${title}, ${gI + 1} of ${n}` : title;
  $('#box-prev').hidden = $('#box-next').hidden = n < 2;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-g]');
  if (!b) return;
  gKey = b.dataset.g; showPhoto(+(b.dataset.i || 0)); box.showModal(); root.style.overflow = 'hidden';
});
box.addEventListener('close', () => { root.style.overflow = ''; boxImg.removeAttribute('src'); });
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') showPhoto(gI + 1); if (e.key === 'ArrowLeft') showPhoto(gI - 1); });
$('#box-close').onclick = () => box.close();
$('#box-prev').onclick = () => showPhoto(gI - 1);
$('#box-next').onclick = () => showPhoto(gI + 1);

/* ---------- Navigation, filter, form ---------- */
const menu = $('#menu'), burger = $('#burger');
const setMenu = o => { menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
burger.onclick = () => setMenu(!menu.classList.contains('open'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = $(`#menu a[href="#${e.target.id}"]`);
  if (a) a.classList.toggle('here', e.isIntersecting);
}), { rootMargin: '-45% 0px -54% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

$('.filters').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('.filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const go = () => $$('.proj').forEach(p => { p.hidden = b.dataset.f !== 'all' && !p.dataset.c.split(' ').includes(b.dataset.f); });
  go();
});

$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#f-name').value.trim(), msg = $('#f-msg').value.trim();
  location.href = `mailto:madushadeshan27301@gmail.com?subject=${encodeURIComponent('Hello from ' + name)}&body=${encodeURIComponent(msg + '\n\n' + name)}`;
  $('#f-hint').textContent = 'If your email app didn’t open, write to madushadeshan27301@gmail.com.';
});
$('#year').textContent = new Date().getFullYear();

/* ---------- Regression chart (Table 4 of the paper) ---------- */
const COEF = [
  ['Debt-to-equity', [['Return on assets', -3.724, 1.4236], ['Return on equity', -7.0451, 2.4593]]],
  ['Interest coverage', [['Return on assets', 3.4179, .644], ['Return on equity', 3.7405, .8422]]],
  ['Firm size (assets)', [['Return on assets', 2.3658, .6403], ['Return on equity', 5.4372, 1.0922]]],
];
function drawCoef() {
  const svg = $('#coef'), W = svg.clientWidth, H = 330; if (!W) return;
  const X = v => 8 + (v + 10.5) / 20 * (W - 16);
  let o = `<line x1="${X(0)}" x2="${X(0)}" y1="0" y2="${H - 24}" stroke="currentColor" stroke-width="2"/>`;
  COEF.forEach(([name, rows], g) => {
    const y = g * 102 + 16, neg = rows[0][1] < 0;
    o += `<text x="${X(0) + (neg ? 12 : -12)}" y="${y + 27}" text-anchor="${neg ? 'start' : 'end'}" fill="currentColor" font-weight="750">${name}</text>`;
    rows.forEach(([lab, v, se], i) => {
      const yy = y + 14 + i * 42, c = neg ? 'var(--red)' : 'currentColor';
      o += `<line x1="${X(v - se)}" x2="${X(v + se)}" y1="${yy}" y2="${yy}" stroke="${c}" stroke-width="3"/><circle cx="${X(v)}" cy="${yy}" r="8" fill="${c}"/>` +
        `<text x="${X(0) + (neg ? -12 : 12)}" y="${yy + 25}" text-anchor="${neg ? 'end' : 'start'}" fill="var(--soft)" font-size="13.5">${lab} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}</text>`;
    });
  });
  o += `<text x="${X(0) - 12}" y="${H - 4}" text-anchor="end" fill="var(--soft)" font-size="14">Lowers profit</text><text x="${X(0) + 12}" y="${H - 4}" fill="var(--soft)" font-size="14">Raises profit</text>`;
  svg.innerHTML = o;
}
const coefSize = new ResizeObserver(drawCoef); coefSize.observe($('#coef'));

/* ---------- The dots ---------- */
const story = $('.story'), stage = $('.stage'), canvas = $('#dots'), labels = $('#labels'), panels = $$('.panel');
const N = 9569, LEFT = 1892;
const raw = Uint8Array.from(atob(PORTRAIT.d), c => c.charCodeAt(0));
const dv = new DataView(raw.buffer);
const narrow = () => innerWidth <= 900;
const isDark = () => root.dataset.theme === 'dark';
let W = 0, H = 0, sets = [], notes = [];

/* Each layout returns x, y, radius, redness for every dot, plus its labels. */
function region() {
  return narrow() ? { x: 24, y: 96, w: W - 48, h: H * .43 } : { x: W * .5, y: H * .17, w: W * .455, h: H * .68 };
}
function portrait() {
  const a = new Float32Array(N * 4), span = PORTRAIT.y1 - PORTRAIT.y0;
  const h = narrow() ? Math.min(H - heroEnd() + 6, W * 1.2 * span) : Math.min(H * .9, W * .56 * span);
  const S = h / span, ox = narrow() ? (W - S) / 2 : W * .735 - S / 2, oy = H + 3 - h - PORTRAIT.y0 * S, dark = isDark();
  for (let i = 0; i < N; i++) {
    const ink = raw[i * 6 + 4], tie = ink & 1;
    const v = dark ? raw[i * 6 + 5] / 255 : (ink >> 1) / 127;
    a[i * 4] = ox + dv.getUint16(i * 6, true) / 65535 * S;
    a[i * 4 + 1] = oy + dv.getUint16(i * 6 + 2, true) / 65535 * S;
    a[i * 4 + 2] = PORTRAIT.g * S * .64 * (tie ? .8 : Math.max(.12, v));
    a[i * 4 + 3] = tie;
  }
  return [a, []];
}
function heroEnd() { const n = $('.hero').lastElementChild, l = n.offsetHeight ? n : n.previousElementSibling; return $('.hero').offsetTop + l.offsetTop + l.offsetHeight + 10; }
function churn() {
  const a = new Float32Array(N * 4), b = region(), R = Math.min(b.w * (narrow() ? .34 : .5), b.h / 2);
  const cx = narrow() ? b.x + R : b.x + b.w / 2, cy = b.y + b.h / 2, r = R / Math.sqrt(N);
  for (let i = 0; i < N; i++) {
    const d = R * Math.sqrt((i + .5) / N), t = i * 2.399963;
    a.set([cx + d * Math.cos(t), cy + d * Math.sin(t), r * .74, i < LEFT ? 1 : 0], i * 4);
  }
  if (narrow()) return [a, [[cx + R + 14, cy - 34, 'row hot', '1,892', 'left'], [cx + R + 14, cy + 34, 'row', '7,677', 'stayed']]];
  const k = R * .7071;
  return [a, [[Math.min(cx + k + 24, W - 120), cy + k + 6, 'row', '7,677', 'stayed'], [cx - k - 24, cy + k + 6, 'end hot', '1,892', 'left']]];
}
/* Bars packed with dots: the area of every bar is its exact share of N. */
function bars(vals, hot, across) {
  const a = new Float32Array(N * 4), sum = vals.reduce((p, v) => p + v, 0), m = vals.length, b = region();
  const pad = across ? { x: b.x + 62, y: b.y, w: b.w - 128, h: b.h } : { x: b.x, y: b.y + 34, w: b.w, h: b.h - 64 };
  const len = across ? pad.w : pad.h, slot = (across ? pad.h : pad.w) / m, thick = slot * .8, out = [];
  let n = vals.map(v => Math.round(N * v / sum)); n[m - 1] += N - n.reduce((p, v) => p + v, 0);
  const g = Math.sqrt(len * thick / Math.max(...n)), cols = Math.max(1, Math.floor(thick / g));
  const fit = Math.min(1, len / (Math.ceil(Math.max(...n) / cols) * g));
  let i = 0;
  n.forEach((c, k) => {
    const s0 = (across ? pad.y : pad.x) + k * slot + (slot - cols * g) / 2;
    for (let j = 0; j < c; j++, i++) {
      const u = s0 + (j % cols + .5) * g, v = (Math.floor(j / cols) + .5) * g * fit;
      a.set([across ? pad.x + v : u, across ? u : pad.y + pad.h - v, g * .37, k === hot ? 1 : 0], i * 4);
    }
    out.push({ mid: s0 + cols * g / 2, end: Math.ceil(c / cols) * g * fit });
  });
  return [a, out, pad];
}
function reviews() {
  const v = [30.8, 17.3, 14.4, 9.2, 28.2], nm = ['5 stars', '4 stars', '3 stars', '2 stars', '1 star'];
  const [a, o, p] = bars(v, 4, true);
  return [a, o.flatMap((q, i) => [[p.x - 10, q.mid, 'end', '', nm[i]], [p.x + q.end + 10, q.mid, 'row' + (i === 4 ? ' hot' : ''), v[i] + '%', '']])];
}
function sales() {
  const v = [.31, .37, .52, .83];
  const [a, o, p] = bars(v, 3, false);
  return [a, o.flatMap((q, i) => [[q.mid, p.y + p.h - q.end - 38, 'mid' + (i === 3 ? ' hot' : ''), '$' + v[i].toFixed(2) + 'bn', ''], [q.mid, p.y + p.h + 8, 'mid', '', String(2013 + i)]])];
}

const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
if (!gl) { // No WebGL: show the real photo and keep the text.
  const im = new Image(); im.src = 'profile.jpg'; im.alt = 'Madusha Deshan'; im.className = 'fallback'; canvas.replaceWith(im);
}
let prog, U = {}, bufs = [], seedBuf;
const VS = `attribute vec4 A,B;attribute float s;uniform float t,dpr,time,live;uniform vec2 res;uniform vec3 mouse;uniform float mouseR;varying float c,px;
void main(){float k=clamp(t*1.7-s*.7,0.,1.);k=k*k*(3.-2.*k);vec2 p=mix(A.xy,B.xy,k);
float h=sin(k*3.14159),q=s*251.3;p+=h*(30.+90.*fract(s*17.3))*vec2(cos(q),sin(q));
p+=live*.5*vec2(sin(time*1.3+q),cos(time*1.1+q*1.7));
vec2 d=p-mouse.xy;float l=length(d)+.001,f=max(0.,1.-l/mouseR);p+=d/l*f*f*mouseR*.6*mouse.z;
float r=mix(A.z,B.z,k);c=mix(A.w,B.w,k);px=r*2.*dpr+1.5;gl_PointSize=px;
gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`;
const FS = `precision mediump float;uniform vec3 ink,red;varying float c,px;
void main(){float d=length(gl_PointCoord-.5)*px,a=clamp(px*.5-.25-d,0.,1.);if(a<=0.)discard;gl_FragColor=vec4(mix(ink,red,c)*a,a);}`;
function initGL() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  for (const u of ['t', 'dpr', 'time', 'live', 'res', 'mouse', 'mouseR', 'ink', 'red']) U[u] = gl.getUniformLocation(prog, u);
  for (const k of ['A', 'B', 's']) { U['a' + k] = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(U['a' + k]); }
  const seeds = new Float32Array(N); for (let i = 0; i < N; i++) seeds[i] = (i * .61803398875) % 1;
  seedBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  gl.vertexAttribPointer(U.as, 1, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  bufs = [0, 1, 2, 3, 4].map(() => gl.createBuffer());
}
function scatter() {
  const a = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) a.set([(i * .7548776662 % 1) * W, (i * .5698402910 % 1) * H, 1.1, 0], i * 4);
  return a;
}
const rgb = v => { const h = getComputedStyle(root).getPropertyValue(v).trim(); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
function layout() {
  W = stage.clientWidth; H = stage.clientHeight;
  const all = [portrait(), churn(), reviews(), sales()];
  sets = all.map(x => x[0]); notes = all.map(x => x[1]); shown = -1;
  if (!gl) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height);
  [...sets, scatter()].forEach((a, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[i]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); });
  gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.mouseR, Math.min(95, W * .1)); gl.uniform2f(U.res, W, H);
  gl.uniform3fv(U.ink, rgb('--ink')); gl.uniform3fv(U.red, rgb('--red'));
}
let shown = -1;
function label(i, on) {
  if (i !== shown) {
    shown = i;
    labels.replaceChildren(...notes[i].map(([x, y, cls, big, small]) => {
      const d = document.createElement('div'); d.className = cls; d.style.left = x + 'px'; d.style.top = y + 'px';
      if (big) { const b = document.createElement('b'); b.textContent = big; d.append(b); } if (small) d.append(small);
      return d;
    }));
  }
  labels.classList.toggle('show', on);
}
let active = 0;
function setPanel(i) {
  if (i === active) return; active = i;
  panels.forEach((p, k) => { p.classList.toggle('on', k === i); p.inert = k !== i; });
}
panels.forEach((p, k) => { p.inert = k !== 0; });

const mouse = { x: -999, y: -999, z: 0, on: false };
stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = stage.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; });
stage.addEventListener('pointerleave', () => { mouse.on = false; });

let t0 = null, smooth = null, last = 0, raf = 0, visible = false;
function frame(now) {
  raf = visible ? requestAnimationFrame(frame) : 0;
  const len = story.offsetHeight - H, top = -story.getBoundingClientRect().top;
  const goal = clamp(top / len, 0, 1) * 3.45; // the last chart holds a moment before the page moves on
  smooth = smooth === null || calm.matches ? goal : smooth + (goal - smooth) * (1 - Math.exp((last - now) / 110));
  last = now;
  const s = Math.min(smooth, 3), i = Math.min(Math.floor(s), 2), t = calm.matches ? Math.round(s - i) : clamp((s - i - .22) / .62, 0, 1);
  const cur = i + (t > .5 ? 1 : 0);
  setPanel(cur); label(cur, t < .03 || t > .96);
  if (!gl) return;
  if (t0 === null) t0 = now;
  const intro = calm.matches || goal > .3 ? 1 : clamp((now - t0) / 1900, 0, 1);
  const from = intro < 1 ? 4 : i, to = intro < 1 ? 0 : i + 1;
  mouse.z += ((mouse.on && !calm.matches ? 1 : 0) - mouse.z) * .1;
  gl.bindBuffer(gl.ARRAY_BUFFER, bufs[from]); gl.vertexAttribPointer(U.aA, 4, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufs[to]); gl.vertexAttribPointer(U.aB, 4, gl.FLOAT, false, 0, 0);
  gl.uniform1f(U.t, intro < 1 ? intro : t); gl.uniform1f(U.time, now / 1000); gl.uniform1f(U.live, calm.matches ? 0 : 1);
  gl.uniform3f(U.mouse, mouse.x, mouse.y, mouse.z);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
}
if (gl) {
  initGL();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { initGL(); layout(); });
}
layout();
document.fonts.ready.then(layout);
const stageSize = new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) layout(); }); stageSize.observe(stage);
const onScreen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); });
onScreen.observe(story);

/* ---------- Theme ---------- */
const bar = $('meta[name=theme-color]');
const paint = () => { bar.content = isDark() ? '#0e0e0e' : '#ffffff'; };
paint();
$('#theme').onclick = e => {
  const flip = () => { root.dataset.theme = isDark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch (err) { /* private mode */ } paint(); layout(); };
  if (!document.startViewTransition || calm.matches) return flip();
  const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  document.startViewTransition(flip).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.3,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
};
