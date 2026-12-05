// 발표쇼잉 34 · G — 사진 판(WebGL) · F 의 판에 투명(누끼) 사진과 판 바탕색(uBg)을 더한 것
// 사진은 곱한 알파(premultiplied)로 다룬다 — 누끼끼리 녹아 바뀌어도 가장자리가 검게 번지지 않게.
// DOM 자리(data-gl)마다 판 하나를 같은 자리 · 같은 크기로 그린다. 판은 화면 고정 캔버스 한 장(z 1)에 모두 그려지고,
// 글은 그 위(.front, z 2)나 아래(.back, z 0)에 놓인다.
//
//   const gl = await GL.start(canvas)
//   const it = gl.add(el, { src, src2, radius, reveal, speed, hover, mask })
//   it.u.uMix.value = .5      ← 판마다 손잡이(uniform) — gsap 으로 바로 돌린다
//   it.seq([a, b, c], p)      ← 사진 여러 장을 p(0 … n-1)로 차례로 녹여 바꾼다
//
// 손잡이: uMix(두 사진 사이) · uZoom/uZoom2 · uFocus(줌 중심) · uShift(안쪽 시차) · uReveal(나타남) · uDim · uSat
//         uSolid/uSolidColor(한 색으로 채움) · uShape(로고 모양으로 오그라듦) · uAlpha · uRadius(px)
// 점 · 낟알 노이즈는 쓰지 않는다 — 번짐의 가장자리는 부드러운 값 노이즈(fbm)뿐.
import * as THREE from '../../shared/vendor/three.module.min.js';

