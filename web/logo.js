// The SceneDub.ai logo from brand/scenedub-logo.html. Same S, size, position and glow as that file; only the faint tips and the purple are a little stronger.
window.SceneDubLogo = (() => {
  const DARK = [[240, 244, 255], [0, 200, 255], [140, 108, 205]], LIGHT = [[12, 14, 19], [0, 130, 200], [112, 80, 185]];
  const hue = (p, PAL = DARK) => { const i = p < .5 ? 0 : 1, t = p < .5 ? p * 2 : (p - .5) * 2; return PAL[i].map((v, k) => v + (PAL[i + 1][k] - v) * t); };
  // One strand of the S, centred on 0,0. h is the height of the S; the original was drawn at about 72px.
  function sRow(p, i, T, h, { amp = 1, freq: more = 0, wide = 1 } = {}) {
    const zone = h * .68, k = h / 72, env = Math.sin(p * Math.PI), lobe = Math.abs(Math.sin(2 * Math.PI * p)) ** 2.2;
    const mid = -zone * .2 * Math.sin(2 * Math.PI * p), w = zone * .6 * (.52 + .48 * Math.sqrt(env)) * wide;
    const a = 1.3 * k * (.28 + .72 * env) * amp, f = 2.6 + .28 * Math.sin(p * 4.7 + 1.3) + more, pts = [];
    for (let j = 0; j < 50; j++) { const t = j / 49; pts.push([mid - w / 2 + t * w, -h / 2 + p * h + a * Math.sin(f * Math.PI * 2 * t + p * 9.2 + T * 1.85 + i * .04)]); }
    return { pts, alpha: .64 + .36 * lobe, lw: .85 * (.45 + .55 * env) };
  }
  function draw(cv) {
    const tone = document.documentElement.classList.contains('dark') ? '' : 'light', own = getComputedStyle(cv).color, flat = tone === 'flat';
    const cap = +cv.dataset.cap, g = cv.getContext('2d'), dpr = devicePixelRatio || 1, over = Math.ceil(2 / dpr), snap = v => Math.round(v * dpr) / dpr;
    g.font = "400 100px Audiowide,system-ui,sans-serif";
    const size = 100 * cap / (g.measureText('H').actualBoundingBoxAscent || 72), font = `400 ${size}px Audiowide,system-ui,sans-serif`;
    const h = cap * 1.85, zone = h * .68, pad = Math.ceil(tone ? 1 : h * .16);
    // Leave room for the widest strand, so that no edge of the S is cut off.
    const reach = Math.max(...Array.from({ length: 80 }, (_, i) => sRow(i / 79, i, 0, h)).flatMap(r => [-r.pts[0][0], r.pts[49][0]])), mid = snap(pad + reach + .5);
    g.font = font; const w1 = g.measureText('cenedub').width, w2 = g.measureText('.ai').width;
    const x0 = snap(mid + zone * .65), W = x0 + w1 + w2 + 1, base = snap(pad + h / 2 + cap / 2), H = h + pad * 2;
    // The canvas covers whole screen pixels and is drawn at a whole multiple of them, so the browser never stretches it.
    const wide = Math.ceil(W * dpr), high = Math.ceil(H * dpr);
    cv.width = wide * over; cv.height = high * over; cv.style.width = wide / dpr + 'px'; cv.style.height = high / dpr + 'px';
    // The glow needs room around the logo; pull it back so the logo stays put when the theme changes.
    cv.style.margin = `${1 - pad}px 0 ${1 - pad}px ${1 - pad}px`;
    g.scale(dpr * over, dpr * over); g.font = font;
    const strands = c => { for (let i = 0; i < 80; i++) {
      const p = i / 79, r = sRow(p, i, 0, h);
      c.beginPath(); r.pts.forEach(([x, y], n) => n ? c.lineTo(mid + x, pad + h / 2 + y) : c.moveTo(mid + x, pad + h / 2 + y));
      c.strokeStyle = flat ? own : `rgba(${hue(p, tone === 'light' ? LIGHT : DARK).map(Math.round)},${r.alpha * .92})`; c.lineWidth = Math.max(r.lw * h / 72, .62); c.stroke();
    } };
    // The original's soft glow, on dark only. A browser without canvas filters simply shows no glow.
    if (!tone && 'filter' in g) {
      const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height;
      const c = s.getContext('2d'); c.scale(dpr * over, dpr * over); strands(c);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      for (const [blur, a] of [[10, .35], [5, .24], [2, .17], [.8, .11]]) { g.filter = `blur(${blur * h / 72 * dpr * over}px)`; g.globalAlpha = a; g.drawImage(s, 0, 0); }
      g.restore();
    }
    strands(g);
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
