window.NAMES = { elder: 'Grandfather', girl: 'Granddaughter', mother: 'Mother', room: 'Rain and fire', glass: 'Breaking glass' };
{
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], S = window.SOUND, D = window.Desk, NAMES = window.NAMES;
const LANGS = [['en', 'English'], ['ur', 'Urdu'], ['ko', 'Korean'], ['zh', 'Chinese'], ['tr', 'Turkish']];
const TEXT = {
  en: ['The rain hasn’t stopped since morning.', 'Grandpa, what was that sound?', 'Only a glass. Stay by the fire!', 'Come, sit down. The tea is still warm.'],
  ur: ['صبح سے بارش رکی ہی نہیں۔', 'دادا جان، یہ کیسی آواز تھی؟', 'بس گلاس ٹوٹا ہے۔ آگ کے پاس رہو!', 'آؤ بیٹھو، چائے ابھی گرم ہے۔'],
  ko: ['아침부터 비가 그치질 않는구나.', '할아버지, 방금 무슨 소리예요?', '유리잔이 깨졌어. 불 옆에 있어!', '이리 와 앉아라. 차가 아직 따뜻하다.'],
  zh: ['从早上起，雨就没停过。', '爷爷，刚才是什么声音？', '只是杯子碎了。待在火边！', '来，坐下。茶还热着呢。'],
  tr: ['Yağmur sabahtan beri dinmedi.', 'Dede, bu ses neydi böyle?', 'Sadece bir bardak kırıldı. Ateşin yanında kalın!', 'Gel, otur. Çay hâlâ sıcak.'],
};
const FACTS = { elder: ['Low and slow', 'By the fire'], girl: ['High and quick', 'By the window'], mother: ['Warm and firm', 'In the next room'] };
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a closed wave shape from a list of loudness values, as an SVG path
const wave = (v, W, H, k = 1) => { const n = v.length - 1, y = (x, s) => (H / 2 + s * Math.max(.8, x / 99 * H / 2 * k)).toFixed(1), x = i => (i / n * W).toFixed(1); return 'M' + v.map((a, i) => `${x(i)} ${y(a, -1)}`).join('L') + 'L' + v.map((a, i) => `${x(i)} ${y(a, 1)}`).reverse().join('L') + 'Z'; };
const svg = (d, W, H, fill = '#fff') => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path fill="${fill}" d="${d}"/></svg>`;

const canvas = (cv, cap = 2) => { const k = Math.min(cap, devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h, k]; };

// ---- theme, menu, header -------------------------------------------------
const isDark = () => document.documentElement.dataset.theme === 'dark';
// The faint lines behind the headline are the demo's own rain, one second of it per line.
function weave() {
  const [g, w, h, k] = canvas($('weave')), W = S.wave, rows = Math.ceil(h / k / 17); g.strokeStyle = css('--land-line'); g.lineWidth = k;
  for (let r = 0; r < rows; r++) {
    const fade = g.createLinearGradient(0, 0, w, 0), a = isDark() ? .5 : .55; g.globalAlpha = a;
    for (const [p, o] of [[0, 1], [.2, .75], [.36, .12], [.64, .12], [.8, .75], [1, 1]]) fade.addColorStop(p, `color-mix(in srgb, ${css('--land-line')} ${o * 100}%, transparent)`);
    g.strokeStyle = fade; g.beginPath();
    for (let i = 0; i <= 160; i++) { const p = i / 160, v = W[(r * 25 + i) % W.length] / 99, y = (r + .5) * 17 * k - v * 13 * k + Math.sin(p * 5 + r * .22) * 9 * k; i ? g.lineTo(p * w, y) : g.moveTo(0, y); }
    g.stroke();
  }
}
const themed = () => { const k = isDark(); document.documentElement.classList.toggle('dark', k); $('theme').setAttribute('aria-label', k ? 'Switch to light theme' : 'Switch to dark theme'); window.SceneDubLogo.all(); weave(); };
$('theme').addEventListener('click', () => { const t = isDark() ? 'light' : 'dark', go = () => { window.setTheme(t); themed(); }; document.startViewTransition && !still ? document.startViewTransition(go) : go(); });
new MutationObserver(themed).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); themed();
const head = document.querySelector('header'), menu = o => { head.classList.toggle('open', o); $('burger').setAttribute('aria-expanded', o); };
$('burger').addEventListener('click', () => menu(!head.classList.contains('open'))); $('menu').addEventListener('click', () => menu(false));
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
const scrolled = () => head.classList.toggle('down', scrollY > 8); addEventListener('scroll', scrolled, { passive: true }); scrolled(); addEventListener('resize', weave);

// ---- studio --------------------------------------------------------------
$('cast').innerHTML = [...D.WHO.map(w => `<li><button type="button" data-mute="${w}" aria-pressed="false" style="--c:var(--${w})"><canvas data-bars="${w}" aria-hidden="true"></canvas><span><b>${NAMES[w]}</b><small>${FACTS[w][1]}</small></span><em>Mute</em></button></li>`), `<li><button type="button" data-mute="room" aria-pressed="false" style="--c:var(--room)"><canvas data-bars="room" aria-hidden="true"></canvas><span><b>Background</b><small>Never changed</small></span><em>Mute</em></button></li>`].join('');
$('rows').innerHTML = [...D.WHO, 'room', 'glass'].map(id => `<div class="row" id="row-${id}"><span>${NAMES[id]}</span><div class="lane">${id === 'room' ? svg(wave(S.wave, 1600, 46, 1), 1600, 46, 'var(--room)') : ''}</div></div>`).join('');
$('row-glass').querySelector('.lane').innerHTML = `<div style="position:absolute;inset-block:0;left:${S.glass.at / S.len * 100}%;width:${S.gwave.length / 25 / S.len * 100}%">${svg(wave(S.gwave, 200, 46), 200, 46, 'var(--room)')}</div>`;
all('.langs').forEach(el => { el.innerHTML = LANGS.map(([id, n]) => `<button type="button" data-l="${id}">${n}</button>`).join(''); el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) safe(D.setLang(b.dataset.l)); }); });
all('[data-flat]').forEach(b => b.addEventListener('click', () => safe(D.setFlat(b.dataset.flat === '1'))));
$('cast').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.mute, m = !D.mute[id]; D.setMute(id, m); if (id === 'room') D.setMute('glass', m); });
let problem = '';
function safe(p) { problem = ''; Promise.resolve(p).catch(() => { problem = 'The sound didn’t load. Check your connection and press play again.'; D.pause(); all('.wait').forEach(b => b.classList.remove('wait')); sync(); }); }
const toggle = () => { if (D.playing) return D.pause(); if (!D.playing) $('big').lastElementChild.textContent = 'Loading sound'; safe(D.play()); };
$('play').addEventListener('click', toggle); $('big').addEventListener('click', toggle); all('.js-play').forEach(b => b.addEventListener('click', toggle));
$('seek').addEventListener('input', e => safe(D.seek(+e.target.value)));

let drawn = '';
function sync() {
  const l = D.lang, key = l + D.flat;
  all('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l)); all('[data-flat]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.flat === '1') === D.flat));
  $('play').classList.toggle('on', D.playing); $('play').setAttribute('aria-label', D.playing ? 'Pause' : 'Play'); $('big').hidden = D.playing || D.now() > 0; $('big').lastElementChild.textContent = 'Play with sound';
  all('.js-play').forEach(b => { b.textContent = D.playing ? 'Pause' : 'Play the scene'; });
  all('[data-mute]').forEach(b => { const m = !!D.mute[b.dataset.mute]; b.setAttribute('aria-pressed', m); b.querySelector('em').textContent = m ? 'Muted' : 'Mute'; });
  for (const id of [...D.WHO, 'room', 'glass']) $('row-' + id).classList.toggle('muted', !!D.mute[id]);
  all('.cell').forEach(b => { const on = speaking(b); b.setAttribute('aria-pressed', on); if (!on) b.querySelector('.done').style.width = '0'; }); $('hearher').textContent = D.only === 'mother' ? 'Stop' : 'Hear her';
  if (key !== drawn) {
    drawn = key;
    for (const w of D.WHO) $(`row-${w}`).querySelector('.lane').innerHTML = S.voice[l].map((v, i) => v.who !== w ? '' : `<div class="clip" style="--c:${D.flat ? 'var(--room)' : `var(--${w})`};left:${v.at / S.len * 100}%;width:${v.dur / S.len * 100}%">${svg(wave(v.env, 300, 40), 300, 40)}<span lang="${l}">${TEXT[l][i]}</span></div>`).join('');
    steps();
  }
}

// ---- one voice, five languages ---------------------------------------------
const lineOf = (l, w) => S.voice[l].findIndex(v => v.who === w), TRI = '<svg class="p1" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z"/></svg><svg class="p2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>';
$('table').innerHTML = `<div class="langhead" aria-hidden="true"><span></span>${LANGS.map(([, n]) => `<span>${n}</span>`).join('')}</div>` + D.WHO.map(w => `<div class="voice" role="group" aria-label="${NAMES[w]}" style="--c:var(--${w})"><div class="name"><h3>${NAMES[w]}</h3><p>${FACTS[w][0]}</p></div>${LANGS.map(([l, n]) => { const i = lineOf(l, w), v = S.voice[l][i]; return `<button type="button" class="cell" data-w="${w}" data-in="${l}" aria-pressed="false" aria-label="${NAMES[w]} in ${n}"><b>${n}</b><span class="said" lang="${l}">${TEXT[l][i]}</span><span class="go">${TRI}<i class="shape">${svg(wave(v.env, 200, 40), 200, 40, 'currentColor')}<i class="done">${svg(wave(v.env, 200, 40), 200, 40, 'currentColor')}</i></i></span></button>`; }).join('')}</div>`).join('');
const speaking = b => D.only === b.dataset.w && D.lang === b.dataset.in;
$('table').addEventListener('click', e => { const b = e.target.closest('.cell'); if (!b) return; const stop = speaking(b); D.pause(); if (!stop) { D.setLang(b.dataset.in); safe(D.line(b.dataset.w)); } });

// ---- how it works, drawn from the demo -------------------------------------
function steps() {
  const V = S.voice[D.lang], env = new Array(321).fill(0), who = new Array(321).fill(''); V.forEach(l => l.env.forEach((e, i) => { const k = Math.round((l.at + i / S.fps) * 20); env[k] = Math.max(env[k] || 0, e); }));
  const room = Array.from({ length: 321 }, (_, i) => S.wave[Math.min(S.wave.length - 1, Math.round(i * 1.25))]), seg = (v, x0, x1, y, h, c) => `<path fill="${c}" transform="translate(${x0} ${y})" d="${wave(v, x1 - x0, h)}"/>`, box = s => `<svg viewBox="0 0 640 130" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
  const clips = (y, h, c) => V.map(l => seg(l.env, l.at / S.len * 640, (l.at + l.dur) / S.len * 640, y, h, c || `var(--${l.who})`)).join('');
  const dots = V.map(l => `<path fill="none" stroke="var(--${l.who})" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" d="${l.pitch.map((p, i) => p ? `${l.pitch[i - 1] && Math.abs(Math.log2(p / l.pitch[i - 1])) < .35 ? 'L' : 'M'}${((l.at + i / 20) / S.len * 640).toFixed(1)} ${(122 - Math.log2(p / 60) / Math.log2(8) * 116).toFixed(1)}h.1` : '').join('')}"/>`).join('');
  const other = D.lang === 'ko' ? 'en' : D.lang;
  $('steps').innerHTML = [
    ['Separate the sound', 'Speech is lifted away from the rain, the music and the room. Everything that isn’t speech is set aside, untouched.', box(clips(0, 62, 'var(--ink)') + seg(room, 0, 640, 72, 54, 'var(--room)'))],
    ['Work out who is speaking', 'Each line is matched to a character, including people who are off camera or in the next room.', box(clips(14, 102))],
    ['Translate to fit the moment', 'The new line has to mean the same thing and take about the same time to say.', `<div class="pairs"><span lang="ko" style="background:var(--ink);color:var(--bg)">${TEXT.ko[1]}</span><span lang="${other}" style="background:var(--girl)">${TEXT[other][1]}</span></div>`],
    ['Perform it again', 'A voice that suits the character says the line, following the pitch, pace and force of the original performance.', box(dots)],
    ['Put the scene back together', 'New voices return to their place in the room, at the right distance, over the original background.', box(seg(room, 0, 640, 8, 114, 'color-mix(in srgb,var(--room) 45%,transparent)') + clips(14, 102))],
  ].map(([h, p, v]) => `<li><div><h3>${h}</h3><p>${p}</p></div>${v}</li>`).join('');
}
let sd = 9; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
$('reels').innerHTML = [['Short clips', 'One or two speakers, a few minutes long. This is where we prove the quality, and where the first waitlist invites go.', 13, 60], ['Drama episodes', 'Korean and Chinese dramas have fans everywhere, and many wait a long time for a dub. Voices must stay the same across a season.', 44, 200], ['Feature films', 'Large casts, dense sound and studio delivery standards. The long-term goal.', 100, 460]].map(([h, p, w, n], k) => { const v = Array.from({ length: n }, (_, i) => 8 + 88 * rnd() * (.25 + .75 * Math.abs(Math.sin(i / 17 + k)))); return `<article><div><h3>${h}</h3><p>${p}</p></div>${svg(wave(v, 1000, 100), 1000, 100, ['var(--girl)', 'var(--mother)', 'var(--elder)'][k]).replace('<svg', `<svg style="width:${w}%"`)}</article>`; }).join('');

