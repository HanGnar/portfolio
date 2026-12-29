// 수원화성 디오라마 · 움직이는 것들(차 · 사람 · 신호등 · 가로등 · 깃발 · 열기구 · 새)의 모양과 그리기
import { THREE, U, H, PAL, M, Geo, MAT, mesh, patch, loadBin } from './core.js';

const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, hyp = Math.hypot;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, step3 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HEX = {}, rgb = c => HEX[c] || (HEX[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const rnd = s => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;

// ───────── 색 ─────────
const CAR = ['#f1efe9', '#f1efe9', '#eceae4', '#dfdcd3', '#b9bec1', '#a9afb3', '#7c8288', '#565b61', '#3a3e43', '#26292d', '#2b2e33', '#2c3a53', '#5f2a30', '#cbbda3', '#48677f', '#8f3a33']; // 흰 · 은 · 회 · 검정이 대부분
const VAN = ['#f1efe9', '#eceae4', '#b9bec1', '#e2b23c', '#2b2e33', '#f1efe9', '#565b61', '#e2b23c'];
const TAXI = ['#c4c8ca', '#c4c8ca', '#f0eee8', '#d98a3c', '#c4c8ca', '#d98a3c', '#f0eee8', '#33373c'];
const BUS = ['#5a9b62', '#3f78b5', '#5a9b62', '#c04a40', '#3f78b5', '#5a9b62', '#e0ab3d', '#3f78b5'];
const TRUCK = ['#e9ecee', '#4a78ad', '#e9ecee', '#4a78ad', '#e9ecee', '#6f8f9c', '#e9ecee', '#3f5f8a'];
const MOTO = ['#2f7f86', '#c2553f', '#33373c', '#d9a441', '#3f6da6', '#e9ecee', '#7a3340', '#4d7a55'];
const PAL_W = 64, PAL_H = 128, palData = new Uint8Array(PAL_W * PAL_H * 4).fill(255);
const palSet = (x, y, c) => { const k = (y * PAL_W + x) * 4, v = rgb(c); palData[k] = v[0]; palData[k + 1] = v[1]; palData[k + 2] = v[2]; };
[CAR, VAN, TAXI, BUS, TRUCK, MOTO].forEach((r, y) => { for (let i = 0; i < 16; i++) palSet(i, y, r[i % r.length]); });
const palTex = new THREE.DataTexture(palData, PAL_W, PAL_H);
palTex.minFilter = palTex.magFilter = THREE.NearestFilter;
palTex.needsUpdate = true;
const uPal = { value: palTex };

// ───────── 틀: 면을 모으고, 완만하게 꺾인 곳만 부드럽게 이음 ─────────
const E0 = new THREE.Euler(), Q0 = new THREE.Quaternion();
class Mold {
  constructor() { this.F = []; this.m = new THREE.Matrix4(); }
  at(x, y, z, fn, ry = 0, rx = 0, rz = 0) { const k = this.m; this.m = k.clone().multiply(new THREE.Matrix4().compose(new V3(x, y, z), Q0.setFromEuler(E0.set(rx, ry, rz, 'YXZ')), new V3(1, 1, 1))); fn(this); this.m = k; return this; }
  face(P, o, uv) { this.F.push({ P: P.map(p => new V3(p[0], p[1], p[2]).applyMatrix4(this.m)), o, uv }); return this; }
  box(w, h, d, o, t = [1, 1]) { // 바닥 가운데가 원점. t = 윗면 비율(좁아지는 상자)
    const x = w / 2, z = d / 2, X = x * t[0], Z = z * t[1], s = o.skip || '';
    if (!s.includes('f')) this.face([[-x, 0, z], [x, 0, z], [X, h, Z], [-X, h, Z]], o, [[-x, 0], [x, 0], [X, h], [-X, h]]);
    if (!s.includes('b')) this.face([[x, 0, -z], [-x, 0, -z], [-X, h, -Z], [X, h, -Z]], o, [[x, 0], [-x, 0], [-X, h], [X, h]]);
    if (!s.includes('r')) this.face([[x, 0, z], [x, 0, -z], [X, h, -Z], [X, h, Z]], o, [[z, 0], [-z, 0], [-Z, h], [Z, h]]);
    if (!s.includes('l')) this.face([[-x, 0, -z], [-x, 0, z], [-X, h, Z], [-X, h, -Z]], o, [[-z, 0], [z, 0], [Z, h], [-Z, h]]);
    if (!s.includes('t')) this.face([[-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z]], o.top || o, [[-X, Z], [X, Z], [X, -Z], [-X, -Z]]);
    if (s.includes('u')) this.face([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], o, [[-x, -z], [x, -z], [x, z], [-x, z]]);
    return this;
  }
  lathe(R, seg, o, sx = 1, sz = 1) { // R = [[반지름, 높이], …] 아래에서 위로
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, b = (i + 1) / seg * TAU, p = (k, t) => [sin(t) * R[k][0] * sx, R[k][1], cos(t) * R[k][0] * sz], q = (k, t) => [t / TAU, k / (R.length - 1)], ob = R[j][2] || o;
      this.face([p(j, a), p(j, b), p(j + 1, b), p(j + 1, a)], ob, [q(j, a), q(j, i + 1 === seg ? TAU : b), q(j + 1, i + 1 === seg ? TAU : b), q(j + 1, a)]);
    }
    return this;
  }
  rod(a, b, r, seg, o, r2 = r) { // 두 점을 잇는 막대
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(), k = this.m, m = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1));
    this.m = k.clone().multiply(m); this.lathe([[r, 0], [r2, l]], seg, o); this.m = k; return this;
  }
  wheel(x, y, z, r, w, seg, o, side) { // 바깥면은 셰이더가 휠을 그림. side = 바깥 방향 ±1
    const e = side * w / 2, pv = [x, y, z], O = { ...o, w: o.w || 1, pv }, P = t => [y + cos(t) * r, z + sin(t) * r];
    const D = [], uv = [];
    for (let i = 0; i < seg; i++) { const t = i / seg * TAU, p = P(t); D.push([x + e, p[0], p[1]]); uv.push([cos(t), sin(t)]); }
    this.face(side > 0 ? D : D.slice().reverse(), { ...O, k: 7 }, side > 0 ? uv : uv.slice().reverse());
    for (let i = 0; i < seg; i++) { const a = P(i / seg * TAU), b = P((i + 1) / seg * TAU), f = [[x + e, a[0], a[1]], [x + e, b[0], b[1]], [x - e, b[0], b[1]], [x - e, a[0], a[1]]]; this.face(side > 0 ? f.reverse() : f, { ...O, k: 0, c: '#1b1c1e' }); }
    return this;
  }
  build(ty = 0, crease = 40) {
    const T = [], cs = cos(crease * PI / 180), at = new Map(), key = p => Math.round(p.x * 2e3) + ',' + Math.round(p.y * 2e3) + ',' + Math.round(p.z * 2e3), e1 = new V3(), e2 = new V3();
    for (const f of this.F) for (let i = 1; i < f.P.length - 1; i++) {
      const I = [0, i, i + 1], p = I.map(k => f.P[k]), n = e1.subVectors(p[1], p[0]).clone().cross(e2.subVectors(p[2], p[0]));
      const l = n.length(); if (l < 1e-7) continue; n.multiplyScalar(1 / l);
      const t = { p, n, a: l, o: f.o, uv: I.map(k => f.uv ? f.uv[k] : [0, 0]), W: f.W && I.map(k => f.W[k]) }; T.push(t);
      p.forEach(q => { const k = key(q); (at.get(k) || at.set(k, []).get(k)).push(t); });
    }
    const A = { p: [], n: [], c: [], k: [], v: [], u: [] }, seen = new Map(), idx = [], N = new V3();
    for (const t of T) t.p.forEach((q, i) => {
      N.set(0, 0, 0); for (const s of at.get(key(q))) if (s.n.dot(t.n) > cs && (s.o.sm || 0) === (t.o.sm || 0)) N.addScaledVector(s.n, s.a); N.normalize();
      const o = t.o, wj = t.W ? t.W[i] : o.w || 0, c = rgb(o.c || '#ffffff'), pv = o.pv || [0, 0, 0], u = t.uv[i], K = [q.x, q.y, q.z, N.x, N.y, N.z, ...u, ...c, o.k || 0, o.ty || 0, wj, o.g || 0, ...pv].map(v => Math.round(v * 1e3)).join();
      let k = seen.get(K);
      if (k === undefined) { k = A.p.length / 3; seen.set(K, k); A.p.push(q.x, q.y, q.z); A.n.push(N.x * 127, N.y * 127, N.z * 127, 0); A.c.push(...c, 255); A.k.push(o.k || 0, o.ty ?? ty, wj, o.g || 0); A.v.push(...pv); A.u.push(u[0], u[1]); }
      idx.push(k);
    });
    const g = new THREE.BufferGeometry(), B = (n, a, s, z) => g.setAttribute(n, new THREE.BufferAttribute(a, s, z));
    B('position', new Float32Array(A.p), 3); B('normal', Int8Array.from(A.n, Math.round), 4, true); B('color', new Uint8Array(A.c), 4, true); B('aK', new Uint8Array(A.k), 4, false); B('aPv', new Float32Array(A.v), 3); B('uv', new Float32Array(A.u), 2);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); g.tris = idx.length / 3;
    return g;
  }
}

// ───────── 같은 모양 여럿을 거리별로 나눠 그리는 상자 ─────────
let CAM = null, PX = 1e9; // PX = 1m 떨어진 1m가 화면에서 몇 픽셀인지(세로 1700 기준)
const PL = new Float32Array(24);
function lookFrom(camera) {
  CAM = camera ? camera.isCamera ? camera : camera.cam : null; if (!CAM) return;
  const m = new THREE.Matrix4().multiplyMatrices(CAM.projectionMatrix, new THREE.Matrix4().copy(CAM.matrixWorld).invert()), e = m.elements;
  PX = CAM.projectionMatrix.elements[5] * (globalThis.app?.phone ? 620 : 850); // 휴대폰은 더 가까이에서만 자세한 모양
  for (let i = 0; i < 3; i++) for (let s = 0; s < 2; s++) { const k = s ? -1 : 1, a = [0, 1, 2, 3].map(j => e[j * 4 + 3] + k * e[j * 4 + i]), l = hyp(a[0], a[1], a[2]); for (let j = 0; j < 4; j++) PL[(i * 2 + s) * 4 + j] = a[j] / l; }
}
// 화면 밖이면 0, 안이면 1m가 몇 픽셀인지
function seen(x, y, z, r) {
  if (!CAM) return 1e3;
  for (let i = 0; i < 20; i += 4) if (PL[i] * x + PL[i + 1] * y + PL[i + 2] * z + PL[i + 3] < -r) return 0;
  const c = CAM.matrixWorld.elements, d = hyp(x - c[12], y - c[13], z - c[14]);
  return PX / max(d, 1);
}
const thin = g => { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; q.tris = g.tris; return q; };
const P1 = 30, P2 = 14, P3 = 5.2, P4 = 2.2; // 1m가 몇 픽셀인지로 나눈 단계: 약 120m · 260m · 700m · 1700m
class Swarm {
  // lods = [{ geo, mat, depth, px: 이 크기 이상일 때, cast }], 첫 번째가 가장 자세함
  constructor(group, lods, cap, attrs = 1) {
    this.L = lods.map(l => {
      const g = l.geo, m = new THREE.InstancedMesh(g, l.mat, cap); m.frustumCulled = false; m.castShadow = !!l.cast; m.receiveShadow = l.recv !== false; if (l.depth) m.customDepthMaterial = l.depth; if (l.order) m.renderOrder = l.order;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const A = [];
      for (let i = 0; i < attrs; i++) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA' + i, a); A.push(a); }
      m.onBeforeShadow = (r, o, c, sc) => { if (sc.right > 1200) o.count = 0; }; m.onAfterShadow = () => { m.count = L.n; }; // 가끔만 그리는 전체 그림자에는 넣지 않음(자국이 남지 않게)
      m.count = 0; m.visible = false; group.add(m);
      const L = { m, A, M: m.instanceMatrix.array, a: A.map(v => v.array), n: 0, px: l.px || 0, cap }; return L;
    });
  }
  begin() { for (const l of this.L) l.n = 0; }
  pick(px) { for (const l of this.L) if (px >= l.px && l.n < l.cap) return l; return null; }
  end() { for (const l of this.L) { l.m.count = l.n; l.m.visible = l.n > 0; if (!l.n) continue; const im = l.m.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, l.n * 16); im.needsUpdate = true; for (const a of l.A) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * 4); a.needsUpdate = true; } } }
}
// 방향(ry) · 앞들림(pitch) · 크기로 자리 행렬을 씀
function setM(M, k, x, y, z, ry, p = 0, s = 1) {
  const S = sin(ry), C = cos(ry), a = sin(p), b = cos(p);
  M[k] = C * s; M[k + 1] = 0; M[k + 2] = -S * s; M[k + 3] = 0;
  M[k + 4] = -a * S * s; M[k + 5] = b * s; M[k + 6] = -a * C * s; M[k + 7] = 0;
  M[k + 8] = S * b * s; M[k + 9] = a * s; M[k + 10] = C * b * s; M[k + 11] = 0;
  M[k + 12] = x; M[k + 13] = y; M[k + 14] = z; M[k + 15] = 1;
}

// ───────── 차 모양 ─────────
// 단면: [z, 바닥y, 허리y, 어깨y, 위모서리y, 위가운데y, 바닥폭, 허리폭, 어깨폭, 위폭](폭은 반)
// glass = [앞유리 칸, 뒷유리 칸], wheel = [앞z, 뒤z, 반지름], door = 문틈 z, head · tail = [안쪽x, 바깥x, 아래y, 위y]
const SPEC = [
  { st: [[2.33, .27, .50, .72, .79, .81, .60, .76, .73, .60], [2.12, .20, .48, .77, .86, .89, .79, .91, .87, .72], [1.42, .18, .50, .86, .955, .99, .84, .92, .89, .74], [.86, .18, .52, .92, 1.01, 1.05, .86, .92, .90, .76], [.05, .18, .53, .95, 1.39, 1.455, .86, .92, .90, .61], [-.5, .18, .53, .96, 1.415, 1.485, .86, .92, .90, .61], [-1.05, .18, .53, .975, 1.35, 1.415, .86, .92, .89, .59], [-1.72, .19, .53, 1.0, 1.09, 1.12, .84, .92, .87, .68], [-2.15, .22, .53, .98, 1.06, 1.08, .80, .89, .84, .68], [-2.33, .30, .53, .90, .97, .985, .66, .80, .77, .64]],
    glass: [3, 6], wheel: [1.42, -1.42, .33], door: [.98, -.12, -1.12], head: [.42, .89, .60, .78], grille: [.40, .44, .68], tail: [.46, .89, .74, .89], plate: [.42, .60] },
  { st: [[2.3, .36, .60, .82, .90, .92, .60, .76, .72, .58], [2.1, .28, .58, .88, .98, 1.01, .80, .92, .88, .74], [1.4, .26, .62, 1.0, 1.07, 1.10, .87, .94, .91, .78], [.95, .26, .64, 1.05, 1.13, 1.17, .88, .94, .92, .80], [.25, .26, .65, 1.07, 1.57, 1.63, .88, .94, .92, .66], [-.6, .26, .65, 1.08, 1.61, 1.675, .88, .94, .92, .67], [-1.7, .26, .65, 1.10, 1.56, 1.625, .88, .94, .91, .65], [-2.12, .28, .65, 1.10, 1.18, 1.20, .84, .92, .88, .76], [-2.3, .36, .62, 1.02, 1.08, 1.10, .68, .82, .78, .68]],
    glass: [3, 6], wheel: [1.38, -1.36, .37], door: [1.0, -.08, -1.08], head: [.46, .90, .71, .90], grille: [.44, .52, .84], tail: [.50, .90, .84, 1.02], plate: [.46, .68] },
  { st: [[1.8, .28, .50, .68, .76, .78, .50, .64, .60, .48], [1.62, .20, .48, .76, .85, .88, .70, .78, .75, .62], [1.15, .18, .50, .86, .95, .99, .75, .80, .78, .66], [.85, .18, .52, .91, 1.0, 1.04, .76, .80, .78, .68], [.10, .18, .53, .94, 1.40, 1.46, .76, .80, .78, .56], [-.6, .18, .53, .95, 1.42, 1.49, .76, .80, .78, .57], [-1.35, .18, .53, .97, 1.36, 1.42, .76, .80, .77, .55], [-1.66, .20, .53, .97, 1.06, 1.08, .74, .79, .76, .64], [-1.8, .30, .50, .88, .95, .96, .58, .70, .67, .57]],
    glass: [3, 6], wheel: [1.12, -1.14, .29], door: [.82, -.10, -.98], head: [.36, .76, .58, .78], grille: [.28, .38, .52], tail: [.50, .76, .72, .92], plate: [.40, .60] },
  { st: [[2.55, .32, .55, .80, .92, .95, .62, .78, .74, .62], [2.35, .24, .55, .90, 1.05, 1.09, .84, .94, .91, .80], [1.95, .22, .58, 1.0, 1.15, 1.20, .90, .97, .95, .84], [1.70, .22, .60, 1.04, 1.22, 1.27, .92, .975, .96, .86], [.85, .22, .60, 1.08, 1.82, 1.90, .92, .975, .96, .78], [-.6, .22, .60, 1.10, 1.87, 1.95, .92, .975, .96, .79], [-2.2, .22, .60, 1.10, 1.84, 1.92, .92, .975, .95, .78], [-2.45, .26, .60, 1.10, 1.25, 1.28, .88, .95, .93, .84], [-2.55, .36, .60, 1.0, 1.10, 1.12, .76, .88, .85, .78]],
    glass: [3, 6], wheel: [1.62, -1.5, .34], door: [1.35, .22, -1.0], head: [.50, .90, .66, .86], grille: [.46, .42, .62], tail: [.72, .94, .62, 1.05], plate: [.40, .62] },
  { st: [[5.45, .40, 1.0, 2.50, 2.92, 3.0, 1.02, 1.08, 1.05, .84], [5.18, .32, 1.0, 2.55, 3.0, 3.10, 1.20, 1.245, 1.235, 1.02], [-5.2, .32, 1.0, 2.55, 3.0, 3.10, 1.20, 1.245, 1.235, 1.02], [-5.45, .42, 1.0, 2.50, 2.92, 3.0, 1.06, 1.12, 1.10, .88]],
    wheel: [2.75, -2.65, .49], door: [4.85, 3.9, .62, -.62], head: [.62, 1.08, .66, .88], grille: [0, 0, 0], tail: [.86, 1.10, .80, 1.35], plate: [.50, .62] },
  { st: [[2.52, .34, .60, .92, 1.02, 1.04, .64, .76, .74, .64], [2.42, .30, .60, 1.0, 1.10, 1.13, .80, .86, .85, .78], [1.95, .30, .60, 1.06, 1.80, 1.88, .82, .87, .86, .72], [1.25, .30, .60, 1.08, 1.84, 1.93, .82, .87, .86, .72], [.98, .32, .60, 1.08, 1.76, 1.83, .80, .86, .84, .70]],
    glass: [1, 9], wheel: [1.72, -1.5, .31], door: [2.22, 1.12, 9], head: [.44, .82, .66, .84], grille: [.36, .50, .62], tail: [.55, .80, .52, .64], plate: [.46, .52] },
  { wheel: [.66, -.64, .29], door: [9, 9, 9], head: [9, 9, 9, 9], grille: [0, 0, 0], tail: [9, 9, 9, 9], plate: [9, 9] },
  { wheel: [1.25, -1.35, .4], door: [9, 9, 9], head: [9, 9, 9, 9], grille: [0, 0, 0], tail: [9, 9, 9, 9], plate: [9, 9] }
];
const seat = '#2a2c30';
function hull(g, ty, lod) { // 단면을 이어 차체를 만듦
  const S = SPEC[ty], st = lod ? S.st.filter((s, i) => ty === 4 || (lod === 1 ? !(i === 2 && ty !== 5) && !(i === 5 && ty !== 5) : ![1, 2, 5, 7].includes(i) || ty === 5)) : S.st, n = st.length, bus = ty === 4, G = S.glass || [99, 99];
  const at = i => S.st.indexOf(st[i]), side = lod ? 21 : 1;
  const pt = (s, j, k) => j === 0 ? [k * s[6], s[1], s[0]] : j === 1 ? [k * s[7], s[2], s[0]] : j === 2 ? [k * s[8], s[3], s[0]] : j === 3 ? [k * s[9], s[4], s[0]] : [0, s[5], s[0]];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) for (const k of [1, -1]) {
    const a = st[i], b = st[i + 1], P = [pt(a, j, k), pt(b, j, k), pt(b, j + 1, k), pt(a, j + 1, k)], ia = at(i), ib = at(i + 1);
    let o, uv;
    if (i === 0) { o = { k: bus ? 11 : 5 }; uv = P.map(p => [p[0], p[1]]); }
    else if (ib === S.st.length - 1 && ty !== 5) { o = { k: bus ? 12 : 6 }; uv = P.map(p => [p[0], p[1]]); }
    else if (j < 2 || (j === 2 && bus)) { o = { k: bus ? (lod ? 22 : 10) : side }; uv = P.map(p => [p[2], p[1]]); }
    else if (j === 2) { const gl = ib > G[0] && ia <= G[1]; o = { k: gl ? 3 : side, sm: gl ? 1 : 0 }; uv = gl ? [[a[0], 0], [b[0], 0], [b[0], 1], [a[0], 1]] : P.map(p => [p[2], p[1]]); }
    else { const w = ia <= G[0] && ib > G[0], r = ia <= G[1] && ib > G[1]; o = { k: w || r ? 4 : bus ? 13 : 2, sm: w || r ? 2 : 0 }; uv = w ? [[k, 0], [k, 1], [0, 1], [0, 0]] : r ? [[k, 1], [k, 0], [0, 0], [0, 1]] : P.map(p => [p[0], p[2]]); }
    if (k < 0) { P.reverse(); uv.reverse(); }
    g.face(P, o, uv);
  }
  for (const e of [0, n - 1]) { // 앞뒤 막기
    const s = st[e], f = e === 0, k = f ? (bus ? 11 : 5) : ty === 5 ? 2 : bus ? 12 : 6;
    for (let j = 0; j < 4; j++) { const a = pt(s, j, 1), b = pt(s, j + 1, 1), P = [[-a[0], a[1], a[2]], a, b, [-b[0], b[1], b[2]]], uv = P.map(p => [p[0], p[1]]); if (!f) { P.reverse(); uv.reverse(); } g.face(P, { k }, uv); }
  }
}
function wheels(g, ty, lod, x, w, seg = 12) {
  if (lod) return;
  const [a, b, r] = SPEC[ty].wheel;
  for (const s of [1, -1]) { g.wheel(s * (x - w / 2), r, a, r, w, seg, { w: 2 }, s); g.wheel(s * (x - w / 2), r, b, r, w, seg, { w: 1 }, s); }
}
function carGeo(ty, lod, taxi) {
  const g = new Mold(), wm = SPEC[ty].st[3][7];
  hull(g, ty, lod); wheels(g, ty, lod, wm + .015, .22);
  if (!lod) { // 옆거울
    const c = SPEC[ty].st[SPEC[ty].glass[0]], x = c[8] + .1, y = c[3] + .02, z = c[0] - .22;
    for (const k of [1, -1]) g.at(k * x, y, z, m => m.box(.2, .13, .1, { k: 2, sm: 3, skip: 'u' }, [.9, .7]));
    carTrim(g, ty);
    if (ty === 1) for (const k of [1, -1]) g.at(k * .6, 1.6, -.75, m => m.box(.04, .05, 1.6, { k: 8, c: '#9fa4a8', skip: 'fb' })); // 지붕 레일
  }
  if (taxi) g.at(0, 1.42, -.1, m => m.box(.62, .15, .2, { k: 9, c: '#f6ead0', g: 1 }, [.88, .7])); // 지붕등
  return g.build(ty);
}
function carTrim(g, ty) { // 가까이서 보이는 튀어나온 부품
  const S = SPEC[ty], st = S.st, n = st.length, [wa, wb, wr] = S.wheel, D = S.door, G = S.glass, suv = ty === 1, bt = suv ? .12 : 0, K = { k: 8, c: '#232528' }, CR = { k: 8, c: ty === 2 ? '#2f3235' : '#a6abae' }, F = { k: suv ? 8 : 2, c: suv ? '#2b2d30' : '#ffffff', sm: 6 };
  const sx = (z, y) => { let i = 0; while (i < n - 2 && st[i + 1][0] > z) i++; const a = st[i], b = st[i + 1], t = clamp((a[0] - z) / (a[0] - b[0]), 0, 1), q = j => a[j] + (b[j] - a[j]) * t; return y <= q(2) ? mix(q(6), q(7), clamp((y - q(1)) / (q(2) - q(1)), 0, 1)) : mix(q(7), q(8), clamp((y - q(2)) / (q(3) - q(2)), 0, 1)); };
  const two = (P, o) => { g.face(P, o); g.face(P.map(p => [-p[0], p[1], p[2]]).reverse(), o); };
  for (const z0 of [wa, wb]) { const R0 = wr * 1.17 - .012, R1 = R0 + .05, m = 9, P = (i, r, d) => { const a = (-6 + 192 * i / m) * PI / 180, z = z0 + cos(a) * r, y = wr + sin(a) * r; return [sx(z, y) + d, y, z]; };
    for (let i = 0; i < m; i++) { two([P(i + 1, R0, .024), P(i + 1, R1, .018), P(i, R1, .018), P(i, R0, .024)], F); two([P(i, R1, .018), P(i + 1, R1, .018), P(i + 1, R1, -.01), P(i, R1, -.01)], F); two([P(i, R0, -.09), P(i + 1, R0, -.09), P(i + 1, R0, .024), P(i, R0, .024)], K); } }
  for (let i = G[0]; i <= G[1]; i++) { const a = st[i], b = st[i + 1], A = (d, h) => [a[8] + d, a[3] + h, a[0]], B = (d, h) => [b[8] + d, b[3] + h, b[0]]; two([A(.012, -.014), B(.012, -.014), B(.012, .012), A(.012, .012)], CR); two([A(.012, .012), B(.012, .012), B(-.015, .014), A(-.015, .014)], CR); } // 유리 밑 테
  for (const k of [1, -1]) { for (const z of [D[1] + .17, D[2] + .17]) { const y = .74 + (suv || ty === 3 ? .1 : 0); g.at(k * (sx(z, y) + .012), y - .016, z, m => m.box(.032, .032, .18, { k: 2, sm: 5, skip: k > 0 ? 'l' : 'r' })); } }
  const zf = st[0][0], zr = st[n - 1][0], fp = .4 + bt * .6, rp = S.plate[0] + .02, q = (x0, x1, y0, y1, z, o, bk) => { const P = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], uv = P.map(p => [p[0], p[1]]); if (bk) { P.reverse(); uv.reverse(); } g.face(P, o, uv); };
  g.at(0, fp - .015, zf, m => m.box(.56, .14, .022, { ...K, skip: 'b' })); q(-.262, .262, fp - .002, fp + .112, zf + .026, { k: 5 }); g.at(0, rp - .015, zr, m => m.box(.56, .14, .022, { ...K, skip: 'f' })); q(-.262, .262, rp - .002, rp + .112, zr - .026, { k: 6 }, 1); // 번호판
  g.at(0, .185 + bt, zf - .1, m => m.box(1.3, .075, .28, { ...K, skip: 'u' }, [.94, .9])); g.at(0, .2 + bt, zr + .1, m => m.box(1.34, .1, .27, { ...K, skip: 'u' }, [.94, .92])); g.rod([.48, .24 + bt * .7, zr + .1], [.48, .24 + bt * .7, zr - .055], .032, 6, { k: 8, c: '#7d8285' });
  const c = st[G[0]], d = st[G[0] + 1], W = (u, x) => { const e = 1 - (x / c[9]) ** 2 * .6, y0 = mix(c[4], c[5], e), y1 = mix(d[4], d[5], e); return [x, y0 + (y1 - y0) * u + .016, c[0] + (d[0] - c[0]) * u + .01]; }; g.rod(W(.05, .58), W(.24, -.02), .009, 3, K); g.rod(W(.05, -.08), W(.24, -.6), .009, 3, K); // 와이퍼
  const e = st[G[1]], y = e[5]; g.at(0, y - .015, e[0] + .12, m => m.box(.05, .085, .2, { k: 2, sm: 7, skip: 'u' }, [.3, .35]));
  for (const k of [1, -1]) { const v = st[G[0]], x = v[8] + .1, yy = v[3] + .02, z = v[0] - .22; g.at(k * x, yy + .015, z - .052, m => m.box(.16, .095, .006, { k: 8, c: '#8fa2ac', skip: 'f' })); g.at(k * (x - .1), yy - .015, z + .01, m => m.box(.1, .05, .06, K)); }
}
// 멀리서 보는 차: 몸통 상자와 유리 상자(700m 밖), 더 멀면 상자 하나
function carFar(ty, tiny) {
  const g = new Mold(), S = SPEC[ty], st = S.st, box = (x, x2, y0, y1, z0, z1, u0, u1, K) => { const s = (P, k, f, o = {}) => g.face(P, { k, ...o }, P.map(f)); // x 아래 반폭, x2 위 반폭, z0 뒤 z1 앞, u0 u1 위쪽 뒤앞
    for (const e of [1, -1]) { const P = [[e * x, y0, z1], [e * x, y0, z0], [e * x2, y1, u0], [e * x2, y1, u1]]; s(e > 0 ? P : P.slice().reverse(), K[0], K[4] ? p => [p[2], p[1] === y0 ? 0 : 1] : p => [p[2], p[1]]); }
    s([[-x, y0, z1], [x, y0, z1], [x2, y1, u1], [-x2, y1, u1]], K[1], K[4] ? p => [Math.sign(p[0]), p[1] === y0 ? 0 : 1] : p => [p[0], p[1]]); s([[x, y0, z0], [-x, y0, z0], [-x2, y1, u0], [x2, y1, u0]], K[2], K[4] ? p => [Math.sign(p[0]), p[1] === y0 ? 0 : 1] : p => [p[0], p[1]]); s([[-x2, y1, u1], [x2, y1, u1], [x2, y1, u0], [-x2, y1, u0]], K[3], p => [p[0], p[2]]); };
  if (ty === 6) { box(.3, .22, .1, 1.5, -.9, .8, -.5, .2, [2, 2, 2, 2]); return g.build(6); }
  const n = st.length, zf = st[0][0], zr = st[n - 1][0], q = st[Math.min(3, n - 1)], w = q[7];
  if (ty === 4) box(w, w - .03, .32, 3.06, zr, zf, zr, zf, [22, 11, 12, 13]);
  else if (ty === 5) { box(.86, .74, .3, 1.88, .98, 2.5, .98, 2.0, [2, 5, 2, 2]); box(.86, .86, .45, 1.2, -2.55, .95, -2.55, .95, [2, 2, 2, 17]); }
  else { const G = S.glass, a = st[G[0]], b = st[G[0] + 1], c = st[G[1]], d = st[G[1] + 1], y = q[3], h = b[5]; if (tiny) box(w, w * .8, .2, h * .82, zr, zf, zr + .5, zf - 1.1, [21, 2, 2, 2]); else { box(w, w - .03, .2, y, zr, zf, zr + .08, zf - .12, [21, 5, 6, 2]); box(w - .04, b[9], y, h, d[0], a[0], c[0], b[0], [3, 4, 4, 2, 1]); } }
  return g.build(ty);
}
function busGeo(lod) {
  const g = new Mold(); hull(g, 4, lod);
  if (!lod) {
    wheels(g, 4, 0, 1.255, .3, 14);
    g.at(0, 3.04, 1.4, m => m.box(1.7, .2, 2.5, { k: 19, c: '#d5d6d2' }, [.92, .94])); g.at(0, 3.04, -2.6, m => m.box(1.6, .16, 1.7, { k: 19, c: '#c9cbc8' }, [.92, .94]));
    g.at(0, .3, 5.42, m => m.box(2.16, .2, .16, { c: '#2b2d30' }, [.96, .8])); g.at(0, .34, -5.42, m => m.box(2.1, .2, .16, { c: '#2b2d30' }, [.96, .8])); for (const k of [-1, 1]) { g.rod([k * .62, 1.2, 5.475], [k * .2, 2.05, 5.42], .016, 3, { c: '#1f2123' }); g.at(k * 1.255, .96, 0, m => m.box(.03, .05, 10.2, { c: '#8b8f90' })); }
    for (const k of [1, -1]) { g.rod([k * 1.02, 2.72, 5.36], [k * 1.3, 2.62, 5.62], .025, 4, { c: '#2b2d30' }); g.at(k * 1.32, 2.16, 5.62, m => m.box(.2, .46, .1, { c: '#2b2d30', skip: 'u' })); }
  }
  return g.build(4);
}
function truckGeo(lod) {
  const g = new Mold(); hull(g, 5, lod); wheels(g, 5, lod, .84, .2);
  const P = { k: 2 }, D = { c: '#3a3d41' };
  g.at(0, .42, -.85, m => m.box(1.1, .3, 3.3, D));
  g.at(0, .72, -.82, m => { // 적재함: 바닥과 네 벽
    m.face([[-.84, .06, 1.7], [.84, .06, 1.7], [.84, .06, -1.7], [-.84, .06, -1.7]], { c: '#6a6d6f' });
    if (lod) { m.box(1.72, .4, 3.4, { ...P, skip: 't' }); return; }
    m.at(0, 0, 1.72, q => q.box(1.72, .62, .05, P)); m.at(0, 0, -1.72, q => q.box(1.72, .4, .05, { ...P, k: 16 }));
    for (const k of [1, -1]) m.at(k * .85, 0, 0, q => q.box(.05, .4, 3.4, P));
  });
  const C = [['#b98f62', -.38, .9, .8, .62, .7], ['#c29a6c', .42, .95, .7, .5, .75], ['#a9855c', -.4, .1, .76, .5, .7], ['#6f8f6a', .4, .05, .72, .42, .8], ['#bb9468', .02, -.85, 1.2, .56, .7]]; // 짐
  if (!lod) { for (const k of [1, -1]) { g.rod([k * .84, 1.12, 2.1], [k * 1.02, 1.2, 2.2], .014, 3, D); g.at(k * 1.03, 1.02, 2.21, m => m.box(.12, .26, .05, D)); g.at(k * .76, .3, -1.98, m => m.box(.24, .34, .02, D)); g.at(k * .87, .95, -.82, m => m.box(.025, .035, 3.3, { c: '#8b8f90' })); } g.at(0, .3, 2.5, m => m.box(1.5, .16, .1, D)); }
  if (lod) g.at(0, .78, -.7, m => m.box(1.45, .5, 2.4, { c: '#b08a60' })); else for (const [c, x, z, w, h, d] of C) g.at(x, .78, z - .75, m => m.box(w, h, d, { c, k: 17 }));
  return g.build(5);
}
function motoGeo(lod) { // 배달 오토바이와 탄 사람
  const g = new Mold(), [a, b, r] = SPEC[6].wheel, K = { c: '#26282b' }, P = { k: 2 }, J = { c: '#3b4554' }, L = { c: '#2e3238' }, q = lod ? 4 : 6;
  if (lod) { for (const z of [a, b]) g.at(0, 0, z, m => m.box(.1, r * 2, r * 2, { c: '#222427' })); }
  else for (const [z, w] of [[a, 2], [b, 1]]) { g.wheel(.03, r, z, r, .06, 12, { w }, 1); g.wheel(-.03, r, z, r, .06, 12, { w }, -1); }
  g.at(0, .34, .02, m => m.box(.24, .16, .7, K)); g.at(0, .42, -.42, m => m.box(.26, .3, .74, P, [.8, .9])); g.at(0, .72, -.3, m => m.box(.24, .07, .74, K));
  g.at(0, .36, .42, m => m.box(.34, .5, .1, P, [.8, .5]), 0, -.22);
  if (!lod) { g.rod([0, .3, .66], [0, 1.02, .4], .035, 5, { k: 8, c: '#8d9296' }); g.rod([-.33, 1.02, .34], [.33, 1.02, .34], .02, 4, K); g.at(0, .82, .46, m => m.box(.16, .14, .08, { k: 15, c: '#ffffff' })); g.at(0, .66, -.8, m => m.box(.14, .08, .05, { k: 14, c: '#a02020' })); }
  g.at(0, .82, -.72, m => m.box(.44, .42, .42, { k: 2, sm: 5 })); // 배달통
  g.at(0, .8, -.16, m => m.box(.38, .56, .24, J, [1.05, .85]), 0, .16);
  g.at(0, 1.36, .02, m => m.lathe([[.06, 0], [.135, .08], [.14, .18], [.09, .28], [.001, .31]], lod ? 5 : 8, { k: 18, c: '#e9e7e1' }));
  for (const k of [1, -1]) { g.rod([k * .21, 1.28, -.06], [k * .28, 1.08, .14], .055, q, J, .045); if (!lod) g.rod([k * .28, 1.08, .14], [k * .3, 1.03, .34], .045, 5, J, .035); g.rod([k * .12, .82, -.16], [k * .17, .74, .22], .075, q, L, .06); g.rod([k * .17, .74, .22], [k * .16, .36, .12], .06, q, L, .045); if (!lod) g.at(k * .16, .28, .18, m => m.box(.09, .08, .24, { c: '#1d1e20' })); }
  return g.build(6);
}

