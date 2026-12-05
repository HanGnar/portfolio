// 07 제안의 앞부분 — 06 다음, 「빛의 틈」 그림(미드저니 parallax)이 카드로 들어와 화면을 채우고 가운데 한 줄(그래서 제안드리겠습니다),
// 빛줄기가 가로로 번지며 얇은 안개에 퍼졌다가(D6) 걷히면 Blender 로 구운 유리 로고의 첫 장면 → 구운 프레임 96장을 스크롤로 넘겨
// 유리 사이 틈에서 뒤로 빠지며 흰 스튜디오 → 위에서 본 납작한 먹색 로고(가로 38%)까지. 그다음(로고가 올라가고 PARALLAX …)은 g.html 의 s7().
//   const g7 = s7glass(stage, { img, frames, count, line })   g7.frame({ card, fx, seq })  — 각각 0–1 진행도, 바깥에서 스크롤로 계산해 넘긴다
//   시안 자리: web/g11/t67/d6.html(이음새 시안) · web/g11/seq.js(프레임 넘기기) — 여기는 g.html 이 초안 폴더에 기대지 않게 옮겨 온 것

// ── 빛의 틈 그림(A) → 영상 첫 장면(B): 그림의 벽 · 바닥 선을 유리 덩어리 자리 · 틈 바닥 빛 선으로 옮겨 가며(모핑), 화면 전체는 영상 카메라처럼 뒤로 빠지고,
//    빛줄기가 가로로 번져 틈 폭이 되며 얇은 안개에 걸렸다가 걷힌다
const VERT = `#version 300 es
in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform vec2 uRes, uSzA; uniform float uP, uT;
vec2 cover(vec2 uv){ float ca = uRes.x / uRes.y, ta = 16. / 9.; vec2 s = ca > ta ? vec2(1., ta / ca) : vec2(ca / ta, 1.); return (uv - .5) * s + .5; }
vec2 fitA(vec2 q){ float a = uSzA.x / uSzA.y, r = 16. / 9.; vec2 s = a > r ? vec2(r / a, 1.) : vec2(1., a / r); return (q - .5) * s + .5; }
vec4 A(vec2 q){ return texture(uA, fitA(q)); }
vec4 Al(vec2 q, float l){ return textureLod(uA, fitA(q), l); }
vec4 B(vec2 q){ return texture(uB, q); }
float ease(float t){ return t < .5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.; }
// 기준선 — 가로: 그림 벽 안쪽 .20 / .80 ↔ 유리 촉 옆면 가운데 .3125 / .6875, 세로(아래가 0): 그림 바닥 선 .21 ↔ 틈 바닥 빛이 시작하는 선 .44
const float XA[5] = float[5](0., .20, .50, .80, 1.), XB[5] = float[5](0., .3125, .50, .6875, 1.);
const float YA[3] = float[3](0., .21, 1.), YB[3] = float[3](0., .44, 1.);
float mapX(float x, float s, bool toB){ for (int i = 0; i < 4; i++){ float a = mix(XA[i], XB[i], s), b = mix(XA[i + 1], XB[i + 1], s);
  if (x <= b || i == 3){ float t = (x - a) / (b - a); return toB ? mix(XB[i], XB[i + 1], t) : mix(XA[i], XA[i + 1], t); } } return x; }
float mapY(float y, float s, bool toB){ for (int i = 0; i < 2; i++){ float a = mix(YA[i], YB[i], s), b = mix(YA[i + 1], YB[i + 1], s);
  if (y <= b || i == 1){ float t = (y - a) / (b - a); return toB ? mix(YB[i], YB[i + 1], t) : mix(YA[i], YA[i + 1], t); } } return y; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec2 q = cover(vUv);
  q = .5 + (q - .5) / mix(1.10, 1., uP);                              // 영상 카메라와 같은 쪽(뒤로)으로 천천히 빠짐 — 끝에서 1 이 되어 그대로 영상에 넘김
  float s = ease(uP);
  vec2 qa = vec2(mapX(q.x, s, false), mapY(q.y, s, false)), qb = vec2(mapX(q.x, s, true), mapY(q.y, s, true));
  vec3 a = A(qa).rgb * mix(1., .45, smoothstep(.1, .6, uP));            // 방의 빛이 빛줄기로 모임(벽 · 안개는 어두워짐)
  float spread = mix(.004, .16, smoothstep(.05, .7, uP));              // 빛줄기가 가로로만 넓게 번져 틈 폭이 됨
  vec3 g = vec3(0.); float ws = 0.;
  for (int i = -8; i <= 8; i++){ float o = float(i) / 8., wg = exp(-o * o * 2.5); g += max(Al(qa + vec2(o * spread, 0.), 2.5).rgb - .45, 0.) * wg; ws += wg; }
  float bloom = smoothstep(0., .5, uP) * (1. - smoothstep(.6, 1., uP));
  vec3 c = mix(a + g / ws * vec3(.7, .85, 1.) * 2.2 * bloom, B(qb).rgb, smoothstep(.45, .9, uP));
  float veil = smoothstep(.15, .5, uP) * (1. - smoothstep(.55, .95, uP)); // 얇은 안개 — 굵고 느린 결(잡티 없음)
  float f = smoothstep(.25, .85, fbm(vec2(q.x * 2.2, q.y * 1.6 - uT * .05) + vec2(uP * .8, 0.)));
  vec3 fog = mix(vec3(.03, .07, .28), vec3(.30, .48, 1.), f * (.35 + .65 * exp(-pow((q.x - .5) / .2, 2.))));
  o = vec4(mix(c, fog, veil * (.35 + .35 * f)), 1.);
}`;