const VERT = /* glsl */`
uniform float uBend; uniform vec2 uRes;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = position;
  p.y -= sin(uv.x * 3.14159265) * uBend / max(uRes.y, 1.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uTex; uniform sampler2D uTex2; uniform sampler2D uMask; uniform sampler2D uMaskSoft;
uniform vec2 uRes; uniform vec2 uImg; uniform vec2 uImg2;
uniform float uMix, uZoom, uZoom2, uShift, uRadius, uReveal, uDim, uAlpha, uHover, uTime, uShape, uSolid, uSat, uHasMask;
uniform vec2 uFocus; uniform vec2 uFocus2; uniform vec2 uMouse; uniform vec2 uPos; uniform vec2 uPos2; uniform float uFit; uniform float uFit2; uniform float uSatLens; uniform float uLensR; uniform vec2 uPan; uniform vec4 uSpot[8]; uniform float uWash; uniform vec2 uFeather;
uniform vec3 uSolidColor; uniform vec3 uBg; uniform float uBgA;
varying vec2 vUv;

float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hh(i), hh(i + vec2(1., 0.)), u.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.03 + 1.7; a *= .5; } return s; }
// object-fit: cover — pos 는 잘리는 쪽에서 어디를 남길지(0 … 1, 가운데 .5)
// fit 0 = cover(꽉 채움), 1 = contain(통째로 — 누끼 사진은 둘레가 투명해 판 안에 떠 있다)
vec2 cover(vec2 uv, vec2 res, vec2 img, vec2 pos, float fit){
  float rs = res.x / res.y, ri = img.x / img.y;
  vec2 sc = rs > ri ? vec2(1., ri / rs) : vec2(rs / ri, 1.);
  vec2 sn = rs > ri ? vec2(rs / ri, 1.) : vec2(1., ri / rs);
  vec2 s = mix(sc, sn, fit);
  return (uv - .5) * s + .5 + (pos - .5) * (1. - s) * (1. - fit);
}
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }

void main(){
  vec2 uv = vUv;
  // 모서리
  float d = sdRound(uv * uRes - uRes * .5, uRes * .5, min(uRadius, min(uRes.x, uRes.y) * .5));
  float a = 1. - smoothstep(-.8, .8, d);
  // 로고 모양으로 오그라듦 — 흐린 마스크를 문턱으로 깎아 가장자리부터 녹아 들어간다
  if (uHasMask > .5 && uShape > 0.) {
    float soft = texture2D(uMaskSoft, uv).r, hard = texture2D(uMask, uv).r;
    float th = mix(-.02, .5, smoothstep(0., .85, uShape));
    float m = mix(soft, hard, smoothstep(.6, 1., uShape));
    a *= smoothstep(th - .025, th + .025, m);
  }
  // 나타남 — 아래에서 위로, 물결진 가장자리
  float n = fbm(uv * 2.3 + vec2(0., uTime * .025));
  float v = uv.y * .72 + n * .28;
  float vis = 1. - smoothstep(uReveal * 1.32 - .32, uReveal * 1.32, v);
  float rz = 1. + (1. - uReveal) * .22;
  // 줌 · 시차
  vec2 q  = (uv - uFocus)  / (uZoom * rz)  + uFocus;  q.y  += uShift;
  vec2 q2 = (uv - uFocus2) / (uZoom2 * rz) + uFocus2; q2.y += uShift;
  // 커서 렌즈(볼록)
  vec2 dm = (uv - uMouse) * vec2(uRes.x / uRes.y, 1.);
  float lr = length(dm);
  float lens = smoothstep(uLensR, 0., lr) * uHover;
  // 렌즈 안쪽만 색이 살아나는 테(uSatLens) — 가장자리는 값 노이즈로 물결지게
  float lensM = (1. - smoothstep(uLensR * .5 + (n - .5) * .08, uLensR * .92, lr)) * uHover;
  q += uPan; q2 += uPan;
  q  -= (uv - uMouse) * lens * .09;
  q2 -= (uv - uMouse) * lens * .09;
  // 두 사진 사이 — 액체처럼 번지며
  float w = smoothstep(n * .55, n * .55 + .45, uMix);
  vec2 flow = vec2(fbm(uv * 3.1 + 1.7), fbm(uv * 3.1 + 9.2)) - .5;
  vec4 A = texture2D(uTex,  cover(q  + flow * w * .24,        uRes, uImg,  uPos,  uFit));
  vec4 B = texture2D(uTex2, cover(q2 - flow * (1. - w) * .24, uRes, uImg2, uPos2, uFit2));
  vec4 c = mix(A, B, w);                       // 곱한 알파
  float l = dot(c.rgb, vec3(.299, .587, .114));
  // 사람마다 색이 따로 돌아오는 자리(uSpot: x, y, 반지름, 세기 — 판 uv 기준)
  float spot = 0.;
  for (int i = 0; i < 8; i++) { vec4 sp = uSpot[i]; if (sp.w > 0.) {
    float dd = length((uv - sp.xy) * vec2(uRes.x / uRes.y, uWash > 0. ? .72 : 1.));   // 바램 판에선 사람 키에 맞춰 세로로 긴 타원
    spot = max(spot, (1. - smoothstep(sp.z * .5 + (n - .5) * .03, sp.z, dd)) * sp.w); } }
  float satT = mix(uSat, 1., max(lensM * uSatLens, spot));
  // 바램 판(uWash): 어두운 것(사람 · 그림자)만 색이 빠지고 옅게 바랜다 — 밝은 바닥은 그대로라 둥근 자국이 남지 않는다
  float gate = uWash > 0. ? smoothstep(.74, .42, l) : 1.;   // 바닥(밝기 .79~.93)은 건드리지 않는다
  c.rgb = mix(vec3(l), c.rgb, mix(1., satT, gate));
  c.rgb = mix(c.rgb, vec3(.955, .962, .978) * c.a, uWash * (1. - spot) * gate);
  c.rgb *= 1. + lensM * uSatLens * .05;
  c.rgb *= 1. - uDim;
  c.rgb = mix(c.rgb, uSolidColor * c.a, uSolid);
  c = c + vec4(uBg * uBgA, uBgA) * (1. - c.a);  // 판 바탕(알약) 위에
  // 위아래 끝이 바탕에 녹아든다(uFeather: 위 · 아래, 판 높이에 대한 비율) — 앞뒤 그림이 맞붙지 않게
  float fe = (uFeather.x > 0. ? smoothstep(0., uFeather.x, 1. - uv.y) : 1.) * (uFeather.y > 0. ? smoothstep(0., uFeather.y, uv.y) : 1.);
  float k = a * vis * uAlpha * fe;
  gl_FragColor = c * k;
}`;

const blank = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; })();