// ───────── 차 재질: 문틈 · 전조등 · 번호판 · 휠 · 버스 창은 셰이더가 그림 ─────────
const f1 = v => Number(v).toFixed(4), vec = a => `vec${a.length}(${a.map(f1).join()})`, tab = (n, k, f) => `const vec${k} ${n}[8] = vec${k}[8](${SPEC.map(s => vec(f(s))).join()});`;
const VEH_V = `
attribute vec4 aK, iA0, iA1; attribute vec3 aPv; uniform sampler2D uPal;
varying vec4 vS; varying vec3 vL, vPaint, vK; varying vec2 vUv2, vFd;
vec3 linV( vec3 c ) { return c * ( c * ( c * .305306011 + .682171111 ) + .012522878 ); }
`; // iA0 = 바퀴 돌림, 앞바퀴 꺾임, 숙임, 기울기 · iA1 = 등 묶음, 색 줄*16+번호, 흐려짐, 씨앗
const VEH_G = `float oxA( out float lf ) { // 소 걸음: 땅에 닿은 동안은 몸이 간 만큼 뒤로(iA0.x 걸음, iA0.y 한 걸음 거리)
	float c = fract( iA0.x / 6.2831853 + ( aPv.z > 0. ? .25 : 0. ) + ( aPv.x > 0. ? 0. : .5 ) ), a = iA0.y * .325 / max( aPv.y, .1 ); lf = 0.; if ( aK.z > 3.5 ) return .035 * sin( iA0.x * 2. ) * step( .01, iA0.y ) + .05 * sin( uTime * .6 + iA1.w * 20. );
	if ( c < .65 ) return - a * ( 1. - 2. * c / .65 ); float u = ( c - .65 ) / .35; lf = sin( u * 3.1416 ) * min( 1., iA0.y ); return a * cos( u * 3.1416 ); }
`;
const VEH_N = `if ( aK.z > 2.5 ) { float lf, g = oxA( lf ), c = cos( g ), s = sin( g ); objectNormal.yz = vec2( objectNormal.y * c - objectNormal.z * s, objectNormal.y * s + objectNormal.z * c ); } else if ( aK.z > .5 ) { float c = cos( iA0.x ), s = sin( iA0.x ); objectNormal.yz = vec2( objectNormal.y * c - objectNormal.z * s, objectNormal.y * s + objectNormal.z * c ); if ( aK.z > 1.5 ) { c = cos( iA0.y ); s = sin( iA0.y ); objectNormal.xz = vec2( objectNormal.x * c + objectNormal.z * s, - objectNormal.x * s + objectNormal.z * c ); } }`;
const VEH_M = `
if ( aK.z > 2.5 ) { float lf, g = oxA( lf ), c = cos( g ), s = sin( g ); vec3 q = transformed - aPv; if ( aK.z < 3.5 ) { float m = clamp( - q.y / aPv.y, 0., 1. ); q.y *= ( lf > 0. ? 1. - .12 * lf : 1. / c ); q.z += lf * .1 * sin( m * 3.1416 ); } q.yz = vec2( q.y * c - q.z * s, q.y * s + q.z * c ); transformed = aPv + q; }
else if ( aK.z > .5 ) { vec3 q = transformed - aPv; float c = cos( iA0.x ), s = sin( iA0.x ); q.yz = vec2( q.y * c - q.z * s, q.y * s + q.z * c ); if ( aK.z > 1.5 ) { c = cos( iA0.y ); s = sin( iA0.y ); q.xz = vec2( q.x * c + q.z * s, - q.x * s + q.z * c ); } transformed = aPv + q; }
else { transformed.y += transformed.z * iA0.z + transformed.x * iA0.w; transformed.x -= ( transformed.y - .4 ) * iA0.w; }
`;
const VEH_T = `
{ float a = iA1.x; vS = vec4( mod( a, 2. ), mod( floor( a / 2. ), 2. ), mod( floor( a / 4. ), 2. ), mod( floor( a / 8. ), 2. ) ); vFd = iA1.zw; vL = position; vUv2 = uv; vK = aK.xyw; vPaint = linV( texelFetch( uPal, ivec2( mod( iA1.y, 16. ), floor( iA1.y / 16. ) ), 0 ).rgb ); }
`;
const VEH_FH = `
varying vec4 vS; varying vec3 vL, vPaint, vK; varying vec2 vUv2, vFd;
${tab('ARCH', 4, s => [s.wheel[0], s.wheel[1], s.wheel[2], s.wheel[2] * 1.17])}
${tab('DOOR', 4, s => [...s.door, 99, 99].slice(0, 4))}
${tab('HEAD', 4, s => s.head)} ${tab('TAIL', 4, s => s.tail)} ${tab('GRIL', 3, s => s.grille)} ${tab('PLAT', 2, s => s.plate)}
float sd( vec2 p, vec4 b, float r ) { vec2 q = abs( p - ( b.xy + b.zw ) * .5 ) - ( b.zw - b.xy ) * .5 + r; return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - r; }
float ms( float d, float w ) { return clamp( .5 - d / w, 0., 1. ); }
float seg7( vec2 p, float n, float w ) { // 일곱 줄 숫자
	int k = int( n + .5 ); int b = k == 0 ? 63 : k == 1 ? 6 : k == 2 ? 91 : k == 3 ? 79 : k == 4 ? 102 : k == 5 ? 109 : k == 6 ? 125 : k == 7 ? 7 : k == 8 ? 127 : 111; float d = 1.;
	if ( ( b & 1 ) > 0 ) d = min( d, sd( p, vec4( .12, .9, .88, 1. ), .02 ) ); if ( ( b & 2 ) > 0 ) d = min( d, sd( p, vec4( .8, .5, .95, 1. ), .02 ) ); if ( ( b & 4 ) > 0 ) d = min( d, sd( p, vec4( .8, 0., .95, .5 ), .02 ) );
	if ( ( b & 8 ) > 0 ) d = min( d, sd( p, vec4( .12, 0., .88, .1 ), .02 ) ); if ( ( b & 16 ) > 0 ) d = min( d, sd( p, vec4( .05, 0., .2, .5 ), .02 ) ); if ( ( b & 32 ) > 0 ) d = min( d, sd( p, vec4( .05, .5, .2, 1. ), .02 ) ); if ( ( b & 64 ) > 0 ) d = min( d, sd( p, vec4( .12, .45, .88, .55 ), .02 ) );
	return ms( d, w );
}
float route( vec2 p, float w ) { float s = vFd.y * 997., n = 1. + floor( fract( s * .37 ) * 9. ), m = floor( fract( s * .71 ) * 10. ), r = 0.; vec2 q = p / vec2( .3, .5 ); r += seg7( ( q - vec2( -.62, 0. ) ) / vec2( .5, 1. ), n, w / .2 ); r += seg7( ( q - vec2( .12, 0. ) ) / vec2( .5, 1. ), m, w / .2 ); return r; }
`;
const VEH_FC = `
	#ifdef FADE
	if ( vFd.x < .995 && h21( floor( gl_FragCoord.xy ) + .5 ) > vFd.x ) discard;
	#endif
	int k = int( vK.x + .5 ), ty = int( vK.y + .5 ); vec2 p = vUv2, fw = fwidth( p ); float w = max( max( fw.x, fw.y ), 1e-4 ), fi = 1. - smoothstep( .015, .06, w ), gloss = 0., refl = 0.;
	vec3 c = diffuseColor.rgb, em = vec3( 0. ), dk = vec3( .014, .015, .017 ), gl = vec3( .012, .02, .028 ); float ax = abs( p.x ), blink = step( .5, fract( uTime * 1.5 ) ), bl = ( vL.x > 0. ? vS.y : vS.z ) * blink;
	vec3 amber = vec3( 1., .42, .06 ), hot = vec3( 1., .93, .8 ), red = vec3( 1., .025, .015 );
	if ( k == 1 || k == 21 ) { // 옆판
		c = vPaint; gloss = .7; refl = .55; vec4 a = ARCH[ ty ], D = DOOR[ ty ]; float q = min( length( p - a.xz ), length( p - a.yz ) );
		vec3 s = vec3( abs( p.x - D.x ), abs( p.x - D.y ), abs( p.x - D.z ) ); float ln = max( ms( s.x - .006, w ), max( ms( s.y - .006, w ), ms( s.z - .006, w ) ) ) * step( .3, p.y );
		c *= 1. - .62 * fi * ln * step( a.w + .02, q ); // 문틈
		vec2 h = vec2( min( abs( p.x - D.y - .17 ), abs( p.x - D.z - .17 ) ) - .085, abs( p.y - ( .74 + ( ty == 1 || ty == 3 ? .1 : 0. ) ) ) - .014 ); c = mix( c, c * .55, fi * ms( max( h.x, h.y ), w ) ); // 손잡이
		float sill = .3 + ( ty == 1 ? .1 : 0. ); c = mix( c, dk * 1.8, ms( p.y - sill, w ) * ( ty == 1 ? 1. : .8 ) );
		float am = ms( q - a.w, w ); c = mix( c, dk * .7, am ); gloss *= 1. - am; refl *= 1. - am;
		if ( k == 21 ) { float r = q / a.z; c = mix( c, vec3( .2, .21, .22 ), ms( q - a.z * .66, w ) ); }
	} else if ( k == 2 || k == 16 ) { c *= vPaint; if ( vPaint.r + vPaint.g + vPaint.b < 0. ) c = vec3( 0. ); gloss = .7; refl = .6; 
		if ( ty < 4 && k == 2 ) { float hz = p.y; vec4 a = ARCH[ ty ]; c *= 1. - .5 * fi * ms( abs( ax - .62 ) - .006, w ) * step( a.x - .45, hz ); c *= 1. - .45 * fi * ms( abs( hz - ( a.x - .52 ) ) - .008, w ) * step( ax, .62 ); if ( vFd.y > .62 && ty != 3 ) { float g = ms( sd( p, vec4( -.42, -.72, .42, .02 ), .08 ), w ); c = mix( c, gl, g * step( 1.3, vL.y ) ); } }
		if ( k == 16 ) { float t = ms( sd( vec2( ax, p.y ), vec4( .5, .08, .78, .2 ), .02 ), w ); c = mix( c, vec3( .3, .02, .02 ), t ); em += red * t * ( vS.x * 1.5 + uLamp * vS.w * .4 ); }
	} else if ( k == 3 ) { // 옆 유리
		c = gl; refl = 1.; gloss = 1.; c += uSkyCol * .035 * smoothstep( .1, .0, abs( fract( p.x * .55 + p.y * .32 + vFd.y ) - .5 ) - .06 ) * ( .4 + .6 * p.y ); vec4 D = DOOR[ ty ]; float v = p.y, e = fwidth( p.y ), z = fwidth( p.x ), t = max( ms( .05 - v, e ), ms( v - .9 , - e ) );
		t = max( t, max( ms( abs( p.x - D.y ) - .035, z ), ms( abs( p.x - D.z ) - .03, z ) ) ); c = mix( c, mix( vPaint, dk, .75 ), t * step( .0, v ) ); t = ms( .965 - v, e ); c = mix( c, vPaint, t ); refl *= 1. - t * .6;
	} else if ( k == 4 ) { // 앞 · 뒤 유리
		c = gl; refl = 1.; gloss = 1.; c += uSkyCol * ( .012 + .045 * smoothstep( .1, .0, abs( p.x * .7 + p.y * .4 - .28 ) - .09 ) ) * smoothstep( 0., .9, p.y ); float e = fwidth( ax ), t = ms( .93 - ax, e ), u = max( ms( .84 - ax, e ), max( ms( p.y - .07, fwidth( p.y ) ), ms( .95 - p.y, fwidth( p.y ) ) ) ); c = mix( c, dk, u ); c = mix( c, vPaint, t ); refl = mix( refl, .5, t );
	} else if ( k == 5 ) { // 앞모습
		c = vPaint; gloss = .7; refl = .5; vec4 h = HEAD[ ty ]; vec3 g = GRIL[ ty ]; float bt = ty == 1 ? .12 : 0.;
		float lo = ms( sd( p, vec4( -.62, .2 + bt, .62, .36 + bt ), .05 ), w ); c = mix( c, dk * 1.6, lo ); refl *= 1. - lo;
		float gr = ms( sd( p, vec4( -g.x, g.y, g.x, g.z ), .05 ), w ); c = mix( c, mix( dk, vec3( .16 ), .7 * fi * step( .55, fract( p.y / .045 ) ) ), gr ); c = mix( c, vec3( .5, .52, .54 ), fi * gr * ms( .012 + sd( p, vec4( -g.x, g.y, g.x, g.z ), .05 ) * -1. - .0, -w ) * .0 );
		vec2 q = vec2( ax, p.y - ( ax - h.x ) * .1 ); float hd = ms( sd( q, h.xzyw, .035 ), w ), in2 = ms( sd( q, vec4( h.x + .05, h.z + .042, h.y - .06, h.w - .036 ), .015 ), w );
		c = mix( c, vec3( .06, .07, .085 ), hd ); c = mix( c, vec3( .9, .94, .97 ), in2 * .92 ); em += vec3( .9, .95, 1. ) * ms( abs( q.y - h.w + .03 ) - .009, w ) * hd * .4 * ( 1. - uNight ); gloss = mix( gloss, 1., hd ); em += hot * ( in2 * ( .1 + 2.6 * uLamp * vS.w ) + hd * .35 * uLamp * vS.w );
		float bm = ms( sd( vec2( ax, p.y ), vec4( h.y - .1, h.z - .02, h.y + .1, h.w ), .02 ), w ) * hd; em += amber * bm * bl * 1.6;
		float pl = ms( sd( p, vec4( -.26, .4 + bt * .6, .26, .51 + bt * .6 ), .015 ), w ); c = mix( c, vec3( .82, .83, .8 ), pl ); vec2 t = ( p - vec2( -.22, .425 + bt * .6 ) ) / vec2( .44, .06 ); c *= 1. - .8 * fi * pl * step( 0., t.x ) * step( t.x, 1. ) * step( 0., t.y ) * step( t.y, 1. ) * step( .3, fract( t.x * 7. ) ) * step( .12, abs( t.x - .38 ) );
	} else if ( k == 6 ) { // 뒷모습
		c = vPaint; gloss = .7; refl = .5; vec4 h = TAIL[ ty ]; vec2 pl2 = PLAT[ ty ]; c = mix( c, dk * 2., ms( p.y - pl2.x + .02, w ) );
		vec2 q = vec2( ax, p.y ); float hd = ms( sd( q, h.xzyw, .03 ), w ); if ( ty < 2 ) hd = max( hd, ms( sd( p, vec4( - h.x, h.w - .055, h.x, h.w - .015 ), .01 ), w ) ); c = mix( c, vec3( .5, .016, .016 ) * ( .7 + .5 * smoothstep( h.z, h.w, p.y ) ), hd ); c = mix( c, vec3( .8, .78, .74 ), ms( sd( q, vec4( h.y - .15, h.z + .012, h.y - .04, h.z + .05 ), .008 ), w ) * fi ); gloss = mix( gloss, 1., hd );
		em += red * hd * ( .1 + vS.x * 1.15 + uLamp * vS.w * .55 ); em += amber * ms( sd( q, vec4( h.y - .16, h.z, h.y, h.z + .06 ), .01 ), w ) * bl * 1.8;
		float pl = ms( sd( p, vec4( -.26, pl2.x + .02, .26, pl2.x + .13 ), .015 ), w ); c = mix( c, vec3( .82, .83, .8 ), pl ); vec2 t = ( p - vec2( -.22, pl2.x + .045 ) ) / vec2( .44, .06 ); c *= 1. - .8 * fi * pl * step( 0., t.x ) * step( t.x, 1. ) * step( 0., t.y ) * step( t.y, 1. ) * step( .3, fract( t.x * 7. ) ) * step( .12, abs( t.x - .38 ) );
	} else if ( k == 7 ) { // 휠
		float r = length( p ), a = atan( p.y, p.x ) / 6.2831853, big = ty == 4 ? 1. : 0.; vec3 rim = mix( vec3( .66, .68, .7 ), vec3( .7, .71, .72 ), big ) * ( .82 + .3 * smoothstep( -1., 1., p.x + p.y ) ), hole = vec3( .02 );
		float n = big > .5 ? 10. : ty == 7 ? 6. : 5., s = abs( fract( a * n ) - .5 ), sp = big > .5 ? 1. - ms( length( vec2( s * 2., ( r - .5 ) * 5. ) ) - .55, max( w * 5., .02 ) ) : ms( .5 - s - .13 / max( r, .1 ) * .55, max( w * 2., .02 ) ); 
		c = mix( vec3( .022 ), mix( mix( hole, rim, sp ), rim * .62, max( 1. - fi, 0. ) * .7 ), ms( r - .7, w ) ); c = mix( c, rim, ms( abs( r - .67 ) - .03, w ) ); c = mix( c, rim * .8, ms( r - .16, w ) ); c = mix( c, rim * .35, ms( abs( r - .6 ) - .018, w ) * fi ); gloss = .75 * ms( r - .7, w ); refl = .35 * ms( r - .7, w ); if ( ty == 7 ) { float s2 = abs( fract( a * 12. ) - .5 ) / 12. * 6.2832 * r; c = mix( vec3( .018 ), mix( vec3( .05, .02, .02 ), vec3( .42, .09, .07 ), ms( s2 - .035, w ) ), ms( r - .8, w ) ); c = mix( c, vec3( .6, .4, .13 ), max( ms( abs( r - .79 ) - .03, w ), ms( r - .19, w ) ) ); gloss = .5; } if ( ty == 6 ) c = mix( vec3( .022 ), vec3( .3 ), ms( r - .74, w ) * .6 );
	} else if ( k == 8 ) { gloss = .8; refl = .5; }
	else if ( k == 9 ) { em += c * ( .06 + uLamp * 1.3 ) ; }
	else if ( k == 10 || k == 22 ) { // 버스 옆
		vec4 a = ARCH[ 4 ]; float q = min( length( p - a.xz ), length( p - a.yz ) ), lft = step( 0., vL.x ); c = vPaint; gloss = .6; refl = .45;
		float wv = 1.02 + .16 * sin( p.x * .55 + .6 ); c = mix( c, vec3( .86, .86, .83 ), ms( abs( p.y - wv + .34 ) - .05, w ) ); c = mix( c, vec3( .87, .87, .84 ), ms( 2.52 - p.y, w ) ); c = mix( c, vPaint * .55, ms( p.y - .42, w ) );
		vec4 bd = vec4( -5.1, 1.18, lft > .5 ? 5.12 : 3.86, 2.44 ); float wn = ms( sd( p, bd, .1 ), w ), cx = ( p.x + 5.1 ) / 1.42, id = floor( cx ), pil = ms( abs( fract( cx ) - .5 ) * 1.42 - .67, - w ), up = ms( abs( p.y - 2.06 ) - .012, w ) * step( mod( id, 2. ), .5 );
		vec3 g = gl * 1.15; float hs = h21( vec2( id, floor( vFd.y * 91. ) ) ); vec2 sp = vec2( ( fract( cx ) - .32 - hs * .2 ) * 1.42, p.y ); float man = step( hs, .62 ) * max( ms( length( ( sp - vec2( 0., 1.66 ) ) / vec2( .8, 1. ) ) - .13, w ), ms( sd( sp, vec4( -.24, 1.1, .24, 1.52 ), .12 ), w ) );
		vec3 inn = mix( vec3( .95, .88, .74 ), vec3( .16, .15, .15 ), man * .85 ) * ( .55 + .45 * smoothstep( 1.1, 2.3, p.y ) ); g = mix( g, g + inn * .035, 1. - uLamp ); g = mix( g, g * .6, man * .6 );
		float gm = wn * ( 1. - max( pil, up ) * fi ); c = mix( c, mix( dk, g, gm ), wn ); refl = mix( refl, 1., wn ); em += inn * vec3( 1., .86, .62 ) * gm * uLamp * vS.w * mix( .1, .42, smoothstep( 1.25, 2.4, p.y ) );
		if ( lft < .5 ) { vec2 d2 = vec2( min( abs( p.x - 4.4 ), 9. ), p.y ); float dr = max( ms( sd( p, vec4( 3.92, .4, 4.98, 2.5 ), .05 ), w ), ms( sd( p, vec4( -.66, .4, .66, 2.5 ), .05 ), w ) ), cxx = p.x > 2. ? ( p.x - 3.92 ) / 1.06 : ( p.x + .66 ) / 1.32; float pan = max( ms( abs( cxx - .5 ) - .03, w ), ms( min( min( cxx, 1. - cxx ), min( p.y - .4, 2.5 - p.y ) * .8 ) - .05, w ) ); c = mix( c, mix( gl * 1.4, vPaint * .7, pan ), dr ); em += vec3( 1., .82, .58 ) * dr * ( 1. - pan ) * uLamp * vS.w * mix( .04, .26, smoothstep( .6, 2.4, p.y ) ); }
		float am = ms( q - a.w * .98, w ); c = mix( c, dk * .7, am ); gloss *= 1. - am; refl *= 1. - am; if ( k == 22 ) c = mix( c, vec3( .24 ), ms( q - a.z * .66, w ) );
	} else if ( k == 11 ) { // 버스 앞
		c = vPaint; gloss = .6; refl = .5; float wn = ms( sd( p, vec4( -1.16, 1.16, 1.16, 2.52 ), .14 ), w ), sg = ms( sd( p, vec4( -.94, 2.56, .94, 2.9 ), .05 ), w ); c = mix( c, vec3( .87, .87, .84 ), ms( 2.52 - p.y, w ) ); c = mix( c, gl, wn ); refl = mix( refl, 1., wn ); c = mix( c, dk * .6, sg );
		em += vec3( 1., .55, .12 ) * route( p - vec2( 0., 2.6 ), w ) * sg * ( .55 + .5 * uLamp ) * step( abs( p.x ), .5 ); em += vec3( 1., .84, .6 ) * wn * uLamp * vS.w * .1 * smoothstep( 1.2, 2.4, p.y );
		c = mix( c, dk * 2., fi * wn * max( ms( abs( p.x ) - .02, w ) * .0, ms( abs( length( p - vec2( -.45, 1.05 ) ) - .75 ) - .012, w ) * step( p.x, .2 ) ) );
		vec4 h = HEAD[ 4 ]; float hd = ms( sd( vec2( ax, p.y ), h.xzyw, .06 ), w ), in2 = ms( length( vec2( ax, p.y ) - vec2( .78, .77 ) ) - .075, w ); c = mix( c, vec3( .3, .33, .36 ), hd ); c = mix( c, vec3( .85 ), in2 ); em += hot * ( in2 * ( .05 + 2.8 * uLamp * vS.w ) + hd * .3 * uLamp * vS.w ); em += amber * ms( length( vec2( ax, p.y ) - vec2( .99, .77 ) ) - .05, w ) * bl * 1.8;
		c = mix( c, dk * 2., ms( p.y - .56, w ) ); float pl = ms( sd( p, vec4( -.26, .42, .26, .53 ), .015 ), w ); c = mix( c, vec3( .83, .7, .25 ), pl );
	} else if ( k == 12 ) { // 버스 뒤
		c = vPaint; gloss = .5; refl = .4; c = mix( c, vec3( .87, .87, .84 ), ms( 2.52 - p.y, w ) ); float wn = ms( sd( p, vec4( -.9, 1.75, .9, 2.44 ), .1 ), w ); c = mix( c, gl, wn ); refl = mix( refl, 1., wn ); float gr = ms( sd( p, vec4( -.8, .7, .8, 1.4 ), .05 ), w ); c = mix( c, mix( dk * 2., vPaint * .6, step( .5, fract( p.y / .09 ) ) ), gr * .8 );
		float hd = ms( sd( vec2( ax, p.y ), TAIL[ 4 ].xzyw, .04 ), w ); c = mix( c, vec3( .32, .02, .02 ), hd ); em += red * hd * ( .04 + vS.x * 1.15 + uLamp * vS.w * .5 ); em += amber * ms( sd( vec2( ax, p.y ), vec4( .86, 1.38, 1.1, 1.52 ), .03 ), w ) * bl * 1.8; em += vec3( 1., .55, .12 ) * route( ( p * vec2( -1., 1. ) - vec2( 0., 2.08 ) ) / .5, w / .5 ) * step( ax, .3 ) * step( 2.06, p.y ) * ( .4 + .4 * uLamp );
		c = mix( c, vec3( .83, .7, .25 ), ms( sd( p, vec4( -.26, .52, .26, .63 ), .015 ), w ) );
	} else if ( k == 13 ) { c = vec3( .84, .845, .82 ); gloss = .3; refl = .2; c *= 1. - .25 * fi * ms( abs( abs( p.x ) - .78 ) - .01, w ); }
	else if ( k == 14 ) { em += red * ( .1 + vS.x * 1.6 + uLamp * vS.w * .5 ); em += amber * bl * .8; }
	else if ( k == 15 ) { em += hot * ( .05 + 2.6 * uLamp * vS.w ); gloss = 1.; }
	else if ( k == 17 ) { c *= .92 + .16 * h21( floor( vL.xz * 1.3 ) ); c = mix( c, c * 1.25, fi * ms( abs( p.x ) - .03, w ) * .6 ); }
	else if ( k == 18 ) { gloss = .8; refl = .3; float vz = step( .12, vL.z ) * step( 1.42, vL.y ) * step( vL.y, 1.58 ); c = mix( c, gl, vz ); }
	else if ( k == 19 ) { gloss = .4; refl = .25; }
	else if ( k == 20 || k == 27 ) { gloss = .5; refl = .3; if ( k == 27 ) c *= 1. - .5 * fi * step( .5, fract( p.x * 14. ) ) * step( .7, p.x ) * step( p.x, 1.5 ) * step( .62, p.y ) * step( p.y, .88 ); }
	else if ( k == 23 ) { // 옻칠 판에 금선과 꽃무늬
		gloss = .45; refl = .25; vec3 au = vec3( .6, .38, .1 ); float e = fw.y + .004, ln = max( ms( abs( p.y - .1 ) - .022, e ), ms( abs( p.y - .9 ) - .022, e ) ); vec2 q = vec2( ( fract( p.x / .46 + .5 ) - .5 ) * .46, ( p.y - .5 ) * .46 ); float r = length( q ), a = atan( q.y, q.x ), fl = ms( abs( r - ( .075 + .022 * cos( a * 6. ) ) ) - .009, w ), dt = ms( r - .026, w ), vn = ms( abs( abs( q.x ) - .2 ) - .006, w ) * step( abs( q.y ), .1 ); c = mix( c, au, max( ln, max( fl, max( dt, vn ) ) * mix( .45, 1., fi ) ) * .95 );
	} else if ( k == 24 ) { c = gl; refl = 1.; gloss = .9; float v = max( ms( min( fract( p.x ), 1. - fract( p.x ) ) - .035, fw.x ), ms( min( p.y, 1. - p.y ) - .05, fw.y ) ); c = mix( c, vec3( .1, .02, .025 ), v ); refl *= 1. - v; em += vec3( 1., .66, .3 ) * .22 * uLamp * ( 1. - v ); }
	else if ( k == 25 ) { float a = p.x / .17 * 6.2832, kk = 1. - smoothstep( .02, .09, fw.x ); c *= mix( .92, .7 + .5 * smoothstep( -.6, .7, cos( a ) ), kk ); gloss = .25; c *= 1. - .25 * fi * smoothstep( .8, .98, fract( p.y * 7. ) ); }
	else if ( k == 26 ) { float t = fract( p.x ) - .5, lo = .34 * ( 1. - sqrt( max( 0., 1. - 4. * t * t ) ) ); if ( p.y < lo ) discard; vec3 au = vec3( .62, .4, .11 ); c = mix( c, au, ms( p.y - lo - .13, fw.y + .01 ) ); c = mix( c, vec3( .06, .11, .22 ), step( 1., mod( floor( p.x ), 2. ) ) * ( 1. - ms( p.y - lo - .13, fw.y + .01 ) ) ); }
	else if ( k == 28 ) { c = mix( c, vec3( .5, .33, .1 ), fi * ms( abs( fract( p.x * 11. ) - .5 ) - .12, w * 11. ) * .8 ); c = mix( c, vec3( .6, .4, .12 ), ms( abs( p.x ) - .02, w ) ); }
	em += c * vK.z / 100. * uLamp; if ( ty == 7 && k != 24 ) em += c * vec3( 1., .72, .4 ) * uLamp * ( .16 + .8 * smoothstep( 1.1, .2, length( vL.xz * vec2( .8, .3 ) ) ) * smoothstep( 2.45, 1.9, vL.y ) );
	c *= .74 + .26 * smoothstep( .1, .75, vL.y ); diffuseColor.rgb = c; snowAmt *= vS.w > .5 ? .12 : k == 3 || k == 5 || k == 6 ? .5 : 1.;
`;
const VEH_FO = `{ vec3 V = normalize( cameraPosition - vWP ), Hh = normalize( V + uSunDir ), R2 = reflect( - V, wN ); float fr = .06 + .94 * pow( 1. - max( 0., dot( V, wN ) ), 4. ), up = smoothstep( -.15, .75, R2.y ), gs = smoothstep( .8, 1., refl ), day = 1. - uNight, sl = dot( uSkyCol, vec3( .333 ) );
	vec3 far = mix( vec3( .045, .05, .05 ) * sl, vec3( .24, .3, .36 ) * sl, smoothstep( .02 + .05 * sin( R2.x * 9. + R2.z * 7. ), .1 + .05 * sin( R2.x * 9. + R2.z * 7. ), R2.y ) ), hi = mix( far, vec3( .13, .27, .5 ) * sl * ( 1. + .5 * smoothstep( .75, 1., R2.y ) ), smoothstep( .08, .85, R2.y ) ); // 비치는 것: 아래는 거리, 지평선은 밝고 위로 갈수록 짙은 하늘
	outgoingLight = mix( outgoingLight, mix( mix( uSkyCol * vec3( .32, .31, .3 ), uSkyCol * 1.05, up ), hi, .45 + .55 * gs ), clamp( refl * mix( .12 + fr * .85, .17 + fr * .7, gs ), 0., .9 ) ); outgoingLight += uSunCol * pow( max( 0., dot( wN, Hh ) ), 140. ) * gloss * 1.5 + uSunCol * pow( max( 0., dot( wN, Hh ) ), 18. ) * gloss * .1 * day; }`;
const vehMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'veh', uniforms: { uPal }, defines: { USE_UV: '', FADE: 1 }, vHead: VEH_V + VEH_G, vNormal: VEH_N, vMove: VEH_M, vTail: VEH_T, fHead: VEH_FH, fBase: 'diffuseColor.rgb *= lin( vColor.rgb );', fColor: VEH_FC, fEmit: 'totalEmissiveRadiance += em;', fOut: VEH_FO });
vehMat.shadowSide = THREE.DoubleSide;
export { Mold, Swarm, SPEC, vehMat, carGeo, busGeo, truckGeo, motoGeo };

// ───────── 사람 색: 한 줄이 옷 한 벌. 열 = 계절(보통 · 여름 · 겨울) × 16칸 ─────────
// 칸: 0 살 1 머리 2 윗옷 3 아래옷 4 신 5 윗팔 6 아랫팔 7 정강이 8 가방 9 전화기 10 목도리 · 고름 11 긴 머리 12 모자 13 치마 14 활 15 흰 깃
const P0 = 8, NP = 48, NF = 20, NM = 14, F0 = P0 + NP, M0 = F0 + NF, S0 = M0 + NM, OM = S0 + 6, NOM = 12, OW = OM + NOM, NOW = 10, OS = OW + NOW, NOS = 6, OG = OS + NOS, NOG = 4;
{
  const r = rnd(77), pick = a => a[r() * a.length | 0];
  const SK = ['#f0ccb0', '#ebc2a4', '#f3d5bb', '#e0b595'], HR = ['#26211f', '#2e2724', '#3a2d26', '#1f1d1f', '#54392a', '#6b4a33'];
  const T0 = ['#e6e1d5', '#34383e', '#4d5663', '#33435b', '#b9a78b', '#87967a', '#a35f4e', '#cfc0a3', '#73839a', '#c2905f', '#66735e', '#7d5b6b', '#dad6cc', '#2c3036', '#5f7f86', '#b8b3a8'];
  const T1 = ['#f3f0e8', '#f0ede4', '#a9c3d6', '#e3b7a4', '#efe3b8', '#b7d0bd', '#4a5a72', '#d98f7a', '#eef0ee', '#c9d5dc', '#8fa7a0', '#33383f', '#e8d3c3', '#d5cde0'];
  const T2 = ['#26292e', '#2f3338', '#2c3850', '#e2dccf', '#565c49', '#6a343a', '#b18d62', '#474b51', '#23262a', '#8a8f96', '#cdc3b1', '#3a4350'];
  const B0 = ['#4a5d7d', '#62779a', '#2b2d31', '#b5a489', '#74797f', '#6a6a53', '#33373e', '#3e5170', '#d6d1c5', '#544b45'], SH = ['#e9e6df', '#2a2b2e', '#8a6a4e', '#d9d5cc', '#45494f'], BG = ['#3b3f45', '#7a5a42', '#b0563f', '#4f6a7c', '#c9b48f', '#5b6b53'], MF = ['#b5483d', '#d9cdb6', '#5c6f86', '#7b8a6a', '#cfa05a'], KS = ['#8f5a58', '#3a4456', '#c7b293', '#5a6b5b', '#a87f8c', '#d9d2c4', '#6e6076'];
  for (let i = 0; i < NP; i++) {
    const y = P0 + i, sk = pick(SK), hr = pick(HR), sho = r() < .35, b = pick(B0), sh = pick(SH), bg = pick(BG), ks = pick(KS), dv = '#1c1e22', cap = pick(['#e8e3d6', '#2f343b', '#8b6b4a', '#44566e', '#a5473c']);
    [T0, T1, T2].forEach((T, k) => { const c = pick(T), s = k === 1; [sk, hr, c, s && sho ? pick(['#b8a98f', '#5d6b80', '#7a7f7a', '#3a3e45']) : b, sh, c, s ? sk : c, s && sho ? sk : b, bg, dv, k === 2 ? pick(MF) : c, hr, cap, ks, '#6b3f28', '#f0ebe0'].forEach((v, x) => palSet(k * 16 + x, y, v)); });
  }
  const CH = ['#a84e4a', '#3a4c70', '#d79a9b', '#7ba192', '#7c5a7a', '#dcbf86', '#4f7ea3', '#8f4457', '#8fb39f', '#bd8063'], JG = ['#f1ebdc', '#f4e6c8', '#bcd8cc', '#f0d3d0', '#e9d9a6', '#cfdcec', '#f6f1e6', '#d9c6e0'], GR = ['#8f2f3a', '#2f4470', '#b9534f', '#5c3a6a'];
  for (let i = 0; i < NF; i++) { const j = JG[i * 3 % 8], c = CH[i * 7 % 10], g = GR[i % 4], sk = SK[i % 4]; for (let k = 0; k < 3; k++) [sk, HR[i % 4], j, c, '#e9e2d2', j, j, c, g, '#1c1e22', g, HR[i % 4], '#8f2f3a', c, '#6b3f28', '#fbf7ee'].forEach((v, x) => palSet(k * 16 + x, F0 + i, v)); }
  const DP = ['#e9e4d6', '#b9cdc6', '#8fa5b8', '#e4ddc9', '#46597a', '#a9b3a0', '#c9bdd0', '#6d7f8d'];
  for (let i = 0; i < NM; i++) { const j = DP[i * 3 % 8], sk = SK[(i + 1) % 4]; for (let k = 0; k < 3; k++) [sk, '#2a2422', j, '#eee8da', '#2c2d30', j, j, '#eee8da', '#7a5a42', '#1c1e22', ['#6b2f3a', '#2f4470', '#4d5a45'][i % 3], '#2a2422', '#1d1c1e', j, '#6b3f28', '#fbf7ee'].forEach((v, x) => palSet(k * 16 + x, M0 + i, v)); }
  const VT = ['#3a5680', '#a5463c', '#2f333a'], SL = ['#e6dcc0', '#3a5680', '#e6dcc0'], S2 = ['#b04a3f', '#e0b45c', '#b04a3f'];
  for (let i = 0; i < 6; i++) { const j = i % 3, sk = SK[i % 4]; for (let k = 0; k < 3; k++) [sk, '#2a2422', VT[j], '#ece6d8', '#26272a', SL[j], S2[j], '#3d4d66', '#7a5a42', '#1c1e22', '#b8483a', '#2a2422', '#212226', VT[j], '#7a4a33', '#d3d7da'].forEach((v, x) => palSet(k * 16 + x, S0 + i, v)); }
  // 1796년: 평민 남 · 평민 여 · 선비 · 군졸. 칸 8 짐 · 장옷, 12 패랭이 · 보따리, 13 대님 · 앞치마, 14 나무, 15 동정
  const WH = ['#efe9da', '#e6dcc4', '#f2eee2', '#dccdac', '#efe9da', '#b9cdc3', '#ebe3cf', '#d2c19b', '#5b7592', '#f0eadb', '#a8b7a6', '#e3dac3'], PT = ['#ebe4d3', '#e0d4b8', '#efe9da', '#d5c5a0', '#8d99a0', '#ebe4d3'], LD = ['#7a5a3d', '#cdb26c', '#86674a', '#c7ac68'];
  for (let i = 0; i < NOM; i++) { const j = WH[i % 12], b = PT[i * 5 % 6], sk = SK[(i + 2) % 4]; for (let k = 0; k < 3; k++) [sk, '#241f1d', j, b, '#b89c66', j, j, i % 3 ? '#efe9da' : '#5a6f86', LD[i % 4], '#ffdf9e', j, '#241f1d', '#c4a96e', '#efe9da', '#7d5f42', '#faf6ec'].forEach((v, x) => palSet(k * 16 + x, OM + i, v)); }
  const WJ = ['#f0eadb', '#efe9da', '#e9dfc6', '#c3d6c9', '#f1ead6', '#e6d3b4', '#efe9da', '#d9cfb6', '#dfe4dc', '#eadfcb'], WC = ['#5b7592', '#e6ddc8', '#3f5a7a', '#8a9f93', '#4d6a86', '#7c4a44', '#dccdac', '#6f8a9c', '#56636b', '#a6b7a8'], CK = ['#728570', '#7f8c74', '#667f77', '#8a8b6d', '#75829a'], BD = ['#b98a72', '#d6c8a4', '#8fa0ab', '#c2a878', '#e2d8c2'];
  for (let i = 0; i < NOW; i++) { const j = WJ[i % 10], sk = SK[i % 4]; for (let k = 0; k < 3; k++) [sk, '#241f1d', j, WC[i % 10], '#efe9da', j, j, WC[i % 10], CK[i % 5], '#ffdf9e', ['#8f4a48', j, '#4a5f7c', j][i % 4], '#241f1d', BD[i % 5], '#efe8d6', '#a98a55', '#faf6ec'].forEach((v, x) => palSet(k * 16 + x, OW + i, v)); }
  const RB = ['#efeadd', '#b7cdc4', '#e6e0d0', '#7f97ab', '#efeadd', '#c3cfc4']; for (let i = 0; i < NOS; i++) for (let k = 0; k < 3; k++) [SK[i % 4], '#241f1d', RB[i], '#efe9da', '#2c2d30', RB[i], RB[i], '#efe9da', '#7a5a42', '#1c1e22', ['#4a3a52', '#2f4470', '#6b2f3a'][i % 3], '#241f1d', '#1b1a1b', RB[i], '#6b3f28', '#fbf7ee'].forEach((v, x) => palSet(k * 16 + x, OS + i, v));
  const GV = ['#39527a', '#8f3f37', '#39527a', '#a5463c'], GS = ['#e6dcc0', '#e0b45c', '#cfd8d6', '#3a5680']; for (let i = 0; i < NOG; i++) for (let k = 0; k < 3; k++) [SK[i % 4], '#241f1d', GV[i], '#ece6d8', '#26272a', GS[i], i === 3 ? '#c9a24a' : '#b04a3f', '#3d4d66', '#7a5a42', '#1c1e22', i === 3 ? '#d9b04c' : '#b8483a', '#241f1d', '#212226', GV[i], '#6f4631', i === 3 ? '#3a2622' : '#d3d7da'].forEach((v, x) => palSet(k * 16 + x, OG + i, v));
  palTex.needsUpdate = true;
}

