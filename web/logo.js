// The SceneDub.ai logo from brand/scenedub-logo.html. The S stands on the same baseline as the letters.
window.SceneDubLogo = (() => {
  const DARK = [[240, 244, 255], [0, 200, 255], [123, 94, 167]], LIGHT = [[12, 14, 19], [0, 130, 200], [123, 94, 167]];
  const hue = (p, PAL = DARK) => { const i = p < .5 ? 0 : 1, t = p < .5 ? p * 2 : (p - .5) * 2; return PAL[i].map((v, k) => v + (PAL[i + 1][k] - v) * t); };
  // One strand of the S, centred on 0,0. h is the height of the S; the original was drawn at about 72px.
  function sRow(p, i, T, h, { amp = 1, freq: more = 0, wide = 1 } = {}) {
    const zone = h * .68, k = h / 72, env = Math.sin(p * Math.PI), lobe = Math.abs(Math.sin(2 * Math.PI * p)) ** 2.2;
    const mid = -zone * .2 * Math.sin(2 * Math.PI * p), w = zone * .6 * (.52 + .48 * Math.sqrt(env)) * wide;
    const a = 1.3 * k * (.28 + .72 * env) * amp, f = 2.6 + .28 * Math.sin(p * 4.7 + 1.3) + more, pts = [];
    for (let j = 0; j < 50; j++) { const t = j / 49; pts.push([mid - w / 2 + t * w, -h / 2 + p * h + a * Math.sin(f * Math.PI * 2 * t + p * 9.2 + T * 1.85 + i * .04)]); }
    return { pts, alpha: .48 + .52 * lobe, lw: .85 * (.45 + .55 * env) };
  }
  function draw(cv) {
    const tone = document.documentElement.classList.contains('dark') ? '' : 'light', own = getComputedStyle(cv).color, flat = tone === 'flat';
    const cap = +cv.dataset.cap, g = cv.getContext('2d'), dpr = devicePixelRatio || 1, over = Math.ceil(2 / dpr), snap = v => Math.round(v * dpr) / dpr;
    g.font = "400 100px Audiowide,system-ui,sans-serif";
    const size = 100 * cap / (g.measureText('H').actualBoundingBoxAscent || 72), font = `400 ${size}px Audiowide,system-ui,sans-serif`;
    const h = cap * 1.62, zone = h * .68, pad = 1, drop = cap * .13;
    // Leave room for the widest strand, so that no edge of the S is cut off.
    const reach = Math.max(...Array.from({ length: 80 }, (_, i) => sRow(i / 79, i, 0, h)).flatMap(r => [-r.pts[0][0], r.pts[49][0]])), mid = snap(pad + reach + .5);
    g.font = font; const w1 = g.measureText('cenedub').width, w2 = g.measureText('.ai').width;
    const x0 = snap(mid + zone * .44 + cap * .26 - pad), W = x0 + w1 + w2 + pad, base = snap(h - drop + pad), H = base + Math.max(drop, h - base) + pad * 2;
    // The canvas covers whole screen pixels and is drawn at a whole multiple of them, so the browser never stretches it.
    const wide = Math.ceil(W * dpr), high = Math.ceil(H * dpr);
    cv.width = wide * over; cv.height = high * over; cv.style.width = wide / dpr + 'px'; cv.style.height = high / dpr + 'px';
    g.scale(dpr * over, dpr * over); g.font = font;
    for (let i = 0; i < 80; i++) {
      const p = i / 79, r = sRow(p, i, 0, h);
      g.beginPath(); r.pts.forEach(([x, y], n) => n ? g.lineTo(mid + x, pad + h / 2 + y) : g.moveTo(mid + x, pad + h / 2 + y));
      g.strokeStyle = flat ? own : `rgba(${hue(p, tone === 'light' ? LIGHT : DARK).map(Math.round)},${r.alpha * .92})`; g.lineWidth = Math.max(r.lw * h / 72, .62); g.stroke();
    }
    g.fillStyle = flat ? own : tone === 'light' ? '#0c0e13' : '#f0f4ff'; g.fillText('cenedub', x0, base);
    g.fillStyle = flat ? own : tone === 'light' ? '#0082c8' : '#00c8ff'; g.fillText('.ai', x0 + w1, base);
  }
  const all = () => document.querySelectorAll('canvas.logo').forEach(draw);
  // Draw again when the zoom or the screen changes.
  const watch = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { all(); watch(); }, { once: true });
  watch();
  document.fonts.load("400 48px Audiowide").catch(() => {}).finally(all);
  return { sRow, hue, all };
})();