// ---- floor plan ------------------------------------------------------------
const plan = $('plan'), WALL = 62, GAP = [23, 39], EAR = [17, 46], her = [84, 31]; let holding = false;
function place() {
  const [x, y] = her, inside = x < WALL, door = [WALL, (GAP[0] + GAP[1]) / 2], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), d = inside ? far(her, EAR) : far(her, door) + far(door, EAR);
  const cross = inside ? 0 : EAR[1] + (y - EAR[1]) * (WALL - EAR[0]) / (x - EAR[0]), clear = inside || (cross > GAP[0] && cross < GAP[1]), near = inside ? 1 : Math.max(0, 1 - far(her, door) / 40);
  D.setPlace({ gain: Math.min(1.25, 1.5 / (1 + d / 26)) * (inside ? 1 : clear ? .95 : .8), cut: inside ? 17000 - d * 90 : clear ? 3800 : 480 + near * 1100, pan: Math.max(-.9, Math.min(.9, ((inside ? x : WALL) - EAR[0]) / 55)) });
  $('spot').textContent = inside ? (d < 22 ? 'Close to the camera, full and clear' : 'In the room') : clear ? 'Next room, through the open door' : 'Behind the wall, muffled';
}
const drag = e => { const r = plan.getBoundingClientRect(); her[0] = Math.max(4, Math.min(96, (e.clientX - r.left) / r.width * 100)); her[1] = Math.max(5, Math.min(55, (e.clientY - r.top) / r.height * 60)); if (Math.abs(her[0] - WALL) < 2.5 && (her[1] < GAP[0] || her[1] > GAP[1])) her[0] = WALL + (her[0] < WALL ? -2.5 : 2.5); place(); };
plan.addEventListener('pointerdown', e => { holding = true; plan.setPointerCapture(e.pointerId); drag(e); }); plan.addEventListener('pointermove', e => holding && drag(e)); for (const n of ['pointerup', 'pointercancel']) plan.addEventListener(n, () => { holding = false; });
plan.addEventListener('keydown', e => { const k = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (!k) return; e.preventDefault(); her[0] = Math.max(4, Math.min(96, her[0] + k[0])); her[1] = Math.max(5, Math.min(55, her[1] + k[1])); place(); });
$('hearher').addEventListener('click', () => { if (D.only === 'mother') return D.pause(); place(); safe(D.line('mother', true)); }); place();
function drawPlan(ms) {
  const [g, w] = canvas(plan), u = w / 100, m = css('--mother'), ink = css('--ink'), lvl = D.only === 'mother' || D.playing ? D.level('mother') : .25, t = still ? .4 : ms / 1000, inside = her[0] < WALL;
  g.scale(u, u); g.textAlign = 'left'; g.fillStyle = css('--bg'); g.fillRect(0, 0, 100, 60);
  const fire = g.createRadialGradient(34, 4, 0, 34, 4, 34); fire.addColorStop(0, isDark() ? 'rgba(255,130,50,.5)' : 'rgba(255,160,70,.55)'); fire.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = fire; g.fillRect(0, 0, WALL, 60);
  const waves = (x, y, a, reach, off = 0) => { for (let i = 0; i < 7; i++) { const r = ((t * 9 + i * 7 + off) % 49), k = Math.max(0, 1 - r / reach) * a; if (k <= 0) continue; g.globalAlpha = k; g.lineWidth = .35 + lvl * 1.1; g.strokeStyle = m; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } g.globalAlpha = 1; };
  const dy = (GAP[0] + GAP[1]) / 2, dd = Math.hypot(her[0] - WALL, her[1] - dy);
  for (const side of [true, false]) { g.save(); g.beginPath(); side ? g.rect(0, 0, WALL, 60) : g.rect(WALL, 0, 100 - WALL, 60); g.clip(); if (side === inside) waves(her[0], her[1], .85, 46); else { g.beginPath(); g.moveTo(WALL, GAP[0]); const s = side ? -1 : 1; g.lineTo(WALL + s * 60, GAP[0] - 26); g.lineTo(WALL + s * 60, GAP[1] + 26); g.lineTo(WALL, GAP[1]); g.clip(); waves(WALL, dy, .7 * Math.max(.25, 1 - dd / 50), 40, 49 - dd % 49); } g.restore(); }
  g.strokeStyle = ink; g.lineWidth = 1.3; g.lineCap = 'butt'; g.strokeRect(.65, .65, 98.7, 58.7); g.beginPath(); g.moveTo(WALL, 0); g.lineTo(WALL, GAP[0]); g.moveTo(WALL, GAP[1]); g.lineTo(WALL, 60); g.stroke();
  g.lineWidth = .5; g.beginPath(); g.moveTo(WALL, GAP[0]); g.lineTo(WALL + 14.5, GAP[0] - 6); g.stroke(); g.globalAlpha = .3; g.beginPath(); g.arc(WALL, GAP[0], 15.7, -.39, Math.PI / 2); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = '#ff7a2f'; g.fillRect(27, .4, 14, 2.6); g.fillStyle = css('--mother2'); g.fillRect(.1, 20, 1.4, 16);
  const fs = w / u < 1 ? 2 : Math.max(2.1, 1450 / Math.max(plan.clientWidth, 1) * 1); g.font = `500 ${Math.min(4.2, fs)}px Geist,sans-serif`; g.fillStyle = css('--soft'); g.textBaseline = 'middle'; g.fillText('Fire', 28, 7.5); g.fillText('Rain at the window', 4, 28); g.fillText('Next room', WALL + 4, 55);
  g.fillStyle = ink; g.save(); g.translate(...EAR); g.rotate(-.3); g.beginPath(); g.roundRect(-3.4, -2.1, 5.2, 4.2, .8); g.fill(); g.beginPath(); g.moveTo(2, -.5); g.lineTo(4.4, -1.9); g.lineTo(4.4, 1.9); g.lineTo(2, .5); g.fill(); g.restore(); g.fillText('Camera', EAR[0] - 4, EAR[1] + 6.5);
  g.fillStyle = m; g.beginPath(); g.arc(her[0], her[1], 2.7 + lvl * 1.4, 0, 7); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText('Mother', Math.max(9, Math.min(91, her[0])), her[1] + (her[1] > 50 ? -6.5 : 7));
}