// ───────── 사람 모양: 똑바로 선 자세로 만들고, 걸음 · 자세는 셰이더가 관절을 움직임 ─────────
// ty = 0 몸통 1 머리 2 왼팔 3 오른팔 4 왼다리 5 오른다리 6 치마 7 오른손에 든 것 8 활, w = 관절 순서, g = 있는 사람만 보이는 부품 번호
const logX = (g, a, b, y, z, r, n, o, e = o) => { const P = (x, i) => [x, y + cos(i / n * TAU) * r, z + sin(i / n * TAU) * r], A = [], B = []; for (let i = 0; i < n; i++) { g.face([P(a, i), P(a, i + 1), P(b, i + 1), P(b, i)], o); A.push(P(a, i)); B.push(P(b, i)); } g.face(A.reverse(), e); g.face(B, e); }; // x로 누운 통나무 · 볏단
const loft = (g, R, seg, O, cx = 0, cz = 0, turn = 0) => { // R = [[y, 가로반지름, 세로반지름, 관절, z]…] 위에서 아래로 적어도 됨
  for (let j = 0; j < R.length - 1; j++) { const a = R[j][0] < R[j + 1][0] ? R[j] : R[j + 1], b = a === R[j] ? R[j + 1] : R[j]; for (let i = 0; i < seg; i++) {
    const t0 = (i + turn) / seg * TAU, t1 = (i + 1 + turn) / seg * TAU, p = (r, t, q) => { const m = 1 + (r[5] || 0) * (q & 1 ? 1 : -1); return [cx + sin(t) * r[1] * m, r[0], cz + (r[4] || 0) + cos(t) * r[2] * m]; };
    const o = typeof O === 'function' ? O(j) : O, f = [p(a, t0, i), p(a, t1, i + 1), p(b, t1, i + 1), p(b, t0, i)], wa = a[3] ?? o.w ?? 0, wb = b[3] ?? o.w ?? 0; g.faceW(f, o, [wa, wa, wb, wb]);
  } }
};
Mold.prototype.faceW = function (P, o, W) { // 점마다 관절 번호가 다른 면
  this.F.push({ P: P.map(p => new V3(p[0], p[1], p[2]).applyMatrix4(this.m)), o, uv: null, W }); return this;
};
function headOf(g, seg, rows, o = {}) {
  const R = []; for (let i = 0; i <= rows; i++) { const a = -PI / 2 + PI * i / rows, c = max(.02, cos(a)); R.push([1.625 + sin(a) * .13, c * .1 * (a < 0 ? 1 - .14 * -sin(a) : 1), c * .115, 0, .012]); }
  loft(g, R, seg, { k: 1, ty: 1, sm: 7, ...o });
}
function pedGeo(lod, kind = 0) { // kind 0 평상복 1 한복 여 2 한복 남
  const g = new Mold(), n = lod ? 5 : 8, m = lod ? 3 : 5, X = [1, -1];
  if (lod > 1) { // 700m 밖: 다리 · 몸 · 머리 뿔 셋, 더 멀면 뿔 하나
    const fem = kind === 1 || kind === 5, lo = fem ? [.42, .16] : kind === 2 ? [.26, .16] : [.1, .17], tri = (y0, r0, y1, r1, a, b) => { for (let i = 0; i < 3; i++) { const p = (y, r, j) => [sin(j / 3 * TAU + .5) * r, y, cos(j / 3 * TAU + .5) * r]; if (r1 > .01) g.face([p(y0, r0, i), p(y0, r0, i + 1), p(y1, r1, i + 1), p(y1, r1, i)], { k: a }); else g.face([p(y0, r0, i), p(y0, r0, i + 1), [0, y1, 0]], { k: b ?? a }); } };
    if (lod > 2) { tri(.02, fem ? .42 : .24, 1.76, 0, fem ? 3 : 2); return g.build(0, 50); }
    tri(.02, lo[0], 1.0, lo[1], kind === 2 ? 2 : 3); tri(1.0, .24, 1.62, 0, 2); tri(1.46, .15, 1.8, 0, kind === 2 || kind === 3 ? 12 : 11); return g.build(0, 50);
  }
  headOf(g, lod ? 6 : 9, lod ? 3 : 6); if (!lod) loft(g, [[1.44, .052, .055], [1.53, .048, .05]], 6, { k: 0, ty: 1 });
  if (kind === 0) {
    loft(g, lod ? [[.8, .15, .115], [.93, .165, .12]] : [[.76, .12, .1], [.84, .163, .122], [.95, .155, .112]], n, { k: 3, w: 0 });
    loft(g, lod ? [[.82, .182, .14, 1], [1.28, .185, .122], [1.47, .07, .065]] : [[.815, .182, .142, 1], [1.07, .163, .118], [1.29, .19, .124], [1.385, .204, .104], [1.435, .15, .084], [1.475, .06, .062]], n, { k: 2, w: 0 });
  } else if (kind === 1) {
    loft(g, lod ? [[.035, .46, .44, 2], [1.25, .14, .115, 0]] : [[.035, .47, .45, 2, 0, .04], [.3, .435, .41, 2, 0, .036], [.75, .335, .31, 1, 0, .03], [1.06, .2, .172, 0, 0, .02], [1.16, .155, .122, 0], [1.26, .13, .105, 0]], lod ? 7 : 22, { k: 3, ty: 6 });
    loft(g, lod ? [[1.14, .185, .15], [1.33, .185, .12], [1.47, .07, .065]] : [[1.145, .188, .152], [1.3, .184, .124], [1.39, .19, .1], [1.435, .14, .082], [1.475, .06, .062]], n, { k: 2 });
    if (!lod) { for (const k of X) g.face([[k * .012, 1.33, .135], [k * .055, 1.475, .055], [k * .03, 1.485, .055], [k * -.014, 1.33, .137]], { k: 15 }); g.at(-.03, .86, .135, q => q.box(.03, .44, .012, { k: 10 }), 0, -.28); g.at(.012, .98, .13, q => q.box(.028, .32, .012, { k: 10 }), 0, -.2); g.at(0, 1.05, -.11, q => q.box(.045, .44, .035, { k: 11, ty: 1 })); g.at(0, .96, -.112, q => q.box(.06, .11, .03, { k: 12, ty: 1 })); } // 깃 · 고름 · 댕기머리
  } else if (kind === 2) {
    loft(g, lod ? [[.3, .27, .235, 2], [1.0, .17, .13], [1.33, .188, .125], [1.47, .07, .065]] : [[.28, .275, .24, 2], [.7, .215, .18, 1], [1.02, .17, .13, 0], [1.29, .19, .127, 0], [1.41, .182, .1, 0], [1.475, .06, .062, 0]], n + (lod ? 0 : 1), { k: 2, ty: 6 });
    loft(g, [[1.655, .205, .205], [1.665, .095, .1]], lod ? 6 : 12, { k: 12, ty: 1 }); g.F.slice(-(lod ? 6 : 12)).forEach(f => g.F.push({ ...f, P: f.P.slice().reverse(), W: null })); loft(g, [[1.66, .1, .105], [1.79, .078, .083], [1.797, .004, .004]], lod ? 5 : 8, { k: 12, ty: 1 }); // 갓
    if (!lod) g.at(0, 1.06, 0, q => loft(q, [[0, .176, .138], [.028, .176, .138]], 8, { k: 10, ty: 6 }));
  }
  if (kind === 3) { g.F.length = 0; headOf(g, lod ? 6 : 9, lod ? 3 : 6); if (!lod) loft(g, [[1.44, .052, .055], [1.53, .048, .05]], 6, { k: 0, ty: 1 }); // 옛 군복: 전립 · 전복 · 좁은 소매
    loft(g, lod ? [[.7, .205, .17], [1.05, .165, .12], [1.28, .186, .122], [1.47, .07, .065]] : [[.68, .21, .175], [.9, .18, .145], [1.07, .162, .118], [1.29, .186, .124], [1.4, .176, .098], [1.475, .06, .062]], n, { k: 2 }); loft(g, [[1.03, .17, .126], [1.085, .17, .126]], n, { k: 10 });
    const b = lod ? 7 : 12; loft(g, [[1.655, .19, .19], [1.668, .095, .1]], b, { k: 12, ty: 1 }); g.F.slice(-b).forEach(f => g.F.push({ ...f, P: f.P.slice().reverse(), W: null })); loft(g, [[1.66, .104, .11], [1.74, .092, .098], [1.79, .045, .05], [1.8, .004, .004]], lod ? 5 : 8, { k: 12, ty: 1 }); g.at(0, 1.79, 0, q => q.box(.03, .1, .03, { k: 10, ty: 1 })); if (!lod) g.at(0, 1.665, 0, q => loft(q, [[0, .108, .114], [.022, .107, .113]], 8, { k: 10, ty: 1 }));
    const V = { ty: 9, g: 10 }, D = { ty: 9, g: 11 }; g.rod([0, -.95, 0], [0, 1.25, 0], .016, lod ? 3 : 5, { ...V, k: 14 }); g.at(0, 1.25, 0, q => q.lathe([[.022, 0], [.034, .06], [.002, .32]], 4, { ...V, k: 15 }, .4, 1)); g.at(0, 1.14, 0, q => q.lathe([[.045, 0], [.05, .05], [.018, .12]], 6, { ...V, k: 10 }));
    g.rod([0, -.12, 0], [0, .13, 0], .016, 5, { ...D, k: 14 }); g.at(0, .13, 0, q => q.box(.07, .015, .05, { ...D, k: 10 })); for (const s of [1, -1]) { const f = [[0, .14, -.018], [0, .14, .018], [0, .82, .028], [0, .9, -.008]]; g.face(s > 0 ? f : f.slice().reverse(), { ...D, k: 15 }); } }
  const flip = b => g.F.slice(-b).forEach(f => g.F.push({ ...f, P: f.P.slice().reverse(), W: null }));
  if (kind === 4) { // 1796년 평민 남: 저고리 · 바지 · 상투, 패랭이 · 지게
    loft(g, lod ? [[.78, .17, .14], [.95, .185, .145]] : [[.74, .13, .12], [.84, .18, .145], [.97, .18, .14]], n, { k: 3, w: 0 });
    loft(g, lod ? [[.84, .212, .168, 1], [1.06, .182, .134], [1.29, .188, .126], [1.47, .07, .065]] : [[.835, .213, .168, 1], [.95, .198, .15, 0], [1.07, .182, .134], [1.29, .188, .126], [1.4, .177, .1], [1.475, .06, .062]], n, { k: 2, w: 0 });
    if (!lod) { loft(g, [[1.662, .104, .119, 0, .012], [1.69, .1, .114, 0, .012]], 9, { k: 11, ty: 1 }); g.at(0, 1.745, 0, q => q.lathe([[.022, 0], [.034, .025], [.03, .065], [.01, .09]], 6, { k: 11, ty: 1, g: 20 })); loft(g, [[1.468, .004, .004, 0, .116], [1.532, .03, .018, 0, .1]], 5, { k: 11, ty: 1, g: 21 }); loft(g, [[1.42, .1, .035, 0, -.09], [1.56, .06, .05, 0, -.075], [1.66, .05, .04, 0, -.075]], 5, { k: 11, ty: 1, g: 19 }); g.at(0, .98, -.15, q => q.box(.045, .46, .035, { k: 11, g: 19 }, [.9, 1])); g.at(0, .9, -.152, q => q.box(.06, .1, .03, { k: 10, g: 19 })); }
    const b = lod ? 6 : 12; loft(g, [[1.672, .215, .215], [1.692, .1, .105]], b, { k: 12, ty: 1, g: 12 }); flip(b); loft(g, [[1.688, .1, .105], [1.765, .086, .09], [1.785, .004, .004]], lod ? 5 : 8, { k: 12, ty: 1, g: 12 });
    const W = { k: 14, g: 14 }; for (const x of [1, -1]) { g.rod([x * .25, .4, -.24], [x * .1, 1.62, -.19], .022, 4, W); g.rod([x * .2, .78, -.22], [x * .22, .98, -.62], .02, 4, W); } if (!lod) for (const [y, w] of [[.72, .4], [1.08, .3], [1.42, .22]]) g.rod([-w / 2, y, -.215], [w / 2, y, -.215], .016, 4, W); // 지게
    if (lod) g.at(0, .86, -.42, q => q.box(.95, .62, .36, { k: 8, g: 15 }, [.85, .7])); else for (const [y, z, l] of [[.9, -.3, .5], [.94, -.44, .46], [.98, -.56, .52], [1.05, -.33, .46], [1.09, -.47, .5], [1.2, -.36, .47], [1.24, -.49, .44], [1.35, -.4, .42]]) logX(g, -l, l, y, z, .078, 6, { k: 8, g: 15 });
  }
  if (kind === 5) { // 1796년 평민 여: 짧은 저고리 · 치마 · 얹은머리, 앞치마 · 장옷 · 머리에 인 짐
    const K = [[.035, .45, .43], [.3, .435, .412], [.7, .375, .35], [1.0, .275, .24], [1.14, .172, .136], [1.24, .12, .09]], zr = (y, x) => { let j = 0; while (j < 4 && K[j + 1][0] < y) j++; const t = (y - K[j][0]) / (K[j + 1][0] - K[j][0]), a = mix(K[j][1], K[j + 1][1], t), b = mix(K[j][2], K[j + 1][2], t); return b * Math.sqrt(max(.01, 1 - (x / a) ** 2)); };
    loft(g, lod ? [K[0], K[2], K[5]] : K, lod ? 7 : 12, { k: 3, ty: 6 }); loft(g, lod ? [[1.14, .182, .148], [1.33, .183, .12], [1.47, .07, .065]] : [[1.15, .183, .148], [1.3, .182, .124], [1.405, .17, .096], [1.475, .06, .062]], n, { k: 2 });
    if (!lod) {
      for (const k of X) g.face([[k * .012, 1.33, .135], [k * .055, 1.475, .055], [k * .03, 1.485, .055], [k * -.014, 1.33, .137]], { k: 15 }); g.at(-.03, .98, .135, q => q.box(.026, .3, .012, { k: 10 }), 0, -.26);
      { const Y = [.42, .7, .95, 1.13], w = [.2, .19, .15, .1]; for (let j = 0; j < 3; j++) for (const [u, v] of [[-1, 0], [0, 1]]) { const P = (i, s) => [w[i] * s, Y[i], zr(Y[i], w[i] * s) + .014]; g.face([P(j, u), P(j, v), P(j + 1, v), P(j + 1, u)], { k: 13, ty: 6, g: 22 }); } }
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const q = (a, b) => { const A = a / 12 * TAU, B = b / 5 * TAU + .3, r = .034 + .009 * sin(A * 4); return [sin(A) * (.074 + cos(B) * r), 1.712 + sin(B) * r * .9 + .014 * cos(A), .004 + cos(A) * (.084 + cos(B) * r)]; }; g.face([q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)].reverse(), { k: 11, ty: 1, g: 18, sm: 8 }); } // 얹은머리
      g.at(0, 1.535, -.125, q => q.lathe([[.004, -.045], [.045, -.02], [.045, .02], [.004, .045]], 6, { k: 11, ty: 1, g: 23 })); g.rod([-.085, 1.545, -.125], [.085, 1.535, -.125], .008, 4, { k: 15, ty: 1, g: 23 }); // 쪽머리
      g.at(0, 1.0, -.125, q => q.box(.045, .5, .035, { k: 11, g: 19 })); g.at(0, .92, -.127, q => q.box(.06, .1, .03, { k: 10, g: 19 }));
    } else g.at(0, 1.7, 0, q => q.lathe([[.1, 0], [.115, .03], [.06, .08]], 5, { k: 11, ty: 1, g: 18 }));
    g.at(0, 1.735, 0, q => q.lathe([[.11, 0], [.2, .05], [.215, .13], [.15, .2], [.04, .235], [.002, .24]], lod ? 6 : 10, { k: 12, ty: 1, g: 17 }));
    { const C = [[.46, .43, .41, -.01, 12], [.9, .375, .345, -.01, 8], [1.2, .295, .245, 0, 5], [1.42, .245, .18, 0, 5], [1.5, .165, .16, 0, 34], [1.6, .158, .17, -.005, 56], [1.74, .152, .165, -.012, 50], [1.815, .09, .1, -.015, 40], [1.835, .004, .004, -.015, 40]], S2 = lod ? 6 : 11, at = i => i === 0 ? 0 : i === S2 + 2 ? 1 : .025 + .95 * (i - 1) / S2;
      for (let j = 0; j < C.length - 1; j++) for (let i = 0; i < S2 + 2; i++) { const P = (c, k) => { const o = c[4] * PI / 180, t = o + (TAU - 2 * o) * at(k); return [sin(t) * c[1], c[0], c[3] + cos(t) * c[2]]; }, f = [P(C[j], i), P(C[j], i + 1), P(C[j + 1], i + 1), P(C[j + 1], i)], o = { k: (i === 0 || i === S2 + 1) && j < 4 ? 15 : 8, g: 16 }; g.face(f, o); g.face(f.slice().reverse(), { ...o, sm: 9 }); } } // 장옷
  }
  if (kind > 3) { g.rod([-.205, .77, .02], [-.205, .74, .34], .011, 3, { k: 14, ty: 3, w: 2, g: 5 }); g.at(-.205, .43, .33, q => q.lathe([[.05, 0], [.085, .05], [.092, .14], [.08, .22], [.045, .26]], lod ? 5 : 8, { k: 9, ty: 3, w: 2, g: 5 })); g.at(-.205, .69, .33, q => q.lathe([[.05, 0], [.012, .05]], 5, { k: 14, ty: 3, w: 2, g: 5 })); } // 초롱
  if (kind === 2 && !lod) loft(g, [[1.462, .004, .004, 0, .116], [1.532, .03, .018, 0, .1]], 5, { k: 11, ty: 1, g: 21 });
  const wide = kind === 1 || kind === 2 ? 1 : 0;
  for (const k of X) { const ty = k > 0 ? 2 : 3, x = k * .205, A = kind === 4 ? [.064, .084, .064] : kind === 5 ? [.056, .07, .048] : wide ? [.062, .092, .06] : [.058, .048, .038]; // 팔
    loft(g, lod ? [[1.42, A[0] * .8, A[0] * .8, 0], [1.12, A[1], A[1], 1], [.8, A[2] * .8, A[2] * .8, 2]] : [[1.438, .012, .014, 0], [1.415, A[0] * .8, A[0] * .9, 0], [1.35, A[0], A[0] * 1.05, 0], [1.12, A[1], A[1] * 1.05, 1], [.88, A[2], A[2] * 1.05, 2]], m, j => ({ k: j < (lod ? 1 : 3) ? 5 : 6, ty }), x);
    if (!lod) { loft(g, [[.89, .03, .036, 2], [.8, .033, .042, 2], [.755, .012, .022, 2]], 4, { k: 0, ty }, x); }
  }
  if (kind === 4) for (const k of X) loft(g, lod ? [[.88, .085, .09, 0], [.48, .092, .1, 1], [.2, .08, .084, 2], [.07, .046, .05, 2]] : [[.9, .08, .084, 0], [.74, .1, .108, 0], [.48, .093, .1, 1], [.25, .09, .094, 2], [.16, .056, .06, 2], [.08, .047, .052, 2]], m + (lod ? 0 : 1), j => ({ k: j < (lod ? 2 : 3) ? 3 : 7, ty: k > 0 ? 4 : 5 }), k * .095);
  if (kind !== 1 && kind !== 5) for (const k of X) { const ty = k > 0 ? 4 : 5, x = k * .095, r = wide ? 1.12 : 1; // 다리와 신
    if (kind !== 4) loft(g, lod ? [[.86, .075, .08, 0], [.48, .062, .066, 1], [.07, .045, .048, 2]] : [[.9, .062, .066, 0], [.74, .08, .088, 0], [.48, .06 * r, .066 * r, 1], [.09, .046 * r, .052 * r, 2]], m, j => ({ k: j < (lod ? 1 : 2) ? 3 : 7, ty }), x);
    g.at(x, 0, .045, q => q.box(.086, lod ? .08 : .1, .25, { k: 4, ty, w: 3 }, [.8, .62]));
  }
  if (!lod && (kind === 0 || kind === 2 || kind === 3)) { // 코 · 귀 · 신발창
    const N = { k: 0, ty: 1, sm: 3 }, t = [0, 1.607, .146], u = [0, 1.645, .122]; g.face([[-.015, 1.598, .118], t, u], N); g.face([t, [.015, 1.598, .118], u], N); g.face([[-.015, 1.598, .118], [.015, 1.598, .118], t], N);
    for (const k of X) { g.at(k * .1, 1.585, .004, q => q.box(.02, .05, .032, { ...N, sm: 4, skip: k > 0 ? 'l' : 'r' }, [.8, .7])); g.at(k * .095, -.004, .045, q => q.box(.097, .026, .266, { k: kind ? 4 : 15, ty: k > 0 ? 4 : 5, w: 3 })); }
  }
  if (!lod && kind === 0) {
    { const S = 10, H = { k: 11, ty: 1, sm: 8 }, P = (i, v, d) => { const t = i / S * TAU, c = cos(t), b = 1.622 + .085 * c + (c < -.4 ? -.03 : 0), y = b + (1.768 - b) * v, a = Math.asin(clamp((y - 1.625) / .145, -1, 1)), r = cos(a); return [sin(t) * (r * .1 + d), y, .012 + c * (r * .115 + d)]; }; for (let i = 0; i < S; i++) { for (let j = 0; j < 3; j++) g.face([P(i, j / 3, .012), P(i + 1, j / 3, .012), P(i + 1, (j + 1) / 3, .012), P(i, (j + 1) / 3, .012)], H); g.face([P(i, 0, -.01), P(i + 1, 0, -.01), P(i + 1, 0, .012), P(i, 0, .012)], { ...H, sm: 9 }); } } // 머리카락
    g.at(0, 1.7, -.118, q => q.lathe([[.004, -.045], [.042, -.02], [.042, .02], [.004, .045]], 7, { k: 11, ty: 1, g: 18 })); // 올림머리
    loft(g, [[.806, .19, .15, 1], [.846, .188, .148, 1]], n, { k: 2, sm: 5 }); loft(g, [[1.43, .092, .09], [1.488, .068, .07]], n, { k: 2, sm: 5 }); g.face([[-.04, 1.478, .072], [0, 1.35, .122], [.04, 1.478, .072]], { k: 15 }); // 밑단 · 옷깃 · 안에 입은 옷
    loft(g, [[1.36, .088, .035, 0, -.075], [1.5, .108, .062, 0, -.052], [1.66, .1, .07, 0, -.045]], 6, { k: 11, ty: 1, g: 1 }); // 긴 머리
    g.at(0, 1.04, -.17, q => q.box(.25, .36, .13, { k: 8, g: 2, sm: 4 }, [.84, .7])); // 배낭
    g.at(.19, .86, .02, q => q.box(.07, .2, .24, { k: 8, g: 4, sm: 4 }, [.8, .8])); g.face([[.15, 1.05, .1], [-.09, 1.43, .1], [-.125, 1.42, .09], [.12, 1.02, .1]], { k: 8, g: 4 }); // 옆가방
    loft(g, [[1.665, .108, .122, 0, .012], [1.73, .09, .1, 0, .01], [1.765, .02, .02, 0, .008]], 8, { k: 12, ty: 1, g: 5 }); g.face([[-.075, 1.672, .115], [.075, 1.672, .115], [.055, 1.668, .205], [-.055, 1.668, .205]].reverse(), { k: 12, ty: 1, g: 5 }); // 모자
    loft(g, [[.5, .235, .22, 2], [.7, .2, .18, 1], [.97, .158, .118, 0]], 9, { k: 13, ty: 6, g: 6 }); // 치마
    loft(g, [[1.425, .082, .085], [1.52, .078, .08]], 7, { k: 10, ty: 0, g: 7 }); // 겨울 목도리
  }
  if (!lod) g.at(0, 0, 0, q => q.box(.075, .15, .012, { k: 9, ty: 7, g: 3, skip: 'u' })); // 전화기
  if (!lod && kind === 0) { // 활과 화살 
    const B = [], o = { k: 14, ty: 8, g: 8, w: 0 }; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 2; B.push([0, a * .56, -.2 * abs(a) ** 1.6 + (abs(a) > .9 ? .05 : 0)]); }
    for (let i = 0; i < 8; i++) { const a = B[i], b = B[i + 1]; g.face([[-.014, a[1], a[2]], [.014, a[1], a[2]], [.014, b[1], b[2]], [-.014, b[1], b[2]]], o); g.face([[-.004, a[1], a[2] + .02], [-.004, b[1], b[2] + .02], [-.004, b[1], b[2] - .02], [-.004, a[1], a[2] - .02]], o); }
    for (const k of [0, 8]) g.faceW([B[k], [.006, B[k][1], B[k][2]], [.006, 0, 0], [0, 0, 0]], { k: 15, ty: 8, g: 8 }, [0, 0, 1, 1]); g.faceW([[0, .005, .8], [0, -.005, .8], [0, -.005, 0], [0, .005, 0]], { k: 15, ty: 8, g: 8 }, [1, 1, 1, 1]);
  }
  return g.build(0, 62);
}
// 손에 든 것: 가진 사람만 따로 그림. 10 종이 가방 12 양산 13 유모차 19 여행 가방
function propGeo(b) {
  const g = new Mold(), K = { k: 9, ty: 10 };
  if (b === 10) { const o = { ty: 2, w: 4 }; g.at(.205, .4, .02, q => { q.box(.11, .32, .26, { ...o, k: 15 }); q.at(0, .13, 0, r => r.box(.114, .07, .264, { ...o, k: 10, skip: 'tu' })); for (const s of [1, -1]) { q.rod([s * .05, .32, -.07], [s * .02, .42, -.01], .006, 3, { ...o, k: 10 }); q.rod([s * .05, .32, .07], [s * .02, .42, .01], .006, 3, { ...o, k: 10 }); } }); }
  else if (b === 12) { const o = { ty: 3, w: 4 }, c = [-.06, 1.55, -.06], n = 8, P = i => { const t = i / n * TAU; return [c[0] + sin(t) * .56, c[1] + (i & 1 ? .015 : 0), c[2] + cos(t) * .56]; }, M = i => { const t = i / n * TAU; return [c[0] + sin(t) * .33, c[1] + .17, c[2] + cos(t) * .33]; }, T = [c[0], c[1] + .24, c[2]]; g.rod([-.205, .72, .0], T, .009, 4, { ...o, k: 14 }); g.rod(T, [T[0], T[1] + .07, T[2]], .008, 3, { ...o, k: 14 });
    for (let i = 0; i < n; i++) { const k = i & 1 ? 12 : 15; for (const f of [[P(i), P(i + 1), M(i + 1), M(i)], [M(i), M(i + 1), T]]) { g.face(f, { ...o, k, sm: k }); g.face(f.slice().reverse(), { ...o, k, sm: k + 20 }); } } }
  else if (b === 13) { const S = { k: 8, ty: 10 }, H = { k: 12, ty: 10 }; for (const x of [.2, -.2]) { for (const z of [.52, 1.06]) { const D = [], n = 9; for (let i = 0; i < n; i++) D.push([x + Math.sign(x) * .02, .1 + sin(i / n * TAU) * .1, z + cos(i / n * TAU) * .1]); g.face(x > 0 ? D.slice().reverse() : D, K); logX(g, x - .02, x + .02, .1, z, .1, 9, K); } g.rod([x, .1, .52], [x * .95, .55, .92], .013, 4, K); g.rod([x, .1, 1.06], [x * .95, .62, .74], .013, 4, K); g.rod([x * .95, .5, .84], [x * .85, 1.0, .42], .013, 4, K); } g.rod([-.18, 1.0, .42], [.18, 1.0, .42], .018, 5, K);
    g.at(0, .42, .8, q => q.box(.36, .22, .52, S, [1.06, 1.08])); g.at(0, .62, .62, q => q.box(.36, .34, .1, S), 0, -.35); g.at(0, .26, .8, q => q.box(.32, .1, .42, { ...K, skip: 't' })); { const n = 6, r = .27, P = (i, x) => { const a = (-.15 + 1.55 * i / n) * 1.35; return [x, .66 + cos(a) * r, .74 - sin(a) * r + .1]; }; for (let i = 0; i < n; i++) { const f = [P(i, .2), P(i, -.2), P(i + 1, -.2), P(i + 1, .2)]; g.face(f, H); g.face(f.slice().reverse(), { ...H, sm: 5 }); for (const x of [.2, -.2]) { const t = [P(i, x), P(i + 1, x), [x, .66, .84]]; g.face(t, H); g.face(t.slice().reverse(), { ...H, sm: 6 }); } } } }
  else if (b === 21) { const o = { ty: 3, w: 4 }, x = -.205, z = .4, R = [[.05, .5], [.1, .53], [.112, .66], [.1, .79], [.05, .82]]; g.rod([x, .8, -.06], [x, 1.02, z], .011, 4, { ...o, k: 14 }); g.rod([x, 1.02, z], [x, .82, z], .004, 3, { ...o, k: 14 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const P = (q, t) => [x + sin(t / 8 * TAU) * q[0], q[1], z + cos(t / 8 * TAU) * q[0]]; g.face([P(R[i], j), P(R[i], j + 1), P(R[i + 1], j + 1), P(R[i + 1], j)], { ...o, k: i < 2 ? 31 : 30, sm: 9 }); } g.rod([x, .5, z], [x, .4, z], .012, 3, { ...o, k: 30 }); } // 위는 붉고 아래는 푸른 비단 등
  else { const S = { k: 12, ty: 10 }; g.at(-.27, .07, -.42, q => { q.box(.4, .56, .24, { ...S, skip: '' }, [.98, .96]); for (const y of [.12, .28, .44]) q.at(0, y, 0, r => r.box(.408, .02, .248, { ...K, skip: 'tu' })); }); for (const x of [-.42, -.12]) for (const z of [-.5, -.34]) g.at(x, 0, z, q => q.box(.04, .07, .05, K)); for (const x of [-.35, -.19]) g.rod([x, .62, -.44], [x, .84, -.26], .01, 3, K); g.rod([-.36, .84, -.26], [-.18, .84, -.26], .015, 4, K); }
  return g.build(0, 50);
}
const PED_V = `
attribute vec4 aK, iA0, iA1; uniform sampler2D uPal;
varying vec3 vC, vHd, vPk, vLp;
vec3 lV( vec3 c ) { return c * ( c * ( c * .305306011 + .682171111 ) + .012522878 ); }
vec3 rTo( vec3 o, vec3 u ) { vec3 v = vec3( - u.z, 0., u.x ), w = cross( v, o ); return o + w + cross( v, w ) / max( 1. - u.y, .05 ); } // 아래(-y)를 u 쪽으로 돌림
vec3 rY( vec3 p, float a ) { float c = cos( a ), s = sin( a ); return vec3( p.x * c + p.z * s, p.y, - p.x * s + p.z * c ); }
vec3 rX( vec3 p, float a ) { float c = cos( a ), s = sin( a ); return vec3( p.x, p.y * c - p.z * s, p.y * s + p.z * c ); }
vec3 mid2( vec3 a, vec3 b, vec3 pole, float l1, float l2 ) { vec3 d = b - a; float l = clamp( length( d ), .04, l1 + l2 - .002 ); vec3 u = normalize( d ), n = normalize( pole - u * dot( pole, u ) ); float x = ( l1 * l1 - l2 * l2 + l * l ) / ( 2. * l ); return a + u * x + n * sqrt( max( 0., l1 * l1 - x * x ) ); }
vec3 foot( float c, float D ) { // 발목의 앞뒤 · 높이 · 발 기울기. 땅에 닿은 동안은 몸이 간 만큼 뒤로
	float s = .57, R = s * D * .5, k = min( 1., D / 1.1 );
	if ( c < s ) { float u = c / s, toe = 1. - smoothstep( 0., .16, u ), heel = smoothstep( .62, 1., u ); return vec3( mix( R, - R, u ) + heel * .06 * k, .07 + ( heel * .085 + toe * .015 ) * k, ( toe * .28 - heel * .7 ) * k ); }
	float u = ( c - s ) / ( 1. - s ), e = u * u * ( 3. - 2. * u ); return vec3( mix( - R + .06 * k, R, e ), .07 + k * ( mix( .085, .015, u ) + sin( u * 3.1416 ) * .06 ), k * mix( - .7, .28, smoothstep( 0., .75, u ) ) );
}
void pose( inout vec3 p, inout vec3 n ) {
	int limb = int( aK.y + .5 ), ring = int( aK.z + .5 ), opt = int( aK.w + .5 ), act = int( iA0.z + .5 ), kd0 = int( iA1.y + .5 ), kind = kd0 & 7, mk = int( iA1.z + .5 ); float sd = iA0.w, t = uTime + sd * 61., win = uSeason.w, D = iA0.y, cyc = fract( iA0.x / 6.2831853 );
	bool art = act == 5, bear = act == 6; if ( opt > 0 && ( ( mk >> opt ) & 1 ) == 0 || opt == 7 && win < .5 || opt == 22 && ( act == 2 || act == 7 ) ) { p = vec3( 0., .4, 0. ); return; }
	bool fl = act == 7, sit = act == 2 || fl, bowm = act == 4, cam = act == 3, st = act == 1; float k = min( 1., D / 1.1 ), old = kind == 3 ? 1. : 0., idle = st ? floor( sd * 5. ) : - 1.;
	float hip = fl ? .16 : sit ? .5 : .888 + .014 * cos( 12.566 * ( cyc - .28 ) ) * k - .02 * k, lean = .035 * k + old * .17 + ( sit ? - .06 : 0. ), yaw = 0., hy = 0., hp = - old * .12, tw = .16 * k * cos( 6.2832 * cyc );
	if ( st || sit ) { hy = .55 * sin( t * .43 ) * smoothstep( .1, .7, abs( sin( t * .19 ) ) ); lean += .015 * sin( t * .9 ); }
	if ( bowm ) { yaw = - .85; hy = .1; } if ( cam ) { hp = - .06 + .1 * sin( t * .3 ); lean = - .03; } if ( idle == 1. ) { hp = .42; hy *= .15; } bool cloak = ( ( mk >> 16 ) & 1 ) == 1, load = ( ( mk >> 14 ) & 1 ) == 1, head = ( ( mk >> 17 ) & 1 ) == 1; if ( cloak ) { hy = 0.; hp = .04; } if ( load ) { lean += .2; hp -= .12; hy *= .4; } if ( head ) { hy *= .3; hp = 0.; }
	vec3 wG = vec3( 0. ), wD = vec3( 0., 1., 0. ); float spr = 0.;
	if ( art ) { // 무예 네 동작: 겨눔 · 찌름 · 머리 위 막음 · 내려치기
		float c = fract( ( uTime + sd * 2. ) / 7.2 ) * 4., f = smoothstep( .4, .72, fract( c ) ); int a = int( c ), b = a == 3 ? 0 : a + 1; vec3 G4[4] = vec3[4]( vec3( - .15, 1.08, .16 ), vec3( - .12, 1.16, .16 ), vec3( - .24, 1.8, .14 ), vec3( - .1, 1.2, .2 ) ), D4[4] = vec3[4]( vec3( .2, .5, .84 ), vec3( .04, .02, 1. ), vec3( .93, .22, .28 ), vec3( .1, - .36, .93 ) ); vec4 P4[4] = vec4[4]( vec4( .84, - .5, .7, .03 ), vec4( .73, - .62, 1.15, .13 ), vec4( .86, - .2, .6, - .03 ), vec4( .76, - .4, 1., .16 ) );
		vec4 q = mix( P4[a], P4[b], f ); hip = q.x; yaw = q.y; spr = q.z; lean = q.w; wD = normalize( mix( D4[a], D4[b], f ) ); wG = mix( G4[a], G4[b], f ) + vec3( 0., ( hip - .9 ) * .8, 0. ); hy = 0.;
	}
	float dr = 0., rel = 0.; if ( bowm ) { float c = fract( t / 8. ); dr = smoothstep( .12, .4, c ) * ( 1. - step( .62, c ) ); rel = step( .62, c ); }
	#define TOR( q ) ( rX( rY( ( q ) - vec3( 0., .9, 0. ), yaw + tw * clamp( ( ( q ).y - .95 ) * 2., - .5, 1. ) ), lean ) + vec3( 0., hip, 0. ) )
	#define TON( q ) rX( rY( ( q ), yaw ), lean )
	if ( bear ) wG = vec3( - .26, .97, .17 ); if ( st && ( ( mk >> 11 ) & 1 ) == 1 ) { wG = TOR( vec3( .2, 1., .06 ) ); wD = normalize( vec3( .05, - .5, - .87 ) ); }
	if ( limb == 0 ) {
		float puff = 1. + win * ( aK.x < 2.5 && p.y < 1.44 ? .17 : 0. ); p.xz *= puff; if ( kind == 1 ) p.x *= p.y > 1. ? .92 : 1.03; if ( ring == 1 && kind < 4 ) { p.y -= win * float( ( mk >> 9 ) & 1 ) * .24; p.xz *= 1. + win * .1; }
		if ( kind == 2 ) p.xz *= 1.12; p = TOR( p ); n = TON( n );
	} else if ( limb == 1 ) {
		vec3 q = p - vec3( 0., 1.47, 0. ); vHd = ( p - vec3( 0., 1.625, .012 ) ) / vec3( .1, .13, .115 ); q *= kind == 2 ? 1.36 : 1.1; q = rX( rY( q, hy ), hp ); n = rX( rY( n, hy ), hp ); p = TOR( vec3( 0., 1.47, 0. ) ) + rX( q, lean * .5 );
	} else if ( limb == 2 || limb == 3 || limb == 7 || limb == 8 ) {
		vec3 S[2], E[2], W[2];
		for ( int i = 0; i < 2; i ++ ) {
			float s = i == 0 ? 1. : - 1., sw = kind == 1 || kind == 4 ? .172 : kind == 2 ? .205 : .188; S[i] = TOR( vec3( s * sw, 1.4, 0. ) ); vec3 w = vec3( 0. ), po = vec3( s * .35, - .5, - 1. );
			float cs = cos( 6.2832 * cyc ) * s, a = - .5 * cs * k * ( kind > 3 ? .6 : 1. ), b = a + .22 + .3 * max( 0., - cs ) * k;
			E[i] = S[i] + normalize( vec3( s * ( .07 + win * .06 ), - cos( a ), sin( a ) ) ) * .28; W[i] = E[i] + normalize( vec3( - s * .06, - cos( b ), sin( b ) ) ) * .26; bool ik = false;
			if ( sit ) { ik = true; w = vec3( s * .13, hip + .13, .3 ); } if ( cam ) { ik = true; w = vec3( s * .045, 1.5 + .01 * sin( t ), .33 ); po = vec3( s * .8, - 1., 0. ); }
			if ( idle == 1. && i == 1 && ! ( kind == 6 ) ) { ik = true; w = vec3( - .06, 1.2, .29 ); } if ( ( idle == 2. || kind == 3 && idle > 2. ) ) { ik = true; w = vec3( s * .03, .97, - .17 ); po = vec3( s, 0., - .4 ); }
			if ( idle == 3. && i == 1 && kind != 3 ) { ik = true; w = vec3( - .2 + .05 * sin( t * 1.7 ), 1.14 + .07 * sin( t * 2.3 ), .27 ); }
			if ( kind == 4 && ( act == 0 || idle == 0. || idle == 4. ) ) { ik = true; w = vec3( s * .05, 1.06, .2 ); po = vec3( s, - .5, - .3 ); }
			if ( load ) { ik = true; w = vec3( s * .13, hip + .31, .2 ); po = vec3( s, - 1., - .3 ); } if ( kd0 > 7 && ( ( mk >> 5 ) & 1 ) == 1 && i == 1 ) { ik = true; w = vec3( - .24, hip + .12, .16 ); po = vec3( - .6, - .4, - 1. ); } if ( cloak ) { ik = true; w = vec3( s * .04, hip + .48, .175 ); po = vec3( s * .5, - 1., 0. ); } if ( head && i == 0 ) { ik = true; w = vec3( .2, hip + .91, .02 ); po = vec3( 1., - .1, - .2 ); }
			if ( kd0 < 8 && act < 2 && i == 1 && ( ( mk >> 12 ) & 1 ) == 1 ) { ik = true; w = vec3( - .16, hip + .3, .2 ); po = vec3( - .6, - 1., - .3 ); } if ( kd0 < 8 && act < 2 && ( ( mk >> 13 ) & 1 ) == 1 ) { ik = true; w = vec3( s * .14, hip + .11, .4 ); } if ( kd0 < 8 && act < 2 && i == 1 && ( ( mk >> 19 ) & 1 ) == 1 ) { ik = true; w = vec3( - .27, .86, - .24 ); po = vec3( - .4, - .3, - 1. ); }
			if ( art ) { ik = true; w = i == 1 ? wG : ( mk >> 11 & 1 ) == 1 ? wG - wD * .1 + vec3( .02, 0., 0. ) : wG + wD * .34; po = vec3( s, - .8, - .4 ); } if ( bear ) { ik = i == 1; w = vec3( - .26, 1.22, .17 ); po = vec3( - 1., - .6, - .2 ); }
			if ( bowm ) { ik = true; w = i == 0 ? vec3( .06, 1.42, .56 ) : mix( vec3( - .02, 1.4, .42 ), vec3( - .07, 1.45, .03 ), dr ); if ( i == 1 && rel > .5 ) w = vec3( - .3, 1.36, - .2 ); po = i == 0 ? vec3( .3, - 1., 0. ) : vec3( - 1., .1, - .3 ); }
			if ( ik ) { W[i] = w; if ( length( w - S[i] ) > .53 ) W[i] = S[i] + normalize( w - S[i] ) * .53; E[i] = mid2( S[i], W[i], po, .28, .26 ); }
		}
		if ( limb < 4 ) { int i = limb - 2; float s = i == 0 ? 1. : - 1.; vec3 u = normalize( E[i] - S[i] ), f = normalize( W[i] - E[i] ), J = ring == 0 ? S[i] : ring == 1 ? E[i] : W[i], o = p - vec3( s * .205, ring == 0 ? 1.4 : ring == 1 ? 1.12 : .86, 0. ), d = ring == 0 ? u : ring == 1 ? normalize( u + f ) : f; o.xz *= ( aK.x > 4.5 ? 1. + win * .42 : 1. ) * ( kind == 1 ? .88 : kind == 2 ? 1.15 : 1. ); if ( ring == 4 || kd0 > 7 && opt == 5 ) p = J + p - vec3( s * .205, .86, 0. ); else { p = J + rTo( o, d ); n = rTo( n, d ); } }
		else if ( limb == 7 ) { vec3 h = cam ? ( W[0] + W[1] ) * .5 + vec3( 0., - .03, .05 ) : W[1] + vec3( 0., - .02, .05 ); if ( ! cam && idle != 1. ) { p = vec3( 0., .4, 0. ); return; } vec3 q = cam ? rX( p.yxz * vec3( 1., 1., 1. ) - vec3( .075, 0., 0. ), 0. ) : rX( p, - .75 ); p = h + q; n = cam ? n.yxz : rX( n, - .75 ); }
		else { if ( ring == 1 ) { p.z -= .02; if ( rel > .5 ) p = p.z > .1 ? vec3( 0. ) : vec3( 0., 0., - .16 ) + W[0]; else p += W[1] + vec3( .03, 0., .02 ); } else { p.z -= dr * abs( p.y ) * .16; p += W[0] + vec3( 0., 0., .05 ); } }
	} else if ( limb == 4 || limb == 5 ) {
		float s = limb == 4 ? 1. : - 1., c = fract( cyc + ( s > 0. ? 0. : .5 ) ); vec3 f = foot( c, D ); if ( sit ) f = vec3( .4 + .05 * s * sin( sd * 40. ), .07, 0. ); if ( bowm ) f = vec3( s * .15, .07, 0. ); if ( art ) f = vec3( s * .32 * spr, .07, 0. );
		vec3 HJ0 = vec3( s * .092, hip, 0. ), A = vec3( s * ( sit || bowm || art ? .13 : .08 + .02 * ( 1. - k ) ), f.y, f.x ); if ( fl ) A = vec3( - s * .1, .075, .3 ); vec3 Kn = mid2( HJ0, A, fl ? vec3( s, .4, .45 ) : vec3( s * .12, 0., 1. ), .42, .41 ), u = normalize( Kn - HJ0 ), v = normalize( A - Kn );
		vec3 J = ring == 0 ? HJ0 : ring == 1 ? Kn : A, o = p - vec3( s * .095, ring == 0 ? .9 : ring == 1 ? .48 : .07, 0. ), d = ring == 0 ? u : ring == 1 ? normalize( u + v ) : v; if ( ring < 3 ) o.xz *= ( 1. + win * .08 ) * ( kind == 1 ? .9 : kind == 2 ? 1.2 : 1. );
		if ( ring == 3 ) { float a = - f.z; p = J + rX( o, a ); n = rX( n, a ); } else { p = J + rTo( o, d ); n = rTo( n, d ); }
	} else if ( limb == 10 ) { p.y += 0.;
	} else if ( limb == 9 ) { n = rTo( n, - wD ); p = wG + rTo( p, - wD );
	} else { // 치마 · 도포 자락
		float y0 = p.y, q = clamp( ( 1.05 - p.y ) / .95, 0., 1. ), a = sin( 6.2832 * cyc ), h = cos( 6.2832 * cyc ); p.z += q * q * ( abs( p.z ) * .28 * abs( h ) * sign( p.z ) * k + .03 * sin( t * 1.3 ) - .02 * k ); p.x += q * q * .035 * a * k; p.y += q * .012 * k * ( 1. - abs( h ) );
		p.xz += q * q * .05 * vec2( sin( t * 2.1 + p.y * 3. ), cos( t * 1.7 ) ) * min( uWind.z, 1.5 ) * .5;
		if ( fl ) { p.xz *= 1. + q * .22; p.y = mix( p.y - .74, .03 + .16 * ( 1. - q ), smoothstep( 0., .5, q ) ); p.z += .1 * q; } else if ( sit ) { float w = clamp( ( .95 - p.y ) / .5, 0., 1. ); p.y = mix( p.y - .4, .34 + ( p.z > 0. ? .1 : 0. ), w * .8 ); p.z += w * .28; } else p.y += ( hip - .9 ) * ( 1. - q );
		if ( ring == 0 ) p.xz *= 1.; p.z += lean * max( 0., y0 - .9 );
	}
	if ( kind == 1 && aK.x == 13. && win > .5 ) p.y -= .06;
}
`;
const PED_FC = `
	{ float fd = 1. - fract( vPk.y + .0005 ) / .49; if ( fd < .99 && h21( floor( gl_FragCoord.xy ) + .5 ) > fd ) discard; }
	vec3 em = vec3( 0. );
	int k = int( vPk.x + .5 ), kd = int( vPk.y + .5 ); bool jo = kd > 7; kd &= 7; vec3 c = vC, P = vLp; float w = length( fwidth( P ) ), fi = 1. - smoothstep( .012, .04, w );
	if ( k == 30 || k == 31 ) { c = k == 30 ? vec3( .72, .06, .045 ) : vec3( .05, .16, .5 ); em = ( c * 1.25 + vec3( 1., .42, .12 ) * .1 ) * uLamp;
	} else if ( k == 1 ) { // 머리: 앞은 얼굴, 나머지는 머리카락
		vec3 d = vHd; bool fem = kd == 1 || kd == 4; float e = fwidth( d.y ) + .02, line = fem ? .46 - .5 * abs( d.x ) * abs( d.x ) : ( jo ? .4 : .52 ) - .25 * abs( d.x ), face = smoothstep( - e, e, line - d.y ) * smoothstep( - .04, .06, d.z - ( fem ? .3 : .12 ) * smoothstep( - .75, - .3, d.y ) );
		if ( ! fem ) face = max( face, smoothstep( .02, - .06, d.y + .28 ) ); float ear = fem ? 0. : smoothstep( .16, .1, length( ( d - vec3( sign( d.x ) * .95, - .05, .02 ) ) * vec3( .6, 1., 1.1 ) ) ); face = max( face, ear );
		vec3 sk = vC2, hr = vC; c = mix( hr * ( .85 + .3 * h21( floor( d.xz * 9. ) ) ), sk, face ); vec2 q = vec2( abs( d.x ), d.y ); float ey = smoothstep( .1, .06, length( ( q - vec2( .36, .02 ) ) * vec2( .8, 1.1 ) ) ) * step( .3, d.z ); c = mix( c, vec3( .03, .025, .025 ), ey * fi * .85 ); float bl = smoothstep( .3, .0, length( q - vec2( .52, - .26 ) ) ) * step( .2, d.z ); c = mix( c, c * vec3( 1.06, .82, .78 ), bl * .5 );
	} else if ( jo && k == 9 ) { em = c * uLamp * 1.5;
	} else if ( k == 2 && ( jo && kd != 4 && kd != 6 || kd == 5 ) ) { // 깃 · 동정 · 고름
		float fz = step( 0., P.z ); vec2 a = vec2( .06, 1.475 ), b = vec2( - .055, 1.17 ), q = P.xy - a, e = b - a; float d = length( q - e * clamp( dot( q, e ) / dot( e, e ), 0., 1. ) ); vec2 q2 = P.xy - vec2( - .06, 1.475 ), e2 = vec2( .055, - .15 ); float d2 = length( q2 - e2 * clamp( dot( q2, e2 ) / dot( e2, e2 ), 0., 1. ) );
		c *= 1. - .2 * fi * fz * smoothstep( .036, .03, min( d, d2 ) ); c = mix( c, vec3( .9, .88, .82 ), fi * fz * smoothstep( .014, .009, min( d, d2 ) ) ); c *= 1. - .26 * fi * fz * smoothstep( .016, .011, abs( P.x + .068 ) ) * smoothstep( .9, .93, P.y ) * smoothstep( 1.19, 1.17, P.y ); c *= .93 + .1 * smoothstep( .86, 1.3, P.y );
	} else if ( k == 2 && kd < 4 ) { c *= 1. - .3 * fi * smoothstep( .008, .004, abs( P.x ) ) * step( 0., P.z ) * step( .5, vPk.z ); c *= .93 + .1 * smoothstep( .86, 1.3, P.y ); float q = sin( P.y * 40. + P.x * 26. * sign( P.z ) + sin( P.x * 30. ) + vPk.z * 8. ); c *= 1. - .13 * fi * smoothstep( .3, .95, q ) * ( smoothstep( 1.14, .98, P.y ) * smoothstep( .84, .9, P.y ) + .8 * smoothstep( 1.26, 1.34, P.y ) * smoothstep( .07, .13, abs( P.x ) ) ); }
	else if ( ( k == 3 || k == 7 ) && kd < 4 && P.y < .9 ) { float q = sin( P.y * 46. + sin( P.x * 60. + P.z * 24. ) * 1.4 + vPk.z * 9. ); c *= 1. - .16 * fi * smoothstep( .35, .95, q ) * ( smoothstep( .16, .02, abs( P.y - .47 ) ) + smoothstep( .24, .08, P.y ) + smoothstep( .74, .86, P.y ) * .7 ); }
	else if ( ( k == 5 || k == 6 ) && kd < 4 ) { float q = sin( P.y * 52. + sin( P.z * 40. ) * 1.3 + vPk.z * 7. ); c *= 1. - .16 * fi * smoothstep( .3, .95, q ) * ( smoothstep( .13, .02, abs( P.y - 1.13 ) ) + .5 * smoothstep( 1.0, .9, P.y ) ); c *= .9 + .1 * smoothstep( .0, .04, abs( abs( P.x ) - .15 ) ); }
	else if ( k == 11 ) { float b = P.y - 1.70 - .02 * sin( atan( P.x, P.z ) * 9. ); c *= ( .84 + .3 * h21( floor( vec2( atan( P.x, P.z ) * 14., 1. ) ) ) ) * ( 1. + .55 * smoothstep( .022, .0, abs( b ) ) ); }
	else if ( k == 3 && kd == 4 ) { float a = atan( P.x, P.z ) * 11.; c *= .9 + .14 * sin( a ) * ( 1. - smoothstep( .01, .06, w ) ); c = mix( c, c * 1.35 + .03, smoothstep( .012, .0, abs( P.y - .12 ) - .02 ) * .5 ); }
	c *= .8 + .2 * smoothstep( .02, .5, P.y ); diffuseColor.rgb = c; em += c * vec3( 1., .74, .46 ) * vLit * uLamp;
`;
const PED_T = `{ int s = int( aK.x + .5 ), r = int( iA1.x + .5 ); vec3 a = texelFetch( uPal, ivec2( s, r ), 0 ).rgb, b = texelFetch( uPal, ivec2( 16 + s, r ), 0 ).rgb, w = texelFetch( uPal, ivec2( 32 + s, r ), 0 ).rgb; int kd = int( iA1.y + .5 ); vC = lV( mix( mix( a, b, smoothstep( .3, .7, uSeason.y ) ), w, smoothstep( .3, .7, uSeason.w ) ) ); vC2 = lV( texelFetch( uPal, ivec2( 0, r ), 0 ).rgb ); if ( ( kd & 7 ) == 3 && ( s == 1 || s == 11 ) ) vC = vec3( .5, .49, .47 ); vPk = vec3( aK.x, iA1.y, fract( iA0.w * 7. ) ); vLp = position; vLit = iA1.w; }`;
const PV = PED_V.replace('varying vec3 vC,', 'varying float vLit; varying vec3 vC2, vC,');
const pedMat = patch(new THREE.MeshLambertMaterial({ vertexColors: false }), { key: 'ped', uniforms: { uPal }, defines: { NO_SNOW: 1 }, vHead: PV, vNormal: 'vec3 hp0 = position; vHd = vec3( 0. ); pose( hp0, objectNormal );', vMove: 'transformed = hp0;', vTail: PED_T, fHead: 'varying float vLit; varying vec3 vC2, vC, vHd, vPk, vLp;', fBase: ' ', fColor: PED_FC, fEmit: 'totalEmissiveRadiance += em;' });
pedMat.shadowSide = THREE.DoubleSide;
const UV = { uTime: U.time, uWind: U.wind, uSeason: U.season };
const depthOf = (key, head, move, u = {}) => { const m = new THREE.MeshDepthMaterial(); m.side = THREE.DoubleSide; m.onBeforeCompile = s => { Object.assign(s.uniforms, UV, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; uniform vec4 uSeason;\n' + head).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move); }; m.customProgramCacheKey = () => 'hjd' + key; return m; };
const pedDepth = depthOf('ped', PV, 'vec3 hp0 = position, hn0 = vec3( 0., 1., 0. ); vHd = vec3( 0. ); pose( hp0, hn0 ); transformed = hp0; vC = vC2 = vPk = vLp = vec3( 0. ); vLit = 0.;', { uPal });
// ───────── 깃발: 붉은 깃대에 오방색 영기, 천은 바람을 따라 펄럭임 ─────────
const FLAG = ['#3f6796', '#efeade', '#b8483a', '#34383e', '#dfae4c'], EDGE = ['#b8483a', '#5c7da0', '#e0b45c', '#c9c2b2', '#b8483a'], POLE = '#8e4636';
const glyph = (() => { // 깃발 가운데 글자(令)를 붓 모양으로 그림
  const S = 96, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  const L = (w, ...p) => { x.lineWidth = w * S; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a * S, b * S) : x.moveTo(a * S, b * S)); x.stroke(); };
  L(.1, [.5, .1], [.34, .28], [.1, .43]); L(.12, [.52, .1], [.68, .27], [.9, .41]); L(.075, [.36, .43], [.64, .43]); L(.085, [.25, .58], [.73, .58], [.71, .76], [.6, .78]); L(.1, [.46, .58], [.46, .93]);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return { value: t };
})();
const FLT = { value: null }; // 천의 움직임: 바람에 날리는 천을 미리 셈해 둔 20초(data/flag.bin). 가로 = 천의 점 221개의 자리와 면 방향, 세로 = 1초에 24장
const flagCloth = async () => { // 파일에는 모양 28개와 장마다 섞는 양만 있음 → 풀어서 그림 한 장으로
  const b = await loadBin('data/flag.bin'), [nx, ny, F, K, fps] = new Int16Array(b, 0, 8), M = nx * ny, N = M * 3, sc = new Float32Array(b, 16, K + 1), q = new Int16Array(b, 20 + 4 * K), out = new Uint16Array(M * 2 * F * 4), P = new Float32Array(N), hf = THREE.DataUtils.toHalfFloat, one = hf(1);
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < N; i++) P[i] = q[i] * sc[0];
    for (let k = 0; k < K; k++) { const c = q[N + N * K + f * K + k] * sc[k + 1], o = N + N * k; for (let i = 0; i < N; i++) P[i] += q[o + i] * c; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = j * nx + i, a = (j * nx + min(nx - 1, i + 1)) * 3, e = (j * nx + max(0, i - 1)) * 3, g = (min(ny - 1, j + 1) * nx + i) * 3, d = (max(0, j - 1) * nx + i) * 3, ux = P[a] - P[e], uy = P[a + 1] - P[e + 1], uz = P[a + 2] - P[e + 2], vx = P[g] - P[d], vy = P[g + 1] - P[d + 1], vz = P[g + 2] - P[d + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = 1 / (hyp(x, y, z) || 1), o = (f * M * 2 + v) * 4, r = o + M * 4;
      for (let c = 0; c < 3; c++) out[o + c] = hf(P[v * 3 + c]); out[r] = hf(x * l); out[r + 1] = hf(y * l); out[r + 2] = hf(z * l); out[o + 3] = out[r + 3] = one;
    }
  }
  const t = new THREE.DataTexture(out, M * 2, F, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t;
};
const FL_V = `
attribute vec4 aK, iA0; varying vec3 vF; varying vec2 vUv2; uniform highp sampler2D uFl;
void flagAt( vec2 q, vec3 o, out vec3 p, out vec3 n ) { // q.x 깃대에서 끝까지 0~1, q.y 아래에서 위로 0~1. 센 바람은 바람길을 따라 차례로 지나가고, 깃발마다 조금씩 다른 때에 움직임
	vec2 w = normalize( uWind.xy + 1e-4 ); float f = fract( ( uTime - dot( o.xz, w ) / 5.5 + iA0.y * 2.4 ) / 20. ) * 480., k = fract( f ); int a = int( f ) % 480, b = ( a + 1 ) % 480, i = int( q.x * 16. + .5 ) + int( q.y * 12. + .5 ) * 17;
	vec3 c0 = texelFetch( uFl, ivec2( i, ( a + 479 ) % 480 ), 0 ).xyz, c1 = texelFetch( uFl, ivec2( i, a ), 0 ).xyz, c2 = texelFetch( uFl, ivec2( i, b ), 0 ).xyz, c3 = texelFetch( uFl, ivec2( i, ( a + 2 ) % 480 ), 0 ).xyz; // 앞뒤 네 장을 곡선으로 이어 장이 바뀔 때 꺾이지 않음
	vec3 P = c1 + .5 * k * ( c2 - c0 + k * ( 2. * c0 - 5. * c1 + 4. * c2 - c3 + k * ( 3. * ( c1 - c2 ) + c3 - c0 ) ) ), N = mix( texelFetch( uFl, ivec2( i + 221, a ), 0 ).xyz, texelFetch( uFl, ivec2( i + 221, b ), 0 ).xyz, k );
	vec2 d = normalize( w + vec2( - w.y, w.x ) * ( iA0.y - .5 ) * .3 ), c = vec2( - d.y, d.x );
	p = vec3( d.x * ( P.x + .028 ) + c.x * P.z, 2.42 + P.y, d.y * ( P.x + .028 ) + c.y * P.z ); n = normalize( vec3( d.x * N.x + c.x * N.z, N.y, d.y * N.x + c.y * N.z ) );
}
`;
const FL_M = `if ( aK.x > .5 ) { vec3 fn; flagAt( uv, instanceMatrix[ 3 ].xyz, transformed, fn ); }`;
const FL_N = `if ( aK.x > .5 ) { vec3 fp; flagAt( uv, instanceMatrix[ 3 ].xyz, fp, objectNormal ); }`;
const flagC = a => `vec3[5](${a.map(c => vec(rgb(c).map(v => { v /= 255; return v * (v * (v * .305306011 + .682171111) + .012522878); }))).join()})`;
const FL_CUT = `float cutF( vec2 q ) { float z = abs( fract( q.y * 6.5 ) - .5 ) * 2., y = abs( fract( q.x * 6. + .25 ) - .5 ) * 2.; return min( 1. - q.x - z * .085, min( q.y, 1. - q.y ) + .0 - y * .062 * smoothstep( .02, .2, q.x ) ); }`;
const flagMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'flag', uniforms: { uGl: glyph, uFl: FLT }, defines: { USE_UV: '', NO_SNOW: 1 }, vHead: FL_V, vNormal: FL_N, vMove: FL_M, vTail: 'vF = vec3( aK.x, iA0.x, 0. ); vUv2 = uv;', fHead: 'varying vec3 vF; varying vec2 vUv2; uniform sampler2D uGl;' + FL_CUT, fBase: 'diffuseColor.rgb *= lin( vColor.rgb );', fColor: `
	floodAmt = .45; if ( vF.x > .5 ) { vec2 q = vUv2; float cf = cutF( q ); if ( cf < 0. ) discard; int i = int( vF.y + .5 ); vec3 C[5] = ${flagC(FLAG)}, E[5] = ${flagC(EDGE)}; float e = fwidth( cf ) + .004, b = smoothstep( .115 - e, .115 + e, cf ); vec3 c = mix( E[ i ], C[ i ], b );
	float g = texture2D( uGl, vec2( ( q.x - .5 ) * 1.55 + .5, ( q.y - .5 ) * 1.55 + .5 ) ).r * step( abs( q.x - .5 ), .32 ) * step( abs( q.y - .5 ), .32 ); c = mix( c, i == 1 || i == 4 ? vec3( .035 ) : vec3( .82, .78, .68 ), g * .9 ); c *= .93 + .12 * texture2D( uNoise, q * vec2( 3., 9. ) ).b; diffuseColor.rgb = c; }`, fEmit: 'if ( vF.x > .5 ) totalEmissiveRadiance += diffuseColor.rgb * uSunCol * .16 * max( 0., - dot( wN, uSunDir ) );' });
