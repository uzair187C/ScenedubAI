// The 3D landscape, built from the demo's real audio. One WebGL renderer draws it and copies it to the page.
import * as THREE from './vendor/three.slim.js';
const S = window.SOUND, Desk = window.Desk, NB = S.bands, FPS = S.fps;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tone = n => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const h = c.fillStyle; return new THREE.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); };
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setScissorTest(true); let RW = 0, RH = 0;
const views = [];
const watch = new IntersectionObserver(es => es.forEach(e => { const v = views.find(v => v.cv === e.target); if (v) v.seen = e.isIntersecting; }), { rootMargin: '80px' });
function view(cv, scene, cam, step, cap = 1.75) { const v = { cv, g: cv.getContext('2d'), scene, cam, step, cap, seen: false }; views.push(v); watch.observe(cv); return v; }
function paint(v, ms) {
  const k = Math.min(v.cap, devicePixelRatio || 1), w = Math.round(v.cv.clientWidth * k), h = Math.round(v.cv.clientHeight * k); if (!w || !h) return;
  if (v.cv.width !== w || v.cv.height !== h) { v.cv.width = w; v.cv.height = h; v.cam.aspect = w / h; v.cam.updateProjectionMatrix(); }
  if (w > RW || h > RH) renderer.setSize(RW = Math.max(w, RW), RH = Math.max(h, RH), false);
  v.step(ms, w / h); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(v.scene, v.cam);
  v.g.clearRect(0, 0, w, h); v.g.drawImage(renderer.domElement, 0, RH - h, w, h, 0, 0, w, h);
}
const mixAt = (a, w, x, y) => { const h = a.length / w, x0 = Math.min(w - 1, Math.max(0, Math.floor(x))), y0 = Math.min(h - 1, Math.max(0, Math.floor(y))), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), u = x - x0, v = y - y0, q = (i, j) => a[j * w + i]; return (q(x0, y0) * (1 - u) + q(x1, y0) * u) * (1 - v) + (q(x0, y1) * (1 - u) + q(x1, y1) * u) * v; };
const mats = [], recolour = () => mats.forEach(f => f());
new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const ease = u => u < 0 ? 0 : u > 1 ? 1 : 1 - (1 - u) ** 4;

