// 한옥 한 채와 지붕. 성문 누각 · 행궁 · 옛 마을 · 도시 한옥이 모두 같이 씀
import { THREE, PAL, M, Geo, mixHex, U } from './core.js';

// ───────── 가까이서만 켜는 작은 도형 ─────────
// at(x, z)로 받은 Geo에 쌓고 build() → tick(cam). 칸마다 한 덩어리, 카메라에서 far(m) 넘으면 끔
export class Near {
  constructor(o = {}) { this.size = o.size || 60; this.far = o.far || 150; this.cast = o.cast ?? 70; this.late = o.late; this.c = {}; this.m = []; this.tris = 0; } // late: 화면이 열린 뒤에 만드는 묶음
  at(x, z) { const k = Math.round(x / this.size) + ',' + Math.round(z / this.size); return this.c[k] || (this.c[k] = new Geo()); }
  build(mat, name = 'near', dm) { const G = new THREE.Group(); G.name = name; for (const k in this.c) { const g = this.c[k], L = g.todo; if (!g.i.length && !L) continue; this.tris += g.tris; const m = new THREE.Mesh(L ? new THREE.BufferGeometry() : this.late ? thin(g.build()) : g.build(), mat); if (L) { const c = new THREE.Vector3(); for (const [t] of L) c.add(new THREE.Vector3(...t)); c.divideScalar(L.length); c.y += 4; m.geometry.boundingSphere = new THREE.Sphere(c, Math.max(...L.map(([t]) => c.distanceTo(new THREE.Vector3(...t)))) + 10); m.userData.make = () => { for (const [, f] of L) f(); g.todo = null; const b = m.geometry; m.geometry = thin(g.build()); b.dispose(); }; } m.name = name + k; m.receiveShadow = true; m.visible = false; m.matrixAutoUpdate = false; if (dm) m.customDepthMaterial = dm; this.m.push(m); G.add(m); } this.c = {}; return G; }
  // 켜질 때와 꺼질 때 거리를 10% 다르게 하고, 점무늬로 서서히 겹쳐 바뀜. fast면 바로
  tick(cam, dt = 0, fast = !dt) { const p = cam?.cam?.position; if (!p) return; let one = 0; for (const m of this.m) { const u = m.userData, s = m.geometry.boundingSphere, d = s.center.distanceTo(p) - s.radius; let v = d < this.far * (u.on ? 1.1 : 1); if (v && u.make) { if (one++ && !fast) v = false; else { u.make(); u.make = null; } } u.on = v; m.castShadow = d < this.cast; if (u.b === undefined) { u.b = 0; u.up = [m]; } if (u.b !== +v) { u.b = fast ? +v : Math.max(0, Math.min(1, u.b + (v ? dt : -dt) / FADE)); blend(u.up, [], u.b); } } } // 미뤄 둔 것은 한 번에 하나씩 만듦
}
// 나중에 만든 도형: 그래픽 메모리에 올린 뒤 원본 배열을 비움
export const thin = q => { if (typeof window !== 'undefined' && window.app) for (const a of [...Object.values(q.attributes), q.index]) if (a?.isBufferAttribute) a.onUpload(function () { this.array = new this.array.constructor(0); }); return q; };
// ───────── 두 모양을 껌뻑임 없이 바꾸기 ─────────
// 바뀌는 동안만 쓰는 재질: 점무늬 문턱값 b보다 작은 점은 가까운 모양, 나머지는 먼 모양이 그려져 둘이 딱 맞물림. b는 도형 위치 x에 1mm 안쪽으로 숨겨 보냄(인스턴스는 aF)
export const FADE = .35;
const FM = new Map();
export function fadeMat(base, inst = false) {
  const k = base.uuid + inst; if (FM.has(k)) return FM.get(k); const q = base.clone(); q.defines = { ...base.defines };
  q.onBeforeCompile = s => { base.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (inst ? 'attribute float aF;\n' : '') + 'varying float vFd;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFd = ' + (inst ? 'aF' : 'modelMatrix[ 3 ].x * 1000.') + ';');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFd;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n\t{ float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); if ( vFd > 0. ? g > vFd : g <= - vFd ) discard; }'); };
  q.customProgramCacheKey = () => base.customProgramCacheKey() + (inst ? 'Fi' : 'Fm'); FM.set(k, q); return q;
}
// b가 0이면 down만, 1이면 up만, 사이면 둘 다 점무늬로
export function blend(up, down, b) {
  for (const [L, s] of [[up, 1], [down, -1]]) for (const m of L) { const u = m.userData, full = s > 0 ? b >= 1 : b <= 0; u.base = u.base || m.material; m.visible = s > 0 ? b > 0 : b < 1; m.material = full ? u.base : fadeMat(u.base); m.position.x = full ? 0 : s * Math.max(.001, b) * .001; m.updateMatrix(); m.matrixWorldNeedsUpdate = true; }
}
// 면 하나: 바깥 방향 n을 주면 도는 방향을 알아서 맞춤
const fc = (F, P, n, o, uv) => { const [a, b, c] = P, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) { P = P.slice().reverse(); uv = uv && uv.slice().reverse(); } F.face(P, o, uv); };
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, neg = v => [-v[0], -v[1], -v[2]], mv = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
const axes = (A, B) => { const d = unit([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), S = unit([-d[2], 0, d[0]]), Up = [S[1] * d[2] - S[2] * d[1], S[2] * d[0] - S[0] * d[2], S[0] * d[1] - S[1] * d[0]]; return [d, S, Up[1] < 0 ? neg(Up) : Up]; };
// 네모 막대: A→B가 윗면 가운데 줄. k: t 윗면 · a 시작 마구리 · b 끝 마구리
function stick(F, A, B, w, h, o, k = '', co = o) {
  const [d, S, U] = axes(A, B), q = (p, s, u) => mv(mv(p, S, s * w / 2), U, -u * h);
  fc(F, [q(A, 1, 0), q(B, 1, 0), q(B, 1, 1), q(A, 1, 1)], S, o); fc(F, [q(A, -1, 0), q(B, -1, 0), q(B, -1, 1), q(A, -1, 1)], neg(S), o); fc(F, [q(A, 1, 1), q(B, 1, 1), q(B, -1, 1), q(A, -1, 1)], neg(U), o);
  if (k.includes('t')) fc(F, [q(A, 1, 0), q(B, 1, 0), q(B, -1, 0), q(A, -1, 0)], U, o);
  if (k.includes('b')) fc(F, [q(B, 1, 0), q(B, -1, 0), q(B, -1, 1), q(B, 1, 1)], d, co);
  if (k.includes('a')) fc(F, [q(A, 1, 0), q(A, -1, 0), q(A, -1, 1), q(A, 1, 1)], neg(d), co);
}
// 둥근 통나무의 아래쪽 반(up이면 위쪽 반): A→B가 가운데 줄, 끝 마구리 색 co
function log(F, A, B, r, o, co, seg = 3, up = false, uv) {
  const [d, S, U] = axes(A, B), V = up ? U : neg(U), base = F.p.length / 3, ring = [];
  for (let i = 0; i <= seg; i++) { const t = Math.PI * i / seg, c = Math.cos(t), s = Math.sin(t), n = [S[0] * c + V[0] * s, S[1] * c + V[1] * s, S[2] * c + V[2] * s], N = F.dir(n), a = mv(A, n, r), b = mv(B, n, r); ring.push(b); F.v(F.pt(a), N, uv ? uv(0, c) : [t * r, 0], o); F.v(F.pt(b), N, uv ? uv(1, c) : [t * r, 1], o); }
  for (let i = 0; i < seg; i++) { const a = base + i * 2; if (up) F.i.push(a, a + 3, a + 2, a, a + 1, a + 3); else F.i.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  if (co) fc(F, ring, d, co);
}
// 옆모습 [[x,y],…]을 두께 w로 세움. 제자리 +x가 옆모습의 앞, sides가 false면 옆 띠를 뺌
function slab(F, P, w, o, eo = o) {
  const T = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []); let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); const s = A > 0 ? 1 : -1;
  for (const k of [1, -1]) for (const t of T) fc(F, t.map(i => [P[i][0], P[i][1], k * w / 2]), [0, 0, k], o);
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = [(q[1] - p[1]) * s, -(q[0] - p[0]) * s, 0]; fc(F, [[p[0], p[1], w / 2], [q[0], q[1], w / 2], [q[0], q[1], -w / 2], [p[0], p[1], -w / 2]], n, eo); });
}
// 문짝 틀: a~b를 lf짝으로 나눠 세로대 · 가로대를 도톰하게 세움(그림은 M.door 그대로)
export function leaves(F, a, b, y0, y1, z, lf, o, ring = true) {
  const lw = (b - a) / lf, t = .028, H = y1 - y0, bar = (x0, x1, ya, yb, k) => { F.quad([x0, ya, z + t], [x1, ya, z + t], [x1, yb, z + t], [x0, yb, z + t], o); if (k) { F.quad([x0, ya, z], [x0, ya, z + t], [x0, yb, z + t], [x0, yb, z], o); F.quad([x1, ya, z + t], [x1, ya, z], [x1, yb, z], [x1, yb, z + t], o); } else { F.quad([x0, yb, z + t], [x1, yb, z + t], [x1, yb, z], [x0, yb, z], o); F.quad([x0, ya, z], [x1, ya, z], [x1, ya, z + t], [x0, ya, z + t], o); } };
  for (let i = 0; i < lf; i++) { const p = a + lw * i + .008, q = p + lw - .016; bar(p, p + .06, y0, y1, 1); bar(q - .06, q, y0, y1, 1); for (const y of [0, .255, .955]) bar(p + .06, q - .06, y0 + H * y, y0 + H * y + (y ? .055 : .075), 0); if (ring) { const x = i % 2 ? p + .03 : q - .03; F.quad([x - .02, y0 + H * .46, z + t + .012], [x + .02, y0 + H * .46, z + t + .012], [x + .02, y0 + H * .46 + .1, z + t + .012], [x - .02, y0 + H * .46 + .1, z + t + .012], { c: '#3c3833', m: M.plain, flood: o.flood }); } }
}
// 기와 빛깔: 채마다 회색 · 갈색 기운이 조금씩 다름(자리로 정해지므로 늘 같음)
const TONES = ['#696b6d', '#6f6b65', '#65696d', '#726d66', '#6c6e6e', '#686561', '#75716a'];
export const tileTone = (x, z) => { const v = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233) * 43758.5453; return TONES[Math.floor((v - Math.floor(v)) * TONES.length)]; };
const DAN = { beam: '#4d8573', beamLo: '#3a6456', plate: '#a2432f', wall: '#a67c63', arm: '#4f8a77', arm2: '#41678f', tip: '#e5dcc4', block: '#c9a052', raf: '#a0523d', rafEnd: '#5b9481', cap: '#d9d3b8', bu: '#4a7f6e', buCap: '#cfd3b4' }; // 단청 빛깔(부재마다 한 색, 채도를 누름)