const flagDepth = depthOf('flag', FL_V, FL_M, { uFl: FLT }); flagDepth.onBeforeCompile = (f => s => { f(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace(/}\s*$/, 'vQ = aK.x > .5 ? uv : vec2( - 1. ); vF = vec3( 0. ); vUv2 = uv; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;' + FL_CUT).replace('#include <map_fragment>', 'if ( vQ.x >= 0. && cutF( vQ ) < 0. ) discard;\n#include <map_fragment>'); })(flagDepth.onBeforeCompile);
flagDepth.defines = { ...(flagDepth.defines || {}), USE_UV: '' };
function flagGeo(lod) {
  const g = new Mold(), nx = [16, 8, 4][lod], ny = [12, 4, 2][lod], P = { c: POLE }; // 천의 점 17 × 13개에 맞게 나눔
  g.at(0, 0, 0, m => m.lathe(lod ? [[.04, 0], [.026, 4.0]] : [[.062, 0, { c: '#5b5f63' }], [.062, .22, { c: '#5b5f63' }], [.043, .24], [.03, 3.92]], lod ? 3 : 7, P));
  if (!lod) { g.at(0, 3.9, 0, m => m.lathe([[.02, 0], [.055, .05], [.05, .1], [.018, .13], [.045, .2], [.001, .42]], 6, { c: '#c79a45' })); g.at(0, 3.74, 0, m => m.lathe([[.02, 0], [.075, .015], [.05, .12], [.02, .16]], 6, { c: '#a83e33' })); g.rod([-.02, 3.72, 0], [.02, 3.72, 0], .012, 4, P); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i / nx, b = (i + 1) / nx, c = j / ny, d = (j + 1) / ny, uv = [[a, c], [b, c], [b, d], [a, d]]; g.face(uv.map(q => [q[0] * 1.28, 2.42 + q[1] * 1.3, 0]), { k: 1, c: '#ffffff', sm: 2 }, uv); }
  return g.build(0, 50);
}

// ───────── 바닥에 깔리는 것: 차 · 사람 밑 그늘과 밤 전조등 빛 ─────────
const DEM_V = `uniform sampler2D uDem; float dY( vec2 p ) { return texture2D( uDem, ( ( p + 1000. ) / 5. + .5 ) / 401. ).r; }`;
const poolMat = new THREE.ShaderMaterial({ // 그늘은 덮고(알파) 빛은 더함(색)
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
  uniforms: { uDem: U.dem, uLamp: U.lamp, uFlat: { value: 0 } },
  vertexShader: `attribute vec4 iA0; varying vec4 vA; varying vec2 vP; uniform float uLamp, uFlat; ${DEM_V}
    void main() { float lit = step( .02, uLamp ), on = lit * step( .5, iA0.z ) * step( iA0.z, 1.9 ), rd = step( 1.9, iA0.z ), z = position.z; vA = vec4( iA0.x, iA0.y, rd > .5 ? 2. : on * iA0.z, iA0.w );
      vP = rd > .5 ? vec2( position.x, z * 2. - 1. ) * iA0.x * lit : vec2( position.x * mix( iA0.x + .55, mix( iA0.x + 1.3, 5.4, smoothstep( .2, .75, z ) ), on ), mix( - iA0.y - .6 - on * 2.6, iA0.y + .6 + on * 23., z ) );
      vec4 w = instanceMatrix * vec4( vP.x, 0., vP.y, 1. ); w.y = max( w.y, uFlat > .5 ? 0. : dY( w.xz ) ) + .11; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec4 vA; varying vec2 vP; uniform float uLamp;
    void main() { if ( vA.z > 1.9 ) { float r = length( vP ) / vA.x, k = max( 0., 1. - r ); gl_FragColor = vec4( vec3( 1., .62, .3 ) * k * k * ( .35 + .65 * k ) * uLamp * vA.w, 0. ); return; }
      vec2 q = abs( vP ) - vA.xy + .3; float d = length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - .3, a = .62 * smoothstep( .5, - .35, d ) * vA.w; vec3 c = vec3( 0. );
      if ( vA.z > .5 ) { float z = vP.y - vA.y; if ( z > - .2 ) { float s = .34 + .115 * z, e = smoothstep( - .1, 1.6, z ) * ( .42 * exp( - z / 4.6 ) + .2 * exp( - z / 13. ) ) * smoothstep( 23., 12., z ) * smoothstep( 5.4, 3.6, abs( vP.x ) ); for ( int i = 0; i < 2; i ++ ) { float x = vP.x - ( i == 0 ? 1. : - 1. ) * vA.x * .7; c += vec3( 1., .88, .66 ) * exp( - x * x / ( 2. * s * s ) ) * e; } } // 앞: 두 줄기가 멀리서 하나로
        float r = - vP.y - vA.y; c += vec3( .62, .035, .02 ) * exp( - vP.x * vP.x / 1.5 - ( r - .4 ) * ( r - .4 ) / 1.1 ) * ( vA.z > 1.1 ? .85 : .42 ); c *= uLamp * vA.w; }
      gl_FragColor = vec4( c, a ); }`
});
function poolGeo() { const g = new THREE.BufferGeometry(), p = [], I = [], nx = 3, nz = 7; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) p.push(i / nx * 2 - 1, 0, j / nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); return g; }

