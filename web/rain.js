// A night street seen through a wet window. The street is painted once, then a shader adds the rain on the glass.
window.RainWindow = (() => {
  let street;
  const paint = () => {
    if (street) return street;
    const S = 1024, c = street = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); let n = 21; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
    const sky = g.createLinearGradient(0, 0, 0, S); sky.addColorStop(0, '#0a1226'); sky.addColorStop(.45, '#1d2b4a'); sky.addColorStop(.62, '#3a3350'); sky.addColorStop(1, '#0a0d18');
    g.fillStyle = sky; g.fillRect(0, 0, S, S);
    const HORIZON = 660;
    for (const [side, col] of [[0, '#0d1322'], [1, '#101626']]) for (let k = 5; k >= 0; k--) { // two rows of buildings running to a vanishing point
      const u = k / 6, near = 1 - u, x0 = side ? S * (.56 + near * .4) : S * (.44 - near * .4), w = 60 + near * 170, top = HORIZON - 140 - near * 560;
      const x = side ? x0 : x0 - w; g.fillStyle = col; g.fillRect(x, top, w, HORIZON - top + near * 90);
      const step = 16 + near * 22;
      for (let y = top + step; y < HORIZON - step; y += step * 1.25) for (let q = x + step * .4; q < x + w - step * .6; q += step) if (r() > .56) { g.fillStyle = `rgba(${r() > .3 ? '255,190,110' : '150,205,255'},${.25 + r() * .7})`; g.fillRect(q, y, step * .5, step * .7); }
    }
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, R, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
    const sign = (x, y, w, h, col, text) => { glow(x + w / 2, y + h / 2, h * 1.1, col, .55); g.fillStyle = `rgba(${col},.95)`; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.font = `900 ${w * .74}px "Noto Sans KR",sans-serif`; g.textAlign = 'center'; [...text].forEach((ch, i) => g.fillText(ch, x + w / 2, y + w * (.85 + i))); };
    sign(196, 330, 62, 200, '255,60,110', '노래방'); sign(792, 270, 66, 220, '0,190,220', '만화방'); sign(330, 470, 34, 74, '255,150,40', '약국'); sign(664, 440, 38, 82, '190,80,255', '카페'); sign(60, 520, 52, 112, '60,210,140', '서점');
    for (let i = 0; i < 9; i++) { const d = i / 9, x = S * (.5 + (i % 2 ? 1 : -1) * (.05 + d * .4)); glow(x, HORIZON - 30 - d * 210, 26 + d * 70, '255,196,120', 1); }
    for (const x of [472, 500, 540, 566]) { glow(x, HORIZON + 22, 30, x < 510 ? '255,240,210' : '255,40,40', 1); }
    glow(512, HORIZON - 30, 330, '255,140,90', .28);
    g.globalCompositeOperation = 'source-over'; // wet road: the street again, upside down and stretched
    const copy = document.createElement('canvas'); copy.width = copy.height = S; copy.getContext('2d').drawImage(c, 0, 0);
    g.save(); g.translate(0, HORIZON + 24); g.scale(1, -1.35); g.globalAlpha = .62; g.drawImage(copy, 0, HORIZON - 270, S, 270, 0, -270, S, 270); g.restore();
    const fade = g.createLinearGradient(0, HORIZON, 0, S); fade.addColorStop(0, 'rgba(8,10,20,0)'); fade.addColorStop(1, 'rgba(8,10,20,.8)'); g.fillStyle = fade; g.fillRect(0, HORIZON, S, S - HORIZON);
    return c;
  };
  const FRAG = `#version 300 es
  precision highp float; uniform sampler2D street; uniform vec2 size; uniform float t; out vec4 o;
  float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 cover(vec2 p){ float a = size.x / size.y; vec2 q = p - .5; q *= a > 1. ? vec2(1., 1. / a) : vec2(a, 1.); return q * .94 + vec2(.5, .47); }
  // running drops: xy = lens offset, z = how clear the trail has wiped the glass
  vec3 runs(vec2 uv, float s){
    vec2 grid = vec2(6., 1.3) * s, p = uv * grid; float col = floor(p.x); p.y += t * (.18 + .22 * h1(vec2(col, 3.))) + h1(vec2(col, 9.)) * 7.;
    vec2 id = floor(p), f = fract(p) - vec2(.5, 0.); float n = h1(id); if (n < .35) return vec3(0.);
    float path = (n - .5) * .5 + sin(uv.y * 26. + n * 40.) * .05, y = .16 + .1 * sin(t * .7 + n * 30.);
    vec2 d = (f - vec2(path, y)) / grid * 6.; float r = .05 + .035 * n, drop = smoothstep(r, r * .35, length(d * vec2(1., .8)) * s);
    float trail = smoothstep(.12 , .02, abs(f.x - path)) * smoothstep(y, y + .06, f.y) * smoothstep(1., .3, f.y);
    return vec3(-d * drop * 5.5, max(drop, trail * .75));
  }
  vec3 beads(vec2 uv, float s, float keep){
    vec2 p = uv * s, id = floor(p), f = fract(p) - .5; float n = h1(id), m = h1(id + 7.7); if (n > keep) return vec3(0.);
    vec2 d = f - (vec2(m, fract(m * 17.)) - .5) * .6; float life = fract(t * .05 * (.4 + m) + n * 9.), r = (.09 + .2 * m) * smoothstep(0., .1, life) * smoothstep(1., .7, life);
    float a = smoothstep(r, r * .4, length(d)); return vec3(-d * a * 1.1, a);
  }
  vec3 soft(vec2 p, float R){ vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 22; i++){ float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 22.); vec3 s = textureLod(street, p + vec2(cos(a), sin(a)) * q * R, 2.2).rgb; float k = 1. + 3. * dot(s, vec3(.33)); c += s * k; w += k; } return c / w; }
  void main(){
    vec2 p = gl_FragCoord.xy / size; p.y = 1. - p.y; vec2 uv = gl_FragCoord.xy / size.y;
    vec3 a = runs(uv, 1.5), b = runs(uv + 3.7, 2.6), c = beads(uv, 26., .42), d = beads(uv + 1.3, 58., .3);
    vec2 lens = a.xy + b.xy + c.xy * .35 + d.xy * .2; float clear = clamp(max(max(a.z, b.z), max(c.z, d.z) * .9), 0., 1.);
    vec2 q = cover(p); vec3 fog = soft(q, .021), sharp = textureLod(street, q + vec2(lens.x, -lens.y) * .55, mix(2.6, .6, clamp(length(lens) * 14., 0., 1.))).rgb;
    vec3 col = mix(fog * 1.12 + vec3(.012, .016, .028), sharp * 1.25, clear); col += clear * max(0., lens.y) * .5;
    col *= 1. - .5 * pow(length((p - .5) * vec2(1., .9)) * 1.25, 2.4); col *= 1. - .38 * smoothstep(.5, 1., p.y);
    o = vec4(col, 1.);
  }`;
  return function (cv) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, src = paint(), gl = cv.getContext('webgl2', { antialias: false });
    let raf = 0, on = false, U;
    if (gl) {
      const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      U = { size: gl.getUniformLocation(pr, 'size'), t: gl.getUniformLocation(pr, 't') };
    }
    const draw = ms => {
      const r = cv.getBoundingClientRect(), k = Math.min(1.25, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (!w) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (gl) { gl.viewport(0, 0, w, h); gl.uniform2f(U.size, w, h); gl.uniform1f(U.t, still ? 12 : 12 + ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      else { const g = cv.getContext('2d'), s = Math.max(w, h); g.drawImage(src, (w - s) / 2, (h - s) / 2, s, s); }
    };
    const loop = ms => { if (!on) return; draw(ms); if (gl && !still) raf = requestAnimationFrame(loop); };
    const size = new ResizeObserver(() => on && (still || !gl) && draw(0)); size.observe(cv);
    return { start() { if (!on) { on = true; raf = requestAnimationFrame(loop); } }, stop() { on = false; cancelAnimationFrame(raf); } };
  };
})();