// ───────── 한옥 ─────────
// 가운데가 원점, 앞이 +z, 가로가 x
export function hanok(g, o) {
  o = { w: 9, d: 6, bays: [3, 2], h: 2.8, base: .6, baseOut: .8, roof: '팔작', over: 1.25, tiers: 1, wall: 'door', dan: true, ridge: 'tile', gable: PAL.brickWarm, step: true, lod: 0, flood: .5, ...o };
  const F = o.lod ? null : o.fine || null, keep = F && [F.m, F.t], sync = () => { if (F) { F.m = g.m; F.t = g.t; } }; // 자세한 부재는 F에. 자리는 g를 따라감
  if (!o.tileC) { const q = g.t || [0, 0, 0]; o.tileC = tileTone(q[0], q[2]); }
  const { w, d } = o, [nx, nz] = o.bays, wood = o.dan ? PAL.wood : o.wood || PAL.woodLight, fl = o.flood;
  const S = { c: o.baseC || PAL.stoneLight, m: M.stone, flood: fl, topO: { c: o.floorC || '#d3c8b4', m: M.pave, flood: fl * .7 } };
  if (o.base > 0) {
    g.box(w + o.baseOut * 2, o.base, d + o.baseOut * 2, S);
    if (o.step) { const n = Math.max(1, Math.round(o.base / .22)); for (let i = 0; i < n; i++) g.push(0, 0, d / 2 + o.baseOut + (n - i - .5) * .32).box(Math.min(2.6, w / nx), o.base * (i + 1) / (n + 1), .33, S).pop(); }
  }
  g.push(0, o.base, 0);
  const band = o.band || (o.dan ? .75 : .32);
  if (o.tiers === 2) {
    const w2 = o.w2 || w * .78, d2 = o.d2 || d * .62, h2 = o.h2 || o.h * .72;
    body(g, { ...o, band, wood });
    const top = o.h + band, rise = o.skirt || Math.max(1.3, (d - d2) * .42 + 1.1);
    roofOf(g, { ...o, y: top - .12, kind: 'skirt', w2, d2, rise });
    g.push(0, top + rise - .35, 0);
    body(g, { ...o, w: w2, d: d2, h: h2, band: band * .9, wood, wall: o.wall2 || 'shutter', upper: true });
    roofOf(g, { ...o, w: w2, d: d2, y: h2 + band * .9 - .12, kind: o.roof, rise: o.rise || d2 * .52 + .5 });
    g.pop();
  } else {
    body(g, { ...o, band, wood });
    roofOf(g, { ...o, y: o.h + band - .1, kind: o.roof, rise: o.rise || d * .4 + .45 });
  }
  g.pop(); if (F) [F.m, F.t] = keep;
  return g;

  function body(g, q) {
    sync();
    const { w, d, h, band } = q, r = q.r || Math.min(.24, .1 + h * .035), seg = q.lod ? 5 : 8, W = { c: q.wood, m: M.wood, flood: fl }, X = i => -w / 2 + w * i / nx, Z = i => -d / 2 + d * i / nz;
    const col = (x, z) => { if (q.lod === 2 && q.through) { g.push(x, 0, z).box(r * 1.8, h, r * 1.8, { ...W, top: false }).pop(); return; } if (q.lod === 2) { for (const [on, n, a] of [[Math.abs(z) > d / 2 - .01, [0, 0, Math.sign(z)], 0], [Math.abs(x) > w / 2 - .01, [Math.sign(x), 0, 0], 1]]) if (on) { const e = r * .95, y = (s, yy) => a ? [x + n[0] * e, yy, z + s * e] : [x + s * e, yy, z + n[2] * e]; fc(g, [y(-1, 0), y(1, 0), y(1, h), y(-1, h)], n, W); } return; } if (!q.lod && (F || !q.later)) { sync(); (F || g).push(x, 0, z).cyl(r * 1.5, r * 1.35, .16, seg, { c: PAL.stoneLight, m: M.plain, flood: fl }).pop(); } g.push(x, 0, z).cyl(r, r * .92, h, seg, { ...W, top: false }).pop(); };
    for (let i = 0; i <= nx; i++) { col(X(i), d / 2); col(X(i), -d / 2); }
    for (let i = 1; i < nz; i++) { col(-w / 2, Z(i)); col(w / 2, Z(i)); }
    // 네 면의 벽: 앞 · 뒤 · 옆을 따로 정할 수 있음
    const kinds = typeof q.wall === 'string' ? { f: q.wall, b: q.wall === 'door' ? 'plaster' : q.wall, s: q.wall === 'door' ? 'plaster' : q.wall } : q.wall;
    const side = (len, n, kind, ry, off) => {
      g.push(0, 0, 0, ry).push(0, 0, off - r * .6); sync();
      const bw = len / n, y1 = h, rail = z => g.push(0, z, -.02).box(len, .16, .1, W).pop();
      for (let i = 0; i < n; i++) {
        const a = -len / 2 + bw * i + r * .45, b = a + bw - r * .9, k = Array.isArray(kind) ? kind[i % kind.length] : kind;
        if (k === 'door') { const lf = Math.max(2, Math.round((b - a) / .85)); g.quad([a, .12, 0], [b, .12, 0], [b, y1, 0], [a, y1, 0], { c: q.dan ? PAL.green : q.wood, m: M.door, glow: .8, flood: fl * .5 }, [[0, 0], [lf, 0], [lf, 1], [0, 1]]); if (F) leaves(F, a, b, .12, y1, 0, lf, { c: q.dan ? PAL.green : q.wood, m: M.wood, flood: fl * .5 }); }
        else if (k === 'plaster') { g.quad([a, 0, 0], [b, 0, 0], [b, h * .34, 0], [a, h * .34, 0], { c: PAL.brickWarm, m: M.brick, flood: fl }); g.quad([a, h * .34, 0], [b, h * .34, 0], [b, y1, 0], [a, y1, 0], { c: PAL.plaster, m: M.plaster, flood: fl }); if (!q.lod) g.push((a + b) / 2, h * .34, .03).box(b - a, .13, .08, W).pop(); }
        else if (k === 'shutter') { const lf = Math.max(2, Math.round((b - a) / 1.1)); for (let j = 0; j < lf; j++) { const p = a + (b - a) * j / lf + .05, e = a + (b - a) * (j + 1) / lf - .05; g.quad([p, h * .3, 0], [e, h * .3, 0], [e, y1 - .05, 0], [p, y1 - .05, 0], { c: PAL.greenDark, m: M.wood, flood: fl }); if (!q.lod) g.quad([p + (e - p) * .28, h * .48, .02], [e - (e - p) * .28, h * .48, .02], [e - (e - p) * .28, h * .8, .02], [p + (e - p) * .28, h * .8, .02], { c: PAL.red, m: M.plain, flood: fl }); if (F) leaves(F, p, e, h * .3, y1 - .05, .0, 1, { c: PAL.green, m: M.wood, flood: fl }, false); } g.quad([a, 0, 0], [b, 0, 0], [b, h * .3, 0], [a, h * .3, 0], { c: PAL.woodDark, m: M.wood, flood: fl }); g.quad([a, h * .3, -.03], [b, h * .3, -.03], [b, y1, -.03], [a, y1, -.03], { c: PAL.woodDark, m: M.wood, flood: fl }); }
        else if (k === 'rail') { g.push((a + b) / 2, .5, 0).box(b - a, .09, .09, { ...W, bottom: true }).pop(); g.quad([a, .06, 0], [b, .06, 0], [b, .42, 0], [a, .42, 0], { c: PAL.green, m: M.wood, flood: fl }); g.quad([b, .06, -.02], [a, .06, -.02], [a, .42, -.02], [b, .42, -.02], { c: PAL.green, m: M.wood, flood: fl }); if (F) balus(F, a, b, fl); }
      }
      if (kind === 'plaster' && !q.lod) rail(h * .7);
      g.pop().pop();
    };
    side(w, nx, kinds.f, 0, d / 2); side(w, nx, kinds.b, Math.PI, d / 2); side(d, nz, kinds.s, Math.PI / 2, w / 2); side(d, nz, kinds.s2 || kinds.s, -Math.PI / 2, w / 2);
    if (q.upper || kinds.f === 'open' || kinds.f === 'rail') g.push(0, .02, 0).box(w, .1, d, { c: '#b7936a', m: M.wood, flood: fl * .6 }).pop();
    // 기둥 위 단청 띠
    const D = q.dan ? { c: '#d8d8d8', m: M.dan, flood: fl } : { c: q.wood, m: M.wood, flood: fl }, e = .12, bx = w / 2 + e, bz = d / 2 + e, U1 = (len, n) => q.dan ? [[0, 0], [n, 0], [n, 1], [0, 1]] : undefined, un = q.dan ? 2 : 1;
    const DB = (a, b, n) => g.quad([a[0], h, a[1]], [b[0], h, b[1]], [b[0], h + band, b[1]], [a[0], h + band, a[1]], D, U1(0, n));
    DB([-bx, bz], [bx, bz], nx * un); DB([bx, -bz], [-bx, -bz], nx * un); DB([bx, bz], [bx, -bz], nz * un); DB([-bx, -bz], [-bx, bz], nz * un);
    g.face([[-bx, h, -bz], [bx, h, -bz], [bx, h, bz], [-bx, h, bz]], { c: '#7d6a55', m: M.plain, flood: fl * .8 }); // 천장
    sync(); if (F) frieze(F, q, fl);
  }
}