const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const PAPER = '#F5F7FB';
export const logoEnd = (w, h) => Math.min(.38 * w, h * 1.1);               // 영상 끝 로고의 가로(화면 가운데) — 구운 장면에서 로고가 그림 폭의 38%

// hi: 고해상도 층 — 그릴 캔버스 폭(CSS 폭 × dpr)이 from 을 넘을 때만 받는다(레티나 · 4K 화면). 기본은 frames 옆의 _1440 · _2160 폴더(없으면 1080 만)
export function s7glass(stage, { img, frames, count = 96, line = '', hi = [{ dir: `${frames}_1440`, w: 2560, from: 2100 }, { dir: `${frames}_2160`, w: 3840, from: 2700 }] }) {
  stage.insertAdjacentHTML('beforeend', `<canvas class="s7sq"></canvas><canvas class="s7gl"></canvas>` +
    (line ? `<p class="s7say"><span class="m"><span>${line}</span></span></p>` : ''));
  const cv = stage.querySelector('.s7gl'), sq = stage.querySelector('.s7sq'), say = stage.querySelector('.s7say'), sayIn = say && say.querySelector('.m > span');

  // 넘어감(WebGL2) — 그림 A 와 영상 첫 장(B = 프레임 묶음 첫 장 그 자체라 넘길 때 압축까지 같다)
  let G = null;
  (async () => {
    const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: false }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const T = [];
    const tex = (unit, im) => { if (T[unit]) gl.deleteTexture(T[unit]); const t = T[unit] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
    const [ia, ib] = await Promise.all([load(img), load(`${frames}/f_0001.webp`)]);
    tex(0, ia); tex(1, ib); gl.uniform1i(U('uA'), 0); gl.uniform1i(U('uB'), 1); gl.uniform2f(U('uSzA'), ia.naturalWidth, ia.naturalHeight);
    // 고해상도 층이 있으면 영상 첫 장(B)도 그 층으로 — 넘어감 끝에서 프레임으로 바뀔 때 선명도가 튀지 않게
    const hiB = b => { const u = URL.createObjectURL(b); load(u).then(im => tex(1, im)).catch(() => {}).finally(() => URL.revokeObjectURL(u)); };
    G = { gl, uP: U('uP'), uT: U('uT'), uRes: U('uRes'), t0: performance.now(), hiB };
    if (tier && blobs[0]) hiB(blobs[0]);
    // 07 이 처음 보일 때 큰 그리기 판(화면 × 2)을 잡고 처음 그리느라 한 장이 늦었다(10/31 잼 33–50ms) — 미리 크기를 잡고 한 번 그려 둠(가려진 채)
    const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    cv.width = cw; cv.height = ch; gl.viewport(0, 0, cw, ch); gl.uniform2f(G.uRes, cw, ch); gl.uniform1f(G.uP, 0); gl.uniform1f(G.uT, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  })().catch(e => console.warn('07 넘어감 셰이더', e));

  // 프레임 묶음(WebP 96장 ≈ 3MB) — 처음 · 끝 장부터 반씩 쪼개 받기, 두 장 사이는 섞어 그림
  const ctx = sq.getContext('2d', { alpha: false }), imgs = new Array(count).fill(null), fname = i => `f_${String(i + 1).padStart(4, '0')}.webp`;
  let iw = 1920, ih = 1080, n = 0, cur = 0, inflight = 0, last = '';
  const order = [0, count - 1]; for (let s = count >> 1; s >= 1; s >>= 1) for (let i = s; i < count; i += s) if (!order.includes(i)) order.push(i);
  const pump = () => { while (inflight < 6 && order.length) { const i = order.shift(); inflight++;
    const im = new Image(); im.decoding = 'async'; im.src = `${frames}/${fname(i)}`;
    im.decode().then(() => { imgs[i] = im; n++; iw = im.naturalWidth; ih = im.naturalHeight; }).catch(() => {}).finally(() => { inflight--; pump(); if (n === count) pickTier(); }); } };
  pump();
  const near = i => { if (imgs[i]) return imgs[i]; for (let d = 1; d < count; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; } return null; };

  // 고해상도 층 — 1080 을 다 받은 뒤 압축 파일(4K 96장 ≈ 10MB)만 전부 받아 두고, 지금 장 둘레 몇 장만 풀어 둔다(4K 한 장을 풀면 33MB).
  // 아직 안 풀린 장은 1080 으로 그려 멈추지 않게 — 풀리는 대로 바꿔 그림
  let tier = null, blobs = [], bm = new Map(), busy = 0, gen = 0, fg = 0, lastI = 0, warm = false;   // gen = 풀기 세대 · fg = 받기 세대(층 바뀌면 +1)
  function pickTier() {
    const dpr = Math.min(devicePixelRatio, 2), need = innerWidth * dpr; let t = null; for (const h of hi) if (need > h.from) t = h;
    // (풀 때 resizeWidth 로 화면 크기에 맞추면 크롬이 그릴 때마다 50–100ms 씩 걸렸다 — 원래 크기로 풀어 둔다)
    if (t === tier) return; tier = t; gen++; warm = false; for (const b of bm.values()) b && b.close(); bm.clear(); last = '';
    if (!t) return;
    sizeCanvas();                                                          // 큰 캔버스는 미리 잡아 둠(첫 장 그릴 때 한꺼번에 몰리지 않게)
    if (blobs.dir === t.dir) return;                                        // 같은 층으로 돌아오면 받아 둔 파일은 그대로
    blobs = []; blobs.dir = t.dir;
    const g = ++fg; let k = 0;
    const get = () => { if (g !== fg || k >= count) return; const i = k++;
      fetch(`${t.dir}/${fname(i)}`, { priority: 'low' }).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => {
        if (g !== fg) return; blobs[i] = b; if (i === 0) G && G.hiB(b); get(); }).catch(() => { if (i === 0 && g === fg) tier = null; }); };   // 층 폴더가 없으면 1080 만
    get(); get(); get();
  }
  addEventListener('resize', () => n === count && pickTier());
  function ensure(c, dir) {
    if (!tier) return;
    const lo = Math.max(0, c - (dir < 0 ? 5 : 2)), hiI = Math.min(count - 1, c + (dir < 0 ? 2 : 5));
    for (const [k, b] of bm) if (k < lo - 2 || k > hiI + 2) { b && b.close(); bm.delete(k); }
    for (let d = 0; d <= 5 && busy < 2; d++) for (const k of dir < 0 ? [c - d, c + d] : [c + d, c - d]) {
      if (k < lo || k > hiI || bm.has(k) || !blobs[k] || busy >= 2) continue;
      busy++; bm.set(k, null); const g = gen;
      createImageBitmap(blobs[k]).then(b => { if (g === gen && bm.has(k)) { bm.set(k, b); last = ''; } else b.close(); }).catch(() => bm.delete(k)).finally(() => busy--);
    }
  }
  const pick = i => bm.get(i) || near(i), st = { hit: 0, miss: 0 };
  function sizeCanvas() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2, Math.max(1, (tier ? tier.w : iw) / w)), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (sq.width !== cw || sq.height !== ch) { sq.width = cw; sq.height = ch; last = ''; }
    return { w, h, dpr, cw, ch };
  }
  function drawSeq(p) {
    const { w, h, dpr, cw, ch } = sizeCanvas();
    const want = p * (count - 1); cur += (want - cur) * .35; if (Math.abs(want - cur) < .002) cur = want;
    const i = Math.floor(cur), a = cur - i, A = pick(i), B = a > .001 && i + 1 < count ? pick(i + 1) : null;
    ensure(i, i - lastI); lastI = i; if (tier) st[A && A !== imgs[i] ? 'hit' : 'miss']++;
    const cover = Math.max(w / iw, h / ih), match = logoEnd(w, h) / (.38 * iw), s = lerp(cover, match, sm(.56 / .82, .80 / .82, p)) * dpr;
    const key = `${cw}x${ch}:${cur.toFixed(3)}:${s.toFixed(4)}:${n}:${A === imgs[i]}${B === imgs[i + 1]}`; if (key === last) return; last = key;
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, cw, ch); if (!A) return;
    const dw = iw * s, dh = ih * s, x = (cw - dw) / 2, y = (ch - dh) / 2;
    ctx.imageSmoothingQuality = s < 1 ? 'high' : 'low';                   // 줄일 때(끝의 로고)만 곱게
    ctx.globalAlpha = 1; ctx.drawImage(A, x, y, dw, dh);
    if (B && B !== A) { ctx.globalAlpha = a; ctx.drawImage(B, x, y, dw, dh); ctx.globalAlpha = 1; }
  }

  let lastFx = -1;
  return {
    // 점검용 — 고해상도 층 · 받은 수 · 풀어 둔 수 · 그 층으로 그린 틱(hit) / 1080 으로 대신 그린 틱(miss)
    stat: () => ({ tier: tier && tier.w, blobs: blobs.filter(Boolean).length, bm: bm.size, ...st, canvas: `${sq.width}x${sq.height}` }),
    // card: 카드 → 꽉 찬 화면(0–1) · fx: 넘어감(0–1) · seq: 프레임(0–1, 1 = 납작한 로고) · show: 이 구간이 보일 때만 그림
    frame({ card, fx, seq, line: [li, lo], show }) {
      const live = show && seq <= 0, run = show && seq > 0 && seq < 1;
      // 넘어감 판은 프레임 구간 전까지 늘 보이게(화면 밖이라 안 보임) — 숨겼다가 07 이 들어올 때 처음 내보이면 그 장이 33–80ms 늦었다(10/31 잼)
      cv.style.visibility = seq <= 0 ? 'visible' : 'hidden'; sq.style.visibility = run ? 'visible' : 'hidden';
      const ix = lerp(14, 0, card), iy = lerp(13, 0, card);
      cv.style.clipPath = `inset(${iy}vh ${ix}vw ${iy}vh ${ix}vw round ${lerp(1.4, 0, card)}vw)`;
      if (say) {
        sayIn.style.transform = `translate3d(0,${(1 - li) * 110}%,0)`;
        say.style.opacity = show ? 1 - lo : 0; say.style.filter = lo > 0 ? `blur(${lo * .6}vw)` : '';
        say.style.transform = `translateY(calc(-50% - ${lo * 2.2}vh))`;
      }
      if (live && G) {
        const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; lastFx = -1; }
        const { gl } = G; gl.viewport(0, 0, cw, ch); gl.uniform2f(G.uRes, cw, ch); gl.uniform1f(G.uP, fx); gl.uniform1f(G.uT, (performance.now() - G.t0) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3); lastFx = fx;
      }
      if (run) drawSeq(seq);
      else if (show) {
        ensure(seq >= 1 ? count - 1 : 0, seq >= 1 ? -1 : 1);                 // 들어가기 전 · 지난 뒤에 양 끝 몇 장을 미리 풀어 둠
        if (!warm && tier && seq <= 0 && fx > .3 && bm.get(0)) { warm = true; drawSeq(0); }   // 넘어감 도중 첫 장을 한 번 그려 GPU 에 올려 둠(가려진 채)
      }
    },
  };
}