/* The scene as a landscape: time runs left to right, low sounds at the front, high sounds at the back. */
export function landscape(cv, labels) {
  const COLS = 400, ROWS = 58, W = 34, D = 13, pos = [], base = [], room = [], idx = [];
  const X = c => (c / (COLS - 1) - .5) * W, Z = r => D / 2 - r / (ROWS - 1) * D;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = c / (COLS - 1) * S.len, b = r / (ROWS - 1) * (NB - 1), q = mixAt(S.room, NB, b, t * S.roomfps) / 99, tg = t - S.glass.at, gl = tg >= 0 && tg < 2.1 ? mixAt(S.glass.b, NB, b, tg * 10) / 99 : 0;
    for (const top of [1, 0]) { pos.push(X(c), top, Z(r)); base.push(t); room.push(q * q * 1.15 + gl * gl * 1.9); }
    if (c < COLS - 1) { const i = (r * COLS + c) * 2; idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); }
  }
  const N = pos.length / 3, geo = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  geo.setAttribute('position', F(pos, 3)); geo.setAttribute('t', F(base, 1)); geo.setAttribute('room', F(room, 1)); geo.setIndex(idx);
  for (const n of ['a', 'b', 'wa', 'wb']) geo.setAttribute(n, F(N, 1));
  const U = { mixer: { value: 1 }, gain: { value: new THREE.Vector3(1, 1, 1) }, scene: { value: 1 }, now: { value: -1 }, reach: { value: 25 }, ground: { value: null }, grey: { value: null }, c0: { value: null }, c1: { value: null }, c2: { value: null }, flat_: { value: 0 } };
  const colour = () => { U.ground.value = tone('--land'); U.grey.value = tone('--land-line'); U.c0.value = tone('--elder'); U.c1.value = tone('--girl'); U.c2.value = tone('--mother'); }; colour(); mats.push(colour);
  const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute float t, room, a, b, wa, wb; uniform float mixer, scene; uniform vec3 gain; varying float d, vt, tint, far; varying vec3 who;
    vec3 pick(float w){ return vec3(1. - step(.5, w), step(.5, w) * (1. - step(1.5, w)), step(1.5, w)); }
    void main(){ vec3 pa = pick(wa), pb = pick(wb); float va = a * dot(pa, gain) * (1. - mixer), vb = b * dot(pb, gain) * mixer, voice = va + vb, h = room * scene + voice; who = va > vb ? pa : pb;
      tint = smoothstep(.04, .34, voice); vt = t; vec3 p = position; p.y = p.y * h - (1. - position.y) * .5; d = (1. - position.y) * (h + .5); vec4 m = modelViewMatrix * vec4(p, 1.); far = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 ground, grey, c0, c1, c2; uniform float now, reach; varying float d, vt, tint, far; varying vec3 who;
    void main(){ vec3 c = mix(grey, c0 * who.x + c1 * who.y + c2 * who.z, tint); float px = max(fwidth(d), 1e-4), line = 1. - smoothstep(.6, 1.7, d / px), fog = smoothstep(reach - 7., reach + 15., far);
      float at = now < 0. ? 0. : exp(-pow((vt - now) * 3.2, 2.)); line *= mix(1., .16, fog); vec3 fill = mix(ground, c, (tint * .34 + at * .16) * exp(-d * 1.5));
      gl_FragColor = vec4(mix(fill, mix(c, vec3(1.) * step(.5, 1. - ground.x) + c * step(.5, ground.x), at * .45), clamp(line * (.75 + tint * .25 + at), 0., 1.)), 1.); }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; const scene = new THREE.Scene(), spin = new THREE.Group(); spin.add(mesh); scene.add(spin);
  const cam = new THREE.PerspectiveCamera(30, 2, .1, 100);
  const peaks = {}; let from = 0;
  function load(first) {
    const { a, b, wa, wb } = geo.attributes, V = S.voice[Desk.lang];
    if (!first) { const k = ease(from ? (performance.now() - from) / 1100 : 1); for (let i = 0; i < N; i++) if (k > .5) { a.array[i] = b.array[i]; wa.array[i] = wb.array[i]; } }
    b.array.fill(0);
    for (const l of V) {
      const w = Desk.flat ? 0 : Desk.WHO.indexOf(l.who), h = Desk.flat ? .55 : 1; let best = [0, 0, 0];
      for (let c = 0; c < COLS; c++) { const t = c / (COLS - 1) * S.len - l.at; if (t < -.5 || t > l.dur + .5) continue;
        for (let r = 0; r < ROWS; r++) { const i = (r * COLS + c) * 2, on = t < 0 || t > l.dur ? 0 : 1, e = on * mixAt(l.b, NB, r / (ROWS - 1) * (NB - 1), t * FPS) / 99, y = Math.max(0, e - .28) ** 1.35 * 5.2 * h * Math.min(1, t * 9, (l.dur - t) * 7); wb.array[i] = wb.array[i + 1] = w; if (on) { b.array[i] = b.array[i + 1] = Math.max(0, y); if (y > best[0]) best = [y, X(c), Z(r)]; } } }
      peaks[l.at] = best;
    }
    if (first) { a.array.set(b.array); wa.array.set(wb.array); }
    for (const x of [a, b, wa, wb]) x.needsUpdate = true; from = first ? 0 : performance.now();
    labels.innerHTML = V.map(l => `<span style="--c:var(--${l.who})" data-at="${l.at}">${window.NAMES[l.who]}</span>`).join('') + `<span style="--c:var(--land-line)" data-at="glass">Breaking glass</span>`;
  }
  load(true); let was = Desk.lang + Desk.flat; Desk.on(() => { const k = Desk.lang + Desk.flat; if (k !== was) { was = k; load(); } });
  let az = -.32, el = .5, vaz = 0, held = null, mine = false; const g = { elder: 1, girl: 1, mother: 1, room: 1 }, p = new THREE.Vector3();
  cv.addEventListener('pointerdown', e => { held = [e.clientX, e.clientY]; mine = true; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!held) return; vaz = (e.clientX - held[0]) * .005; az += vaz; el += (e.clientY - held[1]) * .003; held = [e.clientX, e.clientY]; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { held = null; });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (k) { e.preventDefault(); mine = true; az += k[0]; el += k[1]; } });
  return view(cv, scene, cam, (ms, ratio) => {
    if (!held) { az += vaz; vaz *= .92; } az = Math.min(1.15, Math.max(-1.15, az)); el = Math.min(1.25, Math.max(.2, el));
    const r = cv.getBoundingClientRect(), roll = still || mine ? 0 : (r.top + r.height / 2 - innerHeight / 2) / innerHeight * .5, sway = still || mine ? 0 : Math.sin(ms / 5200) * .1, A = az + sway + roll, far = 27 * Math.max(1, Math.min(1.35, 1.75 / ratio)); U.reach.value = far;
    cam.position.set(Math.sin(A) * Math.cos(el) * far, Math.sin(el) * far + .5, Math.cos(A) * Math.cos(el) * far); cam.lookAt(0, .6, 0);
    U.mixer.value = from ? ease((performance.now() - from) / 1100) : 1; U.now.value = Desk.playing || Desk.now() > 0 ? Desk.now() : -1;
    for (const id in g) g[id] += ((Desk.mute[id] ? 0 : id === 'room' && Desk.flat ? .25 : 1) - g[id]) * .12;
    U.gain.value.set(g.elder, g.girl, g.mother); U.scene.value = g.room;
    cam.updateMatrixWorld();
    for (const s of labels.children) { const q = s.dataset.at === 'glass' ? [1.7, (S.glass.at / S.len - .5) * W + .3, -D * .42] : peaks[s.dataset.at]; p.set(q[1], q[0] + .5, q[2]).project(cam); s.style.transform = `translate(${((p.x + 1) / 2 * r.width).toFixed(1)}px,${((1 - p.y) / 2 * r.height).toFixed(1)}px) translate(-50%,-100%)`; s.style.opacity = Math.abs(p.x) * r.width / 2 > r.width / 2 - 56 || p.z > 1 ? 0 : 1; }
  }, 1.5);
}

function loop(ms) { requestAnimationFrame(loop); if (document.hidden) return; for (const v of views) if (v.seen) paint(v, ms); }
export const run = () => requestAnimationFrame(loop);