// ---- mixer, meter, footer ----------------------------------------------------
$('balance').addEventListener('input', e => { const v = Math.abs(+e.target.value) < .05 ? 0 : +e.target.value; D.setBalance(v); });
function drawSplit() {
  const [g, w, h] = canvas($('split')), b = D.balance, up = b > 0 ? 1 - b : 1, dn = b < 0 ? 1 + b : 1, t = D.now() / S.len, V = S.voice[D.lang], n = S.wave.length;
  g.fillStyle = css('--room'); for (let i = 0; i < n; i += 2) { const x = i / n * w, a = S.wave[i] / 99 * h * .42 * dn + 1; g.globalAlpha = i / n < t || !t ? 1 : .45; g.fillRect(x, h * .74 - a / 2, w / n * 1.1, a); }
  for (const l of V) { g.fillStyle = css('--' + l.who); l.env.forEach((e, i) => { const p = (l.at + i / S.fps) / S.len, a = e / 99 * h * .46 * up + 1; g.globalAlpha = p < t || !t ? 1 : .45; g.fillRect(p * w, h * .27 - a / 2, w / S.len / S.fps * .62, a); }); }
  g.globalAlpha = 1; if (t) { g.fillStyle = css('--ink'); g.fillRect(t * w, 0, 2, h); }
}
function drawMeter() { const [g, w, h, k] = canvas($('meter')), n = Math.floor(w / (5 * k)), v = Math.max(...[...D.WHO, 'room', 'glass'].map(D.level)); g.fillStyle = css(v > .02 ? '--ink' : '--faint'); for (let i = 0; i < n; i++) { const a = v > .02 ? v * (.35 + .65 * Math.abs(Math.sin(i * 1.7 + D.now() * 11) * Math.cos(i * .43 - D.now() * 5))) : .08; g.fillRect(i * 5 * k, h / 2 - Math.max(k, a * h / 2), 2.5 * k, Math.max(2 * k, a * h)); } }
// a small level meter beside each name: it moves while that sound is playing
const shapeOf = id => { const e = id === 'room' ? S.wave.slice(40, 88) : S.voice.en[lineOf('en', id)].env; return Array.from({ length: 9 }, (_, i) => .3 + .7 * e[Math.floor(i / 9 * e.length)] / 99); }, SHAPES = {};
function drawBars(cv) { const [g, w, h] = canvas(cv), id = cv.dataset.bars, v = SHAPES[id] ??= shapeOf(id), lvl = D.mute[id] ? 0 : D.level(id), on = lvl > .02, s = w / 9; g.fillStyle = css('--' + id); g.globalAlpha = D.mute[id] ? .25 : 1; v.forEach((a, i) => { const y = Math.max(s * .5, h * (on ? Math.min(1, lvl * 1.5 * (.5 + a * Math.abs(Math.sin(performance.now() / 130 + i * 1.9)))) : a * .62)); g.beginPath(); g.roundRect(i * s + s * .22, (h - y) / 2, s * .56, y, s * .28); g.fill(); }); }
function drawTide(ms) { const [g, w, h, k] = canvas($('tide'), 1.5), t = still ? 0 : ms / 1000, ids = ['mother', 'girl', 'elder']; ids.forEach((id, j) => { g.strokeStyle = css('--' + id); g.lineWidth = 1.3 * k; const lv = D.level(id); for (let r = 0; r < 12; r++) { g.globalAlpha = .25 + .75 * (r / 12); g.beginPath(); for (let x = 0; x <= w; x += 7 * k) { const p = x / w, env = Math.exp(-(((p - (.22 + j * .28)) / .26) ** 2)), y = h * .62 + (r - 6) * 3.2 * k * (1 - env * .4) - env * h * (.16 + lv * .35) * Math.sin(p * (13 + j * 7) + t * (.5 + j * .2) + r * .13) + 3 * k * Math.sin(p * 40 + t + r); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }); g.globalAlpha = 1; }

const seen = new Map(), watch = new IntersectionObserver(es => es.forEach(e => seen.set(e.target.id, e.isIntersecting)), { rootMargin: '60px' });
for (const id of ['plan', 'split', 'meter', 'cast', 'tide', 'sub']) watch.observe($(id));
const rain = window.RainWindow(document.querySelector('.rain')), sky = new IntersectionObserver(e => e[0].isIntersecting ? rain.start() : rain.stop());
document.fonts.load('900 40px "Noto Sans KR"', '노래방만화약국카페서점').catch(() => {}).finally(() => sky.observe(document.querySelector('.view')));
const clock = t => `0:${String(Math.floor(t)).padStart(2, '0')}`;
let sub = ''; const bars = all('[data-bars]');
function frame(ms) {
  requestAnimationFrame(frame); D.tick(); const t = D.now(), i = S.voice[D.lang].findIndex(l => t >= l.at - .05 && t < l.at + l.dur + .5), l = S.voice[D.lang][i];
  if (document.activeElement !== $('seek') || D.playing) $('seek').value = t; $('clock').textContent = `${clock(t)} / 0:${S.len}`;
  const glass = t > S.glass.at && t < S.glass.at + .8, key = problem || (l ? i + D.lang + D.flat : t > 0 ? 'q' + glass : 'idle');
  if (key !== sub) { sub = key; $('line').lang = l && !problem ? D.lang : 'en'; $('who').textContent = l && !problem ? (D.flat ? 'One voice for everyone' : NAMES[l.who]) : ''; $('line').textContent = problem || (l ? TEXT[D.lang][i] : glass ? '(glass breaks in the next room)' : t > 0 ? '(rain, fire)' : ''); all('.side [data-mute]').forEach(b => b.classList.toggle('talk', !!l && b.dataset.mute === l.who)); }
  if (seen.get('plan')) drawPlan(ms); if (seen.get('split')) drawSplit(); if (seen.get('meter')) drawMeter(); if (seen.get('cast')) bars.forEach(drawBars); if (D.only) { const b = all('.cell').find(speaking); if (b) b.querySelector('.done').style.width = `${Math.min(100, D.lineTime / S.voice[D.lang][lineOf(D.lang, D.only)].dur * 100)}%`; } if (seen.get('tide')) drawTide(ms);
}
D.on(sync); sync(); requestAnimationFrame(frame); // Sound is only downloaded once someone does something on the page.
for (const n of ['pointerdown', 'pointermove', 'keydown', 'scroll']) addEventListener(n, D.preload, { once: true, passive: true });
}