export async function start(canvas, opt = {}) {
  // 안티앨리어싱(MSAA)은 끔 — 판은 모두 화면에 반듯한 사각(둥근 모서리는 셰이더가 부드럽게 깎음)이라 티가 안 나고, 레티나 화면 가득 4배로 그리던 짐만 덜어 냄(10/31)
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
  const geo = new THREE.PlaneGeometry(1, 1, 48, 8);
  let W = innerWidth, H = innerHeight;
  const resize = () => { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
    cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);

  // 사진 · 마스크
  const texCache = new Map(), done = new Map();
  const loader = new THREE.TextureLoader();
  const tex = url => {
    if (!url) return Promise.resolve(blank);
    if (!texCache.has(url)) texCache.set(url, new Promise(res => loader.load(url, t => {
      t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = true;
      t.userData.size = new THREE.Vector2(t.image.width, t.image.height); done.set(url, t); res(t); warm(t);
    }, undefined, () => res(blank))));
    return texCache.get(url);
  };
  // 받은 사진은 한가할 때 하나씩 미리 GPU 에 올린다 — 처음 보이는 순간 올리느라 한 장이 늦게 그려져 넘김이 멈칫하지 않게(10/31)
  const warmQ = [];
  const warm = t => { warmQ.push(t); if (warmQ.length === 1) warmNext(); };
  const warmNext = () => { if (!warmQ.length) return; (window.requestIdleCallback || (f => setTimeout(f, 120)))(() => { try { renderer.initTexture(warmQ[0]); } catch {} warmQ.shift(); warmNext(); }, { timeout: 1500 }); };
  const masks = {};
  const maskTex = (name) => masks[name];
  // 로고 반쪽(viewBox 100×75 · 왼쪽 0–46.37, 오른쪽 53.63–100)을 판 크기 그대로 굽는다
  const LOGO_L = 'M0 0L46.3719 33.0451V41.0684L0 74.1135V66.7701C0 66.7701 21.6361 57.1763 21.6361 37.0567C21.6361 16.9372 0 7.34335 0 7.34335V0Z';
  const LOGO_R = 'M100 0L53.6281 33.0451V41.0684L100 74.1135V66.7701C100 66.7701 78.3639 57.1763 78.3639 37.0567C78.3639 16.9372 100 7.34335 100 7.34335V0Z';
  const bake = (d, x0, blur) => {
    const S = 16, w = Math.round(46.3719 * S), h = Math.round(74.1135 * S), pad = 0;
    const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    if (blur) g.filter = `blur(${blur}px)`;
    g.translate(pad, pad); g.scale(S, S); g.translate(-x0, 0); g.fillStyle = '#fff'; g.fill(new Path2D(d));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  };
  masks.L = { hard: bake(LOGO_L, 0, 0), soft: bake(LOGO_L, 0, 70) };
  masks.R = { hard: bake(LOGO_R, 53.6281, 0), soft: bake(LOGO_R, 53.6281, 70) };

  const items = [];
  const mouse = { x: -1e4, y: -1e4 };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  const api = { renderer, items, W: () => W, H: () => H };
  api.preload = urls => Promise.all(urls.map(tex));
  api.fit = {};   // 통째로 보일 사진(누끼) { url: 1 }
  api.pos = {};   // 사진마다 남길 자리 { url: [x, y] } — y 는 1 이 위

  api.add = (el, o = {}) => {
    const u = {
      uTex: { value: blank }, uTex2: { value: blank }, uMask: { value: blank }, uMaskSoft: { value: blank },
      uImg: { value: new THREE.Vector2(1, 1) }, uImg2: { value: new THREE.Vector2(1, 1) }, uRes: { value: new THREE.Vector2(1, 1) },
      uMix: { value: 0 }, uZoom: { value: o.zoom ?? 1 }, uZoom2: { value: o.zoom2 ?? 1 }, uShift: { value: 0 },
      uRadius: { value: o.radius ?? 0 }, uReveal: { value: o.reveal ? 0 : 1 }, uDim: { value: 0 }, uAlpha: { value: 0 },
      uHover: { value: 0 }, uTime: { value: 0 }, uShape: { value: 0 }, uSolid: { value: 0 }, uSat: { value: 1 },
      uHasMask: { value: o.mask ? 1 : 0 }, uFocus: { value: new THREE.Vector2(...(o.focus || [.5, .5])) },
      uFocus2: { value: new THREE.Vector2(...(o.focus2 || [.5, .5])) }, uMouse: { value: new THREE.Vector2(.5, .5) },
      uSolidColor: { value: new THREE.Color(o.solid || '#16171D') }, uBend: { value: 0 },
      uPos: { value: new THREE.Vector2(.5, .5) }, uPos2: { value: new THREE.Vector2(.5, .5) },
      uBg: { value: new THREE.Color(o.bg || '#E9EEF6') }, uBgA: { value: 0 }, uFit: { value: 0 }, uFit2: { value: 0 }, uSatLens: { value: 0 }, uLensR: { value: .34 }, uPan: { value: new THREE.Vector2(0, 0) },
      uSpot: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uWash: { value: 0 }, uFeather: { value: new THREE.Vector2(0, 0) },
    };
    if (o.mask) { u.uMask.value = masks[o.mask].hard; u.uMaskSoft.value = masks[o.mask].soft; }
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = o.z ?? items.length; mesh.frustumCulled = false;
    scene.add(mesh);
    const it = { el, u, mesh, o, ready: false, alpha: 1, hoverT: 0 };
    // 이미 받은 사진이면 같은 장(frame)에 바로 바꾼다 — 바뀌는 순간 한 장이라도 엉뚱한 사진이 끼지 않게
    const put = (slot, t, url) => { const two = slot === 2, ps = api.pos[url] || [.5, .5];
      u[two ? 'uTex2' : 'uTex'].value = t; u[two ? 'uImg2' : 'uImg'].value = t.userData.size || new THREE.Vector2(1, 1); u[two ? 'uPos2' : 'uPos'].value.set(ps[0], ps[1]); u[two ? 'uFit2' : 'uFit'].value = api.fit[url] || 0; };
    it.cur = [];
    it.set = (slot, url) => { if (it.cur[slot] === url) return Promise.resolve(); it.cur[slot] = url;
      if (done.has(url)) { put(slot, done.get(url), url); return Promise.resolve(); }
      return tex(url).then(t => { if (it.cur[slot] === url) put(slot, t, url); }); };
    // 두 장 사이 — 직접 고를 때
    it.pair = (a, b, mix) => { it.set(1, a); it.set(2, b); u.uMix.value = mix; it._i = undefined; };
    // 여러 장 차례로: p = 0 … n-1, 정수 근처에서는 또렷하게 머문다
    it.urls = [];
    it.seq = (urls, p) => {
      it.urls = urls;
      const n = urls.length - 1, c = Math.max(0, Math.min(n, p));
      const i = Math.min(n - 1, Math.floor(c)), f = c - i;
      if (it._i !== i) { it._i = i; it.set(1, urls[i]); it.set(2, urls[Math.min(n, i + 1)]); }
      u.uMix.value = n < 1 ? 0 : (f < .18 ? 0 : f > .82 ? 1 : (f - .18) / .64);
    };
    Promise.all([it.set(1, o.src), it.set(2, o.src2 || o.src)]).then(() => { it.ready = true; });
    items.push(it);
    return it;
  };

  // 매 장(frame): DOM 자리를 따라간다
  let last = performance.now(), vel = 0, drawn = true;
  api.frame = (scrollVel = 0) => {
    const now = performance.now(), dt = Math.min(64, now - last) / 16.67; last = now;
    vel += (scrollVel - vel) * Math.min(1, .18 * dt);
    const t = now / 1000;
    let any = false;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      const on = it.ready && r.width > 1 && r.height > 1 && r.bottom > -60 && r.top < H + 60 && r.right > -60 && r.left < W + 60
        && it.alpha > .001;
      it.mesh.visible = on;
      if (!on) continue;
      any = true;
      const u = it.u;
      it.mesh.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 0);
      it.mesh.scale.set(r.width, r.height, 1);
      u.uRes.value.set(r.width, r.height);
      u.uTime.value = t;
      // 들어올 때 저절로 나타남(되감으면 다시 숨음)
      if (it.o.reveal) { const k = Math.max(0, Math.min(1, (H - r.top) / (H * .62))); u.uReveal.value = k * k * (3 - 2 * k); }
      // 안쪽 시차 — 판이 화면 가운데를 지날 때 0
      if (it.o.speed) u.uShift.value = ((r.top + r.height / 2) - H / 2) / H * it.o.speed;
      // 빨리 굴리면 판 가운데가 뒤처지며 휜다
      u.uBend.value = it.o.bend === false ? 0 : Math.max(-34, Math.min(34, vel * 1.1)) * Math.min(1, r.height / H);
      // 커서
      if (!it.manual) {   // manual 판은 페이지가 커서 자리를 직접 준다
        const inside = mouse.x > r.left && mouse.x < r.right && mouse.y > r.top && mouse.y < r.bottom;
        it.hoverT += ((inside && it.o.hover !== false ? 1 : 0) - it.hoverT) * .08;
        u.uHover.value = it.hoverT;
        if (inside) u.uMouse.value.set((mouse.x - r.left) / r.width, 1 - (mouse.y - r.top) / r.height);
      }
      u.uAlpha.value = it.alpha;
    }
    // 보이는 판이 없으면 한 번만 비우고 쉰다 — 화면 가득한 투명 캔버스를 매 장 다시 그려 GPU 를 계속 쓰던 것(10/31)
    if (any || drawn) renderer.render(scene, cam);
    drawn = any;
  };
  return api;
}