// 난간: 동자기둥 · 하엽 · 돌난대
function balus(F, a, b, fl) {
  const n = Math.max(2, Math.round((b - a) / .42)), W = { c: '#9a4a38', m: M.wood, flood: fl }, G = { c: '#5b9481', m: M.plain, flood: fl };
  for (const z of [.02, -.04]) { const s = z > 0 ? 1 : -1; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, e = .028; fc(F, [[x - e, 0, z + s * .03], [x + e, 0, z + s * .03], [x + e, .5, z + s * .03], [x - e, .5, z + s * .03]], [0, 0, s], W); for (const k of [1, -1]) fc(F, [[x + k * e, 0, z], [x + k * e, 0, z + s * .03], [x + k * e, .5, z + s * .03], [x + k * e, .5, z]], [k, 0, 0], W); } fc(F, [[a, .22, z + s * .02], [b, .22, z + s * .02], [b, .28, z + s * .02], [a, .28, z + s * .02]], [0, 0, s], W); fc(F, [[a, .01, z + s * .035], [b, .01, z + s * .035], [b, .08, z + s * .035], [a, .08, z + s * .035]], [0, 0, s], W); }
  for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n; F.push(x, .42, 0).box(.13, .08, .1, G).pop(); }
}
// 창방 · 평방 · 공포 · 외목도리: 기둥 줄(단청 띠 면)에서 밖으로 0.6m까지. po 2 = 기둥 사이에도 공포, 1 = 기둥 위에만 공포와 사이 화반
function frieze(F, q, fl) {
  const { w, d, h, band: B, over } = q, e = .12, [nx, nz] = q.bays, dan = q.dan, po = q.po || 2, O = (c, m = M.plain) => ({ c, m, flood: fl }), drop = z => .26 * (z + e) / over + .1, top = z => B - drop(z); // top: 서까래 밑
  for (const [len, n, ry, off] of [[w, nx, 0, d / 2], [w, nx, Math.PI, d / 2], [d, nz, Math.PI / 2, w / 2], [d, nz, -Math.PI / 2, w / 2]]) {
    const L = len + e * 2, X = z => L / 2 + z; F.push(0, 0, 0, ry).push(0, h, off + e);
    const strip = (y0, y1, z, o, uv, lo = o, up = lo) => { const x = X(z); F.quad([-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z], o, uv); F.quad([-X(0), y0, 0], [X(0), y0, 0], [x, y0, z], [-x, y0, z], lo); F.quad([-x, y1, z], [x, y1, z], [X(0), y1, 0], [-X(0), y1, 0], up); };
    if (!dan) { // 단청 없는 집: 창방 · 보머리 · 굴도리
      const Wd = O(q.wood, M.wood), Lo = O(mixHex(q.wood, '#4a3428', .3), M.wood); strip(-.17, .05, .05, Wd, undefined, Lo);
      for (let i = 0; i <= n; i++) { const x = -len / 2 + len * i / n; stick(F, [x, Math.min(B - .06, .24), -.05], [x, Math.min(B - .06, .22), .27], .17, .21, Wd, 'tb', O('#c9ab84')); }
      if (B > .24) log(F, [-X(.02), B - .1, .02], [X(.02), B - .1, .02], .09, Wd, null, 3);
      F.pop().pop(); continue;
    }
    const un = po === 2 ? Math.max(1, Math.round(len / n / 1.25)) : 1, N = n * un, U = (v0, v1) => [[0, v0], [n * 2, v0], [n * 2, v1], [0, v1]];
    F.quad([-X(.012), .16, .012], [X(.012), .16, .012], [X(.012), B, .012], [-X(.012), B, .012], O(DAN.wall)); // 포벽
    strip(-.13, .1, .065, O('#d8d8d8', M.dan), U(.01, .29), O(DAN.beamLo)); strip(.1, .175, .16, O('#d8d8d8', M.dan), U(.31, .385), O('#7f3527'), O(DAN.plate)); // 창방 · 평방
    const zP = .4, yP = top(zP) - .075, y0 = .175, S = Math.max(.6, (yP - .06 - y0) / .3); log(F, [-X(zP), yP, zP], [X(zP), yP, zP], .075, O(DAN.beam), null, 4); // 외목도리
    const arm = (x, r, c, y, hh) => { F.push(x, y, 0, -Math.PI / 2); slab(F, [[0, 0], [r * .72, 0], [r + .1, hh * .72], [r + .04, hh], [0, hh]], .085, O(c), O(DAN.tip)); F.pop(); }, cross = (x, z, y, ww, hh, c) => { stick(F, [x - ww / 2, y + hh, z], [x + ww / 2, y + hh, z], .08, hh, O(c), 'ab', O(DAN.tip)); };
    for (let i = 0; i <= N; i++) {
      const x = -len / 2 + len * i / N, col = i % un === 0; F.push(x, y0, .06).box(.27, .065 * S, .24, O(DAN.block)).pop(); // 주두
      arm(x, .24, DAN.arm, y0 + .065 * S, .1 * S); cross(x, .16, y0 + .075 * S, .5, .075 * S, DAN.arm2); for (const s of [-.2, .2]) F.push(x + s, y0 + .15 * S, .16).box(.1, .045 * S, .1, O(DAN.block)).pop();
      arm(x, .42, DAN.arm, y0 + .175 * S, .11 * S); cross(x, .33, y0 + .185 * S, .62, .07 * S, DAN.arm2);
      if (col) stick(F, [x, top(.3) - .02, 0], [x, top(.5) - .02, .5], .17, Math.min(.2, top(.3) - .02 - y0 - .28 * S + .1), O(DAN.arm), 'b', O(DAN.tip)); // 보머리
      if (po === 1 && i < N) { const m = x + len / N / 2; F.push(m, y0, .05); slab(F, [[-.3, 0], [.3, 0], [.22, .1], [.34, .2], [.16, .27], [-.16, .27], [-.34, .2], [-.22, .1]], .07, O(DAN.arm), O(DAN.tip)); F.push(0, .06, .05).box(.16, .14, .02, O(DAN.plate)).pop(); F.pop(); } // 화반
    }
    F.pop().pop();
  }
  const k = typeof q.wall === 'string' ? q.wall : q.wall.f; if (dan && (q.beams || k === 'open' || k === 'rail')) { // 트인 집: 들보와 종보
    for (let i = 1; i < nx; i++) { const x = -w / 2 + w * i / nx; stick(F, [x, h, -d / 2], [x, h, d / 2], .26, .3, O(DAN.beam)); for (const s of [1, -1]) fc(F, [[x - .14, h - .31, s * (d / 2 - .25)], [x + .14, h - .31, s * (d / 2 - .25)], [x + .14, h - .31, s * (d / 2 - .55)], [x - .14, h - .31, s * (d / 2 - .55)]], [0, -1, 0], O(DAN.tip)); }
    for (const s of [1, -1]) stick(F, [-w / 2, h, s * d / 2], [w / 2, h, s * d / 2], .2, .2, O(DAN.beamLo)); stick(F, [-w / 2, h, 0], [w / 2, h, 0], .2, .2, O(DAN.plate)); const m = Math.round(w / .9); for (let i = 1; i < m; i++) { const x = -w / 2 + w * i / m; fc(F, [[x - .03, h - .02, -d / 2], [x + .03, h - .02, -d / 2], [x + .03, h - .02, d / 2], [x - .03, h - .02, d / 2]], [0, -1, 0], O(DAN.beam)); }
  }
}