// ───────── 소달구지(1796년) ─────────
const OXC = ['#94694a', '#7f5a41', '#a57c5a'], WOOD = { c: '#86684a' }, WOOD2 = { c: '#6d5239' };
function tubeZ(g, R, seg, o) { // R = [[z, 가운데 y, 가로반, 세로반, 색], …] 뒤에서 앞으로
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) { const P = (r, k) => { const t = k / seg * TAU; return [sin(t) * r[2], r[1] + cos(t) * r[3], r[0]]; }; g.face([P(R[j], i), P(R[j + 1], i), P(R[j + 1], i + 1), P(R[j], i + 1)], { ...o, c: R[j][4] || o.c }); }
}
function oxGeo(lod, col) {
  const g = new Mold(), C = { c: OXC[col] }, L = '#d8b48b', n = lod ? 6 : 10;
  tubeZ(g, lod ? [[-.8, 1.02, .05, .08], [-.6, 1.0, .26, .3], [.2, .97, .3, .34], [.7, 1.1, .17, .25], [1.0, 1.24, .11, .15]] : [[-.8, 1.02, .03, .05], [-.76, 1.03, .17, .2], [-.6, 1.02, .25, .29], [-.3, .97, .295, .325], [.1, .95, .31, .34], [.4, .99, .275, .325], [.62, 1.07, .21, .29], [.8, 1.14, .155, .22], [1.0, 1.24, .115, .165]], n, C);
  const H = { ...C, w: 4, pv: [0, 1.15, .85] }; tubeZ(g, [[.92, 1.2, .115, .165], [1.1, 1.3, .125, .15], [1.24, 1.26, .12, .13], [1.42, 1.13, .085, .098, L], [1.55, 1.03, .078, .078, L], [1.59, 1.01, .03, .03, L]].slice(0, 6), lod ? 5 : 8, H);
  if (!lod) for (const k of [1, -1]) {
    const e = [[k * .1, 1.36, 1.1], [k * .24, 1.39, 1.04], [k * .3, 1.33, 1.03], [k * .2, 1.27, 1.08]]; g.face(e, H); g.face(e.slice().reverse(), H); g.at(k * .108, 1.3, 1.27, q => q.box(.03, .045, .05, { ...H, c: '#1c1512' }));
    const h = { ...H, c: '#d6c9ae' }; g.rod([k * .06, 1.41, 1.12], [k * .15, 1.5, 1.13], .024, 5, h, .02); g.rod([k * .15, 1.5, 1.13], [k * .17, 1.6, 1.2], .02, 5, h, .006);
  }
  for (const x of [1, -1]) for (const z of [.5, -.55]) { const o = { c: OXC[col], w: 3, pv: [x * .16, z > 0 ? .8 : .84, z] }, b = z > 0 ? 0 : .03; loft(g, lod ? [[.86, .09, .13], [.4, .05, .055], [0, .06, .075]] : [[.9 + b, .085, .14], [.62, .075, .1 + b], [.42, .052, .058], [.16, .042, .046], [.1, .055, .062]], lod ? 4 : 6, o, x * .16, z); if (!lod) loft(g, [[.1, .056, .064], [0, .064, .078]], 6, { ...o, c: '#2f261f' }, x * .16, z + .008); }
  g.rod([0, 1.14, -.78], [0, .62, -.9], .022, lod ? 3 : 4, C, .012); if (!lod) g.rod([0, .64, -.895], [0, .42, -.9], .035, 5, { c: '#3a2a20' }, .012);
  g.at(0, 1.36, .7, q => q.box(.92, .075, .09, WOOD2)); // 멍에
  return g.build(5, 50);
}
function cartGeo(lod, load) { // 가운데 = 소와 달구지 전체의 가운데, 바퀴 축 z -1.15, 멍에 z 2
  const g = new Mold(), AZ = -1.15, r = .62;
  for (const k of [1, -1]) {
    g.rod([k * .44, .8, -2.3], [k * .44, .8, .1], .042, lod ? 3 : 5, WOOD); g.rod([k * .44, .8, .08], [k * .4, 1.36, 2.0], .042, lod ? 3 : 5, WOOD, .032);
    const x = k * .72, O = { ...WOOD2, w: 1, pv: [x, r, AZ] }, w = .045, P = (a, q, e) => [x + e, r + cos(a) * q, AZ + sin(a) * q], N = lod ? 8 : 18;
    if (lod) { for (const e of [1, -1]) { const D = Array.from({ length: N }, (_, i) => P(i / N * TAU, r, e * w)); g.face(e > 0 ? D : D.reverse(), O); } }
    else {
      for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, q = r - .1, I = { ...O, c: '#5b432f' }; g.face([P(a, r, w), P(b, r, w), P(b, q, w), P(a, q, w)], O); g.face([P(a, r, -w), P(b, r, -w), P(b, q, -w), P(a, q, -w)].reverse(), O); g.face([P(a, r, -w), P(b, r, -w), P(b, r, w), P(a, r, w)], I); g.face([P(a, q, -w), P(b, q, -w), P(b, q, w), P(a, q, w)].reverse(), I); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.rod(P(a, .05, 0), P(a, r - .09, 0), .03, 4, O, .024); } g.rod([x - .1, r, AZ], [x + .1, r, AZ], .085, 8, O); const D = Array.from({ length: 8 }, (_, i) => P(i / 8 * TAU, .085, k * .1)); g.face(k > 0 ? D : D.reverse(), O);
    }
  }
  if (!lod) g.rod([-.7, r, AZ], [.7, r, AZ], .05, 5, WOOD2); g.at(0, .8, AZ, q => q.box(1.12, .07, 2.3, { ...WOOD, skip: 'u' }));
  if (!lod) { for (const k of [1, -1]) { g.rod([k * .56, 1.16, -2.25], [k * .56, 1.16, -.05], .025, 4, WOOD); for (const z of [-2.2, -1.5, -.8, -.1]) g.rod([k * .54, .84, z], [k * .56, 1.18, z], .025, 4, WOOD); } }
  const Y = .87;
  if (load === 0) { // 볏짚
    const c = ['#cfb46c', '#c4a75c', '#d8c07c'], S = [[-.28, .2, -2], [-.28, .2, -1.4], [-.28, .2, -.8], [-.28, .2, -.3], [.05, .56, -1.75], [.05, .56, -1.15], [.05, .56, -.6], [0, .9, -1.4], [0, .9, -.9]];
    if (lod) g.at(0, Y, AZ, q => q.box(1.4, 1.05, 2.1, { c: c[0] }, [.7, .5])); else S.forEach(([, y, z], i) => logX(g, -.72 + (i % 3) * .03, .7 + (i % 2) * .05, Y + y, z, .27, 9, { c: c[i % 3] }, { c: '#e0cb8e' }));
  } else if (load === 1) { // 가마니
    for (const [y, x, z, a] of [[0, .28, -1.95, 0], [0, -.28, -1.95, 0], [0, .28, -1.15, 0], [0, -.28, -1.15, 0], [0, .28, -.38, 0], [0, -.28, -.38, 0], [.3, .02, -1.6, 1.57], [.3, .02, -1.0, 1.57], [.3, 0, -.5, 1.57]].slice(0, lod ? 6 : 9)) g.at(x, Y + y, z, q => { q.box(.5, .15, .74, { c: '#bfa56d', sm: 3 }, [1.06, 1.03]); q.at(0, .15, 0, w => w.box(.53, .14, .76, { c: '#c9b07a', sm: 3 }, [.82, .88])); if (!lod) for (const v of [-.2, .2]) q.at(0, -.005, v, w => w.box(.545, .3, .02, { c: '#8f7747' }, [.86, 1])); }, a);
  } else if (load === 2) { // 장작
    const c = ['#7f6043', '#8d6c4b', '#6f523a']; if (lod) g.at(0, Y, AZ, q => q.box(1.1, .6, 1.9, { c: c[0] }, [.9, .75])); else for (let j = 0, i = 0; j < 4; j++) for (let k = 0; k < 9 - j; k++, i++) logX(g, -.52 + h2(i) * .06, .5 + h2(i + 40) * .08, Y + .09 + j * .16, -2.05 + j * .105 + k * .21, .095, 6, { c: c[i % 3] }, { c: '#cbab7f' });
  } else { // 옹기
    g.at(0, Y, AZ, q => q.box(1.06, .16, 2.1, { c: '#cdb36c' }, [.94, .97])); const J = [[.16, 0], [.25, .14], [.29, .32], [.25, .48], [.19, .56], [.21, .6], [.2, .61, { c: '#3a261c' }], [.002, .58]]; for (const [x, z, k] of [[-.26, -1.95, 1], [.27, -1.85, .92], [-.24, -1.3, .95], [.28, -1.2, 1.05], [-.26, -.65, 1], [.26, -.55, .9]]) g.at(x, Y + .1, z, q => q.lathe(J.map(([a, b, o]) => o ? [a * k, b * k, o] : [a * k, b * k]), lod ? 6 : 11, { c: k > 1 ? '#6b4230' : '#5a382a' }));
  }
  return g.build(5, 45);
}
const h2 = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// ───────── 굴뚝 연기: 옅은 덩이가 오르며 커지고 사라짐 ─────────
const smokeMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: U.time, uWind: U.wind, uSun: U.sunCol, uSky: U.skyCol, uNoise: U.noise, uHaze: U.haze, uLamp: U.lamp, uEra: U.era || { value: new THREE.Vector4(0, 0, 3000, 1) } },
  vertexShader: `uniform vec4 uEra; float oldK( vec2 p ) { if ( uEra.z < 1. ) return 1. - uEra.w; if ( uEra.z > 2900. ) return uEra.w; float i = 1. - smoothstep( uEra.z - 170., uEra.z, distance( p, uEra.xy ) ); return mix( 1. - i, i, uEra.w ); }
    attribute vec4 iP, iC; varying vec4 vA; varying vec2 vQ; varying float vZ; uniform float uTime; uniform vec3 uWind;
    void main() { float a = fract( uTime / iC.x + iC.y ), n = floor( uTime / iC.x + iC.y ), s = iP.w, on = smoothstep( .02, .3, .5 + .5 * sin( ( uTime - a * iC.x ) * .06 + s * 40. ) ), r = fract( sin( n * 12.99 + s * 78.2 ) * 437.58 );
      vec2 w = uWind.xy / max( length( uWind.xy ), .01 ) * ( .35 + .5 * min( uWind.z, 2. ) ); vec3 p = iP.xyz + vec3( w.x, 0., w.y ) * iC.z * .62 * pow( a, 1.45 ); p.y += iC.z * ( 1. - pow( 1. - a, 1.5 ) ) + .1; p.xz += vec2( sin( a * 5. + r * 6. + uTime * .3 ), cos( a * 4. + r * 9. ) ) * a * .35;
      float z = mix( .3, 2.1, pow( a, .75 ) ) * ( .85 + .35 * r ) * iC.z / 7.5; vec4 v = viewMatrix * vec4( p, 1. ); vQ = position.xy; float c = cos( r * 6.3 + a * 1.2 ), q = sin( r * 6.3 + a * 1.2 ); v.xy += mat2( c, q, - q, c ) * position.xy * z; vZ = - v.z;
      vA = vec4( smoothstep( 0., .1, a ) * pow( 1. - a, 1.35 ) * iC.w * on * oldK( iP.xz ), r, a, 0. ); gl_Position = projectionMatrix * v; if ( vA.x < .004 ) gl_Position = vec4( 2., 2., 2., 1. ); }`,
  fragmentShader: `varying vec4 vA; varying vec2 vQ; varying float vZ; uniform sampler2D uNoise; uniform vec3 uSun, uSky; uniform vec4 uHaze; uniform float uLamp;
    void main() { float n = texture2D( uNoise, vQ * .11 + vA.y * 7. + vA.z * .05 ).r, d = length( vQ ), m = smoothstep( 1., .15, d + ( n - .5 ) * .9 * smoothstep( .1, .8, d ) ); float a = m * vA.x; if ( a < .003 ) discard;
      vec3 b = uSky * .55 + uSun * .5; float l = dot( b, vec3( .2126, .7152, .0722 ) ); vec3 c = mix( vec3( l ), b, .3 ) * vec3( .98, 1., 1.03 ) * ( 1.04 + .1 * vQ.y ); c = max( c, vec3( .15, .18, .26 ) ); c = mix( c, uHaze.rgb, 1. - exp( - max( 0., vZ - 700. ) * uHaze.w ) ); gl_FragColor = vec4( c, a );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
class Smoke { // spots = [{ x, y, z }, …] 굴뚝 위 끝
  constructor(group, spots, per = 9) {
    const n = spots.length * per, g = new THREE.InstancedBufferGeometry(), P = new Float32Array(n * 4), C = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    spots.forEach((p, i) => { const s = h2(i), T = 12 + 5 * h2(i + 300), H1 = (p.size || 6) * (1.35 + .6 * h2(i + 600)); for (let k = 0; k < per; k++) { const j = (i * per + k) * 4; P.set([p.x, p.y, p.z, s], j); C.set([T, k / per + s, H1, .8 + .2 * h2(i + 900)], j); } });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = n; this.m = new THREE.Mesh(g, smokeMat); this.m.frustumCulled = false; this.m.renderOrder = 15; group.add(this.m);
  }
}

// ───────── 불빛 둘레의 부드러운 빛(밤에만) ─────────
const haloMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, defines: { FAR: '1.' }, uniforms: { uLamp: U.lamp },
  vertexShader: `attribute vec4 iP, iC; varying vec4 vC; varying vec2 vQ; uniform float uLamp;
    void main() { vec4 v = viewMatrix * vec4( iP.xyz, 1. ); float d = length( v.xyz ), s = max( iP.w, d * .003 ), far = iP.w / s; v.xyz += normalize( - v.xyz ) * min( .5, d * .1 ); v.xy += position.xy * s; vQ = position.xy; vC = vec4( iC.rgb * iC.a * uLamp * mix( FAR, 1., far ), clamp( s / d * 1290., 2.4, 10. ) ); gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec4 vC; varying vec2 vQ; void main() { float a = max( 0., 1. - length( vQ ) ); gl_FragColor = vec4( vC.rgb * ( a * a * a * a * .3 * smoothstep( 4., 10., vC.w ) + pow( a, vC.w ) * .95 ), 1. ); }`
});
const ERAK = 'uniform vec4 uEra; float oldK( vec2 p ) { if ( uEra.z < 1. ) return 1. - uEra.w; if ( uEra.z > 2900. ) return uEra.w; float i = 1. - smoothstep( uEra.z - 170., uEra.z, distance( p, uEra.xy ) ); return mix( 1. - i, i, uEra.w ); }\n', uEra = U.era || { value: new THREE.Vector4(0, 0, 0, 1) };
const haloNow = haloMat.clone(); haloNow.defines = { FAR: '.5' }; haloNow.uniforms = { uLamp: U.lamp, uEra }; haloNow.vertexShader = ERAK + haloMat.vertexShader.replace('* uLamp *', '* uLamp * ( 1. - oldK( iP.xz ) ) *');
class Halo {
  constructor(group, cap, mat = haloMat) { const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.P = new Float32Array(cap * 4); this.C = new Float32Array(cap * 4); this.a = [['iP', this.P], ['iC', this.C]].map(([k, v]) => { const a = new THREE.InstancedBufferAttribute(v, 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.instanceCount = 0; this.cap = cap; this.n = 0; this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.renderOrder = 20; group.add(this.m); }
  add(x, y, z, s, r, g, b, k) { if (this.n >= this.cap) return; const j = this.n++ * 4; this.P[j] = x; this.P[j + 1] = y; this.P[j + 2] = z; this.P[j + 3] = s; this.C[j] = r; this.C[j + 1] = g; this.C[j + 2] = b; this.C[j + 3] = k; }
  end() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}

// ───────── 가로등: 0 큰길 · 1 성곽과 행궁 둘레의 한지등 ─────────
const LP = '#5d6468', LW = '#5a3d33';
function lampGeo(kind, lod) {
  const g = new Geo(), P = { c: kind ? LW : LP, m: M.plain }, G1 = { c: '#fff0d2', m: M.plain, glow: 1 };
  if (kind === 0) {
    if (lod) { g.cyl(.09, .05, 7, 3, { ...P, top: false }); g.push(0, 6.95, .75).box(.22, .1, 1.6, { ...P, bottom: true }).pop(); g.face([[-.13, 6.93, 1.05], [.13, 6.93, 1.05], [.13, 6.93, 1.6], [-.13, 6.93, 1.6]], G1); return g.build(); }
    g.cyl(.17, .15, .5, 8, P); g.push(0, .5, 0).cyl(.095, .055, 6.4, 7, { ...P, top: false }).pop();
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI / 2, b = (i + 1) / 4 * PI / 2, q = t => [0, 6.85 + sin(t) * .22, (1 - cos(t)) * .95]; g.bar(q(a), q(b), .06, .06, { ...P, open: true }); }
    g.push(0, 7.0, 1.28).box(.26, .09, .74, { ...P, c: '#73797d' }).pop(); g.face([[-.1, 6.995, .98], [.1, 6.995, .98], [.1, 6.995, 1.6], [-.1, 6.995, 1.6]], G1);
    return g.build();
  }
  if (lod) { g.cyl(.07, .05, 3.0, 3, { ...P, top: false }); g.push(0, 3.0, 0).box(.4, .5, .4, G1).pop(); g.push(0, 3.5, 0).cyl(.36, .03, .22, 4, { c: '#3b4046', m: M.plain, top: false }).pop(); return g.build(); }
  g.box(.34, .3, .34, { c: PAL.stoneDark, m: M.plain }); g.push(0, .3, 0).cyl(.075, .058, 2.62, 7, P).pop(); g.push(0, 2.92, 0).box(.3, .07, .3, P).pop();
  g.push(0, 2.99, 0).box(.36, .46, .36, G1).pop();
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.push(x * .185, 2.99, z * .185).box(.045, .47, .045, P).pop();
  for (const [w, d, x, z] of [[.4, .03, 0, .19], [.4, .03, 0, -.19], [.03, .4, .19, 0], [.03, .4, -.19, 0]]) { g.push(x, 3.2, z).box(w, .03, d, P).pop(); g.push(x, 2.99, z).box(w, .06, d, P).pop(); g.push(x, 3.4, z).box(w, .06, d, P).pop(); }
  g.push(0, 3.46, 0, PI / 4).cyl(.46, .06, .24, 4, { c: '#3b4046', m: M.plain }).pop(); g.push(0, 3.68, 0).cyl(.05, .02, .12, 5, { c: '#3b4046', m: M.plain }).pop();
  return g.build();
}

// ───────── 신호등: 지금 색이 켜져 보임 ─────────
const SIG_C = '#676e72', SIG_B = '#1d2023';
function sigGeo(kind, lod) {
  const g = new Mold(), P = { c: SIG_C }, B = { c: SIG_B }, n = lod ? 4 : 8;
  if (kind === 0) {
    g.at(0, 0, 0, m => m.lathe([[.16, 0], [.15, .5], [.1, .55], [.085, 6.5]], n, P)); g.at(0, 6.5, 0, m => m.box(.12, .04, .12, P));
    const A = [[.2, 5.92, -.06], [.2, 6.05, -.06], [.2, 6.05, .06], [.2, 5.92, .06]], E = [[-1.1, 5.95, -.04], [-1.1, 6.03, -.04], [-1.1, 6.03, .04], [-1.1, 5.95, .04]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.faceW([A[i], E[i], E[j], A[j]], P, [0, 1, 1, 0]); }
    g.at(-.55, 5.62, .1, m => { m.box(1.62, .5, .2, { ...B, w: 1, skip: lod ? 'u' : 'uf' }); m.face([[-.81, 0, .1], [.81, 0, .1], [.81, .5, .1], [-.81, .5, .1]], { k: 1, w: 1, c: SIG_B }, [[0, 0], [4, 0], [4, 1], [0, 1]]); if (!lod) for (let i = 0; i < 4; i++) for (let a = 0; a < 6; a++) { const t = q => [-.6 + i * .4 + cos(q) * .165, .25 + sin(q) * .165], p = t(a / 6 * PI), r = t((a + 1) / 6 * PI); m.face([[p[0], p[1], .1], [r[0], r[1], .1], [r[0], r[1], .27], [p[0], p[1], .27]].reverse(), { ...B, w: 1 }); m.face([[p[0], p[1], .1], [r[0], r[1], .1], [r[0], r[1], .27], [p[0], p[1], .27]], { ...B, w: 1 }); } });
    if (!lod) g.at(0, 1.3, .1, m => m.box(.3, .5, .2, { c: '#8a9094' }));
  } else {
    g.at(0, 0, 0, m => m.lathe([[.1, 0], [.095, .3], [.06, .33], [.055, 3.2]], n, P)); g.at(0, 2.32, .14, m => { m.box(.4, .8, .2, { ...B, skip: 'fu' }); m.face([[-.2, 0, .1], [.2, 0, .1], [.2, .8, .1], [-.2, .8, .1]], { k: 2, c: SIG_B }, [[0, 0], [1, 0], [1, 2], [0, 2]]); if (!lod) for (const y of [.4, .8]) m.at(0, y - .015, .16, q => q.box(.4, .015, .13, B)); });
    if (!lod) g.at(0, 1.05, .07, m => m.box(.12, .2, .08, { c: '#d9b04a' }));
  }
  return g.build(0, 50);
}
const sigMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'sig', defines: { USE_UV: '', NO_SNOW: 1 }, vHead: 'attribute vec4 aK, iA0; varying vec2 vUv2, vK2;', vMove: 'transformed.x -= aK.z * ( iA0.y - .6 );', vTail: 'vUv2 = uv; vK2 = vec2( aK.x, iA0.x );', fHead: 'varying vec2 vUv2, vK2;', fBase: 'diffuseColor.rgb *= lin( vColor.rgb );', fColor: `
	vec3 em = vec3( 0. ); int k = int( vK2.x + .5 ), s = int( vK2.y + .5 ); if ( k > 0 ) { vec2 q = k == 1 ? vec2( fract( vUv2.x ), vUv2.y ) : vec2( vUv2.x, fract( vUv2.y ) ); int id = int( floor( k == 1 ? vUv2.x : vUv2.y ) ); vec2 c = ( q - .5 ) * ( k == 1 ? vec2( 1., 1.24 ) : vec2( 1. ) ); float r = length( c ), e = max( fwidth( vUv2.x ), .002 ), on = 0., m = smoothstep( .36 + e, .36 - e, r ); vec3 R = vec3( 1., .09, .05 ), Y = vec3( 1., .62, .06 ), G = vec3( .1, .95, .5 ), L;
	if ( k == 1 ) { L = id == 0 ? R : id == 1 ? Y : G; on = id == 0 ? float( s == 0 || s == 4 ) : id == 1 ? float( s == 1 ) : id == 2 ? float( s > 2 ) : float( s == 2 || s == 3 ); if ( id == 2 ) { float ar = max( step( abs( c.y ), .045 ) * step( abs( c.x + .0 ), .22 ), step( abs( abs( c.y ) - ( c.x + .22 ) ), .05 ) * step( c.x, - .06 ) * step( - .23, c.x ) ); m *= mix( ar, .5, smoothstep( .02, .1, e ) ); } }
	else { L = id == 1 ? R : G; on = id == 1 ? float( s == 0 ) : s == 2 ? 1. : s == 1 ? step( .5, fract( uTime * 1.2 ) ) : 0.; vec2 p = c * 1.15; float b = min( length( p - vec2( 0., .23 ) ) - .065, max( abs( p.x ) - .075, abs( p.y - .06 ) - .1 ) ); b = id == 1 ? min( b, max( abs( abs( p.x ) - .04 ) - .03, abs( p.y + .15 ) - .13 ) ) : min( b, max( abs( abs( p.x ) - ( .0 - p.y ) * .55 ) - .035, abs( p.y + .15 ) - .13 ) ); m = mix( smoothstep( e, - e, b ), .35 * step( r, .36 ), smoothstep( .02, .12, e ) ); }
	vec3 off = L * .05 + .012; diffuseColor.rgb = mix( diffuseColor.rgb, off, smoothstep( .38, .36, r ) ); float dot2 = mix( .75 + .25 * step( length( fract( c * 22. ) - .5 ), .42 ), .9, smoothstep( .004, .015, e ) ); em = L * on * m * dot2 * ( 1.5 + uLamp ); }`, fEmit: 'totalEmissiveRadiance += em;' });
sigMat.shadowSide = THREE.DoubleSide;

// ───────── 화성어차: 임금 자동차 모양 견인차 + 가마 모양 객차 ─────────
const LAQ = '#6a2129', LAQD = '#3b1a1f', GOLD = '#caa04c', INK = '#25262a', RIM = '#8c6a34';
function fender(g, z, r, x, w, o) { // 바퀴를 덮는 둥근 흙받이
  const n = 7, a0 = -.25, a1 = PI + .1, P = i => { const a = a0 + (a1 - a0) * i / n; return [sin(a) * r, cos(a) * r]; };
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, q = t => [r * .98 + sin(t) * r * .86, z + cos(t) * r * 1.18]; const A = q(a), B = q(b); g.face([[x - w / 2, A[0], A[1]], [x + w / 2, A[0], A[1]], [x + w / 2, B[0], B[1]], [x - w / 2, B[0], B[1]]], o); g.face([[x - w / 2, A[0] - .03, A[1]], [x + w / 2, A[0] - .03, A[1]], [x + w / 2, B[0] - .03, B[1]], [x - w / 2, B[0] - .03, B[1]]].reverse(), { c: '#17181a' }); for (const s of [-1, 1]) { const e = x + s * w / 2, f = [[e, A[0] - .03, A[1]], [e, B[0] - .03, B[1]], [e, B[0], B[1]], [e, A[0], A[1]]]; g.face(s > 0 ? f : f.reverse(), { k: 8, c: GOLD }); } }
}
function engineGeo() {
  const g = new Mold(), L = { k: 20, c: LAQ }, D = { k: 20, c: INK }, Au = { k: 8, c: GOLD }, G = { k: 24, c: '#ffffff' };
  for (const s of [1, -1]) { g.wheel(s * .72, .4, 1.25, .4, .16, 16, { w: 2 }, s); g.wheel(s * .72, .4, -1.35, .4, .16, 16, { w: 1 }, s); fender(g, 1.25, .47, s * .74, .34, D); fender(g, -1.35, .47, s * .74, .34, D); g.at(s * .76, .4, -.05, m => m.box(.34, .05, 1.75, { ...D, top: { c: '#4a4b4e' } })); }
  g.at(0, .36, 0, m => m.box(1.1, .16, 4.0, { c: '#202124' }));
  // 앞 덮개와 격자
  const hood = [[-.42, .5], [-.42, .95], [-.3, 1.13], [0, 1.2], [.3, 1.13], [.42, .95], [.42, .5]];
  for (let i = 0; i < 6; i++) { const a = hood[i], b = hood[i + 1]; g.face([[a[0], a[1], .55], [a[0], a[1], 1.72], [b[0], b[1], 1.72], [b[0], b[1], .55]], { ...L, k: i === 0 || i === 5 ? 27 : 20 }, [[.55, a[1]], [1.72, a[1]], [1.72, b[1]], [.55, b[1]]]); }
  for (const [z, s, o] of [[1.72, 1.07, Au], [1.79, 1.07, null]]) if (o) for (let i = 0; i < 6; i++) { const a = hood[i], b = hood[i + 1], q = p => [p[0] * s, .82 + (p[1] - .82) * s]; const A = q(a), B = q(b); g.face([[A[0], A[1], 1.7], [A[0], A[1], 1.8], [B[0], B[1], 1.8], [B[0], B[1], 1.7]], o); }
  g.face(hood.map(p => [p[0] * 1.07, .82 + (p[1] - .82) * 1.07, 1.8]).reverse(), Au); g.face(hood.map(p => [p[0] * .9, .82 + (p[1] - .82) * .88, 1.806]).reverse(), { k: 28, c: '#1c1d20' }, hood.map(p => [p[0], p[1]]).reverse());
  g.at(0, 1.25, 1.75, m => m.lathe([[.03, 0], [.05, .04], [.02, .09], [.045, .14], [.001, .2]], 8, Au));
  for (const s of [1, -1]) { g.at(s * .56, 1.0, 1.55, m => { m.lathe([[.03, -.06], [.12, 0], [.155, .1], [.16, .2]], 12, Au); m.lathe([[.15, .2], [.09, .235], [.001, .245]], 12, { k: 15, c: '#f4efe0' }); }, 0, PI / 2); g.rod([s * .56, .55, 1.6], [s * .56, .9, 1.6], .025, 5, Au); g.at(s * .8, 1.25, .42, m => m.lathe([[.02, 0], [.07, .04], [.07, .17], [.03, .22]], 6, { k: 9, c: '#ffdf9e' })); }
  g.at(0, .44, 1.98, m => m.box(1.5, .09, .08, Au));
  // 몸체
  for (const s of [1, -1]) { const x = s * .74; const f = (a, b, c, d, o, uv) => g.face(s > 0 ? [a, b, c, d] : [d, c, b, a], o, uv && (s > 0 ? uv : uv.slice().reverse())); f([x, .5, .55], [x, .5, -1.95], [x, 1.14, -1.95], [x, 1.14, .55], { k: 23, c: LAQ }, [[.55, 0], [-1.95, 0], [-1.95, 1], [.55, 1]]); f([x * .99, 1.14, -.55], [x * .99, 1.14, -1.9], [x * .97, 1.98, -1.9], [x * .97, 1.98, -.55], G, [[0, 0], [2, 0], [2, 1], [0, 1]]); for (const z of [.5, -.5, -1.22, -1.92]) g.at(x * .97, 1.14, z, m => m.box(.07, .92, .07, L)); g.at(x, 1.1, -.72, m => m.box(.05, .05, 2.5, Au)); }
  g.face([[-.74, .5, -1.95], [.74, .5, -1.95], [.74, 1.14, -1.95], [-.74, 1.14, -1.95]].reverse(), { k: 23, c: LAQ }, [[-.7, 0], [.7, 0], [.7, 1], [-.7, 1]].reverse()); g.face([[-.72, 1.14, -1.93], [.72, 1.14, -1.93], [.7, 1.98, -1.93], [-.7, 1.98, -1.93]].reverse(), G, [[0, 0], [2, 0], [2, 1], [0, 1]].reverse());
  g.face([[-.72, .55, .55], [.72, .55, .55], [.72, 1.14, .55], [-.72, 1.14, .55]], L); g.face([[-.7, 1.14, .52], [.7, 1.14, .52], [.68, 1.96, .4], [-.68, 1.96, .4]], G, [[0, 0], [2, 0], [2, 1], [0, 1]]); g.face([[-.7, 1.14, .5], [.7, 1.14, .5], [.68, 1.96, .38], [-.68, 1.96, .38]].reverse(), G, [[0, 0], [2, 0], [2, 1], [0, 1]].reverse());
  g.at(0, .55, -.2, m => m.box(1.4, .42, .5, { c: '#7c4a34' })); g.at(0, .97, -.46, m => m.box(1.4, .5, .1, { c: '#7c4a34' })); g.face([[-.72, 1.14, -.56], [.72, 1.14, -.56], [.7, 1.98, -.56], [-.7, 1.98, -.56]], G, [[0, 0], [2, 0], [2, 1], [0, 1]]);
  g.rod([-.35, 1.0, .5], [-.35, 1.17, .22], .02, 5, { c: '#1d1e20' }); g.at(-.35, 1.17, .22, m => m.lathe([[.15, 0], [.17, .015], [.15, .03]], 10, { c: '#1d1e20' }), 0, .95);
  // 지붕
  g.at(0, 1.97, -.72, m => { m.box(1.66, .09, 2.72, { ...Au, skip: 'u' }); m.at(0, .09, 0, q => q.box(1.6, .1, 2.64, { k: 20, c: INK }, [.86, .92])); m.at(0, .19, 0, q => q.box(1.36, .05, 2.4, { k: 20, c: INK }, [.7, .84])); }); for (const s of [1, -1]) for (const z of [.55, -2.0]) g.at(s * .74, 2.06, z, m => m.lathe([[.03, 0], [.05, .05], [.015, .1], [.001, .17]], 6, Au));
  g.at(0, .42, -2.05, m => m.box(1.4, .08, .08, Au)); for (const s of [1, -1]) g.at(s * .58, .62, -1.99, m => m.box(.12, .12, .05, { k: 14, c: '#7a1a18' }));
  return g.build(7);
}
function wagonGeo() { // 객차: 옆이 트이고 가마 지붕을 얹음
  const g = new Mold(), L = { k: 20, c: LAQ }, Au = { k: 8, c: GOLD }, W = 1.62, Z = 2.1, top = 2.24;
  for (const s of [1, -1]) for (const z of [1.25, -1.35]) { g.wheel(s * .66, .29, z, .29, .15, 12, { w: 1 }, s); }
  g.at(0, .34, 0, m => m.box(1.5, .1, 4.3, { c: '#232427' })); g.rod([0, .38, 2.05], [0, .38, 2.75], .035, 5, { c: '#3a3b3e' }); g.at(0, .44, 0, m => m.box(W, .04, Z * 2, { c: '#7d6248' }));
  for (const s of [1, -1]) { // 옆판(타고 내리는 곳은 낮게)
    const x = s * W / 2, f = (z0, z1, y0, y1, k = 23) => { const a = [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], u = [[z0, 0], [z1, 0], [z1, 1], [z0, 1]], i = a.map(p => [p[0] - s * .05, p[1], p[2]]); g.face(s > 0 ? a : a.slice().reverse(), { k, c: LAQ }, s > 0 ? u : u.slice().reverse()); g.face(s > 0 ? i.reverse() : i, { c: '#54282b' }); g.at(x - s * .025, y1, (z0 + z1) / 2, m => m.box(.08, .045, z0 - z1, Au)); };
    f(Z, -Z, .24, .56); for (const [a, b] of [[Z, 1.5], [.95, .42], [-.12, -.68], [-1.2, -Z]]) f(a, b, .56, .98);
    for (const z of [Z - .05, .72, -.72, -Z + .05]) { g.rod([x - s * .06, .56, z], [x - s * .06, top, z], .042, 7, { k: 20, c: '#8f3a2f' }); g.at(x - s * .06, top - .14, z, m => m.lathe([[.045, 0], [.075, .05], [.075, .1]], 6, { k: 20, c: '#3f7a68' })); }
    g.rod([x - s * .06, 1.28, Z - .05], [x - s * .06, 1.28, 1.6], .015, 4, Au);
  }
  for (const s of [1, -1]) { const z = s * Z, a = [[-W / 2, .24, z], [W / 2, .24, z], [W / 2, 1.08, z], [-W / 2, 1.08, z]], u = [[-.8, 0], [.8, 0], [.8, 1], [-.8, 1]]; g.face(s > 0 ? a : a.slice().reverse(), { k: 23, c: LAQ }, s > 0 ? u : u.slice().reverse()); g.face((s > 0 ? a.slice().reverse() : a).map(p => [p[0], p[1], p[2] - s * .05]), { c: '#54282b' }); g.at(0, 1.08, z - s * .02, m => m.box(W + .04, .05, .08, Au)); }
  for (const z of [1.45, .5, -.45, -1.4]) { g.at(0, .48, z, m => m.box(1.36, .4, .42, { c: '#a77b52' })); g.at(0, .88, z - .24, m => m.box(1.36, .42, .06, { c: '#a77b52' }), 0, -.12); } // 긴 의자
  // 지붕: 처마 끝이 살짝 들린 가마 지붕
  const X1 = 1.06, Z1 = Z + .17, rl = 1.36, rise = .62, ns = 8, nt = 4, y = (s, t) => top + .1 + rise * Math.pow(1 - t, 1.55) + .17 * Math.pow(abs(s), 3.4) * t * t, R = { k: 25, c: '#33373d' };
  const P = (side, s, t) => side < 2 ? [(side ? -1 : 1) * X1 * t, y(s, t), (side ? 1 : -1) * s * (rl + (Z1 - rl) * t)] : [(side === 2 ? 1 : -1) * s * X1 * t, y(s, t), (side === 2 ? 1 : -1) * (rl + (Z1 - rl) * t)];
  for (let q = 0; q < 4; q++) for (let i = 0; i < ns; i++) { const a = i / ns * 2 - 1, b = (i + 1) / ns * 2 - 1, U1 = (s, t) => [s * (q < 2 ? Z1 : X1), t]; for (let j = 0; j < nt; j++) { const t0 = j / nt, t1 = (j + 1) / nt; g.face([P(q, a, t1), P(q, b, t1), P(q, b, t0), P(q, a, t0)], R, [U1(a, t1), U1(b, t1), U1(b, t0), U1(a, t0)]); }
    const A = P(q, a, 1), B = P(q, b, 1), d = p => [p[0], p[1] - .07, p[2]], e = p => [p[0] * .8, top - .02, p[2] * .88], v = p => [p[0] * .985, p[1] - .24, p[2] * .99]; g.face([d(A), d(B), B, A], Au); g.face([e(B), d(B), d(A), e(A)].reverse(), { k: 20, c: '#8f3a2f' }); g.face([v(A), v(B), d(B).map((c, n) => n === 1 ? c : c * .985), d(A).map((c, n) => n === 1 ? c : c * .985)], { k: 26, c: '#b3493c' }, [[(a + 1) * (q < 2 ? 9 : 4), 0], [(b + 1) * (q < 2 ? 9 : 4), 0], [(b + 1) * (q < 2 ? 9 : 4), 1], [(a + 1) * (q < 2 ? 9 : 4), 1]]); }
  for (const s of [1, -1]) for (const q of [1, -1]) { let p = [0, y(0, 0), q * rl]; for (let i = 1; i <= 4; i++) { const t = i / 4, n = [s * X1 * t, y(1, t) + .02, q * (rl + (Z1 - rl) * t)]; g.rod(p, n, .035, 5, Au); p = n; } g.rod([p[0], p[1] - .06, p[2]], [p[0], p[1] - .3, p[2]], .012, 4, Au); g.at(p[0], p[1] - .46, p[2], m => m.lathe([[.045, 0], [.04, .1], [.015, .17]], 6, { c: '#b3493c' })); }
  g.rod([0, top + .1 + rise, -rl], [0, top + .1 + rise, rl], .045, 6, Au); g.at(0, top + .1 + rise, 0, m => m.lathe([[.13, 0], [.15, .05], [.05, .1], [.1, .2], [.03, .29], [.001, .42]], 10, Au)); for (const s of [1, -1]) g.at(0, top + .08 + rise, s * rl, m => m.lathe([[.06, 0], [.08, .06], [.02, .12], [.001, .22]], 7, Au));
  g.face([[-.85, top + .02, -Z], [.85, top + .02, -Z], [.85, top + .02, Z], [-.85, top + .02, Z]], { c: '#c9a06a', g: 60 }); for (const z of [1, -1]) g.at(0, top - .12, z, m => m.box(.16, .1, .16, { k: 9, c: '#ffe0a8' }));
  return g.build(7);
}

// ───────── 열기구: 크림색 바탕에 남색 연꽃잎과 주황 띠(우리 무늬) ─────────
const BAL = { x: 868, z: -545, R: 11 };
const balMat = patch(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { key: 'bal', defines: { USE_UV: '', NO_SNOW: 1 }, vHead: 'varying vec2 vUv2;', vTail: 'vUv2 = uv;', fHead: 'varying vec2 vUv2;', fColor: `
	vec2 q = vUv2; vec3 cream = lin( vec3( .955, .915, .83 ) ), navy = lin( vec3( .2, .28, .42 ) ), org = lin( vec3( .86, .55, .3 ) ), c = cream; float a = q.x * 16., f = abs( fract( a ) - .5 ) * 2., g = abs( fract( a + .5 ) - .5 ) * 2., v = 1. - acos( clamp( q.y * 2. - 1., -1., 1. ) ) / 3.14159, y = q.y, e = fwidth( q.y ) + .001, ex = fwidth( a );
	#define UP( h ) smoothstep( h + e, h - e, y )
	c *= .97 + .045 * step( .5, fract( q.x * 16. ) );
	c = mix( c, lin( vec3( .71, .77, .82 ) ), UP( .4 - .16 * g * g ) ); c = mix( c, cream, UP( .385 - .16 * g * g ) * .0 );
	c = mix( c, navy, UP( .355 - .2 * pow( f, 2.1 ) ) ); c = mix( c, org, UP( .3 - .2 * pow( f / .84, 2.1 ) ) * step( f, .84 ) ); c = mix( c, cream, UP( .265 - .2 * pow( f / .66, 2.1 ) ) * step( f, .66 ) );
	float b = smoothstep( .565 - e, .565 + e, y ) * smoothstep( .665 + e, .665 - e, y ); c = mix( c, navy, b ); float t = fract( q.x * 48. ), m = ( y - .565 ) / .1; float wl = step( m, .42 + .2 * step( abs( t - .5 ), .3 ) ) * step( .14, m ); c = mix( c, cream, b * wl * ( 1. - smoothstep( .1, .5, fwidth( q.x * 48. ) ) * .5 ) );
	c = mix( c, org, smoothstep( .545 - e, .545 + e, y ) * smoothstep( .562 + e, .562 - e, y ) + smoothstep( .668 - e, .668 + e, y ) * smoothstep( .685 + e, .685 - e, y ) );
	c = mix( c, navy, smoothstep( .9 + .035 * f * f - e, .9 + .035 * f * f + e, y ) ); c = mix( c, org, smoothstep( .965 - e, .965 + e, y ) );
	float s = abs( fract( q.x * 32. ) - .5 ); c *= 1. - .16 * smoothstep( .5 - .03 - fwidth( q.x * 32. ) * .5, .5, s ); diffuseColor.rgb = c;`, fEmit: '{ float ct = pow( max( 0., dot( normal, normalize( vViewPosition ) ) ), .8 ), br = .82 + .18 * sin( uTime * .5 ), lo = smoothstep( .8, .02, vUv2.y ); totalEmissiveRadiance += ( diffuseColor.rgb * vec3( 1., .82, .56 ) * ( .42 + .5 * ct ) * ( .45 + .85 * lo ) + vec3( 1., .5, .16 ) * .16 * ct * lo ) * uLamp * br; }' });
function trolleyFar(w) { const g = new Mold(), B = { k: 20, c: '#7d2f2b' }, D = { k: 20, c: '#3a4048' }; if (w) { g.at(0, .3, 0, m => m.box(1.5, .75, 3.9, B)); g.at(0, 2.05, 0, m => m.box(2.2, .75, 4.3, D, [.12, .7])); } else { g.at(0, .3, .9, m => m.box(1.1, .95, 2.2, D)); g.at(0, .3, -.9, m => m.box(1.5, 1.9, 1.7, B, [.95, .95])); } return g.build(7); }
function gondola() {
  const g = new Geo(), A = { c: '#e6dfce', m: M.paint, flood: .4 }, N = { c: '#33466a', m: M.paint, flood: .4 }, O = { c: '#cf8344', m: M.paint, flood: .4 }, K = { c: '#5b6066', m: M.plain, flood: .3 }, n = 28, r0 = 1.25, r1 = 2.95, p = (r, i, y) => [sin(i / n * TAU) * r, y, cos(i / n * TAU) * r];
  for (let i = 0; i < n; i++) { const j = i + 1; g.quad(p(r0, i, .22), p(r1, i, .22), p(r1, j, .22), p(r0, j, .22), { c: '#a5835e', m: M.wood, flood: .4 }); g.quad(p(r0, j, 0), p(r1, j, 0), p(r1, i, 0), p(r0, i, 0), K); g.quad(p(r1, i, 0), p(r1, j, 0), p(r1, j, .3), p(r1, i, .3), O); g.quad(p(r1, i, .3), p(r1, j, .3), p(r1, j, .85), p(r1, i, .85), i & 1 ? A : N); g.quad(p(r1 - .04, j, .22), p(r1 - .04, i, .22), p(r1 - .04, i, .85), p(r1 - .04, j, .85), A); g.quad(p(r0, j, 0), p(r0, i, 0), p(r0, i, 1.1), p(r0, j, 1.1), A); g.quad(p(r0 + .03, i, .2), p(r0 + .03, j, .2), p(r0 + .03, j, 1.1), p(r0 + .03, i, 1.1), A);
    for (const y of [1.12, 1.36]) g.bar(p(r1 - .02, i, y), p(r1 - .02, j, y), .05, .045, { ...K, open: true }); g.bar(p(r1 - .02, i, 2.5), p(r1 - .02, j, 2.5), .09, .09, { ...A, open: true }); if (!(i & 1)) g.push(...p(r1 - .02, i, .85)).cyl(.022, .022, .55, 4, K).pop(); if (i % 4 === 0) g.push(...p(r1 - .02, i, .85)).cyl(.045, .045, 1.7, 5, A).pop(); }
  return g;
}
function balloonPad(g, y0, y1) {
  const S = { c: PAL.stoneLight, m: M.plain }, K = { c: '#6a5140', m: M.plain }, r = 8.6; g.push(0, y0 - .5, 0).cyl(r + .3, r + .2, y1 - y0 + .5, 48, { ...S, topO: { c: '#d9cfbd', m: M.pave } }).pop(); g.push(0, y1, 0).cyl(4.2, 4.1, .06, 40, { c: '#b9ad98', m: M.plain }).pop(); g.push(0, y1 + .06, 0).cyl(.9, .7, .5, 14, { c: '#5f666b', m: M.paint }).pop();
  for (let i = 0; i < 37; i++) { if (i < 2) continue; const last = i === 36; const a = i / 36 * TAU, b = (i + 1) / 36 * TAU, p = (t, y) => [sin(t) * r, y1 + y, cos(t) * r]; g.push(sin(a) * r, y1, cos(a) * r).cyl(.045, .045, 1.05, 5, K).pop(); for (const y of [.5, .95]) if (!last) g.bar(p(a, y), p(b, y), .05, .05, { ...K, open: true }); }
  return g;
}

// ───────── 새 ─────────
const birdMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'bird', defines: { NO_SNOW: 1 }, vHead: 'attribute vec4 aK, iA0;', vMove: `
	if ( aK.x > .5 ) { float s = sign( transformed.x ), x = abs( transformed.x ) - .03, w = aK.y > .5 ? 1. : 0., a = iA0.x, f = iA0.y; // 날개: 어깨에서 꺾고 팔꿈치에서 한 번 더
		float x1 = min( x, .16 * iA0.w ), x2 = max( 0., x - .16 * iA0.w ), b = a + ( a - .12 ) * .55; vec3 q = vec3( .03 + cos( a ) * x1 + cos( b ) * x2, sin( a ) * x1 + sin( b ) * x2, transformed.z ); q = mix( q, vec3( .03 + .03 * step( .02, x ) , .01 - x * .05, transformed.z * .8 - x * .62 ), f ); transformed = vec3( s * q.x, transformed.y + q.y, q.z ); }
	else if ( aK.y > .5 ) { vec3 q = transformed - vec3( 0., aPv.y, aPv.z ); float c = cos( iA0.z ), n = sin( iA0.z ); transformed = vec3( q.x, q.y * c + q.z * n + aPv.y, q.z * c - q.y * n + aPv.z ); }`.replace(/aPv/g, 'aPv'), fBase: 'diffuseColor.rgb *= lin( vColor.rgb );' });
birdMat.onBeforeCompile = (f => s => { f(s); s.vertexShader = s.vertexShader.replace('attribute vec4 aK, iA0;', 'attribute vec4 aK, iA0; attribute vec3 aPv;'); })(birdMat.onBeforeCompile);
function birdGeo(kind) { // 0 비둘기 1 까치 2 오리 3 왜가리
  const g = new Mold(), C = [['#8d959e', '#5f6872', '#4d6a6a', '#b0483f', '#a5adb5'], ['#22252b', '#22252b', '#22252b', '#22252b', '#eceae4'], ['#8a7358', '#6f5b45', '#3f6b55', '#d9a040', '#cabfa9'], ['#9aa4ad', '#6d7883', '#e4e5e3', '#c9a24a', '#c3c9cd']][kind];
  const el = (y, z, r, ry, l, n, c, o = {}) => { const R = []; for (let i = 0; i <= n; i++) { const a = PI * i / n; R.push([max(.002, sin(a) * r), -cos(a) * l]); } g.at(0, y, z, m => m.lathe(R, 6, { c, ...o }, 1, ry / r), 0, PI / 2); };
  const wing = (span, ch, z, tip, c2) => { for (const s of [1, -1]) { const p = [[.03, .02, z + ch * .5], [.03 + span * .5, .02, z + ch * .56], [.03 + span, .02, z + ch * .1], [.03 + span * .92, .02, z - ch * .35], [.03 + span * .5, .02, z - ch * .5], [.03, .02, z - ch * .5]].map(q => [q[0] * s, q[1], q[2]]); const F = [[p[0], p[1], p[4], p[5]], [p[1], p[2], p[3], p[4]]]; F.forEach((f, i) => g.face(s > 0 ? f : f.slice().reverse(), { k: 1, c: i ? tip : c2 })); } };
  const pv = [0, .03, .1], H1 = { ty: 1, pv };
  if (kind === 0) { el(0, 0, .055, .06, .15, 5, C[0]); el(.05, .15, .035, .036, .045, 4, C[2], H1); g.face([[0, .05, .235], [.01, .04, .19], [-.01, .04, .19]], { ...H1, c: '#6b5f55' }); wing(.3, .15, .02, C[1], C[4]); g.face([[-.035, 0, -.12], [.035, 0, -.12], [.055, 0, -.25], [-.055, 0, -.25]], { c: C[1] }); for (const s of [1, -1]) g.rod([s * .02, -.05, .01], [s * .022, -.1, .015], .005, 3, { c: C[3] }); }
  else if (kind === 1) { el(0, 0, .058, .062, .15, 5, C[0]); g.face([[-.045, -.045, .06], [.045, -.045, .06], [.045, -.055, -.08], [-.045, -.055, -.08]].reverse(), { c: C[4] }); el(.055, .16, .036, .038, .045, 4, C[0], H1); g.face([[0, .05, .26], [.01, .045, .195], [-.01, .045, .195]], { ...H1, c: '#1a1b1d' }); wing(.27, .16, .01, C[4], '#26304a'); g.face([[-.025, .01, -.12], [.025, .01, -.12], [.04, .02, -.44], [-.04, .02, -.44]], { c: '#1f3338' }); for (const s of [1, -1]) g.rod([s * .02, -.05, .01], [s * .022, -.11, .015], .005, 3, { c: '#1a1b1d' }); }
  else if (kind === 2) { el(.05, 0, .095, .085, .23, 6, C[0]); el(.2, .2, .048, .05, .062, 5, C[2], H1); g.rod([0, .08, .16], [0, .19, .19], .035, 5, { ...H1, c: C[4] }); g.at(0, .185, .25, m => m.box(.035, .018, .08, { c: C[3], ...H1 })); g.face([[-.05, .09, -.18], [.05, .09, -.18], [.02, .14, -.29], [-.02, .14, -.29]], { c: C[1] }); for (const s of [1, -1]) g.face([[s * .07, .1, .1], [s * .1, .07, -.02], [s * .05, .13, -.2], [s * .03, .14, .02]], { c: C[1] }); }
  else { el(.62, 0, .1, .11, .27, 6, C[0]); g.face([[-.06, .62, -.2], [.06, .62, -.2], [.03, .52, -.38], [-.03, .52, -.38]], { c: C[1] }); const nk = [[.66, .2], [.78, .29], [.92, .24], [1.06, .27]]; for (let i = 0; i < 3; i++) g.rod([0, nk[i][0], nk[i][1]], [0, nk[i + 1][0], nk[i + 1][1]], .036 - i * .006, 5, { c: C[2], ty: 1, pv: [0, .7, .2] }); el(1.08, .3, .034, .036, .07, 4, C[2], { ty: 1, pv: [0, .7, .2] }); g.rod([0, 1.08, .35], [0, 1.06, .5], .014, 4, { c: C[3], ty: 1, pv: [0, .7, .2] }, .003); g.face([[-.01, 1.11, .28], [.01, 1.11, .28], [0, 1.1, .14]], { c: '#2a2d31', ty: 1, pv: [0, .7, .2] }); for (const s of [1, -1]) { g.rod([s * .035, .56, -.02], [s * .035, .28, -.05], .012, 4, { c: '#6b6a55' }); g.rod([s * .035, .28, -.05], [s * .035, -.12, 0], .01, 4, { c: '#6b6a55' }); g.face([[s * .1, .68, .12], [s * .115, .62, -.05], [s * .04, .6, -.3], [s * .05, .72, -.02]], { c: C[1] }); } }
  return g.build(0, 50);
}

// ───────── 길가 소품: 버스 정류장 · 긴 의자 · 과녁 ─────────
const STOP = [[659.3, -536.9, -2.09], [-149.4, -495.4, 1.8], [-679.4, -422.5, -2.45], [-652.9, -470.5, 0.64], [424.9, 769.4, 0.06], [503.7, 781.3, -2.82], [835.7, 664.7, -2.81], [924.8, 587.6, 0.66], [131.2, 801.7, -3.08], [157.3, 774.5, 0.05], [-50.8, -123.9, 1.78], [920.4, -479, -1.13], [918.8, -408.7, 2.01], [622.6, 593.2, -1.64], [613.3, 553.2, 1.5], [551.7, 359.2, -2.44], [647.1, 231.2, -1.64], [637.2, 218.5, 1.5], [779.5, 26.6, 0.87], [888.2, -141.1, 1.15], [906.7, -153.8, -1.99], [794.5, 188.9, 0.45], [792.8, 209.8, -2.69], [867.4, 154.7, 0.46], [912.9, 131.8, 0.46], [46.0, 549.6, -1.96], [-26.1, 565.5, 2.55], [-9.8, 395.5, 1.59], [33.1, 46.1, 0.05], [187.1, 41.3, 0.04], [181.1, 58.0, -3.1], [375.3, -35.7, -2.11], [444.4, -191.0, 1.08], [508.8, -269.1, -2.1], [672.9, -638.7, 1.22], [-38.7, -171.9, -1.36], [-58.6, -175.6, 1.78], [-900.0, 432.4, 1.49], [-890.8, 445.9, -1.65], [-914.7, 621.2, 1.5], [-906.5, 648.5, -1.65], [-856.5, -261.1, 1.21], [-843.2, -221.5, -1.9], [-971, 20.4, 1.08], [-944.1, 19.8, -2.09], [-355.1, -693.4, 0.64], [-336.1, -673.2, -2.52], [-113.7, -863.9, 0.69], [-82.2, -861.8, -2.46]]; // 지도에 있는 정류장 자리(보도 위로 옮김, 앞 = 찻길)
function stopGeo(lod) {
  const g = new Geo(), K = { c: '#4e565c', m: M.paint }, G1 = { c: '#8fa6ad', m: M.glass }, W = { c: '#a8794f', m: M.wood };
  g.push(0, 2.42, -.1).box(4.2, .12, 1.5, { ...K, bottom: true, topO: { c: '#6d767c', m: M.paint } }).pop(); if (lod) { g.push(0, 0, -.75).box(4, 2.4, .06, G1).pop(); return g.build(); }
  for (const x of [-1.95, 1.95]) for (const z of [-.75, .5]) g.push(x, 0, z).box(.09, 2.42, .09, K).pop();
  g.push(0, .35, -.76).box(3.8, 1.9, .03, G1).pop(); g.push(-1.95, .35, -.15).box(.03, 1.9, 1.0, G1).pop(); g.push(1.95, .25, -.12).box(.12, 2.0, 1.05, { c: '#f3efe4', m: M.plain, glow: .55 }).pop();
  g.push(-.2, .42, -.45).box(2.6, .06, .42, W).pop(); for (const x of [-1.3, .9]) g.push(x, 0, -.45).box(.08, .42, .36, K).pop(); g.push(0, 2.36, -.1).box(3.4, .05, .1, { c: '#fff1d6', m: M.plain, glow: .9, bottom: true }).pop();
  g.push(2.6, 0, .55).cyl(.045, .045, 2.9, 6, K).pop(); g.push(2.6, 2.3, .55).box(.5, .5, .06, { c: '#3f78b5', m: M.paint, bottom: true }).pop(); g.push(2.6, 2.44, .585).box(.32, .14, .01, { c: '#f3efe4', m: M.plain }).pop();
  return g.build();
}
function targetGeo() { // 국궁 과녁: 흰 바탕에 검은 띠와 붉은 동그라미
  const g = new Geo(), W = { c: '#efe9da', m: M.plain }, K = { c: '#2a2c30', m: M.plain }, R = { c: '#b8433a', m: M.plain }, t = .24, q = (x, y, w, h, o, d) => { const P = (a, b) => [a, b * cos(t), -b * sin(t) + d]; g.quad(P(x - w / 2, y), P(x + w / 2, y), P(x + w / 2, y + h), P(x - w / 2, y + h), o); };
  q(0, .12, 2, 2.66, W, .06); q(0, 2.42, 1.5, .16, K, .068); q(0, .72, 1.34, 1.34, K, .068); q(0, .8, 1.18, 1.18, W, .072); const c = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = cos(a) * .42, y = 1.39 + sin(a) * .42; c.push([x, y * cos(t), -y * sin(t) + .08]); } g.face(c, R);
  const b = [[-1, .12], [1, .12], [1, 2.78], [-1, 2.78]].map(p => [p[0], p[1] * cos(t), -p[1] * sin(t)]); g.face(b.slice().reverse(), { c: '#9c7a55', m: M.wood }); for (const x of [-.8, .8]) g.bar([x, 0, -1.25], [x, 2.0, -.55], .08, .08, { c: '#7d5b43', m: M.wood });
  return g.build();
}

// ───────── 만들기 ─────────
export async function buildLife(ctx = {}, sim = null, fort = null) { const flagJob = FLT.value ? 0 : flagCloth().then(t => { FLT.value = t; }).catch(e => console.warn('깃발', e));
  const group = new THREE.Group(); group.name = 'life';
  const demo = !sim, Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const ox = +(Q.get('x') || 0), oz = +(Q.get('z') || 0);
  const G = Q.get('flat') ? () => 0 : H, h1 = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const TG = (x, z) => { const i = Math.floor((x + 1000) / 5), j = Math.floor((z + 1000) / 5), X = i * 5 - 1000, Z = j * 5 - 1000, u = (x - X) / 5, v = (z - Z) / 5, a = G(X, Z), b = G(X + 5, Z), c = G(X, Z + 5), d = G(X + 5, Z + 5); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }; // 땅 그림의 삼각형 위 높이
  if (demo) sim = demoSim(ox, oz, G); else sim = sim.view || sim;
  // 시대: era 1 = 1796년. 바뀌는 동안(물결)은 자리마다 두 시대가 섞임. oldK 0 지금 ~ 1 1796년, seeN · seeO = 그 시대를 그릴지
  const now = sim, EV = U.era?.value; let era = 0, seeN = true, seeO = false, OLD = null, SM = null;
  const oldK = (x, z) => { if (!seeO) return 0; if (!seeN) return 1; const i = 1 - step3(EV.z - 170, EV.z, hyp(x - EV.x, z - EV.y)); return EV.w * i + (1 - EV.w) * (1 - i); }, sink = (M, k, h) => { if (h < 1) for (let i = 4; i < 7; i++) M[k + i] *= h; };

  const GT = TG;
  // 앞바퀴 자리(f) · 뒷바퀴 자리(b) · 반폭(w)이 닿는 땅에 맞춰 앉힘. y0에서 크게 벗어나면 쓰지 않음
  // 1796년 다리 윗면(old.js와 같은 식). 다리가 아니면 땅
  let BR = null; const OG2 = (x, z) => { if (!BR) BR = (globalThis.app?.oldData?.bridge || []).filter(b => b[5] !== 2).map(([x, z, ry, L, w, k]) => { const S = sin(ry), C = cos(ry); return { x, z, S, C, L, w, a: G(x - S * L / 2, z - C * L / 2), b: G(x + S * L / 2, z + C * L / 2), r: k === 1 ? .28 : .5 }; });
    for (const b of BR) { const dx = x - b.x, dz = z - b.z; if (abs(dx) > 16 || abs(dz) > 16) continue; const l = dx * b.S + dz * b.C, t = l / b.L + .5; if (t <= 0 || t >= 1 || abs(dx * b.C - dz * b.S) > b.w / 2) continue; return max(TG(x, z), b.a + (b.b - b.a) * t + b.r * sin(t * PI) + .1 * min(1, min(t, 1 - t) * b.L)); } return TG(x, z); };
  const seat = (M, k, x, z, ry, f, b, w, y0, TG = GT) => { const S = sin(ry), C = cos(ry), a = TG(x + S * f + C * w, z + C * f - S * w), c = TG(x + S * f - C * w, z + C * f + S * w), d = TG(x + S * b + C * w, z + C * b - S * w), e = TG(x + S * b - C * w, z + C * b + S * w), g = (a + c - d - e) / (2 * (f - b)), y = (d + e) / 2 - g * b, r = (a + d - c - e) / (4 * w);
    if (y0 !== undefined && abs(y - y0) > 1.3) return 0; const fl = 1 / hyp(1, g), fx = S * fl, fy = g * fl, fz = C * fl; let X = C, Y = r, Z = -S; const q = X * fx + Y * fy + Z * fz; X -= q * fx; Y -= q * fy; Z -= q * fz; const l = 1 / hyp(X, Y, Z); X *= l; Y *= l; Z *= l;
    M[k] = X; M[k + 1] = Y; M[k + 2] = Z; M[k + 3] = 0; M[k + 4] = fy * Z - fz * Y; M[k + 5] = fz * X - fx * Z; M[k + 6] = fx * Y - fy * X; M[k + 7] = 0; M[k + 8] = fx; M[k + 9] = fy; M[k + 10] = fz; M[k + 11] = 0; M[k + 12] = x; M[k + 13] = y; M[k + 14] = z; M[k + 15] = 1; return 1; };
  // 차: 모양 번호 0 승용 1 SUV 2 소형 3 승합 4 버스 5 트럭 6 오토바이 7 택시
  const mk = (f, cap, ty) => { const m = f(1); return new Swarm(group, [{ geo: f(0), px: P1, cast: true }, { geo: m, px: P2, cast: true }, { geo: thin(m), px: P3 }, { geo: carFar(ty), px: P4 }, { geo: carFar(ty, 1), px: 0 }].map(l => ({ ...l, mat: vehMat })), cap, 2); };
  const nC = sim.cars.n, VS = [mk(l => carGeo(0, l), 900, 0), mk(l => carGeo(1, l), 900, 1), mk(l => carGeo(2, l), 600, 2), mk(l => carGeo(3, l), 400, 3), mk(busGeo, 60, 4), mk(truckGeo, 300, 5), mk(motoGeo, 80, 6), mk(l => carGeo(0, l, 1), 80, 0)];
  const roll = new Float32Array(nC), spd = new Float32Array(nC), acc = new Float32Array(nC), ROW = [0, 0, 0, 1, 3, 4, 5, 2], RAD = [.33, .37, .29, .34, .49, .31, .29, .33];
  const shape = (type, c) => type === 0 ? (c % 5 === 2 ? 2 : 0) : type === 1 ? (c % 4 === 3 ? 3 : 1) : type === 2 ? 7 : type === 3 ? 4 : type === 4 ? 5 : 6;

  // 그늘과 전조등 빛
  const PL2 = new Swarm(group, [{ geo: poolGeo(), mat: poolMat, recv: false, order: 2 }], 1600, 1); poolMat.uniforms.uFlat.value = Q.get('flat') ? 1 : 0;
  const DIM = [[.86, 2.3], [.88, 2.28], [.76, 1.78], [.9, 2.5], [1.2, 5.4], [.82, 2.5], [.2, .95], [.86, 2.3]], pool = (M, k, hw, hl, on, a) => { const l = PL2.L[0]; if (l.n >= l.cap) return; const n = l.n++, j = n * 4; for (let i = 0; i < 16; i++) l.M[n * 16 + i] = M[k + i]; const A = l.a[0]; A[j] = hw; A[j + 1] = hl; A[j + 2] = on; A[j + 3] = a; }, PM0 = new Float32Array(16), glowAt = (x, y, z, r, a) => { PM0[0] = PM0[5] = PM0[10] = PM0[15] = 1; PM0[12] = x; PM0[13] = y; PM0[14] = z; pool(PM0, 0, r, r, 2, a); }; // glowAt: 바닥에 번지는 둥근 빛
  // 가로등: 성곽 · 행궁 둘레는 한지등
  const WL = (ctx.city?.wall || []).flatMap(w => { const o = []; for (let i = 0; i < w.length; i += 2) o.push([w[i], w[i + 1]]); return o; }), LL = (ctx.city?.lamps || (demo ? [0, 1, 2, 3].map(i => [ox - 34 + i * 20, oz + 8, 0]) : [])).map(([x, z, ry], i) => { const kind = demo && !ctx.city ? i & 1 : hyp(x + 260, z) < 235 || WL.some(w => hyp(w[0] - x, w[1] - z) < 45) ? 1 : 0, y = TG(x, z), M = new Float32Array(16); setM(M, 0, x, y, z, ry); return { x, y, z, kind, M, hx: x + (kind ? 0 : sin(ry) * 1.3), hy: y + (kind ? 3.2 : 6.95), hz: z + (kind ? 0 : cos(ry) * 1.3) }; });
  // 1796년 성문과 행궁 앞 병사: [가운데 x, z, 바라보는 쪽, 앞뒤, 좌우, …]
  const GD = [], OL = [], at2 = (f, u, v) => [f.x + cos(f.ry) * u + sin(f.ry) * v, f.z - sin(f.ry) * u + cos(f.ry) * v], SPR = 1 << 10, SWD = 1 << 11;
  const post = (f, L, lamps) => { for (const [u, v, turn, chief] of L) { const [x, z] = at2(f, u, v); GD.push([x, z, f.ry + turn, chief ? 1 : 6, OG + (chief ? 3 : GD.length % 3), chief ? SWD : SPR]); } for (const [u, v] of lamps) { const [x, z] = at2(f, u, v), y = TG(x, z), M = new Float32Array(16); setM(M, 0, x, y, z, f.ry); OL.push({ x, y, z, M, hx: x, hy: y + 3.2, hz: z }); } };
  for (const f of fort?.spots || []) if (f.type === 'gate2') post(f, [[4.8, 8.2, 0], [-4.8, 8.2, 0], [5.2, -8.2, PI], [-5.2, -8.2, PI], [-7.4, -8.6, PI, 1], [4.2, 30.4, 0], [-4.2, 30.4, 0]], [[6.4, -8], [-6.3, -7.4], [6, 30], [-6, 30]]); else if (f.type === 'gate1') post(f, [[4.2, 7.4, 0], [-4.2, 7.4, 0], [4.2, -7.4, PI], [-4.2, -7.4, PI], [-6, -8.2, PI, 1]], [[5.6, -7.4], [-5.6, -6.8]]);
  const POST = []; const PGATE = ctx.palace?.spots?.find(f => f.name === '신풍루') || globalThis.app?.parts?.palace?.spots?.find(f => f.name === '신풍루') || (demo ? { x: ox - 8, z: oz + 20, ry: 0 } : null); if (PGATE) post(PGATE, [[2.6, 7.2, 0], [-2.6, 7.2, 0], [6.6, 6.8, 0], [-6.6, 6.8, 0], [9.2, 7.6, 0, 1]], [[4.6, 7.4], [-4.6, 7.4]]);
  const LS = [0, 1].map(k => new Swarm(group, [{ geo: lampGeo(k, 0), mat: MAT.solid, cast: true, px: 16 }, { geo: lampGeo(k, 1), mat: MAT.solid, px: 1.6 }], LL.filter(l => l.kind === k).length + 1 + k * OL.length, 0));
  const HL = new Halo(group, LL.length + 1, haloNow), HD = new Halo(group, 2400); for (const l of LL) HL.add(l.hx, l.hy, l.hz, l.kind ? 1.6 : 2, 1, l.kind ? .7 : .8, l.kind ? .38 : .52, l.kind ? .8 : .85); HL.end();
  const lampList = (L, old, lv) => { for (const p of L) { const px = seen(p.x, p.y + 3, p.z, 12); if (px < 1.6) continue; const k = oldK(p.x, p.z), h = old ? k : 1 - k, l = h > .02 && LS[old ? 1 : p.kind].pick(px); if (l) { const n = l.n++ * 16; l.M.set(p.M, n); sink(l.M, n, h); } if (old && lv) { HD.add(p.hx, p.hy, p.hz, 1.7, 1, .74, .42, .8 * k); if (px > 5) glowAt(p.hx, p.y, p.hz, 7, .6 * k); } } };
  function lamps() { for (const s of LS) s.begin(); if (seeN) lampList(LL, 0); if (seeO) lampList(OL, 1, U.lamp.value > .02); for (const s of LS) s.end(); HL.m.visible = seeN && U.lamp.value > .02; }
  // 신호등
  const SG = [0, 1].map(k => new Swarm(group, [{ geo: sigGeo(k, 0), mat: sigMat, cast: true, px: 18 }, { geo: sigGeo(k, 1), mat: sigMat, px: 1.2 }], max(2, sim.lights.length), 1)), SC = [[1, .1, .05], [1, .6, .1], [.1, .9, .5]];
  function signals(t) { for (const s of SG) s.begin(); if (seeN) for (const q of now.lights) { const kO = oldK(q.x, q.z); if (kO > .98) continue; const px = seen(q.x, q.y + 4, q.z, 13); if (px < 1.2) continue; const k = q.kind ? 1 : 0, l = SG[k].pick(px); if (!l) continue; const n = l.n++, a = q.arm || 5, s = q.state | 0; setM(l.M, n * 16, q.x, q.y, q.z, q.ry); sink(l.M, n * 16, 1 - kO); l.a[0][n * 4] = s; l.a[0][n * 4 + 1] = a;
      if (U.lamp.value > .02 && px > 2 && kO < .1) { const S = sin(q.ry), C = cos(q.ry); if (k) { if (s !== 1 || (t * 1.2) % 1 > .5) { const c = SC[s === 0 ? 0 : 2]; HD.add(q.x + S * .3, q.y + (s ? 2.52 : 2.92), q.z + C * .3, .55, c[0], c[1], c[2], .55); } } else { const u = s === 0 || s === 4 ? -.6 : s === 1 ? -.2 : .6, c = SC[s === 0 || s === 4 ? 0 : s === 1 ? 1 : 2], ex = -(a - .6) - .55 + u; HD.add(q.x + C * ex + S * .3, q.y + 5.87, q.z - S * ex + C * .3, .95, c[0], c[1], c[2], .7); } } }
    for (const s of SG) s.end(); }
  // 주차된 차: 땅 기울기에 맞춰 앉힘
  const PK = (ctx.city?.parked || []).map((q, i) => { const [x, z, ry] = q, r = h1(i, 3), type = r < .6 ? 0 : r < .9 ? 1 : 4, c = h1(i, 5) * 16 | 0, k = shape(type, c), M = new Float32Array(16), w = SPEC[k].wheel; seat(M, 0, x, z, ry, w[0], w[1], .78); const y = M[13]; return { x, y, z, k, M, c, s: h1(i, 9) }; });
  function carts(dt) { // 소달구지와 소 모는 사람
    for (const s of OXS) s.begin(); for (const s of CTS) s.begin(); const c = seeO ? OLD.c : { n: 0 };
    for (let i = 0; i < c.n; i++) {
      const v = c.v[i], x = c.x[i], z = c.z[i], ry = c.ry[i], S = sin(ry), C = cos(ry); gait[i] = (gait[i] + v * dt / 1.05 * TAU) % TAU; roll2[i] = (roll2[i] + v * dt / .62) % TAU; ph2[i] = (ph2[i] + v * dt / 1.12 * TAU) % TAU;
      const px = seen(x, c.y[i] + 1, z, 6); const fd = c.fade[i] * oldK(x, z); if (!px || fd <= .01) continue; const k = c.color[i] >> 2 & 3, l = CTS[k].pick(px), q = OXS[i % 3].pick(px); if (!l || !q) continue;
      const n = l.n++, j = n * 4, A = l.a[0], B = l.a[1]; if (!seat(l.M, n * 16, x, z, ry, 1.4, -1.15, .72, c.y[i], OG2)) setM(l.M, n * 16, x, c.y[i], z, ry, c.pitch[i]); A[j] = roll2[i]; A[j + 1] = A[j + 2] = A[j + 3] = 0; B[j] = 0; B[j + 1] = 0; B[j + 2] = fd; B[j + 3] = h1(i, 61);
      const m = q.n++, e = m * 4, a = q.a[0], b = q.a[1], X = x + S * 1.35, Z = z + C * 1.35; if (!seat(q.M, m * 16, X, Z, ry, .55, -.55, .3, c.y[i], OG2)) setM(q.M, m * 16, X, c.y[i], Z, ry); a[e] = gait[i]; a[e + 1] = min(1.05, v * 1.6); a[e + 2] = a[e + 3] = 0; b[e] = 0; b[e + 1] = 0; b[e + 2] = fd; b[e + 3] = h1(i, 62);
      if (px > 7) { pool(q.M, m * 16, .3, .9, 0, fd); setM(TMP, 0, x - S * 1.15, c.y[i], z - C * 1.15, ry); pool(TMP, 0, .72, 1.1, 0, fd); }
      const d = CW[i], u = 1.0, w = 2.05, hx = x + C * u + S * w, hz = z - S * u + C * w; putPed(hx, OG2(hx, hz), hz, ry, 8, v > .05 ? 0 : 1, ph2[i], v > .05 ? min(1.3, .62 + .52 * v) * min(1, v / .35) : 0, d[0], d[1], d[2] & ~(1 << 14), d[3], 0, fd, 4);
    }
    for (const s of OXS) s.end(); for (const s of CTS) s.end();
  }
  function cars(dt) {
    if (!seeN) { for (const s of VS) { s.begin(); s.end(); } return; }
    const c = now.cars, lit = U.lamp.value > .02, EY = CAM ? CAM.matrixWorld.elements : PM0;
    for (const s of VS) s.begin();
    for (let i = 0; i < c.n; i++) {
      const v = c.v[i], k = shape(c.type[i], c.color[i]), r = RAD[k];
      roll[i] = (roll[i] + v * dt / r) % TAU; const a = dt > 0 ? (v - spd[i]) / dt : 0; spd[i] = v; acc[i] += (clamp(a, -4, 3) - acc[i]) * min(1, dt * 5);
      const px = seen(c.x[i], c.y[i] + 1, c.z[i], k === 4 ? 16 : 13); const fd = c.fade[i] * (1 - oldK(c.x[i], c.z[i])); if (!px || fd <= .01) continue;
      const l = VS[k].pick(px), n = l.n++, j = n * 4, w = SPEC[k].wheel; if (px < 2.5 || !seat(l.M, n * 16, c.x[i], c.z[i], c.ry[i], w[0], w[1], k === 6 ? .3 : .78, c.y[i])) setM(l.M, n * 16, c.x[i], c.y[i], c.z[i], c.ry[i], c.pitch[i]);
      const st = c.steer[i], A = l.a[0], B = l.a[1], b = c.blink[i];
      A[j] = roll[i]; A[j + 1] = st; A[j + 2] = acc[i] * .006; A[j + 3] = -st * v * .006;
      B[j] = (c.brake[i] ? 1 : 0) + (b > 0 ? 2 : 0) + (b < 0 ? 4 : 0) + 8; B[j + 1] = ROW[k] * 16 + (c.color[i] & 15); B[j + 2] = fd; B[j + 3] = (i * .6180339) % 1;
      if (px > 5) pool(l.M, n * 16, DIM[k][0], DIM[k][1], c.brake[i] ? 1.3 : 1, fd);
      if (lit && px > .1) { const S = sin(c.ry[i]), C = cos(c.ry[i]), f = DIM[k][1], ex = EY[12] - c.x[i], ez = EY[14] - c.z[i], fc = (S * ex + C * ez) / (hyp(ex, ez) || 1), wF = fd * (.22 + .78 * step3(-.35, .5, fc)), wB = fd * (.22 + .78 * step3(-.35, .5, -fc)), br = c.brake[i];
        if (px <= 4) { HD.add(c.x[i] + S * f, c.y[i] + .8, c.z[i] + C * f, .95, 1, .9, .7, wF); HD.add(c.x[i] - S * f, c.y[i] + .8, c.z[i] - C * f, .8, 1, .09, .05, wB * (br ? 1.15 : .85)); }
        else { const w = DIM[k][0] * .72, h = k === 4 ? .78 : .7, up = sin(c.pitch[i]) * f, gw = 1 + .6 * step3(14, 6, px) * (px < 14 ? 1 : 0); for (const q of k === 6 ? [0] : [1, -1]) { HD.add(c.x[i] + S * f + C * w * q, c.y[i] + h + up, c.z[i] + C * f - S * w * q, .7 * gw, 1, .91, .73, wF * .8); HD.add(c.x[i] - S * f + C * w * q, c.y[i] + h + .1 - up, c.z[i] - C * f - S * w * q, .5 * gw, 1, .07, .04, wB * (br ? 1.2 : .62)); } if (k === 2 || c.type[i] === 2) HD.add(c.x[i], c.y[i] + 1.62, c.z[i], .5, 1, .86, .6, fd * .5); } }
    }
    for (const p of PK) { const px = seen(p.x, p.y + 1, p.z, 13), fd = 1 - oldK(p.x, p.z); if (!px || fd < .01) continue; const l = VS[p.k].pick(px); if (!l) continue; const n = l.n++, j = n * 4; l.M.set(p.M, n * 16); const A = l.a[0], B = l.a[1]; A[j] = p.s * 6; A[j + 1] = 0; A[j + 2] = A[j + 3] = 0; B[j] = 0; B[j + 1] = ROW[p.k] * 16 + p.c; B[j + 2] = fd; B[j + 3] = p.s; if (px > 7) pool(p.M, 0, DIM[p.k][0], DIM[p.k][1], 0, fd); }
    for (const s of VS) s.end();
  }
  // 사람: 가까이 · 중간은 옷 종류별 셋, 아주 멀면 한 덩어리
  const nP = sim.peds.n, PM = (k, cap) => { const m = pedGeo(1, k); return new Swarm(group, [{ geo: pedGeo(0, k), px: P1, cast: true }, { geo: m, px: P2, cast: true }, { geo: thin(m), px: P3 }, { geo: pedGeo(2, k), px: P4 }, { geo: pedGeo(3, k), px: 0 }].map(l => ({ ...l, mat: pedMat, depth: pedDepth })), cap, 2); };
  const PRS = [10, 12, 13, 19].map(b => [b, new Swarm(group, [{ geo: propGeo(b), mat: pedMat, depth: pedDepth, cast: true, px: 14 }], 160, 2)]), PRM = PRS.reduce((m, q) => m | 1 << q[0], 0), LT = new Swarm(group, [{ geo: propGeo(21), mat: pedMat, depth: pedDepth, px: 11 }], 160, 2); let nite = false;
  // 밤에 등을 들고 걷는 곳: 행궁 둘레와 성곽길(16m 칸)
  const HW = new Uint8Array(125 * 125); { const mark = (x, z, r) => { for (let j = Math.floor((z - r + 1000) / 16); j <= (z + r + 1000) / 16; j++) for (let i = Math.floor((x - r + 1000) / 16); i <= (x + r + 1000) / 16; i++) if (i >= 0 && j >= 0 && i < 125 && j < 125) HW[j * 125 + i] = 1; }; mark(-235, 40, 170); for (let i = 1; i < WL.length; i++) { const a = WL[i - 1], b = WL[i], l = hyp(b[0] - a[0], b[1] - a[1]); if (l > 90) { mark(b[0], b[1], 16); continue; } for (let t = 0; t <= l; t += 14) mark(a[0] + (b[0] - a[0]) * t / (l || 1), a[1] + (b[1] - a[1]) * t / (l || 1), 16); } }
  const RIDE = [], PS = [PM(0, nP + 80), PM(1, max(60, nP >> 2)), PM(2, max(60, nP >> 2)), PM(3, 60)], KS = [1.0, .945, .7, .95, .95, 1.01, 1.01];
  const dress = (i, kind, look, act = 9) => { const a = h1(look, 1), b = h1(look, 2), c = h1(look, 3), g = kind === 4 ? F0 + (look + i % 2 * 3) % NF : kind === 5 ? M0 + look % NM : P0 + (look + i % 2 * 17) % NP; let m = 1 << 3; if (kind === 1 && a < .62) m |= 2; if (kind < 2 && b < .24) m |= 4; if (kind === 2 && b < .5) m |= 4; if (kind === 1 && b > .55) m |= 16; if ((kind === 0 && c < .16) || (kind === 2 && c < .3) || (kind === 3 && c < .45)) m |= 32; if (kind === 1 && c > .62) m |= 64; if (h1(look, 4) < .45) m |= 128; if (h1(look, 5) < .5) m |= 512; if (kind === 1 && !(m & 2) && h1(look, 8) < .5) m |= 1 << 18;
    if (act === 0 && kind < 4 && kind !== 2) { const q = h1(i, 23); if (q < .1) m = (m & ~16) | 1 << 10; else if (q < (kind === 0 ? .1 : .19)) m = (m & ~32) | 1 << 12; else if (kind < 2 && q > .975) m |= 1 << 13; else if (kind < 2 && q > .945) m |= 1 << 19; } return [KS[kind] * 1.1 * (.955 + .09 * h1(look, 6)) * (kind === 2 ? .88 + .3 * a : 1), g, m, h1(look + i, 7), kind, kind === 4 ? 1 : kind === 5 ? 2 : 0]; };
  // 1796년 옷: 평민 남 · 평민 여 · 아이 · 노인 · 장옷 · 선비 · 군졸 → [크기, 색 줄, 부품, 씨앗, 자세 번호, 모양 번호]
  const dressOld = (i, kind, look, act = 0) => { const a = h1(look, 11), b = h1(look, 12), c = h1(look, 13), bit = (...n) => n.reduce((m, v) => m | 1 << v, 0); let row = OM + look % NOM, m = bit(20), pose = 8 + min(kind, 6), geo = 4;
    if (kind === 1) { row = OW + look % NOW; geo = 5; pose = 12; m = act === 0 && c < .24 ? bit(17, 23) : c > .9 ? bit(16) : bit(a < .55 ? 18 : 23); if (b < .4 && c <= .9) m |= bit(22); } else if (kind === 2) { m = bit(19); if (b < .45) { row = OW + look % NOW; geo = 5; } }
    else if (kind === 3) { if (b < .35) { row = OS + look % NOS; geo = 2; m = bit(21); } else m = bit(20, 21); } else if (kind === 4) { row = OW + look % NOW; geo = 5; pose = 12; m = bit(16); } else if (kind === 5) { row = OS + look % NOS; geo = 2; m = c < .5 ? bit(21) : 0; } else if (kind === 6) { row = OG + look % 3; geo = 3; m = act === 0 || act === 1 ? 0 : SPR; }
    else { m = c < .3 ? bit(12) : bit(20); if (act === 0 && a < .2) m |= bit(14, 15); if (b < .3) m |= bit(21); }
    return [KS[min(kind, 6)] * 1.1 * (.945 + .08 * h1(look, 16)) * (kind === 2 ? .88 + .3 * a : 1), row, m, h1(look + i, 7), pose, geo]; };
  // 사람마다 바뀌지 않는 값과 걸음 자리
  const wear = (s, f) => { const n = s.peds.n, w = new Float32Array(n * 8), ph = new Float32Array(n); for (let i = 0; i < n; i++) { ph[i] = (i * 2.399) % TAU; w.set(f(i, s.peds.kind[i], s.peds.look[i] | 0, s.peds.act[i]), i * 8); } return { s, w, ph }; }; const WR0 = wear(now, dress);
  let gait, roll2, ph2, CW = [], OXS = [], CTS = []; const TMP = new Float32Array(16);
  const putPed = (x, y, z, ry, kind, act, p, D, s, row, mask, sd, air, fd = 1, gi = (kind & 7) === 4 ? 1 : (kind & 7) === 5 ? 2 : (kind & 7) === 6 ? 3 : 0) => {
    if (fd < .02) return;
    const px = seen(x, y + 1, z, 9); if (!px) return; const l = PS[gi].pick(px), skirt = gi === 1 || gi === 5; if (!l) return; const n = l.n++, j = n * 4; setM(l.M, n * 16, x, y, z, ry, 0, s); if (px > 16 && !air && y > TG(x, z) - 1.2) pool(l.M, n * 16, skirt ? .34 : .13, skirt ? .32 : .1, 0, .75 * fd);
    const A = l.a[0], B = l.a[1]; A[j] = p; A[j + 1] = D; A[j + 2] = act; A[j + 3] = sd; B[j] = row; B[j + 1] = kind + (1 - fd) * .49; B[j + 2] = act === 4 ? mask | 256 : mask; B[j + 3] = air ? .5 : 0;
    if (gi === 0 && kind < 8 && mask & PRM && act < 2) for (const [b, w] of PRS) if (mask >> b & 1) { const q = (b === 12 && nite ? LT : w).pick(px); if (!q) continue; const m = q.n++; q.M.set(l.M.subarray(n * 16, n * 16 + 16), m * 16); q.a[0].set(A.subarray(j, j + 4), m * 4); q.a[1].set(B.subarray(j, j + 4), m * 4); } // 든 것
  };
  const SGR = new Int16Array(250 * 250).fill(-1); STOP.forEach(([x, z], i) => { for (let a = -4; a <= 4; a += 4) for (let b = -4; b <= 4; b += 4) SGR[Math.floor((z + b + 1000) / 8) * 250 + Math.floor((x + a + 1000) / 8)] = i; }); // 정류장 가까운 칸
  function crowd(dt, W, old) {
    const p = (W.src || now).peds, W0 = W.w, ph = W.ph;
    for (let i = 0; i < p.n; i++) {
      const j = i * 8, s = W0[j], act = !old && p.act[i] === 2 ? 7 : p.act[i], v = act === 0 ? p.v[i] / s : 0, D = v > .02 ? min(1.55, .62 + .52 * v) * min(1, v / .35) : 0; if (D > 0) ph[i] = (ph[i] + v * dt / D * TAU) % TAU;
      let X = p.x[i], Z = p.z[i];
      if (!old && abs(X) < 999 && abs(Z) < 999) { const g = SGR[Math.floor((Z + 1000) / 8) * 250 + Math.floor((X + 1000) / 8)]; if (g >= 0) { const q = STOP[g], S = sin(q[2]), C = cos(q[2]), dx = X - q[0], dz = Z - q[1], u = abs(dx * C - dz * S), v = dx * S + dz * C; if (u < 4.2 && v > -1.4 && v < 0) { const h = ((v < -.65 ? -1.4 : 0) - v) * (1 - step3(2.4, 4.2, u)); X += S * h; Z += C * h; } } } // 정류장 벽과 의자는 비켜 감
      if (old) for (const g of POST) { const a = X - g[0], b = Z - g[1]; if (abs(a) < .7 && abs(b) < .7) { const d = hyp(a, b) || .01; if (d < .7) { X = g[0] + a / d * .7; Z = g[1] + b / d * .7; } } } // 병사와 등불은 비켜 감
      let m = W0[j + 2]; nite = U.lamp.value > .1 + .75 * ((i * .3779) % 1); if (nite && !old && !(m & 0x82400)) { if (act < 2 && p.kind[i] < 2 && (i * .618034) % 1 < .46 && HW[(Z + 1000 >> 4) * 125 + (X + 1000 >> 4)]) { m |= 4096; const S = sin(p.ry[i]), C = cos(p.ry[i]), fd = (p.fade ? p.fade[i] : 1) * (1 - oldK(X, Z)); HD.add(X - C * .16 + S * .6, p.y[i] + 1.0, Z + S * .16 + C * .6, 1.05, 1, .5, .24, .42 * fd); glowAt(X + S * .5, p.y[i], Z + C * .5, 3.4, .34 * fd); } else m &= ~4096; } // 밤에는 양산 대신 청사초롱(사람마다 조금씩 다른 때에)
      if (old && act === 4) m = m & 1048575 | 1 << 20; if (old && act < 2 && U.lamp.value > .3 && W0[j + 3] < .24 && W0[j + 5] > 3 && !(m & 212992)) { m |= 32; const S = sin(p.ry[i]), C = cos(p.ry[i]); HD.add(p.x[i] - C * .24 + S * .32, p.y[i] + .62 * s, p.z[i] + S * .24 + C * .32, 1.5, 1, .66, .32, .75 * oldK(p.x[i], p.z[i]) * (p.fade ? p.fade[i] : 1)); glowAt(p.x[i] + S * .3, p.y[i], p.z[i] + C * .3, 4, .45 * oldK(p.x[i], p.z[i]) * (p.fade ? p.fade[i] : 1)); }
      putPed(X, old ? p.y[i] + OG2(X, Z) - TG(X, Z) : p.y[i], Z, p.ry[i], W0[j + 4], act === 0 && v < .02 ? 1 : act, ph[i], D, s, W0[j + 1], m, W0[j + 3], 0, (p.fade ? p.fade[i] : 1) * (old ? oldK(p.x[i], p.z[i]) : 1 - oldK(p.x[i], p.z[i])), W0[j + 5]);
    }
  }
  function people(dt) {
    if (seeN) crowd(dt, WR0, 0); if (seeO && OLD.src) crowd(dt, OLD, 1);
    for (const r of RIDE) if (r.e & (seeN ? 1 : 0) + (seeO ? 2 : 0)) { const k = r.e === 2 ? oldK(r.x, r.z) : 1 - oldK(r.x, r.z); putPed(r.x, r.y, r.z, r.ry, r.kind, r.act, 0, 0, r.s, r.row, r.mask, r.sd, r.own !== undefined, k); }
    for (const s of PS) s.end(); for (const q of PRS) q[1].end(); LT.end();
  }
  // 깃발
  await flagJob; const FG = fort?.flags?.slice() || (demo ? Array.from({ length: 10 }, (_, i) => [ox - 30 + i * 3, G(ox - 30 + i * 3, oz + 22), oz + 22, 0, i % 5]) : []), FS = new Swarm(group, [{ geo: flagGeo(0), mat: flagMat, depth: flagDepth, cast: true, px: 14 }, { geo: flagGeo(1), mat: flagMat, px: P3 }, { geo: flagGeo(2), mat: flagMat, px: 0 }], FG.length + 8, 1);
  function flags() { FS.begin(); FG.forEach((f, i) => { const px = seen(f[0], f[1] + 2, f[2], 9), h = f[5] === 1 ? 1 - oldK(f[0], f[2]) : f[5] === 2 ? oldK(f[0], f[2]) : 1; if (!px || h < .02) return; const l = FS.pick(px); if (!l) return; const n = l.n++; setM(l.M, n * 16, f[0], f[1], f[2], 0); sink(l.M, n * 16, h); /* 여섯째 값 1 = 지금만, 2 = 1796년만 */ l.a[0][n * 4] = f[4] % 5; l.a[0][n * 4 + 1] = h1(i, 11); }); FS.end(); }
  // 화성어차: 자리 넷(견인차 + 객차 셋)과 앉은 손님
  const TR = sim.trolley || [], TS = [engineGeo, wagonGeo].map((f, i) => { const g = f(); return new Swarm(group, [{ geo: g, mat: vehMat, cast: true, px: P2 }, { geo: thin(g), mat: vehMat, px: 3.4 }, { geo: trolleyFar(i), mat: vehMat, px: 0 }], 4, 2); }), tRoll = [0, 0, 0, 0], tMat = [0, 1, 2, 3].map(() => new Float32Array(16)), SEAT = [], tRy = [0, 0];
  const rider = (kind, look, act, own, x, y, z, ry = 0) => { const d = dress(look, kind, look); const r = { x: 0, y: -99, z: 0, ry, kind, act, s: d[0], row: d[1], mask: d[2] & ~(4 | 16), sd: d[3], e: 1, own, lx: x, ly: y, lz: z, lr: ry }; RIDE.push(r); return r; };
  if (TR.length) { SEAT.push(rider(0, 11, 2, 0, -.34, .45, -.12)); let k = 0; for (const seg of [1, 2, 3]) for (const z of [1.45, .5, -.45, -1.4]) for (const x of [-.42, .02, .46]) if (h1(++k, 21) < .7) SEAT.push(rider([1, 0, 2, 1, 3, 4, 0, 5][h1(k, 22) * 8 | 0], k * 7 + 3, 2, seg, x + h1(k, 23) * .05, .4, z + .02, (h1(k, 24) - .5) * .3)); }
  for (const g of GD) POST.push([g[0], g[1]]); for (const p of OL) POST.push([p.x, p.z]);
  for (const [i, g] of GD.entries()) RIDE.push({ x: g[0], y: TG(g[0], g[1]), z: g[1], ry: g[2], kind: 14, act: g[3], s: 1.1 * (.98 + .04 * h1(i, 71)), row: g[4], mask: g[5], sd: g[3] === 1 ? .1 : h1(i, 72), e: 2 });
  function trolley(dt) {
    for (const s of TS) s.begin(); if (!seeN || !TR.length) { for (const s of TS) s.end(); return; }
    TR.forEach((q, i) => { const M = tMat[i], r = i ? .29 : .4; if (!seat(M, 0, q.x, q.z, q.ry, 1.2, -1.2, .6, q.y)) setM(M, 0, q.x, q.y, q.z, q.ry, q.pitch || 0); tRoll[i] = (tRoll[i] + (q.v || 0) * dt / r) % TAU; const px = seen(q.x, q.y + 1, q.z, 14); if (!px) return; const s = TS[i ? 1 : 0].pick(px), n = s.n++, j = n * 4; s.M.set(M, n * 16); const A = s.a[0], B = s.a[1]; A[j] = tRoll[i]; if (!i && dt > 0) { const d = q.ry - tRy[0]; tRy[0] = q.ry; if (abs(d) < .5 && q.v > .2) tRy[1] += (clamp(Math.atan(2.6 * d / (q.v * dt)), -.5, .5) - tRy[1]) * min(1, dt * 4); } A[j + 1] = i ? 0 : tRy[1]; A[j + 2] = A[j + 3] = 0; B[j] = 8 + (q.brake ? 1 : 0); B[j + 1] = 0; B[j + 2] = (q.fade ?? 1) * (1 - oldK(q.x, q.z)); B[j + 3] = i / 4; if (px > 5) pool(M, 0, i ? .8 : .85, i ? 2.2 : 2.1, i ? 0 : 1, 1); if (U.lamp.value > .02) { const at = (x, y, z, s2, a) => HD.add(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], s2, 1, .8, .5, a); if (i) { at(0, 1.95, 1, 1.1, .3); at(0, 1.95, -1, 1.1, .3); if (px > 9) { for (const e of [1, -1]) for (let u = -2; u <= 2; u++) at(e * 1.08, 2.12, u * .95, .32, .5); glowAt(q.x, q.y, q.z, 4.6, .3); } } else { at(.56, 1, 1.85, .7, .7); at(-.56, 1, 1.85, .7, .7); } } });
    for (const r of SEAT) { const M = tMat[r.own]; r.x = M[0] * r.lx + M[4] * r.ly + M[8] * r.lz + M[12]; r.y = M[1] * r.lx + M[5] * r.ly + M[9] * r.lz + M[13]; r.z = M[2] * r.lx + M[6] * r.ly + M[10] * r.lz + M[14]; r.ry = TR[r.own].ry + r.lr; }
    for (const s of TS) s.end();
  }
  // 열기구: 땅과 100m 사이를 천천히 오르내림
  const BL = new THREE.Group(), hush = m => { m.onBeforeShadow = (r, o, c, sc) => { if (sc.right > 1200) o.geometry.setDrawRange(0, 0); }; m.onAfterShadow = (r, o) => o.geometry.setDrawRange(0, Infinity); return m; }, bx = demo && Q.get('flat') ? ox + 60 : BAL.x, bz = demo && Q.get('flat') ? oz - 70 : BAL.z;
  let BP, py0 = 1e9, py1 = -1e9; for (let i = 0; i < 24; i++) { const h = TG(bx + sin(i / 24 * TAU) * 8.8, bz + cos(i / 24 * TAU) * 8.8); py0 = min(py0, h); py1 = max(py1, h); } py1 += .12;
  { const g = new Geo(); g.push(bx, 0, bz); balloonPad(g, py0, py1); g.pop(); group.add(BP = mesh(g)); }
  const env = hush(new THREE.Mesh(new THREE.SphereGeometry(BAL.R, 56, 36), balMat)); env.castShadow = env.receiveShadow = true; env.position.y = 17.4; const gd = gondola(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, A = [sin(a) * 2.93, 2.55, cos(a) * 2.93], B = [sin(a) * 9.6, 12.1, cos(a) * 9.6]; const w = .025; gd.face([[A[0] - cos(a) * w, A[1], A[2] + sin(a) * w], [A[0] + cos(a) * w, A[1], A[2] - sin(a) * w], [B[0] + cos(a) * w, B[1], B[2] - sin(a) * w], [B[0] - cos(a) * w, B[1], B[2] + sin(a) * w]], { c: '#6a675f', m: M.plain }); gd.face([[A[0] - cos(a) * w, A[1], A[2] + sin(a) * w], [A[0] + cos(a) * w, A[1], A[2] - sin(a) * w], [B[0] + cos(a) * w, B[1], B[2] - sin(a) * w], [B[0] - cos(a) * w, B[1], B[2] + sin(a) * w]].reverse(), { c: '#6a675f', m: M.plain }); }
  BL.add(env, hush(mesh(gd))); group.add(BL); const rope = hush(mesh(new Geo().cyl(.045, .045, 1, 5, { c: '#4c4f52', m: M.plain, top: false }))); group.add(rope);
  const DECK = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU + h1(i, 31) * .3; return rider([0, 1, 2, 1, 0, 3][i % 6], i * 17 + 9, i % 4 === 1 ? 3 : 1, 'b', sin(a) * 2.45, .24, cos(a) * 2.45, a); });
  const balloonAt = t => { const c = ((t + 95) % 260) / 260; return 100 * (c < .1 ? 0 : c < .4 ? step3(.1, .4, c) : c < .68 ? 1 : 1 - step3(.68, .98, c)); };
  const Bp = new V3(), Up = new V3(0, 1, 0), Rp = new V3();
  function balloon(t) {
    BL.visible = rope.visible = BP.visible = seeN; if (!seeN) return; const kO = oldK(bx, bz); BL.scale.setScalar(max(.001, 1 - kO)); BP.position.y = -3 * kO;
    const h = balloonAt(t), k = min(1, h / 30), w = U.wind.value, l = hyp(w.x, w.y) || 1, sx = (w.x / l * (.05 * h + .8 * sin(t * .31)) + .5 * sin(t * .47)) * k * min(1.4, w.z), sz = (w.y / l * (.05 * h + .8 * sin(t * .31)) + .5 * cos(t * .39)) * k * min(1.4, w.z);
    BL.position.set(bx + sx, py1 + .62 + h, bz + sz); BL.rotation.set(.018 * sin(t * .53) * k, .06 * sin(t * .11) * k, .018 * cos(t * .44) * k); Rp.set(bx, py1 + .5, bz); Bp.copy(BL.position).sub(Rp); rope.position.copy(Rp); rope.scale.set(1, max(.1, Bp.length()), 1); rope.quaternion.setFromUnitVectors(Up, Bp.normalize()); BL.updateMatrixWorld(true);
    for (const r of DECK) { Bp.set(r.lx, r.ly, r.lz).applyMatrix4(BL.matrixWorld); r.x = Bp.x; r.y = Bp.y; r.z = Bp.z; r.ry = r.lr + BL.rotation.y; }
    if (U.lamp.value > .02 && kO < .9) { const br = (.82 + .18 * sin(U.time.value * .5)) * (1 - kO); HD.add(BL.position.x, BL.position.y + 16, BL.position.z, 19, 1, .74, .44, .16 * br); HD.add(BL.position.x, BL.position.y + 5, BL.position.z, 3.4, 1, .78, .48, .5 * br); glowAt(bx, py1 + .1, bz, 15, .42 * br * max(.25, 1 - h / 110)); }
  }
  // 무예24기 시범: 창 여섯 · 칼 넷 · 깃발 둘
  const show = (ctx.palace || globalThis.app?.parts?.palace)?.spots?.find(s => /무예/.test(s.name || s['이름'] || '')) || (demo ? { x: ox + 20, z: oz + 34, ry: 0 } : { x: -183, z: 50.5, ry: PI / 2 });
  const squad = (c, a, e, gap, side, up) => { const S = sin(a), C = cos(a), put = (u, v, act, w, i) => { const x = c.x + C * u + S * v, z = c.z - S * u + C * v, r = { x, y: TG(x, z) + up, z, ry: a, kind: 6, act, s: 1.1, row: S0 + i % 6, mask: w, sd: .02 * i, e }; RIDE.push(r); if (e === 2) POST.push([x, z]); return r; }; for (let i = 0; i < 10; i++) put((i % 5 - 2) * gap, (i / 5 | 0) * -3.6 + 1.6, 5, i < 5 && i % 5 !== 0 && i % 5 !== 4 ? 1 << 11 : 1 << 10, i); for (const k of [1, -1]) { const r = put(k * side, -.4, 6, 0, k > 0 ? 0 : 1); FG.push([r.x - C * .3 + S * .2, r.y, r.z + S * .3 + C * .2, a, k > 0 ? 4 : 2, e]); } };
  squad(show, show.ry ?? PI / 2, 1, 3.4, 9.4, show.r ? .1 : 0); if (PGATE && !demo) squad({ x: -188.5, z: 43.4 }, PI / 2, 2, 2.3, 6.1, 0); // 지금은 광장, 1796년은 신풍루 앞마당
  // 새
  const NB = 46, bGeo = [0, 1, 2, 3].map(birdGeo), BS = bGeo.map((g, i) => new Swarm(group, [{ geo: g, mat: birdMat, px: 1.6 }], i < 2 ? NB + 20 : 14, 1)), FLK = [[-150, 62, 78, 26, .135, 22, 0], [-20, -640, 95, 34, .11, 12, 0], [-560, 150, 85, 22, .085, 12, 1]], BD = [];
  FLK.forEach((f, k) => { for (let i = 0; i < f[5]; i++) BD.push({ k, a: h1(i, k + 41), b: h1(i, k + 42), c: h1(i, k + 43), ph: h1(i, k + 44) * 9, wy: 0 }); });
  const GB = Array.from({ length: 16 }, (_, i) => ({ x: -128 + (h1(i, 51) - .5) * 24, z: 44 + (h1(i, 52) - .5) * 18, ry: h1(i, 53) * TAU, s: h1(i, 54) })), flyAt = (b, t, o) => { const f = FLK[b.k], w = f[4], q = t * w + b.a * .55 + .16 * sin(t * .23 + b.ph), r = f[2] * (.82 + .3 * b.b + .12 * sin(t * .17 + b.ph)); o[0] = f[0] + sin(q) * r; o[2] = f[1] + cos(q) * r * .78 + sin(q * 2) * 8; o[1] = f[3] + 7 * b.c + 6 * sin(q * 1.7 + b.k) + 2 * sin(t * .8 + b.ph); };
  const pA = [0, 0, 0], pB = [0, 0, 0], pond = { x: 147, z: -620, y: H(145, -619) - 1 }, setB = (k, x, y, z, ry, p, s, a, f, hd) => { const px = seen(x, y, z, 2); if (px < 1.6) return; const l = BS[k].L[0]; if (l.n >= l.cap) return; const n = l.n++; setM(l.M, n * 16, x, y, z, ry, p, s); const A = l.a[0], j = n * 4; A[j] = a; A[j + 1] = f; A[j + 2] = hd; A[j + 3] = 1; };
  function birds(dt, t) {
    for (const s of BS) s.begin(); const day = 1 - U.night.value;
    if (day > .15) for (const b of BD) { flyAt(b, t, pA); flyAt(b, t + .12, pB); const dx = pB[0] - pA[0], dz = pB[2] - pA[2], dy = pB[1] - pA[1], g = step3(.2, .75, sin(t * .5 + b.ph * 3) * .5 + .5 + dy * .5), mg = b.k === 2; b.wy += dt * (mg ? 24 : 34) * (.35 + .65 * g); setB(mg ? 1 : 0, pA[0], b.gy === undefined ? (b.gy = H(pA[0], pA[2])) + pA[1] : (b.gy += (max(H(pA[0], pA[2]), 0) - b.gy) * min(1, dt * .8)) + pA[1], pA[2], Math.atan2(dx, dz), Math.atan2(dy, hyp(dx, dz)), 1.55, mix(.22, sin(b.wy + b.ph) * .85 + .12, g), 0, 0); }
    if (day > .15) for (const b of GB) { const c = (t * .55 + b.s * 7) % 7, peck = c < 3 ? max(0, sin(c * 9)) * .9 : 0, hop = c > 4 && c < 5.2 ? (c - 4) / 1.2 : c >= 5.2 ? 1 : 0, n = Math.floor((t * .55 + b.s * 7) / 7), a = b.ry + n * 1.9, r = .5, q = m => [sin(b.ry + m * 1.9) * r, cos(b.ry + m * 1.9) * r], o = q(n), p = q(n + 1), x = b.x + mix(o[0], p[0], hop), z = b.z + mix(o[1], p[1], hop); setB(0, x, TG(x, z) + .135, z, hop > 0 && hop < 1 ? Math.atan2(p[0] - o[0], p[1] - o[1]) : a, 0, 1.3, 0, 1, peck); }
    for (let i = 0; i < 7; i++) { const w = i < 4 ? .02 : .016, d = i < 4 ? i * .16 : 2.6 + i * .2, q = t * w + d, r = (i < 4 ? 19 : 22) + 1.6 * sin(t * .05 + i * 2), sg = i < 4 ? 1 : -1; setB(2, pond.x + sin(q * sg) * r, pond.y + .02 + .012 * sin(t * 1.7 + i), pond.z + cos(q * sg) * r, q * sg + sg * PI / 2, 0, 1.25, 0, 1, .12 * sin(t * .7 + i * 3) + (sin(t * .21 + i) > .93 ? 1.2 : 0)); }
    if (U.season.value.x > .5) for (let i = 0; i < 5; i++) { const q = t * .02 - .1 - i * .028; setB(2, pond.x + sin(q) * (19 + .3 * (i & 1)), pond.y + .01, pond.z + cos(q) * (19 + .3 * (i & 1)), q + PI / 2, 0, .5, 0, 1, .1 * sin(t * 2 + i)); } // 봄에는 새끼 오리
    for (const [x, z, a] of [[88, -330, .6], [141, 118, 3.4]]) setB(3, x, H(x, z) - 2.86, z, a + .5 * sin(t * .07), 0, 1.15, 0, 1, .25 + .25 * sin(t * .23 + a) + (sin(t * .13 + a) > .9 ? .8 : 0));
    for (const s of BS) s.end();
  }
  // 돗자리: 둘러앉은 사람들 가운데에 한 장씩. 사람이 없으면 같이 사라짐
  const MT = [], matGeo = v => { const g = new Geo(), C = [['#c9685a', '#efe6d4'], ['#5f86a8', '#ece7da'], ['#7f9a6c', '#efe8d2']][v], o = c => ({ c, m: M.plain }), n = 9; for (let i = 0; i < n; i++) { const a = -.5 + i / n, b = -.5 + (i + 1) / n; g.quad([a, .05, .5], [b, .05, .5], [b, .05, -.5], [a, .05, -.5], o(C[i % 3 === 1 ? 0 : 1])); } for (const [x, z, r] of [[0, .5, 0], [0, -.5, PI], [.5, 0, PI / 2], [-.5, 0, -PI / 2]]) { g.push(x, 0, z, r); g.quad([-.5, -.12, 0], [.5, -.12, 0], [.5, .05, 0], [-.5, .05, 0], o(C[0])); g.pop(); } return g.build(); },
    bagGeo = () => { const g = new Geo(), o = c => ({ c, m: M.plain }); g.push(-.16, .05, -.05, .4).box(.36, .2, .24, o('#a9794c')).push(0, .2, 0).box(.38, .03, .26, o('#c39a68')).pop().pop(); g.push(.2, .05, .1).cyl(.045, .045, .24, 8, o('#d8d3c6')).push(0, .24, 0).cyl(.03, .03, .05, 6, o('#c2553f')).pop().pop(); for (const [x, z] of [[.06, .26], [.3, -.12], [-.1, .24]]) g.push(x, .05, z).cyl(.03, .038, .08, 7, o('#f3efe6')).pop(); return g.build(); };
  { const p = now.peds, S = []; for (let i = 0; i < p.n; i++) if (p.act[i] === 2) S.push(i); const used = new Set(); for (const i of S) { if (used.has(i)) continue; const q = [i]; used.add(i); for (const a of q) for (const b of S) if (!used.has(b) && hyp(p.x[a] - p.x[b], p.z[a] - p.z[b]) < 2.6) { used.add(b); q.push(b); } let x = 0, z = 0; for (const a of q) { x += p.x[a] / q.length; z += p.z[a] / q.length; } const r = q.length > 1 ? hyp(p.x[i] - x, p.z[i] - z) : 0, ry = Math.atan2(p.x[i] - x, p.z[i] - z), M4 = new Float32Array(16); seat(M4, 0, x, z, q.length > 1 ? ry : p.ry[i], .7, -.7, .7); if (abs(z - 58) < 13 && x > -150 && x < -35) M4[13] += .09; MT.push({ q, x, z, y: M4[13], M: M4, w: q.length > 2 ? r * 2 + .8 : 1.35, l: q.length > 1 ? r * 2 + .8 : 1.2, v: MT.length % 3, bag: q.length > 1 }); } }
  const MS = [0, 1, 2].map(v => new Swarm(group, [{ geo: matGeo(v), mat: MAT.solid, px: 5 }], MT.length + 1, 0)).concat(new Swarm(group, [{ geo: bagGeo(), mat: MAT.solid, cast: true, px: 14 }], MT.length + 1, 0));
  function mats() { for (const s of MS) s.begin(); if (seeN) for (const m of MT) { const px = seen(m.x, m.y, m.z, 3); if (px < 5) continue; let f = 0; for (const i of m.q) f = max(f, now.peds.fade ? now.peds.fade[i] : 1); f *= 1 - oldK(m.x, m.z); if (f < .05) continue; const put = (s, a, b, c) => { const l = s.pick(px); if (!l) return; const k = l.n++ * 16, A = l.M; for (let i = 0; i < 16; i++) A[k + i] = m.M[i] * (i < 4 ? a : i < 8 ? b : i < 12 ? c : 1); }; put(MS[m.v], m.w * f, 1, m.l * f); if (m.bag) put(MS[3], f, f, f); } for (const s of MS) s.end(); }
  // 정류장 · 과녁(움직이지 않음)
  const ST = STOP.map(([x, z, a]) => { const M = new Float32Array(16), y = TG(x, z), e = Math.atan2(TG(x + cos(a) * 1.9, z - sin(a) * 1.9) - TG(x - cos(a) * 1.9, z + sin(a) * 1.9), 3.8); setM(M, 0, x, y, z, a); if (abs(e) > .02) { M[1] = Math.tan(e) * .9; } return { x, y, z, M }; }), SB = new Swarm(group, [{ geo: stopGeo(0), mat: MAT.solid, cast: true, px: 11 }, { geo: stopGeo(1), mat: MAT.solid, px: 1.5 }], STOP.length, 0);
  function stops() { SB.begin(); if (seeN && !Q.get('flat')) for (const p of ST) { const px = seen(p.x, p.y + 1.5, p.z, 8), h = 1 - oldK(p.x, p.z), l = px && h > .02 && SB.pick(px); if (l) { const n = l.n++ * 16; l.M.set(p.M, n); sink(l.M, n, h); } } SB.end(); }
  const AIM = [674, -741, -.43]; if (!Q.get('flat')) { const g = targetGeo(), S = sin(AIM[2]), C = cos(AIM[2]); for (const u of [-7, -3.5, 0, 3.5, 7]) { const x = AIM[0] + C * u, z = AIM[1] - S * u, m = new THREE.Mesh(g, MAT.solid); m.position.set(x, TG(x, z) - .03, z); m.rotation.y = AIM[2]; m.castShadow = m.receiveShadow = true; group.add(m); } }
  // 따라가기: 차 · 버스 · 택시는 모형 안쪽을 달리는 것 하나를 골라 계속 따라감
  const follow = Object.fromEntries(['trolley', 'bus', 'taxi', 'balloon', 'walker', 'cart', 'guard'].map(k => [k, { pos: new V3(), ry: 0, id: -1 }])), pickCar = (f, type) => { const c = type < 0 ? OLD.c : now.cars, ok = i => i >= 0 && i < c.n && (type < 0 || c.type[i] === type) && c.fade[i] > .97 && abs(c.x[i]) < 960 && abs(c.z[i]) < 960; if (!ok(f.id)) { let b = -1, d = 1e9; for (let i = 0; i < c.n; i++) if (ok(i)) { const q = hyp(c.x[i], c.z[i]) - c.v[i] * 25; if (q < d) { d = q; b = i; } } f.id = b; } if (f.id >= 0) { f.pos.set(c.x[f.id], c.y[f.id], c.z[f.id]); f.ry = c.ry[f.id]; } };
  function follows() { const f = follow, sim = era ? OLD.src : now, p = sim ? sim.peds : { n: 0 }; if (era) for (const k of ['trolley', 'bus', 'taxi', 'balloon']) f[k].id = -1; else if (TR.length) { f.trolley.pos.set(TR[1].x, TR[1].y, TR[1].z); f.trolley.ry = TR[1].ry; f.trolley.id = 0; } if (!era) { pickCar(f.bus, 3); pickCar(f.taxi, 2); f.balloon.pos.copy(BL.position); f.balloon.ry = 0; f.balloon.id = 0; f.cart.id = -1; } else { pickCar(f.cart, -1); const g = GD.find(g => g[3] === 1 && hyp(g[0] + 200, g[1] - 50) < 40) || GD[0]; if (g) { f.guard.pos.set(g[0], TG(g[0], g[1]), g[1]); f.guard.ry = g[2]; f.guard.id = 0; } } const w = f.walker; if (!p.n) w.id = -1; else if (w.id < 0 || w.id >= p.n || p.fade[w.id] < .5 || (w.pos.lengthSq() > 0 && w.sm === sim && hyp(p.x[w.id] - w.pos.x, p.z[w.id] - w.pos.z) > 6) || abs(p.x[w.id]) > 990 || abs(p.z[w.id]) > 990) { w.sm = sim; let b = -1, d = 1e9; for (let i = 0; i < p.n; i++) if (p.act[i] === 0 && p.v[i] > .5 && p.fade[i] > .97 && abs(p.x[i]) < 900 && abs(p.z[i]) < 900) { const q = hyp(p.x[i] + 160, p.z[i] - 60) + (p.kind[i] === 4 ? 0 : 120); if (q < d) { d = q; b = i; } } w.id = b; } if (w.id >= 0) { w.pos.set(p.x[w.id], p.y[w.id], p.z[w.id]); w.ry = p.ry[w.id]; } }
  // 지금 ↔ 1796년. sim2 = 1796년 움직임(없으면 지금 사람에게 옛 옷만 입힘), smoke = 굴뚝 자리. 섞이는 정도는 U.era를 따름
  function ready(sim2, smoke) {
    sim2 = sim2?.view || sim2;
    const sp = (smoke || globalThis.app?.parts?.old?.spots || []).filter(p => !p.type || p.type === 'smoke'); if (!SM && sp.length) SM = new Smoke(group, sp);
    if (OLD && (!sim2 || OLD.src === sim2)) return; const s = sim2 || now, m = s.peds.n; if (!PS[4]) PS.push(PM(4, m + 80), PM(5, m)); OLD = Object.assign(wear(s, dressOld), { src: sim2, c: sim2 ? s.cars : { n: 0 } }); const n = OLD.c.n;
    gait = new Float32Array(n).map((_, i) => i * 1.7 % TAU); roll2 = new Float32Array(n); ph2 = new Float32Array(n).map((_, i) => i * 2.1 % TAU); CW = Array.from({ length: n }, (_, i) => dressOld(i, 0, i * 5 + 3, 1)); if (n && !OXS.length) { OXS = [0, 1, 2].map(k => new Swarm(group, [{ geo: oxGeo(0, k), mat: vehMat, cast: true, px: 16 }, { geo: oxGeo(1, k), mat: vehMat, cast: true, px: 0 }], n, 2)); CTS = [0, 1, 2, 3].map(k => new Swarm(group, [{ geo: cartGeo(0, k), mat: vehMat, cast: true, px: 16 }, { geo: cartGeo(1, k), mat: vehMat, cast: true, px: 0 }], n, 2)); }
  }
  function setEra(old, sim2, smoke) { era = old ? 1 : 0; if (era) ready(sim2, smoke); follow.walker.id = -1; follow.cart.id = -1; }
  function look() { // 이번 그림에서 어느 시대가 보이는지
    if (EV) { const m = EV.z >= 1 && EV.z <= 2900, k = EV.z < 1 ? 1 - EV.w : EV.w; seeN = m || k < .5; seeO = m || k >= .5; } else { seeN = !era; seeO = !!era; } if (seeO && !OLD) ready(globalThis.app?.simOld); if (SM) SM.m.visible = seeO;
  }
  function tick(dt, t, camera) { lookFrom(camera); look(); if (demo) { (now.tick || now.step).call(now, dt, t); if (seeO && OLD.src) OLD.src.step(dt); } PL2.begin(); HD.n = 0; for (const s of PS) s.begin(); for (const q of PRS) q[1].begin(); LT.begin(); nite = U.lamp.value > .3; cars(dt); if (OXS.length) carts(dt); trolley(dt); balloon(t); people(dt); flags(); signals(t); birds(dt, t); stops(); mats(); lamps(); PL2.end(); HD.end(); HD.m.visible = U.lamp.value > .02 && HD.n > 0; follows(); }
  const nowF = ({ trolley, balloon, bus, taxi, walker }) => ({ trolley, balloon, bus, taxi, walker }), oldF = ({ cart, guard, walker }) => ({ cart, guard, walker }), FN = nowF(follow), FO = oldF(follow);
  tick(0, 0);
  return { group, tick, get follow() { return era ? FO : FN; }, show, setEra, posts: POST }; // 따라가기는 그 시대 것만
}

// 움직임 계산이 아직 없을 때 쓰는 시험용 자리
function demoSim(ox, oz, H) {
  const F = n => new Float32Array(n), C = 48, c = { n: C, x: F(C), y: F(C), z: F(C), ry: F(C), pitch: F(C), v: F(C), steer: F(C), type: new Uint8Array(C), color: new Uint8Array(C), brake: F(C), blink: F(C), fade: F(C).fill(1) };
  for (let i = 0; i < C; i++) { c.type[i] = i % 8 > 5 ? 0 : i % 8; c.color[i] = (i * 7 + 3) & 15; c.x[i] = ox - 28 + (i % 8) * 8; c.z[i] = oz - 25 + (i >> 3) * 14; c.y[i] = H(c.x[i], c.z[i]); }
  const N = 96, p = { n: N, x: F(N), y: F(N), z: F(N), ry: F(N), v: F(N), phase: F(N), kind: new Uint8Array(N), look: new Uint16Array(N), act: new Uint8Array(N) };
  for (let i = 0; i < N; i++) { p.kind[i] = i % 6; p.look[i] = i * 13 + 5; p.act[i] = [0, 1, 0, 1, 2, 3, 4, 1][i >> 4 & 7 % 6] ?? 0; p.act[i] = [0, 1, 2, 3, 4, 0][i / 16 | 0]; if (p.act[i] === 4) p.kind[i] = i % 2; p.x[i] = ox + 40 + (i % 16) * 1.3; p.z[i] = oz - 10 + (i / 16 | 0) * 3; p.v[i] = p.act[i] === 0 ? 1.1 + .3 * (i % 3) : 0; p.y[i] = H(p.x[i], p.z[i]); }
  return { cars: c, peds: p, lights: Array.from({ length: 6 }, (_, i) => ({ x: ox - 25 + i * 9, y: H(ox - 25 + i * 9, oz + 26), z: oz + 26, ry: 0, kind: i & 1, state: i % 5, arm: 5 })), trolley: [0, 1, 2, 3].map(i => ({ x: ox - 8 - (i ? 4.5 + (i - 1) * 4.85 : 0), y: H(ox - 8 - i * 4.8, oz + 44), z: oz + 44, ry: PI / 2, pitch: 0, v: 2 })), tick(dt) { for (let i = 0; i < C; i++) { c.steer[i] = i === 1 ? .4 : 0; c.brake[i] = i % 3 === 0; c.blink[i] = i % 4 === 1 ? 1 : i % 4 === 2 ? -1 : 0; } for (let i = 0; i < N; i++) if (p.v[i]) { p.z[i] += p.v[i] * dt; p.y[i] = H(p.x[i], p.z[i]); } } };
}
