// The demo's sound desk. Voices, room and glass are separate recordings mixed live, so a language change only swaps voices.
window.Desk = (() => {
  const S = window.SOUND, LEN = S.len, raw = {}, ready = {}, WHO = ['elder', 'girl', 'mother'], BUSES = [...WHO, 'room', 'glass'];
  let ctx, bus, amp, muffle, side, live = [], lang = 'en', flat = false, playing = false, pos = 0, zero = 0, balance = 0, place = null, only = null, began = 0, token = 0;
  const mute = {}, heard = new Set(), buf = new Float32Array(1024);
  const tell = () => heard.forEach(f => f());
  // Browsers keep the mp3 files for a week. Raise v when a recording changes.
  const file = n => raw[n] ??= fetch(`audio/${n}.mp3?v=2`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { delete raw[n]; throw e; });
  const names = () => S.voice[lang].map((_, i) => `${lang}${flat ? '-flat' : ''}-${i}`);
  const get = async n => ready[n] ??= await ctx.decodeAudioData((await file(n)).slice(0));

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.connect(ctx.destination);
    bus = {}; amp = {};
    for (const id of BUSES) { bus[id] = ctx.createGain(); amp[id] = ctx.createAnalyser(); amp[id].fftSize = 1024; bus[id].connect(amp[id]); }
    muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; side = ctx.createStereoPanner();
    amp.mother.connect(muffle).connect(side).connect(out);
    for (const [id, p] of [['elder', -.35], ['girl', .25], ['room', 0], ['glass', .5]]) { const s = ctx.createStereoPanner(); s.pan.value = p; amp[id].connect(s).connect(out); }
  }
  function levels() {
    if (!ctx) return;
    const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, .04), voice = balance > 0 ? 1 - balance : 1, scene = balance < 0 ? 1 + balance : 1, spot = (only === 'mother' && place) || { gain: .8, cut: 2300, pan: .5 };
    for (const id of WHO) set(bus[id].gain, mute[id] ? 0 : voice * (id === 'mother' && !flat ? spot.gain : 1));
    for (const id of ['room', 'glass']) set(bus[id].gain, mute[id] ? 0 : scene * (flat ? .1 : id === 'room' ? .5 : .6) * (only ? .35 : 1));
    set(muffle.frequency, flat ? 18000 : spot.cut); set(side.pan, flat ? 0 : spot.pan);
  }
  const start = (b, id, at, from) => { const n = ctx.createBufferSource(); n.buffer = b; n.connect(bus[id]); n.start(at, from); live.push({ n, id }); return n; };
  const stop = keep => { live = live.filter(x => { if (keep && !WHO.includes(x.id)) return true; try { x.n.stop(); } catch {} return false; }); };
  const now = () => playing ? Math.min(LEN, Math.max(0, ctx.currentTime - zero)) : pos;
  async function voices(mine) {
    const b = await Promise.all(names().map(get)); if (mine !== token || !playing) return;
    const t = now();
    S.voice[lang].forEach((l, i) => { const into = Math.max(0, t + .03 - l.at); if (into < b[i].duration) start(b[i], l.who, Math.max(ctx.currentTime + .03, zero + l.at), into); });
  }
  async function play() {
    if (!ctx) setup();
    const woke = ctx.resume(), mine = ++token; only = null; stop();
    const [room, glass] = await Promise.all([get('room'), get('glass'), ...names().map(get)]); await woke;
    if (mine !== token) return;
    if (pos > LEN - .1) pos = 0;
    zero = ctx.currentTime + .05 - pos; playing = true; levels();
    start(room, 'room', zero + pos, pos); if (pos < S.glass.at + 2) start(glass, 'glass', Math.max(zero + pos, zero + S.glass.at), Math.max(0, pos - S.glass.at));
    await voices(mine); tell();
  }
  function pause() { if (playing) pos = now(); playing = false; only = null; token++; stop(); tell(); }
  async function swap() { tell(); if (only) return line(only, true); if (!playing) return; stop(true); levels(); await voices(++token); }
  // one character on their own, over a quiet room; loop keeps repeating it
  async function line(who, loop) {
    if (!ctx) setup();
    const woke = ctx.resume(); if (playing) pos = now(); playing = false; stop(); const mine = ++token; only = who; began = 0; tell();
    const i = S.voice[lang].findIndex(l => l.who === who), [b, room] = await Promise.all([get(`${lang}-${i}`), get('room')]); await woke;
    if (mine !== token) return; levels();
    const r = start(room, 'room', ctx.currentTime, 0); r.loop = true;
    const again = () => { if (mine !== token) return; began = ctx.currentTime + .05; const n = start(b, who, began, 0); n.onended = () => { if (mine !== token) return; loop ? setTimeout(again, 700) : pause(); }; };
    again();
  }
  return {
    LEN, WHO, play, pause, line, now, on: f => heard.add(f),
    preload: () => ['room', 'glass', ...names()].forEach(n => file(n).catch(() => {})),
    tick() { if (playing && now() >= LEN - .02) { pause(); pos = 0; tell(); } },
    seek(t) { const was = playing; if (was) { playing = false; token++; stop(); } only = null; pos = t; tell(); return was ? play() : null; },
    level(id) { if (!ctx || (!playing && !only)) return 0; amp[id].getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; return Math.min(1, Math.sqrt(s / 1024) * 5); },
    setLang(l) { lang = l; if (l === 'ko') flat = false; return swap(); }, setFlat(f) { flat = f; if (f && lang === 'ko') lang = 'en'; levels(); return swap(); },
    setMute(id, m) { mute[id] = m; levels(); tell(); }, setBalance(b) { balance = b; levels(); }, setPlace(p) { place = p; levels(); },
    get lang() { return lang; }, get flat() { return flat; }, get playing() { return playing; }, get only() { return only; }, get lineTime() { return only && began ? Math.max(0, ctx.currentTime - began) : 0; }, mute, get balance() { return balance; },
  };
})();