// 지붕 하나: kind 팔작 · 우진각 · 맞배 · 사모 · skirt(두 층 건물의 아래 지붕)
export function roofOf(g, o) {
  const { w, d, y, kind, rise, over, flood: fl = .5 } = o, rf = o.dark ?? 1, lod = o.lod || 0, W = w / 2 + over, D = d / 2 + over, L = o.lift ?? Math.min(.75, .22 + over * .26), cv = o.bow ?? .22, gb = kind === '맞배', ns = gb ? lod ? 2 : 6 : lod ? 4 : 14, nt = lod ? 2 : gb ? 5 : 6, wr = f => lod ? (s, t) => { const k = s * 2 - 1; return f((Math.sign(k) * Math.abs(k) ** .45 + 1) / 2, t); } : f;
  const skirt = kind === 'skirt', gab = kind === '맞배', pal = kind === '팔작', tg = pal ? .46 : 0;
  const Rl = gab ? w / 2 + Math.min(1, over * .8) : pal ? Math.max(.4, w / 2 - d * .1) : kind === '사모' ? .05 : Math.max(.3, W - D * .92);
  const w0 = skirt ? o.w2 / 2 : 0, d0 = skirt ? o.d2 / 2 : 0;
  const F = lod ? null : o.fine || null, fk = F && [F.m, F.t], tc = o.tileC || tileTone((g.t || [0])[0], (g.t || [0, 0, 0])[2]); if (F) { F.m = g.m; F.t = g.t; }
  const T = { c: tc, m: M.tile, flood: fl * rf * .35 };
  const p = t => Math.pow(1 - t, 1.32), hx = t => gab ? Rl : skirt ? w0 + (W - w0) * t : pal ? (t <= tg ? Rl : Rl + (W - Rl) * (t - tg) / (1 - tg)) : Rl + (W - Rl) * t, hz = t => d0 + (D - d0) * t;
  const slope = Math.hypot(D - d0, rise), Y = (s, t) => y + rise * p(t) + (gab ? 0 : L * Math.pow(Math.abs(s), 4.5) * t * t) + (skirt ? 0 : .22 * Math.pow(Math.abs(s), 3) * (1 - t) * (1 - t));
  const c2 = t => gab ? 0 : cv * t * t, sg = s => s * 2 - 1;
  const front = sd => (s, t) => { s = sg(s); return [s * (hx(t) + c2(t)) * sd, Y(s * Math.min(1, (hx(t) + .01) / W) ** (pal && t < tg ? 0 : 1), t), sd * (hz(t) + c2(t) * Math.abs(s) ** 3)]; };
  const uvF = (s, t) => [sg(s) * hx(t), (1 - t) * slope], sideF = sd => (s, t0) => { s = sg(s); const t = tg + (1 - tg) * t0; return [sd * (hx(t) + c2(t) * Math.abs(s) ** 3), Y(s, t), -s * (hz(t) + c2(t)) * sd]; }, uvS = (s, t0) => { const t = tg + (1 - tg) * t0; return [sg(s) * hz(t), (1 - t) * slope]; };
  for (const sd of [1, -1]) {
    g.grid(wr(front(sd)), ns, nt, T, wr(uvF));
    if (!gab) g.grid(wr(sideF(sd)), lod ? 4 : Math.max(3, Math.round(ns * D / W)), nt, T, wr(uvS));
  }
  // 처마 밑면
  const sof = { c: '#c9a27c', m: o.dan === false ? M.wood : M.rafter, flood: fl }, yi = y + .1, drop = .16;
  const E = (sd, side) => (s, t) => { const P = side ? sideF(sd)(s, 1) : front(sd)(s, 1), k = sg(s), a = side ? w / 2 : k * w / 2 * sd, b = side ? -k * d / 2 * sd : d / 2 * sd, I = side ? [a * sd, yi, b] : [a, yi, b]; return [P[0] + (I[0] - P[0]) * t, P[1] - drop + (I[1] - P[1] + drop) * t, P[2] + (I[2] - P[2]) * t]; };
  if (o.sof === false) g.face([[-W + .1, yi - .1, -D + .1], [W - .1, yi - .1, -D + .1], [W - .1, yi - .1, D - .1], [-W + .1, yi - .1, D - .1]], sof); else for (const sd of [1, -1]) {
    g.grid(wr(E(sd, 0)), ns, 1, sof, wr((s, t) => [sg(s) * W, t]));
    if (!gab) g.grid(wr(E(sd, 1)), lod ? 4 : Math.max(3, Math.round(ns * D / W)), 1, sof, wr((s, t) => [sg(s) * D, t]));
    // 처마 끝 띠
    const lip = { c: o.dan === false ? '#6d5442' : '#7c4331', m: M.plain, flood: fl };
    g.grid(wr((s, t) => { const P = front(sd)(s, 1); return [P[0], P[1] - drop * t, P[2]]; }), ns, 1, lip);
    if (!gab) g.grid(wr((s, t) => { const P = sideF(sd)(s, 1); return [P[0], P[1] - drop * t, P[2]]; }), lod ? 4 : Math.max(3, Math.round(ns * D / W)), 1, lip);
  }
  // 옆 합각 · 박공
  const rc = o.ridge === 'white' ? PAL.ridge : mixHex(tc, '#3b3e42', .5), R = { c: rc, m: M.plain, flood: fl * rf * .5, topO: { c: PAL.tileDark, m: M.plain, flood: fl * rf * .3 } };
  if (pal || gab) for (const sd of [1, -1]) {
    const t1 = pal ? tg : 1, x = sd * (Rl - (pal ? .32 : Math.min(1, over * .8))), n = lod ? 2 : 6, A = [];
    for (let i = 0; i <= n; i++) { const t = t1 * i / n; A.push([t, y + rise * p(t) - .06]); }
    const yb = pal ? y + rise * p(tg) - .1 : y - .1, wall = { c: pal ? o.gable || PAL.brickWarm : o.dan === false ? PAL.plaster : PAL.plaster, m: pal ? M.brick : M.plaster, flood: fl * .7 };
    for (let i = 0; i < n; i++) for (const k of [1, -1]) { const a = [x, A[i][1], k * hz(A[i][0])], b = [x, A[i + 1][1], k * hz(A[i + 1][0])], a0 = [x, yb, a[2]], b0 = [x, yb, b[2]]; g.face(sd * k > 0 ? [a0, a, b, b0] : [a0, a, b, b0].reverse(), wall); }
    if (gab && !lod) { const x0 = sd * (w / 2 - .02), x1 = sd * (Rl - .02), U = { c: o.dan === false ? '#a07a58' : '#b98a68', m: M.wood, flood: fl * .8 }; for (let i = 0; i < n; i++) for (const k of [1, -1]) { const q = j => [A[j][1] - .06, k * hz(A[j][0])], a = q(i), b = q(i + 1); fc(g, [[x0, a[0], a[1]], [x1, a[0], a[1]], [x1, b[0], b[1]], [x0, b[0], b[1]]], [0, -1, 0], U); } } // 옆으로 내민 지붕의 밑면
    // 박공 널(나무 테두리)
    const bw = { c: o.dan === false ? mixHex(o.wood || '#7d5b43', '#5b3f2f', .22) : PAL.wood, m: M.wood, flood: fl };
    for (let i = 0; i < n; i++) for (const k of [1, -1]) { const X = sd * (Rl - .02), a = [X, A[i][1], k * hz(A[i][0])], b = [X, A[i + 1][1], k * hz(A[i + 1][0])], q = Math.min(.42, rise * .3), f = [a, b, [b[0], b[1] - q, b[2]], [a[0], a[1] - q, a[2]]]; g.face(sd * k > 0 ? f : f.slice().reverse(), bw); g.face(sd * k > 0 ? f.slice().reverse() : f, bw); }
  }
  // 마루
  const CHWI = [[-.34, -.1], [.2, -.1], [.3, .12], [.24, .34], [.34, .58], [.3, .82], [.12, .96], [-.08, .9], [.06, .76], [.02, .6], [-.16, .5], [-.34, .3]], MANG = [[-.4, -.12], [.2, -.12], [.34, .3], [.22, .36], [.02, .12], [-.4, .02]]; // 취두 · 망와 옆모습
  const YR = s => Y(s * (pal ? 1 : Math.min(1, (Rl + .01) / W)), 0); // 용마루 밑이 지붕면과 떨어지지 않게
  const rw = lod ? .34 : .4, rh = o.ridge === 'white' ? .62 : .42, N = lod ? 2 : 8;
  if (!skirt && kind !== '사모') {
    for (let i = 0; i < N; i++) { const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1, P = s => [s * Rl, YR(s) - .08, 0]; g.bar(P(a), P(b), rw, rh, { ...R, open: lod > 1 || i > 0 && i < N - 1 }); }
    for (const sd of [1, -1]) { const K = { c: o.ridge === 'white' ? '#5f6466' : mixHex(tc, '#3a3d40', .45), m: M.plain, flood: fl * rf * .4 }; g.push(sd * (Rl - .16), YR(1) + rh - .12, 0, sd > 0 ? 0 : Math.PI); if (lod > 1 && o.ridge !== 'white') slab(g, [[-.4, -.1], [.22, -.12], [.32, .36]], .34, K); else if (lod) g.box(.36, .44, .32, K); else if (o.ridge === 'white') slab(g, CHWI, .3, K); else slab(g, MANG, .34, K); g.pop(); }
  }
  if (!gab) for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const Q = t => { const h = hx(t) + c2(t) - .04; return [sx * h, Y(1, t) - .34, sz * (hz(t) + c2(t) - .04)]; };
    if (pal) for (let i = 0, q = lod > 1 ? 1 : 3; i < q; i++) { const a = tg * i / q, b = tg * (i + 1) / q, K = t => [sx * (Rl - .18), y + rise * p(t) - .06, sz * hz(t)]; g.bar(K(a), K(b), rw * .85, rh * .8, { ...R, open: i < q - 1 || lod > 1 }); }
    const n = lod ? 2 : 5;
    for (let i = 0; i < n; i++) g.bar(Q(tg + (1 - tg) * i / n), Q(tg + (1 - tg) * (i + 1) / n), rw * .8, rh * .72 + .24, { ...R, open: i < n - 1 || lod > 1 });
    if (o.jap && !lod) for (let i = 0; i < o.jap; i++) { const q = Q(.74 + .2 * i / o.jap), J = { c: '#6f7072', m: M.plain, flood: fl * rf * .4 }; g.push(q[0], q[1] + rh * .72 + .24, q[2]).box(.15, F || o.later ? .2 : .3, .15, J).pop(); if (F) { F.push(q[0], q[1] + rh * .72 + .44, q[2], Math.atan2(sx, sz)).cyl(.075, .05, .14, 5, J).push(0, .02, .07).box(.05, .05, .07, J).pop().pop(); } } // 잡상
  }
  if (F) { eaves(); ridges(); [F.m, F.t] = fk; }
  if (o.ribs && !lod) { const m = g.m, t = g.t || [0, 0, 0]; (o.ribs.todo = o.ribs.todo || []).push([t, () => ribs(o.ribs, m, t)]); } // 처음 가까이 갈 때 만듦(Near가 부름)
  if (kind === '사모') g.push(0, y + rise - .1, 0).cyl(.34, .16, .55, 8, { c: PAL.ridgeDark, m: M.plain, flood: fl * rf * .4 }).pop();
  return g;

  // 수키와 줄: 기와 무늬의 골 간격(0.38m)에 맞춰 도톰하게. o.ribs로 받은 묶음에 넣음(아주 가까이에서만 켬)
  function ribs(F, gm, gt) {
    const kk = [F.m, F.t], R = .072, sg3 = 3; F.m = gm; F.t = gt; const tube = (P, uv) => { const base = F.p.length / 3; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], [, S, V] = axes(a, b); for (let j = 0; j <= sg3; j++) { const t = Math.PI * j / sg3, c = Math.cos(t), sn = Math.sin(t), n = [S[0] * c + V[0] * sn, S[1] * c + V[1] * sn, S[2] * c + V[2] * sn], q = mv(p, n, R); q[1] -= .012; F.v(F.pt(q), F.dir(n), [uv[i][0] + c * .045, uv[i][1]], T); } }); for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < sg3; j++) { const a = base + i * (sg3 + 1) + j, b = a + sg3 + 1; F.i.push(a, b + 1, a + 1, a, b, b + 1); } };
    for (const sd of [1, -1]) for (const side of gab ? [0] : [0, 1]) { const H0 = side ? hz : hx, W0 = side ? D : W, f = side ? sideF(sd) : front(sd), q = Math.floor((W0 - .06) / .38);
      for (let i = -q; i <= q; i++) { const u = i * .38, P = [], uv = [], n = 4; let t0 = side ? tg : 0; if (H0(t0) < Math.abs(u) + .1) { let a = t0, b = 1; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (H0(m) < Math.abs(u) + .1) a = m; else b = m; } t0 = b; } if (t0 > .96) continue; const m = Math.max(1, Math.round((1 - t0) * n)); for (let k = 0; k <= m; k++) { const t = t0 + (.985 - t0) * k / m, s = (u / H0(t) + 1) / 2; P.push(f(s, side ? (t - tg) / (1 - tg) : t)); uv.push([u, (1 - t) * slope]); } tube(P, uv); } }
    [F.m, F.t] = kk;
  }
  // 처마: 둥근 서까래 · 네모 부연 · 평고대 · 막새 · 추녀
  function eaves() {
    const dan = o.dan !== false, wd = o.wood || '#8a5a40', O = (c, m = M.plain) => ({ c, m, flood: fl }), r = Math.min(.088, .05 + over * .028), body = O(dan ? DAN.raf : mixHex(wd, '#c9a27c', .35), dan ? M.plain : M.wood), end = O(DAN.rafEnd), cap = O(dan ? DAN.cap : '#d3b48c'), bu = O(dan ? DAN.bu : mixHex(wd, '#c9a27c', .2), dan ? M.plain : M.wood), buC = O(dan ? DAN.buCap : '#d3b48c'), two = dan && over > .8, tE = two ? .36 : .05, pit = dan ? .46 : .55; // 단청 없는 집은 홑처마
    const mk = { c: mixHex(tc, '#a9a69c', .42), m: M.plain, flood: fl * rf * .45 }, am = { c: mixHex(tc, '#8f8d86', .25), m: M.plain, flood: fl * rf * .45 }, rib = { ...T };
    const sides = []; for (const sd of [1, -1]) { sides.push([E(sd, 0), front(sd), W, [0, 0, sd]]); if (!gab) sides.push([E(sd, 1), sideF(sd), D, [sd, 0, 0]]); }
    for (const [e, P, R, out] of sides) {
      const at = u => (u / R + 1) / 2, n = Math.floor((R - .12) / pit - .5);
      for (let i = -n - 1; i <= n; i++) { const s = at((i + .5) * pit), a = e(s, .97), b = e(s, tE), m = e(s, Math.min(.9, tE + .2)); if (dan) { log(F, a, m, r, body, null, 3); log(F, m, b, r, end, cap, 3); } else log(F, a, b, r, body, cap, 3); if (two) stick(F, mv(e(s, tE + .08), [0, 1, 0], .01), mv(e(s, .02), [0, 1, 0], .01), r * 1.15, r * 1.25, bu, 'b', buC); }
      const N = o.dan === false ? 8 : 14; if (two) for (let i = 0; i < N; i++) { const a = e(i / N, tE - .015), b = e((i + 1) / N, tE - .015); stick(F, a, b, .05, .05, O(dan ? DAN.plate : mixHex(wd, '#5b3f2f', .4))); } // 초매기 평고대
      const q = Math.floor((R - .05) / .38), H1 = mv; for (let i = -q; i <= q; i++) { // 수막새 · 암막새: 기왓골 간격 0.38m에 맞춤
        const s = at(i * .38), p = P(s, 1), p1 = P(s, .94), d = unit([p[0] - p1[0], p[1] - p1[1], p[2] - p1[2]]), z = H1(p, d, .075); log(F, H1(p, d, -.16), z, .085, rib, null, dan ? 3 : 2, true, (k, c) => [i * .38 + c * .05, .4 - k * .2]);
        const S = unit([-out[2], 0, out[0]]), U = [0, 1, 0], c = H1(z, U, -.012), V = []; for (let j = 0; j < 6; j++) { const t = (j + .5) / 6 * Math.PI * 2; V.push(mv(mv(c, S, Math.cos(t) * .092), U, Math.sin(t) * .092)); } fc(F, V, out, mk);
        if (i < q) { const s2 = at((i + .5) * .38), w = P(s2, 1), a = mv(mv(w, out, .05), S, .125), b = mv(mv(w, out, .05), S, -.125), y1 = -.035; fc(F, [mv(a, U, .01), mv(b, U, .01), mv(b, U, y1 - .02), mv(mv(w, out, .05), U, y1 - .06), mv(a, U, y1 - .02)], out, am); fc(F, [mv(a, U, .01), mv(b, U, .01), mv(b, out, -.09), mv(a, out, -.09)], U, am); }
      }
    }
    if (!gab) for (const sx of [1, -1]) for (const sz of [1, -1]) { // 추녀 · 사래 · 토수
      const s = sx * sz > 0 ? 1 : 0, a = E(sz, 0)(s, 1), b = E(sz, 0)(s, 0), m = [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3, (a[2] + b[2] * 2) / 3]; stick(F, a, m, .2, .27, O(dan ? DAN.arm : wd, dan ? M.plain : M.wood), 'b', cap); stick(F, mv(m, unit([sx, 0, sz]), -.2), mv(b, unit([sx, 0, sz]), .04), .16, .19, O(dan ? DAN.arm : wd, dan ? M.plain : M.wood), 'tb', O('#77787a'));
      if (dan && o.ridge === 'white') { const t = mv(b, [0, -1, 0], .22); F.push(t[0], t[1] - .2, t[2]).cyl(.075, .04, .13, 6, O('#6d6a50', M.metal)).push(0, -.12, 0).box(.09, .08, .012, O('#6d6a50', M.metal)).pop().pop(); } // 풍경
    }
    if (gab) for (const sd of [1, -1]) for (const t of [.02, .5, 1]) for (const k of t < .1 ? [0] : [1, -1]) { const z = k * (t === 1 ? d / 2 : hz(t)), yy = t === 1 ? y - .02 : y + rise * p(t) - .16; stick(F, [sd * (w / 2 - .1), yy, z], [sd * (Rl - .06), yy, z], .19, .22, O(dan ? DAN.arm : wd, dan ? M.plain : M.wood), 'b', cap); } // 도리 뺄목
  }
  // 마루: 적새 층 · 덮은 수키와 · 용두 · 합각 무늬
  function ridges() {
    const white = o.ridge === 'white', hi = { c: mixHex(rc, white ? '#c9c2b4' : '#8c8d8a', white ? .6 : .38), m: M.plain, flood: fl * rf * .5 }, co = { c: mixHex(tc, '#35393d', .35), m: M.plain, flood: fl * rf * .3 };
    const coat = (a, b, wd, h, y0 = 0) => { const lay = white ? [.1, h - .1] : [.09, .2, h - .1]; for (const v of lay) if (v < h) F.bar([a[0], a[1] + v + y0, a[2]], [b[0], b[1] + v + y0, b[2]], wd + .055, .032, { ...hi, open: true }); log(F, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], .11, co, null, 3, true); };
    if (!skirt && kind !== '사모') for (let i = 0; i < N; i++) { const f = s => [s * Rl, YR(s) - .08, 0]; coat(f(i / N * 2 - 1), f((i + 1) / N * 2 - 1), rw, rh); }
    if (!gab) for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const Q = t => { const h = hx(t) + c2(t) - .04; return [sx * h, Y(1, t) - .34, sz * (hz(t) + c2(t) - .04)]; }, hh = rh * .72 + .24, n = 5, kk = { c: white ? '#6a6d6e' : mixHex(tc, '#3a3d40', .3), m: M.plain, flood: fl * rf * .4 };
      for (let i = 0; i < n; i++) { const a = Q(tg + (1 - tg) * i / n), b = Q(tg + (1 - tg) * (i + 1) / n); for (const v of [hh - .2, hh - .09]) F.bar([a[0], a[1] + v, a[2]], [b[0], b[1] + v, b[2]], rw * .8 + .055, .032, { ...hi, open: true }); log(F, [a[0], a[1] + hh, a[2]], [b[0], b[1] + hh, b[2]], .1, co, null, 3, true); }
      const q = Q(.985); F.push(q[0], q[1] + hh - .24, q[2], Math.atan2(-sz, sx)); slab(F, [[-.1, 0], [.14, 0], [.26, .4], [.14, .46], [-.02, .24], [-.1, .22]], .25, kk); F.pop(); // 추녀마루 망와
      if (pal) { const K = t => [sx * (Rl - .18), y + rise * p(t) - .06, sz * hz(t)]; for (let i = 0; i < 3; i++) coat(K(tg * i / 3), K(tg * (i + 1) / 3), rw * .85, rh * .8); const e = K(tg); F.push(e[0], e[1] + rh * .5, e[2], sz > 0 ? -Math.PI / 2 : Math.PI / 2); slab(F, [[-.2, 0], [.2, -.06], [.36, .12], [.26, .2], [.34, .36], [.16, .42], [.02, .3], [-.2, .26]], .26, kk); F.pop(); } // 내림마루 끝 용두
    }
    if (pal) for (const sd of [1, -1]) { // 합각: 전돌 바탕에 둥근 무늬와 줄, 지네철
      const x = sd * (Rl - .32 + .025), yb = y + rise * p(tg), HH = rise - (yb - y), cy = yb + HH * .34, rr = Math.min(HH * .2, .42), lt = { c: '#ddd3c0', m: M.plain, flood: fl * .7 }, ring = (R0, R1, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; fc(F, [[x, cy + Math.sin(a) * R0, Math.cos(a) * R0], [x, cy + Math.sin(b) * R0, Math.cos(b) * R0], [x, cy + Math.sin(b) * R1, Math.cos(b) * R1], [x, cy + Math.sin(a) * R1, Math.cos(a) * R1]], [sd, 0, 0], lt); } };
      if (HH > .8) { ring(rr * .8, rr, 12); ring(rr * .28, rr * .42, 8); for (const v of [.06, .14]) { const hw = hz(tg) * (1 - v * 1.35) - .3; fc(F, [[x, yb + HH * v, -hw], [x, yb + HH * v, hw], [x, yb + HH * v + .035, hw], [x, yb + HH * v + .035, -hw]], [sd, 0, 0], lt); } }
      const X = sd * (Rl + .0), ir = { c: '#3f3a36', m: M.plain, flood: fl * .6 }; for (const v of [.12, .3]) fc(F, [[X, y + rise - .14 - v * 1.2, -.42 + v * .5], [X, y + rise - .14 - v * 1.2, .42 - v * .5], [X, y + rise - .2 - v * 1.2, .42 - v * .5], [X, y + rise - .2 - v * 1.2, -.42 + v * .5]], [sd, 0, 0], ir);
    }
  }
}

// 다른 파일에서도 쓰는 도구
export const parts = { fc, stick, log, slab };

// ───────── 밤 불빛 점: 등롱 · 횃불 · 먼 창 ─────────
// L [[x, y, z, 반지름, 종류(0 등롱 · 1 횃불 · 2 호롱불 창)], …]. 멀어져도 2픽셀쯤에서 크기가 멈춰 점으로 남음. era 1 옛날에만 · -1 지금만 · 0 둘 다
export function glints(L, era = 0) {
  const g = new THREE.InstancedBufferGeometry(), n = L.length, P = new Float32Array(n * 4), K = new Float32Array(n * 2); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  L.forEach((q, i) => { P.set(q.slice(0, 4), i * 4); K[i * 2] = q[4] || 0; K[i * 2 + 1] = (Math.sin(q[0] * 12.99 + q[2] * 78.23) * 437.58 % 1 + 1) % 1; }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 2)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamp: U.lamp, uTime: U.time, uEra: U.era },
    vertexShader: `attribute vec4 iP; attribute vec2 iK; varying vec3 vC; varying vec2 vQ; varying vec3 vK; uniform float uLamp, uTime; uniform vec4 uEra;
      float oldK( vec2 p ) { if ( uEra.z < 1. ) return 1. - uEra.w; if ( uEra.z > 2900. ) return uEra.w; float i = 1. - smoothstep( uEra.z - 170., uEra.z, distance( p, uEra.xy ) ); return mix( 1. - i, i, uEra.w ); }
      void main() { vec4 v = viewMatrix * vec4( iP.xyz, 1. ); float d = length( v.xyz ), s = max( iP.w, d * ( iK.x > 1.5 ? .0034 : .003 ) ), far = iP.w / s; v.xyz += normalize( - v.xyz ) * ( min( .4, d * .1 ) + ( iK.x > 1.5 ? 7. * smoothstep( 160., 340., d ) : .8 * smoothstep( 60., 220., d ) ) ); v.xy += position.xy * s; vQ = position.xy;
        float e = ${era > 0 ? 'oldK( iP.xz )' : era < 0 ? '1. - oldK( iP.xz )' : '1.'}, t = uTime * .9 + iK.y * 40.; vK = vec3( iK.x, far, sin( t ) * .6 + sin( t * 1.7 ) * .4 );
        vC = ( iK.x < .5 ? vec3( 1., .66, .36 ) * .62 : iK.x < 1.5 ? vec3( 1., .58, .24 ) * ( .92 + .06 * vK.z ) : vec3( 1., .68, .36 ) * mix( .4, 1.35, smoothstep( 80., 300., d ) ) ) * uLamp * e * mix( iK.x > 1.5 ? .75 : .42, 1., far ); gl_Position = projectionMatrix * v; if ( uLamp * e < .01 ) gl_Position = vec4( 0., 0., 9., 1. ); }`,
    fragmentShader: `varying vec3 vC; varying vec2 vQ; varying vec3 vK; void main() { float r = length( vQ ), a = max( 0., 1. - r ); vec3 c = vC * ( a * a * a * .5 + pow( a, 9. ) * ( vK.x < .5 ? .5 : .9 ) );
      if ( vK.x > .5 && vK.x < 1.5 && vK.y > .3 ) { float y = vQ.y * 2.6 + .5, w = .2 * smoothstep( -.12, .25, y ) * ( 1. - smoothstep( .2, 1.45, y ) ), x = vQ.x * 2.6 - vK.z * .12 * max( 0., y ); float f = smoothstep( w, w * .3, abs( x ) ) * step( .002, w ); c += mix( vec3( 1., .42, .1 ), vec3( 1.5, 1.1, .55 ), f * ( 1. - y * .6 ) ) * f * length( vC ) * 1.1 * vK.y; }
      gl_FragColor = vec4( c, 1. ); }` })); m.frustumCulled = false; m.renderOrder = 19; m.visible = false; m.name = 'glints'; return m;
}
