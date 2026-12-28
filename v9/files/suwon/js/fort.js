// 수원화성 성곽: 성벽 5km와 시설 전부. 자리와 높이는 data/fort.json
// 제자리 좌표: +z = 성 밖, +x = 밖을 볼 때 왼쪽. 선은 시계 방향(진행 방향 왼쪽이 성 밖)
const T_IN = 4.6, PT = .75, PD = .6; // 산책길 안쪽 끝, 여장 두께, 여장이 물러난 거리

export const buildFort = ctx => build(ctx);
// 1796년에만 있던 것: 팔달문 양옆 성벽 · 남공심돈 · 남암문 · 남동적대 · 남서적대. 땅에서 솟는 재질을 씀
export const buildFort1796 = ctx => build(ctx, true);
async function build(ctx, era) {
  const { THREE, Geo, PAL, M, MAT, U, H, hanok: hanok0, roofOf, mesh, patch, mixHex, RISE, riseDepth, melt } = ctx, D1 = await (await fetch('data/fort.json')).json(), D = era ? { walk: [], flags: [], loop: [], ...D1.old } : D1;
  const C = { // 성곽에서만 쓰는 색
    wall: '#d2c19f', cut: '#c6bcaa', band: '#ddd3bf', par: '#b9b1a3', cap: '#8d8983', capTop: '#aaa59b', capLight: '#cfc8ba', brick: '#989189', brickDark: '#837d77', path: '#cfb891', step: '#c2b7a3', dark: '#38332f', iron: '#4b4640'
  };
  const O = {
    wall: { c: C.wall, m: M.stone, k: 1.2 }, cut: { c: C.cut, m: M.stone }, band: { c: C.band, m: M.stone }, par: { c: C.par, m: M.stone, k: 2.3 }, brick: { c: C.brick, m: M.brick }, brickP: { c: C.brick, m: M.brick, k: 1 },
    lip: { c: C.band, m: M.plain }, cap: { c: C.cap, m: M.plain }, capTop: { c: C.capTop, m: M.plain }, capLight: { c: C.capLight, m: M.plain }, path: { c: C.path, m: M.plain }, step: { c: C.step, m: M.plain }, dark: { c: C.dark, m: M.plain }
  };
  let LV = 0, lamps = 0; const [A0, A1, B0, B1, N0, N1] = [230, 300, 800, 920, 95, 140], LC = [{}, {}, {}], LB = [{}, {}, {}], climbs = []; // 거리 단계: 0 가까이 · 1 중간(260m~) · 2 멀리(850m~)
  const group = new THREE.Group(), keep = [], holes = [], steps = [];
  const cell = (box, x, z) => { const k = Math.floor((x + 1000) / 250) + '_' + Math.floor((z + 1000) / 250); return box[k] || (box[k] = new Geo()); };
  const G = (x, z) => cell(LC[LV], x, z), B = (x, z) => cell(LB[LV], x, z), few = N => LV ? N > 30 ? (LV > 1 ? 16 : 24) : N > 20 ? (LV > 1 ? 8 : 16) : 8 : N;
  const TILE = '#6c6964', lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));

  // ───────── 가까이에서만 켜는 묶음(125m 칸) ─────────
  const rel = {}, fine = {}, modern = {}, sign = new Geo(), nearIn = (box, x, z) => { const k = Math.floor((x + 1000) / 125) + '_' + Math.floor((z + 1000) / 125); return box[k] || (box[k] = new Geo()); };
  const RL = (x, z) => nearIn(rel, x, z), FN = (x, z) => nearIn(fine, x, z), FM = (x, z) => nearIn(modern, x, z); // rel = 돌의 요철(그림자 없음), fine = 문짝 · 처마 부재(그림자 있음), modern = 지금만 있는 것(난간 줄 · 안내판)
  // 밤 조명을 다시 매김: 지붕은 어둡게, 기둥 · 단청은 밝게, 아래를 보는 처마 밑 · 천장은 스스로도 빛나게. from = 새로 넣은 점의 첫 번호, k = 세기
  const relight = (g, from, k) => { const f = g.f, n = g.n; for (let i = from; i < f.length / 4; i++) { const m = f[i * 4], r = f[i * 4 + 2] / 255, ny = n[i * 3 + 1]; let l, w = f[i * 4 + 1] / 255; if (m === M.tile) l = .12; else if (r < .42) l = .05; else if (r < .47) l = .22; else if (m === M.door) l = .5; else if (r < .55) l = .05; else if (r < .77) l = m === M.wood ? .7 : ny > .7 ? .3 : .28; else { l = ny < -.35 || m === M.dan ? 1 : m === M.plain && PSL.every((v, k) => Math.abs(g.c[i * 3 + k] - v) < 1e-3) ? .3 : .8; if (!w) w = ny < -.35 ? GLOW.under : m === M.dan ? GLOW.dan : GLOW.wood; } f[i * 4 + 1] = Math.round(w * 255 * (w === .8 ? 1 : k)); f[i * 4 + 2] = Math.round(l * 255 * k); f[i * 4 + 3] = 1; } };
  const PSL = (() => { const q = new Geo(); q.v([0, 0, 0], [0, 1, 0], [0, 0], { c: PAL.stoneLight }); return q.c.slice(0, 3); })(); // 주춧돌 색: 기둥보다 튀지 않게 낮춤
  const GLOW = { under: .42, dan: .3, wood: .03 }, lit = (g, F, k, fn) => { const a = g.f.length / 4, b = F ? F.f.length / 4 : 0, r = fn(); relight(g, a, k); if (F) relight(F, b, k); return r; };
  const hanok = (g, o) => { const t = g.t || [0, 0, 0], F = LV ? null : FN(t[0], t[2]); return lit(g, F, o.lamp ?? 1, () => hanok0(g, LV ? { ...o, lod: 1, flood: 1 } : { fine: F, ...o, flood: 1 })); };

  // ───────── 바탕 도구 ─────────
  // 네모 하나. P = 겉에서 반시계 네 점(이 자리 좌표), uv 네 개, fl = 점마다 조명, N = 법선 하나 또는 네 개
  const nor = (a, b, c) => { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  function quad(g, P, o, uv, fl, N) {
    const flat = N ? null : nor(P[0], P[1], P[2]), n0 = g.p.length / 3, w = { c: o.c, m: o.m, glow: o.glow, flood: o.flood || 0 }, pool = o.pool ? Math.round(GAP * 10 * (o.k || 1)) : 0;
    for (let i = 0; i < P.length; i++) { if (fl) w.flood = Array.isArray(fl) ? fl[i] : fl; g.v(g.pt(P[i]), g.dir(N ? (Array.isArray(N[0]) ? N[i] : N) : flat), uv[i], w); if (pool) g.f[g.f.length - 1] = pool; }
    for (let i = 1; i < P.length - 1; i++) g.i.push(n0, n0 + i, n0 + i + 1);
  }
  const lean = (g, i0, k) => { // i0번 점부터 위로 갈수록 가운데로 k만큼 기울임(돌 육축의 물매)
    const [c, s] = g.m, t = g.t || [0, 0, 0];
    for (let i = i0; i < g.p.length / 3; i++) { const X = g.p[i * 3] - t[0], y = g.p[i * 3 + 1] - t[1], Z = g.p[i * 3 + 2] - t[2]; let a = c * X - s * Z, b = s * X + c * Z; if (y <= 0) continue; b -= Math.sign(b) * Math.min(Math.abs(b), k * y); g.p[i * 3] = c * a + s * b + t[0]; g.p[i * 3 + 2] = -s * a + c * b + t[2]; }
  };
  const prof = (f, b = .55) => f <= 0 ? 0 : b * (1 - (1 - Math.min(1, f)) ** 2); // 성벽 물매: 아래는 눕고 위는 곧음

  // ───────── 도드라진 돌 ─────────
  // 무늬 1번의 돌 나누기를 화면 계산과 똑같이(32비트) 따라 해서, 그림 속 돌과 도형의 줄눈이 맞음
  const f3 = Math.fround, fra = v => f3(v - Math.floor(v)), h21 = (a, b) => { let x = fra(f3(f3(a) * f3(123.34))), y = fra(f3(f3(b) * f3(456.21))); const d = f3(f3(x * f3(x + f3(45.32))) + f3(y * f3(y + f3(45.32)))); x = f3(x + d); y = f3(y + d); return fra(f3(x * y)); };
  const rows = {}, rowOf = r => rows[r] || (rows[r] = [.7 + .55 * h21(r, 3), h21(r, 7) * 9]), ROW = .58, rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  // P(u, v, e) = 벽면에서 e만큼 나온 자리(세계 좌표). left = u가 보는 사람의 왼쪽으로 커짐
  function stone(g, P, a, b, c, d, e, o, fl, left, U = u => u, V = v => v, i = .03) {
    const q = rnd(a + e * 91, c + d), q2 = rnd(c + 7.7, b), tl = [(q - .5) * .14, (q2 - .5) * .14], ee = e * .28, dp = [q > .5 ? ee : -ee, q2 > .5 ? ee : -ee, q > .5 ? -ee : ee, q2 > .5 ? -ee : ee]; // 네 귀의 나온 길이를 조금씩 다르게
    const X = [[a, c], [b, c], [b, d], [a, d]], Y = [[a + i, c + i], [b - i, c + i], [b - i, d - i], [a + i, d - i]], A = X.map(q => P(q[0], q[1], -.012)), B2 = Y.map((q, j) => P(q[0], q[1], e + dp[j])), ua = X.map(q => [U(q[0]), V(q[1])]), ub = Y.map(q => [U(q[0]), V(q[1])]), put = (p, u, N) => left ? quad(g, p.reverse(), o, u.reverse(), fl, N && N.reverse()) : quad(g, p, o, u, fl, N);
    const un = (p, q) => { const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...v) || 1; return v.map(k => k / l); }, tu = un(A[0], A[1]), tv = un(A[0], A[3]), n0 = left ? nor(A[3], A[1], A[0]) : nor(A[0], A[1], A[3]), N = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const p = x * .05 + tl[0], r = y * .06 + tl[1], v = [0, 1, 2].map(k => n0[k] + tu[k] * p + tv[k] * r), l = Math.hypot(...v); return v.map(k => k / l); });
    put(B2.slice(), ub.slice(), N); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; put([A[j], A[k], B2[k], B2[j]], [ua[j], ua[k], ub[k], ub[j]]); }
  }
  // 무늬 칸을 돌며 골라서 도드라지게. ok(a,b,c,d) = 나온 길이(0이면 건너뜀)
  function relief(U0, U1, V0, V1, P, o, left, ok) {
    if (LV) return;
    for (let r = Math.ceil(V0 / ROW); (r + 1) * ROW <= V1; r++) { const [w, off] = rowOf(r); for (let id = Math.ceil(U0 / w + off); (id + 1 - off) * w <= U1; id++) { const a = (id - off) * w, e = ok(a, a + w, r * ROW, (r + 1) * ROW, rnd(id, r), rnd(r + .5, id)); if (e) { const c = P(a, r * ROW, 0); stone(RL(c[0], c[2]), P, a, a + w, r * ROW, (r + 1) * ROW, e[0], o, e[1], left); } } }
  }
  // 무늬 한 칸 안쪽만 써서 줄눈 없는 큰 돌
  const bigUV = q => { const r = 3 + Math.floor(q * 37), [w, off] = rowOf(r), id = Math.floor(q * 9973 % 190); return [x => (id - off + .1 + .8 * x) * w, y => (r + .12 + .76 * y) * ROW]; };

  // ───────── 선 → 구간 ─────────
  function thin(P) {
    let s = 0; const Q = P.map((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); return { ...p, s }; }), e = LV > 1 ? .3 : .12, len = LV > 1 ? 34 : 15, use = new Set([0, Q.length - 1]);
    const cut = (a, b) => { if (b - a < 2) return; const A = Q[a], C = Q[b], X = C.x - A.x, Z = C.z - A.z, l = Math.hypot(X, Z) || 1; let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const q = Q[i], f = (q.s - A.s) / (C.s - A.s || 1), d = Math.max(Math.abs((q.x - A.x) * Z - (q.z - A.z) * X) / l, Math.abs(q.t - lerp(A.t, C.t, f)), l < .5 ? 9 : 0); if (d > m) { m = d; k = i; } } if (m > e || C.s - A.s > len) { if (m <= e) k = (a + b) >> 1; use.add(k); cut(a, k); cut(k, b); } };
    cut(0, Q.length - 1); return Q.filter((_, i) => use.has(i));
  }
  // P [{x,z,t}] 에 s(거리)를 매기고, extra 자리에 점을 더 넣고, 30도 넘게 꺾인 곳에서 나눔
  function runsOf(P, extra = []) {
    const V = []; let s = 0;
    P.forEach((p, i) => { if (i) s = p.s ?? s + Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); V.push({ x: p.x, z: p.z, t: p.t, s }); });
    const L = s, d = V.slice(1).map((b, i) => { const a = V[i], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
    // 점마다: m = 모서리까지 맞춘 밖 방향, a/b = 들어오는 쪽 · 나가는 쪽의 법선과 진행 방향
    V.forEach((v, i) => {
      const p = d[i - 1] || d[i], q = d[i] || d[i - 1], dot = p[0] * q[0] + p[1] * q[1], n1 = [p[1], -p[0]], n2 = [q[1], -q[0]], k = 1 / Math.max(.35, 1 + dot);
      v.m = [(n1[0] + n2[0]) * k, (n1[1] + n2[1]) * k]; v.c = i && i < V.length - 1 && dot < .866 ? Math.sign(p[0] * q[1] - p[1] * q[0]) : 0;
      if (v.c) { v.na = n1; v.nb = n2; } else { const l = Math.hypot(...v.m) || 1; v.na = v.nb = [v.m[0] / l, v.m[1] / l]; }
    });
    const W = [V[0]], E = extra.filter(e => e > .03 && e < L - .03).sort((a, b) => a - b); let j = 0;
    for (let i = 1; i < V.length; i++) {
      const a = V[i - 1], b = V[i];
      while (j < E.length && E[j] < b.s - .02) { const f = (E[j] - a.s) / (b.s - a.s); if (f > 0 && E[j] - W[W.length - 1].s > .02) { const n = [lerp(a.nb[0], b.na[0], f), lerp(a.nb[1], b.na[1], f)], l = Math.hypot(...n) || 1, u = [n[0] / l, n[1] / l]; W.push({ x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), t: lerp(a.t, b.t, f), s: E[j], m: [lerp(a.m[0], b.m[0], f), lerp(a.m[1], b.m[1], f)], na: u, nb: u, c: 0 }); } j++; }
      while (j < E.length && E[j] < b.s + .02) j++;
      W.push(b);
    }
    const out = [], mk = (w, n) => ({ x: w.x, z: w.z, t: w.t, s: w.s, mx: w.m[0], mz: w.m[1], nx: n[0], nz: n[1], dx: -n[1], dz: n[0] }); let cur = [], ca = 0;
    for (const w of W) { cur.push(mk(w, w.na)); if (w.c) { out.push({ v: cur, ca, cb: w.c }); ca = w.c; cur = [mk(w, w.nb)]; } } // 모서리: 앞 구간을 닫고 새 구간을 엶. ca/cb = 1 밖으로 볼록, -1 오목
    out.push({ v: cur, ca, cb: 0 });
    out.L = L;
    for (const r of out) for (const v of r.v) { v.h = H(v.x, v.z); v.ix = -v.nx; v.iz = -v.nz; }
    return out;
  }
  const pos = (r, s, d) => { // 구간 r에서 거리 s, 안쪽으로 d 들어간 자리. 끝을 넘으면 곧게 늘임
    const v = r.v, n = v.length; let i = 0;
    if (r.k && v[r.k] && v[r.k].s <= s) i = r.k; while (i < n - 2 && v[i + 1].s < s) i++; r.k = i;
    const a = v[i], b = v[i + 1], f = (s - a.s) / ((b.s - a.s) || 1), g = clamp(f, 0, 1), ax = a.x - a.mx * d, az = a.z - a.mz * d, bx = b.x - b.mx * d, bz = b.z - b.mz * d, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, e = (f - g) * (b.s - a.s);
    return { x: lerp(ax, bx, g) + (b.x - a.x) / l * e, z: lerp(az, bz, g) + (b.z - a.z) / l * e, t: lerp(a.t, b.t, g) + (e ? 0 : 0), n: [lerp(a.nx, b.nx, g), lerp(a.nz, b.nz, g)] };
  };

  const GAP = 4.5, wash = f => (f = clamp(f, 0, 1), LV > 1 ? .76 - .7 * f : (LV ? .95 : 1) / (1 + 3.6 * f)); // 바닥 등에서 멀어질수록 약해지는 빛(멀리서는 두 점 사이가 곧아 평균을 맞춤)
  // ───────── 여장(성가퀴) ─────────
  // 한 타: 총안 셋이 실제로 뚫려 있고 옥개를 얹음. A,B = 바깥 아랫선의 두 끝
  function merlon(A, B2, o = {}) {
    const g = G(A.x, A.z), h = o.h || 1.0, t = o.t || PT, X = B2.x - A.x, Z = B2.z - A.z, L = Math.hypot(X, Z); if (L < .15) return;
    const u = [X / L, Z / L], n = [u[1], -u[0]], kb = (B2.t - A.t) / L, k2 = kb * (1 - .72 * sm((Math.abs(kb) - .07) / .1)), ym = (A.t + B2.t) / 2, m = o.mat || O.par, sc = m.k || 1, fl = .24, bk = .12;
    const yb = a => A.t + kb * a - .05, yt = a => ym + h + (a - L / 2) * k2, P = (a, y, w) => [A.x + u[0] * a - n[0] * w, y, A.z + u[1] * a - n[1] * w], y = (a, q) => lerp(yb(a), yt(a), q), s0 = o.s || 0;
    const N = [n[0], 0, n[1]], Nb = [-n[0], 0, -n[1]], hw = .14, H3 = L > 2.4 && !o.solid ? [[L * .2, .4, .66], [L * .5, .2, .48], [L * .8, .4, .66]] : L > 1.3 && !o.solid ? [[L * .5, .3, .58]] : [];
    if (LV) {
      const F = { ...m, flood: fl }, U = (a, f) => [(s0 + a) * sc, (y(a, f) - ym + 9) * sc], Q = (a, f, w) => P(a, y(a, f), w), K = { c: mixHex(m.c, C.dark, .62), m: M.plain, flood: .15 }, z = [[0, 0], [1, 0], [1, 1], [0, 1]];
      quad(g, [Q(L, 0, 0), Q(0, 0, 0), Q(0, 1, 0), Q(L, 1, 0)], F, [U(L, 0), U(0, 0), U(0, 1), U(L, 1)]); quad(g, [Q(0, 0, t), Q(L, 0, t), Q(L, 1, t), Q(0, 1, t)], { ...F, flood: bk }, [U(0, 0), U(L, 0), U(L, 1), U(0, 1)]);
      if (LV < 2) for (const [c, q0, q1] of H3) { const a = c - hw, b = c + hw; quad(g, [Q(b, q0, -.015), Q(a, q0, -.015), Q(a, q1, -.015), Q(b, q1, -.015)], K, z); quad(g, [Q(a, q0, t + .015), Q(b, q0, t + .015), Q(b, q1, t + .015), Q(a, q1, t + .015)], K, z); }
    } else for (const back of [0, 1]) { // 앞면과 뒷면: 구멍 양옆의 점을 이웃 칸과 함께 써서 틈이 없음
      const w = back ? t : 0, nn = back ? Nb : N, st = g.p.length / 3, q = { c: m.c, m: m.m, flood: back ? bk : fl }, V = (a, f) => g.v(P(a, y(a, f), w), nn, [(s0 + a) * sc, (y(a, f) - ym + 9) * sc], q);
      const tri = (a, b, c) => back ? g.i.push(a, b, c) : g.i.push(a, c, b), E = []; // E: 세로줄마다 아래에서 위로 점 번호
      const cols = [[0]]; for (const [c, q0, q1] of H3) cols.push([c - hw, q0, q1], [c + hw, q0, q1]); cols.push([L]);
      for (const [a, q0, q1] of cols) E.push(q0 === undefined ? [V(a, 0), V(a, 1)] : [V(a, 0), V(a, q0), V(a, q1), V(a, 1)]);
      for (let i = 0; i < E.length - 1; i++) {
        const a = E[i], b = E[i + 1], hole = i % 2 === 1 && H3.length;
        if (hole) { tri(a[0], b[0], b[1]); tri(a[0], b[1], a[1]); tri(a[2], b[2], b[3]); tri(a[2], b[3], a[3]); }
        else if (a.length === 2) for (let j = 0; j < b.length - 1; j++) { tri(a[0], b[j], b[j + 1]); if (j === b.length - 2) tri(a[0], b[j + 1], a[1]); }
        else if (b.length === 2) { tri(b[0], b[1], a[3]); for (let j = 2; j >= 0; j--) tri(b[0], a[j + 1], a[j]); }
        else for (let j = 0; j < 3; j++) { tri(a[j], b[j], b[j + 1]); tri(a[j], b[j + 1], a[j + 1]); }
      }
    }
    if (!LV) for (const [c, q0, q1] of H3) { // 총안 안쪽 네 면
      const a = c - hw, b = c + hw, F = (q, w, e) => P(e, y(e, q), w), d = { c: C.brickDark, m: M.plain, flood: .2 }, z = [[0, 0], [1, 0], [1, 1], [0, 1]];
      quad(g, [F(q0, 0, b), F(q0, 0, a), F(q0, t, a), F(q0, t, b)], d, z); quad(g, [F(q1, 0, a), F(q1, 0, b), F(q1, t, b), F(q1, t, a)], d, z);
      quad(g, [F(q0, 0, a), F(q1, 0, a), F(q1, t, a), F(q0, t, a)], d, z); quad(g, [F(q0, 0, b), F(q0, t, b), F(q1, t, b), F(q1, 0, b)], d, z);
    }
    for (const [a, r] of [[0, 1], [L, 0]]) { const p = [P(a, yb(a), 0), P(a, yb(a), t), P(a, yt(a), t), P(a, yt(a), 0)], z = [[0, 0], [t * sc, 0], [t * sc, h * sc], [0, h * sc]]; quad(g, r ? p : p.reverse(), { ...m, flood: fl }, r ? z : z.reverse()); }
    cap(g, P, yt, L, t, o.capH || .28);
  }
  // 옥개: 양쪽으로 조금 내민 지붕 꼴
  function cap(g, P, yt, L, t, h, e = .1, o1 = O.cap, o2 = O.capTop) {
    const S = LV ? [[-e, 0], [-e, .085], [t / 2, h], [t + e, .085], [t + e, 0]] : [[0, -.01], [-e, 0], [-e, .085], [t / 2, h], [t + e, .085], [t + e, 0], [t, -.01]], mid = S.length >> 1, z = [[0, 0], [1, 0], [1, 1], [0, 1]], Y = (a, i) => P(a, yt(a) + S[i][1], S[i][0]);
    for (let i = 0; i < S.length - 1; i++) quad(g, [Y(L, i), Y(0, i), Y(0, i + 1), Y(L, i + 1)], { ...(i === mid - 1 || i === mid ? o2 : o1), flood: .22 }, z);
    for (const a of [0, L]) { const p = S.map((_, i) => Y(a, i)); quad(g, a ? p : p.reverse(), { ...o1, flood: .22 }, p.map(() => [0, 0])); }
  }
  // 철(凸)꼴 벽돌 여장: 옹성과 포루
  function stepMerlon(A, B2, o = {}) {
    const g = G(A.x, A.z), t = o.t || .7, X = B2.x - A.x, Z = B2.z - A.z, L = Math.hypot(X, Z); if (L < .6) return;
    const u = [X / L, Z / L], n = [u[1], -u[0]], y0 = Math.min(A.t, B2.t) - .05, m = o.mat || O.brickP, hs = o.hs || [.55, .95, 1.35], e = L > 2 ? .3 : L * .14, s0 = o.s || 0;
    const K = [[0, e, hs[0]], [e, 2 * e, hs[1]], [2 * e, L - 2 * e, hs[2]], [L - 2 * e, L - e, hs[1]], [L - e, L, hs[0]]], P = (a, y, w) => [A.x + u[0] * a - n[0] * w, y, A.z + u[1] * a - n[1] * w], F = { ...m, flood: .24 };
    if (LV) {
      const z = [[0, 0], [1, 0], [1, 1], [0, 1]], T = { ...O.capLight, flood: .25 }, H5 = [0, ...hs.map(h => h + .1)]; for (let j = 0; j < 3; j++) { const a = e * j, b = L - e * j, v0 = H5[j], v1 = H5[j + 1], U = [[s0 + b, v0], [s0 + a, v0], [s0 + a, v1], [s0 + b, v1]]; quad(g, [P(b, y0 + v0, 0), P(a, y0 + v0, 0), P(a, y0 + v1, 0), P(b, y0 + v1, 0)], F, U); quad(g, [P(a, y0 + v0, t), P(b, y0 + v0, t), P(b, y0 + v1, t), P(a, y0 + v1, t)], F, [U[1], U[0], U[3], U[2]]);
        quad(g, [P(a, y0 + v0, 0), P(a, y0 + v0, t), P(a, y0 + v1, t), P(a, y0 + v1, 0)], F, z); quad(g, [P(b, y0 + v0, t), P(b, y0 + v0, 0), P(b, y0 + v1, 0), P(b, y0 + v1, t)], F, z); for (const [p, q] of j < 2 ? [[a, a + e], [b - e, b]] : [[a, b]]) quad(g, [P(q, y0 + v1, -.06), P(p, y0 + v1, -.06), P(p, y0 + v1, t + .06), P(q, y0 + v1, t + .06)], T, z); }
      if (LV < 2 && L > 1.8) for (const w of [-.015, t + .015]) { const c = L / 2, f = [P(c + .13, y0 + .5, w), P(c - .13, y0 + .5, w), P(c - .13, y0 + .78, w), P(c + .13, y0 + .78, w)]; quad(g, w > 0 ? f.reverse() : f, { ...O.dark, flood: 0 }, z); }
      return;
    }
    K.forEach(([a, b, h], i) => {
      const y1 = y0 + h, z = (p, q) => [[s0 + p, 0], [s0 + q, 0], [s0 + q, h], [s0 + p, h]];
      if (i === 2 && L > 1.8) for (const w of [0, t]) { // 가운데 칸에 총안 하나
        const c = (a + b) / 2, r = .13, k = [[a, c - r, y0, y1], [c - r, c + r, y0, y0 + .5], [c - r, c + r, y0 + .5, y0 + .78], [c - r, c + r, y0 + .78, y1], [c + r, b, y0, y1]];
        for (const [p, q, v, V] of k) { const f = [P(q, v, w), P(p, v, w), P(p, V, w), P(q, V, w)], hole = q - p < .3 && v > y0 + .4 && V < y0 + .9; quad(g, w ? f.reverse() : f, hole ? { ...O.dark, flood: 0 } : F, w ? [[p, V - y0], [q, V - y0], [q, v - y0], [p, v - y0]].reverse().map(v => [s0 + v[0], v[1]]) : [[q, v - y0], [p, v - y0], [p, V - y0], [q, V - y0]].map(v => [s0 + v[0], v[1]])); }
      } else { quad(g, [P(b, y0, 0), P(a, y0, 0), P(a, y1, 0), P(b, y1, 0)], F, z(b, a)); quad(g, [P(a, y0, t), P(b, y0, t), P(b, y1, t), P(a, y1, t)], { ...F, flood: .12 }, z(a, b)); }
      const lo = i ? K[i - 1][2] : 0, hi = i < 4 ? K[i + 1][2] : 0, f = .06, q = .1; // 옆면은 이웃보다 높은 만큼만
      if (h > lo) quad(g, [P(a, y0 + lo, 0), P(a, y0 + lo, t), P(a, y1, t), P(a, y1, 0)], F, [[0, lo], [t, lo], [t, h], [0, h]]);
      if (h > hi) quad(g, [P(b, y0 + hi, t), P(b, y0 + hi, 0), P(b, y1, 0), P(b, y1, t)], F, [[0, hi], [t, hi], [t, h], [0, h]]);
      const a1 = a - (h > lo ? f : 0), b1 = b + (h > hi ? f : 0), T = { ...O.capLight, flood: .25 }, zz = [[0, 0], [1, 0], [1, 1], [0, 1]]; // 위에 얹은 납작한 갓돌
      quad(g, [P(b1, y1, -f), P(a1, y1, -f), P(a1, y1 + q, -f), P(b1, y1 + q, -f)], T, zz); quad(g, [P(a1, y1, t + f), P(b1, y1, t + f), P(b1, y1 + q, t + f), P(a1, y1 + q, t + f)], T, zz); quad(g, [P(b1, y1 + q, -f), P(a1, y1 + q, -f), P(a1, y1 + q, t + f), P(b1, y1 + q, t + f)], T, zz);
      if (h > lo) quad(g, [P(a1, y1, -f), P(a1, y1, t + f), P(a1, y1 + q, t + f), P(a1, y1 + q, -f)], T, zz); if (h > hi) quad(g, [P(b1, y1, t + f), P(b1, y1, -f), P(b1, y1 + q, -f), P(b1, y1 + q, t + f)], T, zz);
    });
  }
  // 구간 r의 [a,b]에 여장을 고르게 나눠 세움
  function parapet(r, a, b, o = {}) {
    const L = b - a, d = o.d ?? PD, one = o.step ? stepMerlon : merlon, gap = o.step ? .12 : o.gap ?? .28; if (L < .2) return;
    if (LV > 1) {
      const h = o.step ? 1.05 : (o.h || 1) + .14, t = o.t || (o.step ? .7 : PT), m = o.mat || (o.step ? O.brickP : O.par), F = { ...m, flood: .24 }, F2 = { ...m, flood: .12 }, T = { ...(o.step ? O.capLight : O.capTop), flood: .15 }, sc = m.k || 1, X = [a, ...r.v.map(v => v.s).filter(s => s > a + .4 && s < b - .4), b], p = X.map(s => pos(r, s, d)), I = q => [q.x - q.n[0] * t, q.z - q.n[1] * t], z = [[0, 0], [1, 0], [1, 1], [0, 1]], g = G(p[0].x, p[0].z);
      for (let i = 0; i < p.length - 1; i++) { const A = p[i], C2 = p[i + 1], a2 = I(A), c2 = I(C2), U = [[X[i + 1] * sc, 0], [X[i] * sc, 0], [X[i] * sc, h * sc], [X[i + 1] * sc, h * sc]]; quad(g, [[C2.x, C2.t - .05, C2.z], [A.x, A.t - .05, A.z], [A.x, A.t + h, A.z], [C2.x, C2.t + h, C2.z]], F, U); quad(g, [[a2[0], A.t - .05, a2[1]], [c2[0], C2.t - .05, c2[1]], [c2[0], C2.t + h, c2[1]], [a2[0], A.t + h, a2[1]]], F2, [U[1], U[0], U[3], U[2]]); quad(g, [[C2.x, C2.t + h, C2.z], [A.x, A.t + h, A.z], [a2[0], A.t + h, a2[1]], [c2[0], C2.t + h, c2[1]]], T, z); }
      for (const [q, k] of [[p[0], 0], [p[p.length - 1], 1]]) { const i = I(q), f = [[q.x, q.t - .05, q.z], [i[0], q.t - .05, i[1]], [i[0], q.t + h, i[1]], [q.x, q.t + h, q.z]]; quad(g, k ? f.reverse() : f, F, z); }
      return;
    }
    let kmax = 0; for (let i = 0; i < r.v.length - 1; i++) if (r.v[i + 1].s > a && r.v[i].s < b) kmax = Math.max(kmax, Math.abs(r.v[i + 1].t - r.v[i].t) / Math.max(.4, r.v[i + 1].s - r.v[i].s));
    const len = o.len || (o.step ? 2.9 : kmax > .3 ? 3.2 : 5), n = Math.max(1, Math.round((L + gap) / len)), w = (L + gap) / n;
    for (let i = 0; i < n; i++) { const p = a + i * w; one(pos(r, p, d), pos(r, p + w - gap, d), { ...o, s: p }); }
  }

  // 사람이 걷는 줄에서 r 안인지(난간 · 안내판이 길을 막지 않게)
  const wk = {}; for (const w of D.walk) for (let i = 0; i + 5 < w.length; i += 3) { const l = Math.hypot(w[i + 3] - w[i], w[i + 5] - w[i + 2]), n = Math.ceil(l / .5) || 1; for (let k = 0; k <= n; k++) { const x = lerp(w[i], w[i + 3], k / n), z = lerp(w[i + 2], w[i + 5], k / n), q = Math.floor(x / 2) + '_' + Math.floor(z / 2); (wk[q] || (wk[q] = [])).push([x, z]); } }
  const onWalk = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of wk[(Math.floor(x / 2) + i) + '_' + (Math.floor(z / 2) + j)] || []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true; return false; };

  // ───────── 성벽 한 줄 ─────────
  // o: { skip:[[s0,s1]] 시설이 붙는 자리, open:[통로], mat, base, par:'stone'|'step'|null, T, free 안쪽도 곧은 벽, bank:[s0,s1] 비탈이 있는 범위, slits:[s], mats:[{a,b,mat}] }
  function rampart(P, o = {}) {
    const cut = LV === 1 && o.slits?.length; if (LV && !cut) P = thin(P); const sink = LV && !cut ? 3.5 : 1.4;
    const T = o.T || T_IN, open = o.open || [], skip = o.skip || [], mat = o.mat || O.wall, extra = [], bt = o.batter ?? .55;
    for (const k of open) { const n = LV ? k.w > 5 ? 8 : 6 : k.w > 5 ? 14 : 10; for (let i = 0; i <= n; i++) extra.push(k.s - k.w / 2 * Math.cos(Math.PI * i / n)); }
    for (const k of skip) extra.push(k[0], k[1]);
    if (!LV || cut) for (const k of o.slits || []) extra.push(k - .17, k + .17);
    for (const k of o.mats || []) extra.push(k.a, k.b);
    const R = runsOf(P, extra), L = R.L;
    // 통로 묶음: 가까이 붙은 통로는 안쪽 비탈을 함께 비움
    const GR = []; for (const k of open.slice().sort((a, b) => a.s - b.s)) { const a = k.s - k.w / 2, b = k.s + k.w / 2, l = GR[GR.length - 1]; if (l && a - l.b < 3) { l.b = b; l.k.push(k); } else GR.push({ a, b, k: [k], sk: k.sk || 0 }); }
    const all = R.flatMap(r => r.v);
    if (!o.free) R.forEach((r, i) => {
      for (const v of r.v) {
        let dm = 99;
        for (const [nb, c, e] of [[R[i - 1], r.ca, 0], [R[i + 1], r.cb, 1]]) { if (!nb || c <= 0) continue; const q = e ? nb.v[0] : nb.v[nb.v.length - 1], A = (v.x - q.x) * -q.nx + (v.z - q.z) * -q.nz, k = v.ix * -q.nx + v.iz * -q.nz; if (k < -.02) dm = Math.min(dm, (A - .8) / -k); }
        for (let j = 0; j < all.length - 1; j++) { const a = all[j], b = all[j + 1]; if (Math.abs(a.s - v.s) < 3 || Math.abs(b.s - v.s) < 3 || Math.abs(a.x - v.x) + Math.abs(a.z - v.z) > 40) continue; const X = b.x - a.x, Z = b.z - a.z, D0 = v.ix * Z - v.iz * X; if (Math.abs(D0) < 1e-6) continue; const t = ((a.x - v.x) * Z - (a.z - v.z) * X) / D0, u = ((a.x - v.x) * v.iz - (a.z - v.z) * v.ix) / D0; if (t > .5 && t < 26 && u >= -.05 && u <= 1.05) dm = Math.min(dm, t - 1.3 * Math.hypot(X, Z) / Math.abs(D0)); }
        if (dm < 26) v.dm = Math.max(0, dm);
      }
    });
    const inOpen = s => open.find(k => Math.abs(s - k.s) < k.w / 2 - .001), inGr = s => GR.find(k => s > k.a + .001 && s < k.b - .001), inSkip = s => skip.some(k => s > k[0] + .001 && s < k[1] - .001);
    for (const r of R) for (const v of r.v) for (const k of GR) { const w = k.sk * sm(1 - Math.max(0, k.a - v.s, v.s - k.b) / 13); if (w) { v.ix = -v.nx + v.dx * w; v.iz = -v.nz + v.dz * w; } }
    const arch = (k, s) => { const x = clamp((s - k.s) / (k.w / 2), -1, 1), rise = Math.min(k.w > 5 ? k.h * .36 : k.w / 2, k.h * .8), sp = k.g + k.h - rise; return [sp + rise * Math.sqrt(1 - x * x), sp + (rise + .5) * Math.sqrt(1 - (x * k.w / 2 / (k.w / 2 + .5)) ** 2)]; };
    const mo0 = () => mat, matAt = s => { const q = (o.mats || []).find(k => s > k.a && s < k.b); return q ? q.mat : mat; };
    const at = (v, d, y) => [v.x - v.mx * d, y, v.z - v.mz * d], In = (v, d, y) => (d = Math.min(d, v.dm ?? 99), [v.x + v.ix * d, y, v.z + v.iz * d]);
    for (const r of R) for (let i = 0; i < r.v.length - 1; i++) {
      const a = r.v[i], b = r.v[i + 1], s = (a.s + b.s) / 2, g = G(a.x, a.z), mo = matAt(s), sc = mo.k || 1, op = inOpen(s), sk = inSkip(s); if (b.s - a.s < .015) continue;
      const tiny = r.v[r.v.length - 1].s - r.v[0].s < 1.5 && o.free, Fa = y => (y - a.h) / Math.max(1, a.t - a.h), Fb = y => (y - b.h) / Math.max(1, b.t - b.h), fl = f => (o.fl ?? 1) * wash(f);
      if (!sk) {
        let ya, yb, kinds;
        if (op) { const p = arch(op, a.s), q = arch(op, b.s); ya = [p[0], Math.min(p[1], a.t - .2), a.t - .18]; yb = [q[0], Math.min(q[1], b.t - .2), b.t - .18]; kinds = [O.band, mo]; }
        else { const f = LV && !cut ? o.base ? [.12] : LV < 2 ? [.28] : [] : [0, .12, .36, .66], slit = (!LV || cut) && (o.slits || []).some(k => Math.abs(s - k) < .16); ya = [a.h - sink, ...f.map(q => a.h + (a.t - a.h) * q), a.t - .18]; yb = [b.h - sink, ...f.map(q => b.h + (b.t - b.h) * q), b.t - .18]; kinds = LV && !cut ? [o.base || mo, mo] : [o.base || mo, o.base || mo, mo, slit ? O.dark : mo, mo]; }
        for (let j = 0; j < ya.length - 1; j++) {
          const m2 = kinds[j], f = [Fb(yb[j]), Fa(ya[j]), Fa(ya[j + 1]), Fb(yb[j + 1])], k = m2.k || 1, d = f.map(q => prof(q, bt)), lf = f.map(fl), tilt = q => 2 * bt * (1 - clamp(q, 0, 1)) / Math.max(1, a.t - a.h), nn = (v, q) => { const e = tilt(q), l = Math.hypot(1, e); return [v.nx / l, e / l, v.nz / l]; };
          if (LV && !cut && !j) for (const [i, q, y1] of [[0, 3, yb[1] - b.h], [1, 2, ya[1] - a.h]]) { const T = f[q] / y1 * .12, w = 1.4 / (1.4 + .12 / Math.max(1e-6, f[q] / y1)), g0 = prof(.12, bt) * w, l0 = fl(0) + (fl(.12) - fl(0)) * w, k = (sink + y1) / y1; if (y1 > .4 && T > 0) { d[i] = d[q] - (d[q] - g0) * k; lf[i] = Math.min(1, lf[q] - (lf[q] - l0) * k); } }
          if (m2 === O.dark) { const E = .42, z = [[0, 0], [1, 0], [1, 1], [0, 1]], p = [at(b, d[0], yb[j]), at(a, d[1], ya[j]), at(a, d[2], ya[j + 1]), at(b, d[3], yb[j + 1])], q = [at(b, d[0] + E, yb[j]), at(a, d[1] + E, ya[j]), at(a, d[2] + E, ya[j + 1]), at(b, d[3] + E, yb[j + 1])], c = { ...mo, c: mixHex(mo.c, C.dark, .45), m: M.plain }; quad(g, q, O.dark, z, .1); quad(g, [q[1], p[1], p[2], q[2]], c, z, .3); quad(g, [p[0], q[0], q[3], p[3]], c, z, .3); quad(g, [p[0], p[1], q[1], q[0]], c, z, .3); quad(g, [q[3], q[2], p[2], p[3]], c, z, .2); continue; }
          quad(g, [at(b, d[0], yb[j]), at(a, d[1], ya[j]), at(a, d[2], ya[j + 1]), at(b, d[3], yb[j + 1])], { ...m2, pool: 1 }, [[b.s * k, (yb[j] - b.t + 40) * k], [a.s * k, (ya[j] - a.t + 40) * k], [a.s * k, (ya[j + 1] - a.t + 40) * k], [b.s * k, (yb[j + 1] - b.t + 40) * k]], lf, [nn(b, f[0]), nn(a, f[1]), nn(a, f[2]), nn(b, f[3])]);
        }
        const z = [[0, 0], [1, 0], [1, 1], [0, 1]]; // 미석: 여장 밑에 조금 내민 얇은 돌
        const lp = LV ? [[bt - .1, .19], [Math.max(bt, PD) + .1, 0]] : [[bt, .19], [bt - .13, .18], [bt - .13, .035], [Math.max(bt, PD) + .1, 0]]; for (let j = 0; j < lp.length - 1; j++) { const [p, y] = lp[j], [q, Y] = lp[j + 1]; quad(g, [at(b, p, b.t - y), at(a, p, a.t - y), at(a, q, a.t - Y), at(b, q, b.t - Y)], O.lip, z, .24); }
      }
      // 산책길. 가파르면 돌계단
      const slope = (b.t - a.t) / (b.s - a.s), gd = o.deck === false ? 0 : LV ? 1 : Math.abs(slope) > .27 && b.s - a.s > .5 ? Math.ceil(Math.abs(b.t - a.t) / .19) : 1, dk = o.deckO || (LV && Math.abs(slope) > .27 ? O.step : O.path), D0 = PD + .02;
      for (let j = 0; j < gd && Math.min(a.dm ?? 99, b.dm ?? 99) > 1; j++) {
        const f0 = j / gd, f1 = (j + 1) / gd, mixv = f => ({ x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), mx: lerp(a.mx, b.mx, f), mz: lerp(a.mz, b.mz, f), ix: lerp(a.ix, b.ix, f), iz: lerp(a.iz, b.iz, f) }), A = gd === 1 ? a : mixv(f0), Bv = gd === 1 ? b : mixv(f1), y0 = gd === 1 ? a.t : lerp(a.t, b.t, (f0 + f1) / 2), y1 = gd === 1 ? b.t : y0;
        const p = [at(A, D0, y0), In(A, T, y0), In(Bv, T, y1), at(Bv, D0, y1)]; quad(g, up(p), gd === 1 ? dk : O.step, p.map(q => [q[0], q[2]]), .3, [0, 1, 0]);
        if (gd > 1) { const e = (b.t - a.t) / gd, X = slope > 0 ? A : Bv, q = [at(X, D0, y0 - Math.abs(e)), In(X, T, y0 - Math.abs(e)), In(X, T, y0), at(X, D0, y0)]; quad(g, slope > 0 ? q : q.reverse(), { ...O.step, c: '#a99e8a' }, [[0, 0], [1, 0], [1, 1], [0, 1]], .3); if (j === (slope > 0 ? gd - 1 : 0)) { const Z = slope > 0 ? Bv : A, h = Math.abs(e) / 2 + .02, q2 = [at(Z, D0, y0), In(Z, T, y0), In(Z, T, y0 + h), at(Z, D0, y0 + h)]; quad(g, slope > 0 ? q2 : q2.reverse(), { ...O.step, c: '#a99e8a' }, [[0, 0], [1, 0], [1, 1], [0, 1]], .3); } }
      }
      if (!LV && gd === 1 && o.deck !== false && !o.free && o.bank !== false && !inGr(s) && Math.min(a.dm ?? 99, b.dm ?? 99) > T) quad(g, [In(a, T, a.t - .4), In(b, T, b.t - .4), In(b, T, b.t), In(a, T, a.t)], { ...dk, c: '#b9a985' }, [[0, 0], [1, 0], [1, .2], [0, .2]], .2); // 산책길 안쪽 턱
      if (gd > 1 && !o.free && !inGr(s)) { const h = .16, F = { ...O.step, c: '#cbbfa8', flood: .3 }, z = [[0, 0], [1, 0], [1, 1], [0, 1]], e = T + .34, l = T - .04; quad(g, up([In(a, l, a.t + h), In(a, e, a.t + h), In(b, e, b.t + h), In(b, l, b.t + h)]), F, z); quad(g, [In(a, e, a.t - .5), In(b, e, b.t - .5), In(b, e, b.t + h), In(a, e, a.t + h)], F, z); quad(g, [In(b, l, b.t - .2), In(a, l, a.t - .2), In(a, l, a.t + h), In(b, l, b.t + h)], F, z); quad(g, [In(a, l, a.t - .4), In(a, e, a.t - .4), In(a, e, a.t + h), In(a, l, a.t + h)], F, z); quad(g, [In(b, e, b.t - .4), In(b, l, b.t - .4), In(b, l, b.t + h), In(b, e, b.t + h)], F, z); }
      // 안쪽 곧은 벽: 옹성, 통로 위
      const gr = inGr(s), z2 = (y0a, y0b) => [[a.s * sc, (y0a - a.t + 40) * sc], [b.s * sc, (y0b - b.t + 40) * sc], [b.s * sc, 40 * sc], [a.s * sc, 40 * sc]];
      if ((o.free || gr) && !tiny) {
        const ga = op ? arch(op, a.s)[0] : H(a.x + a.ix * T, a.z + a.iz * T) - 1.4, gb = op ? arch(op, b.s)[0] : H(b.x + b.ix * T, b.z + b.iz * T) - 1.4, p = [In(a, T, ga), In(b, T, gb), In(b, T, b.t), In(a, T, a.t)];
        quad(g, p, o.inMat || mo, z2(ga, gb), [.8, .8, .25, .25], [-a.nx, 0, -a.nz]); lowWall(g, a, b, T, In, o.inPar ?? .75, o.inMat && o.inMat.m === M.brick ? O.brickP : O.par, a.s - (gr ? gr.a : 0) < .02 && !o.free, gr ? gr.b - b.s < .02 && !o.free : 0);
      }
      if (op) { const p = arch(op, a.s)[0], q = arch(op, b.s)[0]; quad(g, [at(a, prof(Fa(p), bt), p), at(b, prof(Fb(q), bt), q), In(b, T, q), In(a, T, p)], { ...(op.am ? O.brick : O.cut), c: mixHex(op.am ? C.brick : C.cut, '#8a7a62', .3), glow: .3 }, [[a.s, 0], [b.s, 0], [b.s, T], [a.s, T]], 1); } // 홍예 천장
    }
    // 성벽 겉면의 돌: 바닥의 큰 돌 두 줄과 드문드문 도드라진 돌(가까이에서만)
    if (o.relief !== false && !LV) for (const r of R) {
      const v = r.v, a0 = v[0].s, b0 = v[v.length - 1].s; if (b0 - a0 < 1.2) continue; let ci = 0;
      const seek = s => { while (ci > 0 && v[ci].s > s) ci--; while (ci < v.length - 2 && v[ci + 1].s < s) ci++; return ci; }, ht = s => { const i = seek(s), a = v[i], b = v[i + 1], f = (s - a.s) / (b.s - a.s || 1); return [lerp(a.h, b.h, f), lerp(a.t, b.t, f), a, b, f]; };
      const dY = (y, h, t) => { const Q = Math.max(1, t - h), F = (y - h) / Q, K = [-1.4 / Q, 0, .12, .36, .66, 1 - .18 / Q]; let j = 0; while (j < 4 && F > K[j + 1]) j++; return lerp(prof(K[j], bt), prof(K[j + 1], bt), (F - K[j]) / (K[j + 1] - K[j])); };
      const W = (s, y, e) => { const [h, t, a, b, f] = ht(s), d = dY(y, h, t) - e; return [lerp(a.x - a.mx * d, b.x - b.mx * d, f), y, lerp(a.z - a.mz * d, b.z - b.mz * d, f)]; };
      const shut = (s0, s1, y) => skip.some(k => s1 > k[0] - .05 && s0 < k[1] + .05) || open.some(k => s1 > k.s - k.w / 2 - (k.am ? .06 : .72) && s0 < k.s + k.w / 2 + (k.am ? .06 : .72) && y < k.g + k.h + .75) || (o.slits || []).some(k => s1 > k - .2 && s0 < k + .2 && y > ht(k)[0] + (ht(k)[1] - ht(k)[0]) * .3 && y < ht(k)[0] + (ht(k)[1] - ht(k)[0]) * .7), bent = (s0, s1) => { const i = seek(s0), j = seek(s1); return i !== j && v[i].nx * v[j + 1].nx + v[i].nz * v[j + 1].nz < .992; };
      const V0 = (r, s) => { const i = seek(s), a = v[i], b = v[i + 1]; return [(a.nx + b.nx) / 2, (a.nz + b.nz) / 2]; }, m0 = o.base || mo0(a0), fl = f => (o.fl ?? 1) * wash(f);
      for (let c = 0; c < 2; c++) { if (c && (o.base || mo0(a0)).m !== M.stone) break; // 밑돌
        for (let s = a0 + .02, n = 0; s < b0 - .3; n++) { const q = rnd(n + c * 77, a0 + v[0].x), q2 = rnd(n + .3, v[0].z + c), w0 = Math.min(b0 - .02 - s, (c ? 1.0 : .85) + q * .75), bt1 = bent(s, s + w0), w = bt1 ? Math.min(w0, .52) : w0, s1 = s + w, p = ht(s), P = ht(s1), hh = Math.min(p[1] - p[0], P[1] - P[0]); const s0 = s; s = s1; if (hh < (c ? 2.6 : 1.6) || w < .4 || shut(s0, s1, p[0]) || Math.abs(P[0] - p[0]) / w > .7 || (c && (o.base || matAt((s0 + s1) / 2) !== mat))) continue; const y0 = c ? .44 : -.4, y1 = c ? 1.02 + .05 * Math.sin(n) : .44 + .02 * Math.sin(n * 2.1), [U, V] = bigUV(q2), c0 = W(s0, p[0], 0);
          stone(RL(c0[0], c0[2]), (u, k, e) => W(s0 + u * w, lerp(p[0], P[0], u) + lerp(y0, y1, k), e), 0, 1, 0, 1, c ? (bt1 ? .08 : .05) + .035 * q2 : .115 + .03 * q2, { ...m0, c: mixHex(m0.c, C.cut, .35) }, .9, 1, U, V, .02); { const g = RL(c0[0], c0[2]), c1 = W(s1, P[0], 0), X = c1[0] - c0[0], Z = c1[2] - c0[2], l2 = X * X + Z * Z || 1; for (let i = g.f.length / 4 - 20; i < g.f.length / 4; i++) { const u = ((g.p[i * 3] - c0[0]) * X + (g.p[i * 3 + 2] - c0[2]) * Z) / l2, y = g.p[i * 3 + 1] - lerp(p[0], P[0], u), v = (s0 + u * w) / GAP + .5; g.f[i * 4 + 2] = Math.round(255 * Math.min(1, 1.15 / (1 + 3.6 * Math.hypot(Math.max(0, y) / hh, Math.abs(v - Math.floor(v) - .5) * .92)))); } } } } // 큰 돌은 무늬 좌표가 따로라 등까지 거리로 바로 매김
      for (const k of open) if (k.am && k.s > a0 && k.s < b0) { const v = V0(r, k.s), y = k.g + k.h - k.w / 2 + .35, c = W(k.s, y, 0), g = G(c[0], c[2]); g.push(c[0], k.g, c[2], Math.atan2(v[0], v[1])); archBand(g, k.w, k.h, 0, 1, .38, { ...O.brick, c: mixHex(C.brick, C.band, .22) }, 1); g.pop(); } // 암문의 벽돌 홍예
      if (mat.m !== M.stone) continue; const k = mat.k || 1, dt = Math.min(...v.map(p => p.h - p.t));
      relief((a0 + .02) * k, (b0 - .02) * k, (dt + 40.6) * k, 39.75 * k, (u, w, e) => { const s = u / k; return W(s, w / k - 40 + ht(s)[1], e); }, { ...mat, pool: 1 }, 1, (a, b, c, d, q, q2) => { const s0 = a / k, s1 = b / k, p = ht(s0), P = ht(s1), lo = Math.min(p[1] - p[0], P[1] - P[0]), y = c / k - 40 + p[1], f = (c / k - 40 + lo) / lo; if (q > lerp(.52, .26, f) || c / k - 40 + lo < (o.base ? .5 : 1.08) || matAt((s0 + s1) / 2) !== mat || shut(s0, s1, y) || bent(s0, s1)) return 0; return [.035 + .05 * q2 * q2, fl(f)]; });
    }
    if (!LV && !era) for (const r of R) { const a0 = r.v[0].s, b0 = r.v[r.v.length - 1].s; for (let s = Math.ceil((a0 + .6) / GAP) * GAP; s < b0 - .6; s += GAP) { if (inSkip(s) || open.some(k => Math.abs(s - k.s) < k.w / 2 + .5)) continue; const p = pos(r, s, -.62); if (onWalk(p.x, p.z, .7)) continue; FM(p.x, p.z).push(p.x, H(p.x, p.z) - .06, p.z, Math.atan2(p.n[0], p.n[1])).box(.4, .2, .24, { c: '#45423d', m: M.metal, flood: .3, topO: { c: '#ffedcc', m: M.plain, glow: 1 } }).pop(); lamps++; } } // 바닥 등
    // 통로 옆벽과 비탈 끝면
    const V = R.flatMap(r => r.v), find = s => V.reduce((p, v) => Math.abs(v.s - s) < Math.abs(p.s - s) ? v : p);
    const side = (v, dir, y1, T0, T1, m2) => { const g = G(v.x, v.z), yb = Math.min(v.h, H(v.x + v.ix * T1, v.z + v.iz * T1)) - 1.4, p = [In(v, T1, yb), at(v, T0, yb), at(v, T0 ? T0 : prof((y1 - v.h) / Math.max(1, v.t - v.h), bt), y1), In(v, T1, y1)], q = [[T1, yb - v.h], [T0, yb - v.h], [T0, y1 - v.h], [T1, y1 - v.h]]; quad(g, dir > 0 ? p : p.reverse(), { ...m2, glow: .16 }, dir > 0 ? q : q.reverse(), dir > 0 ? [1, 1, .85, .85] : [.85, .85, 1, 1]); };
    for (const k of open) { const a = find(k.s - k.w / 2), b = find(k.s + k.w / 2), m2 = k.am ? O.brick : O.cut; side(a, 1, arch(k, a.s)[0] + .01, 0, T, m2); side(b, -1, arch(k, b.s)[0] + .01, 0, T, m2); }
    // ── 풀 비탈
    const BK = o.free || o.bank === false ? null : o.bank || [0, L], toe = [];
    if (BK) {
      const F = []; // 구간마다 비탈 끝 거리
      for (const r of R) { const q = r.v.map(v => { let d = T + .7; for (; d < 24; d += .4) if (v.t - (d - T) / 1.65 < H(v.x + v.ix * d, v.z + v.iz * d) - .15) break; return Math.max(T + .3, Math.min(d, (v.dm ?? 99) - .5)); }); for (let k = 0; k < 4; k++) for (let i = 1; i < q.length - 1; i++) q[i] = Math.max(q[i], (q[i - 1] + q[i] * 2 + q[i + 1]) / 4); F.push(q); }
      const prf = (v, d1, e) => { const d = Math.min(lerp(T - .25, d1 + .5, e), v.dm ?? 99), x = v.x + v.ix * d, z = v.z + v.iz * d, y = v.t - .04 - Math.max(0, d - T) / 1.65 - .3 * sm((d - T) / 1.2); return [x, e === 1 && d < (v.dm ?? 99) ? Math.min(y, H(x, z) - .4) : y, z]; }, E = LV ? LV > 1 ? [0, 1] : [0, .5, 1] : [0, .05, .5, 1];
      const strip = (a, da, b, db) => { const g = B(a.x, a.z); for (let j = 0; j < E.length - 1; j++) { const p = [prf(a, da, E[j]), prf(a, da, E[j + 1]), prf(b, db, E[j + 1]), prf(b, db, E[j])], n = v => { const l = Math.hypot(v.ix, v.iz) || 1, w = j || LV ? .52 : .2, k = Math.hypot(1, w); return [v.ix / l * w / k, 1 / k, v.iz / l * w / k]; }, q = up(p); let Q = q.map((c, i) => [c, q === p ? (i < 2 ? n(a) : n(b)) : (i < 2 ? n(b) : n(a))]); const ar = (u, v, w) => (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]), ok = Q => Math.min(ar(Q[0][0], Q[1][0], Q[2][0]), ar(Q[0][0], Q[2][0], Q[3][0])); if (ok(Q) < 0) { const R2 = [...Q.slice(1), Q[0]]; if (ok(R2) > ok(Q)) Q = R2; } if (ok(Q) < 0) { for (const t of [[0, 1, 2], [0, 2, 3]]) { const T = t.map(i => Q[i]); if (ar(...T.map(v => v[0])) > .002) { const k = T.map(v => g.v(v[0], v[1], [v[0][0], v[0][2]], { c: PAL.grass, m: 0, flood: 0 })); g.i.push(...k); } } continue; } quad(g, Q.map(v => v[0]), { c: PAL.grass, m: 0 }, Q.map(v => [v[0][0], v[0][2]]), 0, Q.map(v => v[1])); } }; // 꼬인 칸은 대각선을 바꾸거나 위를 보는 쪽만
      R.forEach((r, ri) => {
        for (let i = 0; i < r.v.length - 1; i++) { const a = r.v[i], b = r.v[i + 1], s = (a.s + b.s) / 2; if (s < BK[0] || s > BK[1] || inGr(s) || (o.noBank || []).some(k => s > k[0] && s < k[1]) || Math.min(a.dm ?? 99, b.dm ?? 99) < T + .3) continue; strip(a, F[ri][i], b, F[ri][i + 1]); toe.push([a.s, F[ri][i], a]); }
        const nx = R[ri + 1]; // 안쪽으로 볼록한 모서리는 부채꼴로 메움
        if (nx && r.cb < 0) { const a = r.v[r.v.length - 1], b = nx.v[0], da = F[ri][r.v.length - 1], db = F[ri + 1][0], n = 5; let pa = a, pd = da; for (let i = 1; i <= n; i++) { const f = i / n, ix = lerp(a.ix, b.ix, f), iz = lerp(a.iz, b.iz, f), l = Math.hypot(ix, iz) || 1, q = { ...a, ix: ix / l, iz: iz / l }, dd = lerp(da, db, f); strip(pa, pd, q, dd); const g = G(a.x, a.z), p = [In(pa, PD, a.t), In(pa, T, a.t), In(q, T, a.t), In(q, PD, a.t)]; quad(g, up(p), o.deckO || O.path, p.map(c => [c[0], c[2]]), .3, [0, 1, 0]); pa = q; pd = dd; } }
      });
      // 비탈이 끝나는 자리의 돌 마감
      const end = (v, dir, d1) => {
        const g = G(v.x, v.z), J = [T - .02, T + .5, lerp(T, d1, .5), d1 + .5].map(d => [d, d <= T ? v.t : v.t - (d - T) / 1.65 + .12]);
        for (let i = 0; i < 3; i++) { const [d0, y0] = J[i], [d2, y2] = J[i + 1], b0 = Math.min(H(v.x + v.ix * d0, v.z + v.iz * d0), y0) - 1, b1 = Math.min(H(v.x + v.ix * d2, v.z + v.iz * d2), y2) - 1, p = [In(v, d2, b1), In(v, d0, b0), In(v, d0, y0), In(v, d2, y2)], q = [[d2, b1 - v.h], [d0, b0 - v.h], [d0, y0 - v.h], [d2, y2 - v.h]]; quad(g, dir > 0 ? p : p.reverse(), O.cut, dir > 0 ? q : q.reverse(), .5); const w = dir * -.27, m2 = d => { const c = In(v, d, 0); return [c[0] + v.dx * w, 0, c[2] + v.dz * w]; }, A = m2(d0), B1 = m2(d2); A[1] = y0 - .28; B1[1] = y2 - .28; g.bar(A, B1, .56, .32, { ...O.lip, flood: .4 }); }
      };
      const dAt = s => { let q = toe[0]; for (const k of toe) if (Math.abs(k[0] - s) < Math.abs(q[0] - s)) q = k; return q[1]; };
      if (toe.length) { for (const k of GR) { if (k.a > BK[0]) end(find(k.a), 1, dAt(k.a)); if (k.b < BK[1]) end(find(k.b), -1, dAt(k.b)); } if (o.endA !== false) end(find(BK[0]), -1, dAt(BK[0])); if (o.endB !== false) end(find(BK[1]), 1, dAt(BK[1])); }
    }
    // 비탈을 오르내리는 돌계단
    const gaps = []; if (o.climb && toe.length && !LV) { let last = -70; for (const [s, d1, v] of toe) {
      if (s - last < o.climb || s < BK[0] + 14 || s > BK[1] - 14 || v.dm !== undefined || GR.some(k => s > k.a - 10 && s < k.b + 10) || skip.some(k => s > k[0] - 4 && s < k[1] + 4)) continue;
      const p = find(s - 4), q = find(s + 4), foot = H(v.x + v.ix * d1, v.z + v.iz * d1), h = v.t - foot, run = d1 - T + .2; if (Math.abs(q.t - p.t) / Math.max(1, q.s - p.s) > .1 || h < 1.8 || h > 7.5 || run < 2 || run > 14) continue;
      const c = In(v, T - .15, 0), g = G(c[0], c[2]), l = Math.hypot(v.ix, v.iz); last = s; gaps.push(s); climbs.push([c[0], foot - .03, c[2], Math.atan2(v.ix, v.iz), h, run * l]); climb(climbs[climbs.length - 1]); keep.push([v.x + v.ix * (T + d1) / 2, v.z + v.iz * (T + d1) / 2, Math.max(3, run / 2)]); steps.push([v.x + v.ix * d1, foot, v.z + v.iz * d1]);
    } }
    if (o.climb && !era && !LV) { let p0 = null; const wood = { c: '#6f5a45', m: M.wood, flood: .3 }, rope = { c: '#b7a78a', m: M.plain, flood: .3 }, post = (x, y, z) => FM(x, z).push(x, y, z).cyl(.055, .05, .82, 6, wood).pop();
      for (let i = 0; i < toe.length; i++) { const [s, d1, v] = toe[i], n = toe[i + 1], hi = v.t - H(v.x + v.ix * d1, v.z + v.iz * d1) > 1.6; if (!n || n[0] - s > 9 || n[0] - s < .05 || !hi || D.fac.some(k => !k.p && Math.hypot(k.x - v.x, k.z - v.z) < (/^gate/.test(k.type) ? 19 : k.type === 'terrace' ? 0 : 11)) || GR.some(k => n[0] > k.a - 1.5 && s < k.b + 1.5) || Math.min(v.dm ?? 99, n[2].dm ?? 99) < T + 1) { p0 = null; continue; }
        const L = n[0] - s, m = Math.max(1, Math.round(L / 2.4)), E = f => { const c = In(v, T - .14, v.t), e = In(n[2], T - .14, n[2].t); return [lerp(c[0], e[0], f), lerp(c[1], e[1], f), lerp(c[2], e[2], f)]; }; if (L < 1.2 && p0) { const q = E(1); if (Math.hypot(q[0] - p0[0], q[2] - p0[2]) < 1.8) continue; }
        for (let j = 0; j <= m; j++) { const q = E(j / m), sj = lerp(s, n[0], j / m); if (gaps.some(k => Math.abs(k - sj) < 1.7) || onWalk(q[0], q[2], 1.0)) { p0 = null; continue; } if (p0 && Math.hypot(q[0] - p0[0], q[2] - p0[2]) < 1.1) continue; if (p0 && [.25, .5, .75].some(k => onWalk(lerp(p0[0], q[0], k), lerp(p0[2], q[2], k), .8))) p0 = null; if (p0) { if (!p0.ok) post(...p0); post(...q); q.ok = 1; } if (p0) for (const y of [.42, .74]) { const c = [(p0[0] + q[0]) / 2, (p0[1] + q[1]) / 2 + y - .07, (p0[2] + q[2]) / 2], f = FM(q[0], q[2]); f.bar([p0[0], p0[1] + y, p0[2]], c, .03, .03, { ...rope, open: 1 }); f.bar(c, [q[0], q[1] + y, q[2]], .03, .03, { ...rope, open: 1 }); } p0 = q; } } }
    // 줄 양 끝의 단면
    if (o.closeA) { const v = V[0]; side(v, -1, v.t, 0, T, o.closeM || O.cut); } if (o.closeB) { const v = V[V.length - 1]; side(v, 1, v.t, 0, T, o.closeM || O.cut); }
    // ── 여장
    if (o.par !== null) for (const r of R) {
      const a0 = r.v[0].s, b0 = r.v[r.v.length - 1].s, S = [...skip, ...(o.noPar || [])].filter(k => k[1] > a0 && k[0] < b0).sort((p, q) => p[0] - q[0]); let a = a0 + (r.ca > 0 ? PT : 0); const b1 = b0 + (r.cb < 0 ? PT : 0), po = { step: o.par === 'step', mat: o.parMat, ...(o.parO || {}) };
      for (const k of S) { parapet(r, a, Math.min(k[0] - .08, b1), po); a = Math.max(a, k[1] + .08); }
      parapet(r, a, b1, po);
    }
    R.toe = toe; return R;
  }
  function climb([x, y, z, ry, h, run]) { const g = G(x, z); g.push(x, y, z, ry); stairs(g, 2.2, h, run + .15); for (const k of [1, -1]) g.bar([k * 1.27, h - .1, -.1], [k * 1.27, -.1, run + .3], .34, .36, { ...O.lip, flood: .35 }); g.pop(); }
  const up = p => (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) + (p[2][2] - p[0][2]) * (p[3][0] - p[0][0]) - (p[2][0] - p[0][0]) * (p[3][2] - p[0][2]) >= 0 ? p : [p[3], p[2], p[1], p[0]]; // 늘 위를 보게
  // 안쪽 낮은 담
  function lowWall(g, a, b, T, In, h, m, ea, eb) {
    if (!h) return; const t = .34, z = [[a.s * 2, 0], [b.s * 2, 0], [b.s * 2, h * 2], [a.s * 2, h * 2]], f = { ...m, flood: .25 }, c = { ...O.capLight, flood: .22 };
    quad(g, [In(a, T, a.t), In(b, T, b.t), In(b, T, b.t + h), In(a, T, a.t + h)], f, z); quad(g, [In(b, T - t, b.t), In(a, T - t, a.t), In(a, T - t, a.t + h), In(b, T - t, b.t + h)], f, z);
    quad(g, up([In(a, T - t, a.t + h), In(a, T, a.t + h), In(b, T, b.t + h), In(b, T - t, b.t + h)]), c, z, .22);
    if (ea) quad(g, [In(a, T - t, a.t), In(a, T, a.t), In(a, T, a.t + h), In(a, T - t, a.t + h)], f, z); if (eb) quad(g, [In(b, T, b.t), In(b, T - t, b.t), In(b, T - t, b.t + h), In(b, T, b.t + h)], f, z);
  }

  // ───────── 시설 공통 ─────────
  const fr = f => { const c = Math.cos(f.ry), s = Math.sin(f.ry); return (x, z) => [f.x + c * x + s * z, f.z - s * x + c * z]; }; // 제자리 → 세계
  const track = (f, Q, t, step = 2) => { const W = fr(f), out = []; Q.forEach((q, i) => { if (i) { const p = Q[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 1; k <= n; k++) { const w = W(lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)); out.push({ x: w[0], z: w[1], t }); } } else { const w = W(...q); out.push({ x: w[0], z: w[1], t }); } }); return out; };
  // 성벽에서 튀어나온 네모 받침(치 · 포루 · 적대가 함께 씀). top = 윗면 높이
  function bastion(f, top, o = {}) {
    const w = f.w / 2, p = f.p, Q = [[w, o.z0 ?? -PD - PT], [w, p], [-w, p], [-w, o.z0 ?? -PD - PT]], sl = o.slits ? o.slits.map(x => p + PD + PT + w - x) : [];
    rampart(track(f, Q, top), { bank: false, deck: false, ...o, slits: sl });
    const g = G(f.x, f.z), i = PD - .02; g.push(f.x, top, f.z, f.ry);
    const fz = o.floorZ ?? -PD - .06; if (o.floor !== false) g.face([[-w + i, 0, fz], [-w + i, 0, p - i], [w - i, 0, p - i], [w - i, 0, fz]], { ...(o.deckO || O.path), flood: .3 }, null, [0, 1, 0]);
    g.pop();
  }
  // 둥근 터: 윤곽을 따라 여장을 두른 평평한 바닥
  function terrace(f) {
    const P = []; for (let i = 0; i < f.out.length; i += 2) P.push({ x: f.out[i], z: f.out[i + 1], t: f.top });
    const e = (a, b) => { const l = Math.hypot(a.x - b.x, a.z - b.z); return { x: a.x + (a.x - b.x) / l * .5, z: a.z + (a.z - b.z) / l * .5, t: f.top }; }; P.unshift(e(P[0], P[1])); P.push(e(P[P.length - 1], P[P.length - 2]));
    rampart(P, { bank: false, deck: false, T: 1.4, closeA: 1, closeB: 1 });
    const R = runsOf(P), Q = R.flatMap(r => r.v.map(v => [v.x - v.mx * (PD - .04), v.z - v.mz * (PD - .04)])), W = fr(f), a = W(-f.w / 2 - .4, -3.4), b = W(f.w / 2 + .4, -3.4); Q.push(a, b);
    fillFlat(Q, f.top + .015, O.path);
  }
  // 평평한 바닥 한 장
  function fillFlat(Q, y, o) {
    const g = G(Q[0][0], Q[0][1]), k = Q.map(q => g.v([q[0], y, q[1]], [0, 1, 0], [q[0], q[1]], { ...o, flood: .3 }));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(q[0], -q[1])), [])) { const cr = (Q[b][1] - Q[a][1]) * (Q[c][0] - Q[a][0]) - (Q[b][0] - Q[a][0]) * (Q[c][1] - Q[a][1]); if (cr > 0) g.i.push(k[a], k[b], k[c]); else g.i.push(k[a], k[c], k[b]); }
  }
  // 돌계단: 제자리에서 +z 쪽으로 내려감. 위 끝이 y = h
  const pools = (g, i0) => { for (let i = i0; i < g.f.length / 4; i++) if ((g.f[i * 4] === M.stone || g.f[i * 4] === M.brick) && !g.f[i * 4 + 1] && Math.abs(g.n[i * 3 + 1]) < .5) g.f[i * 4 + 3] = GAP * 10; }; // 돌 · 벽돌 옆면에 등 간격 표시
  const stairs = (g, ...a) => { const i0 = g.f.length / 4; stairs0(g, ...a); for (let i = i0; i < g.f.length / 4; i++) { g.f[i * 4 + 2] = LV ? 54 : g.n[i * 3 + 1] > .7 ? 48 : 64; g.f[i * 4 + 3] = 1; } }; // 계단은 디딤면과 앞면의 밝기 차를 작게
  const stairs0 = (g, w, h, run, o = O.step) => { if (LV) { const a = w / 2, z = [[0, 0], [1, 0], [1, 1], [0, 1]], F = { ...o, c: mixHex(o.c, '#8d8371', .12), flood: .5 }, R3 = [[a, -.6, run], [a, -.6, 0], [a, h, 0], [a, 0, run]]; if (LV < 2) { const n = Math.max(1, Math.round(h / .2)), S = { ...o, flood: .5 }, Y = i => h * i / n, Z = i => run * (1 - i / n); for (let i = 0; i < n; i++) { const w1 = [[0, 0], [w, 0], [w, .2], [0, .2]], y0 = i ? Y(i) : -.6; quad(g, [[-a, y0, Z(i)], [a, y0, Z(i)], [a, Y(i + 1), Z(i)], [-a, Y(i + 1), Z(i)]], S, w1); quad(g, [[-a, Y(i + 1), Z(i)], [a, Y(i + 1), Z(i)], [a, Y(i + 1), Z(i + 1)], [-a, Y(i + 1), Z(i + 1)]], S, w1); } } else quad(g, [[-a, 0, run], [a, 0, run], [a, h, 0], [-a, h, 0]], F, z); quad(g, R3, F, z); quad(g, R3.map(p => [-p[0], p[1], p[2]]).reverse(), F, z); return; } const n = Math.max(1, Math.round(h / .2)); for (let i = 0; i < n; i++) g.push(0, h * (i / n) - (i ? 0 : .6), run * (1 - (i + .5) / n)).box(w, h / n + (i ? 0 : .6), run / n + .01, { ...o, flood: .5 }).pop(); };
  // 홍예 둘레의 밝은 돌띠(면에서 6cm 도드라짐)
  function archBand(g, w, h, z, dir, b = .55, o = O.band, bare) {
    const r = w / 2, sp = h - r, n = bare ? 25 : w < 1.8 ? 9 : 2 * Math.round(r * 2.1) + 5, F = { ...o, flood: .72 }, z0 = z - dir * .3, mid = bare ? -1 : (n - 1) / 2, big = b > .35 && !bare;
    const put = (P, uv) => quad(g, dir > 0 ? P : P.reverse(), F, dir > 0 ? uv : uv.reverse()), sq = (x, y) => [[0, 0], [x, 0], [x, y], [0, y]];
    if (LV) { if (LV < 2 && !bare && big) { const Z = z + dir * .07, X = (a, q) => [Math.cos(a) * q, sp + Math.sin(a) * q, Z], e = r + b, u = sq(1, 1), q = { ...F, m: M.plain, c: mixHex(o.c, C.dark, .08) }, p2 = (P) => quad(g, dir > 0 ? P : P.reverse(), q, u); for (let i = 0; i < 10; i++) { const a0 = Math.PI * i / 10, a1 = a0 + Math.PI / 10; p2([X(a0, r), X(a0, e), X(a1, e), X(a1, r)]); } p2([[r, -.6, Z], [e, -.6, Z], [e, sp, Z], [r, sp, Z]]); p2([[-e, -.6, Z], [-r, -.6, Z], [-r, sp, Z], [-e, sp, Z]]); } return; }
    for (let i = 0; i < n; i++) {
      const key = i === mid, e = r + b + (big && key ? .09 : 0), Z = z + dir * (.07 + (key ? .05 : i % 2 ? .02 : 0)), gp = .008 / r, a0 = Math.PI * i / n + gp, a1 = Math.PI * (i + 1) / n - gp, X = (a, q, zz) => [Math.cos(a) * q, sp + Math.sin(a) * q, zz], L = (a1 - a0) * r, [U, V] = bigUV(rnd(i, w)), uv = [[U(0), V(0)], [U(1), V(0)], [U(1), V(1)], [U(0), V(1)]];
      put([X(a0, r, Z), X(a0, e, Z), X(a1, e, Z), X(a1, r, Z)], o.m === M.stone ? uv : [[0, i * L], [b, i * L], [b, i * L + L], [0, i * L + L]]);
      put([X(a0, e, Z), X(a0, e, z0), X(a1, e, z0), X(a1, e, Z)], sq(.3, L)); put([X(a1, r, Z), X(a1, r, z0), X(a0, r, z0), X(a0, r, Z)], sq(.3, L));
      if (big) { put([X(a0, r, z0), X(a0, e, z0), X(a0, e, Z), X(a0, r, Z)], sq(b, .3)); put([X(a1, r, Z), X(a1, e, Z), X(a1, e, z0), X(a1, r, z0)], sq(b, .3)); }
    }
    if (bare || LV) return; const m = big ? Math.max(1, Math.round((sp + .6) / .62)) : 1;
    for (const k of [1, -1]) for (let i = 0; i < m; i++) { const y0 = -.6 + (sp + .6) * i / m + (big ? .008 : 0), y1 = -.6 + (sp + .6) * (i + 1) / m - (big ? .008 : 0), e = r + b + (big && i % 2 ? .14 : 0), Z = z + dir * (.07 + (big && i % 2 ? .02 : 0)), [U, V] = bigUV(rnd(i + 3, w + k)), P = (x, y, zz) => [k * x, y, zz], T = (p, uv) => put(k > 0 ? p : p.reverse(), k > 0 ? uv : uv.reverse());
      T([P(r, y0, Z), P(e, y0, Z), P(e, y1, Z), P(r, y1, Z)], o.m === M.stone ? [[U(0), V(0)], [U(1), V(0)], [U(1), V(1)], [U(0), V(1)]] : [[0, y0 + .6], [b, y0 + .6], [b, y1 + .6], [0, y1 + .6]]); T([P(e, y0, Z), P(e, y0, z0), P(e, y1, z0), P(e, y1, Z)], sq(.3, .6)); T([P(r, y0, z0), P(r, y0, Z), P(r, y1, Z), P(r, y1, z0)], sq(.3, .6));
      if (big) T([P(r, y1, Z), P(e, y1, Z), P(e, y1, z0), P(r, y1, z0)], sq(b, .3)); }
  }
  // 문짝 한 장: 돌쩌귀가 원점, k = 1이면 -x 쪽으로 뻗음. 앞면(+z)에 철엽과 못
  function leaf(g, W, Hh, k) {
    if (LV) { if (LV < 2) g.push(k > 0 ? -W / 2 : W / 2, 0, -.06).box(W, Hh, .16, { c: '#574f47', m: M.metal, flood: .6 }).pop(); return; }
    const x0 = k > 0 ? -W : 0, I = { c: '#59524a', m: M.metal, flood: .6 }, w = { c: PAL.woodDark, m: M.wood, flood: .5 }, f = FN(g.t[0], g.t[2]), u = [[0, 0], [1, 0], [1, 1], [0, 1]]; f.m = g.m; f.t = g.t;
    g.push(x0 + W / 2, 0, -.08).box(W, Hh, .14, { ...w, bottom: true }).pop(); quad(g, [[x0, 0, -.004], [x0 + W, 0, -.004], [x0 + W, Hh, -.004], [x0, Hh, -.004]], I, u, .6);
    const nx = Math.max(3, Math.round(W / .27)), ny = Math.round(Hh / .36), dx = W / nx, dy = Hh / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = x0 + dx * i + .006, b = a + dx - .012, c = dy * j, d = c + dy + .02, q = .032, v = rnd(i + k * 9, j), F = { ...I, c: mixHex('#4c463f', '#6b6257', v) }; quad(f, [[a, c, q], [b, c, q], [b, d, .006], [a, d, .006]], F, u, .6); quad(f, [[a, c, 0], [b, c, 0], [b, c, q], [a, c, q]], F, u, .3); const m = (a + b) / 2, y = c + dy * .55, e = .032, z = .02, t = z + .035, N = [[m - e, y, z], [m, y - e, z], [m + e, y, z], [m, y + e, z]]; for (let n = 0; n < 4; n++) f.tri(N[n], N[(n + 1) % 4], [m, y, t], { c: '#8a7f70', m: M.metal, flood: .7 }); }
    for (const y of [.12, Hh - .3]) quad(f, [[x0, y, .045], [x0 + W, y, .045], [x0 + W, y + .16, .045], [x0, y + .16, .045]], { ...I, c: '#443e38' }, u, .6);
    f.m = [1, 0, 0, 0]; f.t = undefined;
  }
  // 홍예 안에 열어 둔 문 두 짝. z = 돌쩌귀 줄, 안쪽(-z)으로 열림
  const doors = (g, aw, Hh, z, W = aw / 2 - .06, th = 1.36) => { for (const k of [1, -1]) { g.push(k * (aw / 2 - .05), 0, z, -k * th); leaf(g, W, Hh, k); g.pop(); } };
  // 협문: 문루로 들어가는 작은 문. 제자리 x축 방향으로 지나감
  const miniRoof = (g, L, D, y, r = .5) => { const t = g.t || [0, 0, 0], F = LV ? null : FN(t[0], t[2]); lit(g, F, .8, () => roofOf(g, { w: L - .75, d: D - .85, y, kind: '맞배', rise: r + .16, over: .42, lift: 0, bow: .04, flood: 1, ...(LV ? { lod: 1 } : { fine: F }) })); };
  const sideDoor = g => { g.push(0, 0, 0, Math.PI / 2); for (const k of [1, -1]) g.push(k * .85, 0, 0).box(.2, 2.05, .3, { c: PAL.wood, m: M.wood, flood: .5 }).pop(); g.push(0, 1.95, 0).box(2.0, .22, .34, { c: PAL.wood, m: M.wood, flood: .5, bottom: true }).pop(); miniRoof(g, 2.9, 1.5, 2.2); g.pop(); };

  // ───────── 문 넷 ─────────
  function gate(f) {
    const two = f.type === 'gate2', w = f.w, t = f.t, hp = f.plat - f.y, g = G(f.x, f.z), aw = two ? 5.0 : 3.9, ah = two ? 5.7 : 4.6, S = { ...O.cut, flood: 1, flood2: .24 }, wz = t / 2 - .8 - 2.9; // wz: 산책길 가운데가 닿는 자리
    g.push(f.x, f.y, f.z, f.ry);
    const body = y => lerp(1, .24, clamp(y / hp, 0, 1)), i0 = g.p.length / 3; g.push(0, -1.6, 0).wall(w, hp + 1.6, t, [{ x: 0, w: aw, h: ah + 1.6 }], S, { ...O.cut, c: mixHex(C.cut, '#8a7a62', .3), flood: .9, glow: .2 }).pop();
    archBand(g, aw, ah, t / 2, 1); archBand(g, aw, ah, -t / 2, -1); lean(g, i0, .045); for (let i = i0; i < g.f.length / 4; i++) if (g.f[i * 4] === M.stone && !g.f[i * 4 + 1] && Math.abs(g.n[i * 3 + 1]) < .5) { g.f[i * 4 + 2] = Math.round(255 * body(g.p[i * 3 + 1] - f.y)); g.f[i * 4 + 3] = GAP * 10; }
    const tz = t / 2 - .045 * hp; // 윗면 반 두께
    doors(g, aw, ah - aw / 2 + .55, t / 2 - .9);
    for (const d of [1, -1]) for (let i = 0; i < (two ? 4 : 3); i++) { // 문루 아래 돌 물받이(누조)
      const n = two ? 4 : 3, x = ((i + .5) / n - .5) * (w - 2), y = hp - .5, zz = t / 2 - .045 * y; g.push(0, 0, 0, d > 0 ? 0 : Math.PI).push(x, y, zz + .28); const q = { ...O.band, flood: .4, bottom: true }, L = 1.0; g.box(.36, LV ? .2 : .13, L, q); if (!LV) for (const k of [1, -1]) g.push(k * .14, .13, 0).box(.08, .1, L, q).pop(); if (!LV) g.push(0, -.12, -.3).box(.3, .12, .42, q).pop(); g.pop().pop();
    }
    if (!LV) { // 겉면의 도드라진 돌
      const c = Math.cos(f.ry), n = Math.sin(f.ry), U0 = c * f.x - n * f.z, Wd = fr(f), r = aw / 2, sp = ah - r;
      for (const d of [1, -1]) relief(d * U0 - w / 2 + .05, d * U0 + w / 2 - .05, 1.62, hp + 1.25, (u, v, e) => { const x = d * u - U0, y = v - 1.6, l = Math.abs(x) > r - .01 ? .045 * hp * v / (hp + 1.6) : .045 * Math.max(0, y), p = Wd(x, d * (t / 2 - l + e)); return [p[0], f.y + y, p[1]]; }, { ...S, flood: 0, pool: 1 }, 0, (a, b, c0, d0, q, q2) => {
        const X = [a, b, (a + b) / 2].map(u => d * u - U0), y0 = c0 - 1.6, y1 = d0 - 1.6; for (const x of X) for (const y of [y0, y1]) if (y < sp + .1 ? Math.abs(x) < r + .85 : Math.hypot(x, y - sp) < r + .8) return 0; if (X[0] * X[1] < 0 && y0 < ah + .8) return 0; if (y1 > hp - .75 && q2 < 2) return 0; return q < .42 ? [.032 + .045 * q2, body((y0 + y1) / 2)] : 0; });
    }
    // 윗면 가장자리의 얇은 돌과 벽돌 담
    g.push(0, hp - .02, 0).box(w + .24, .14, tz * 2 + .24, { ...O.lip, flood: .3, topO: { c: '#cdc1ab', m: M.pave, flood: .3 }, bottom: true }).pop();
    g.pop();
    const y = f.plat + .12, W = fr(f), line = (a, b, o) => { const p = W(...a), q = W(...b), L = Math.hypot(p[0] - q[0], p[1] - q[1]), n = Math.max(1, Math.round(L / 4.2)); for (let i = 0; i < n; i++) merlon({ x: lerp(p[0], q[0], i / n), z: lerp(p[1], q[1], i / n), t: y }, { x: lerp(p[0], q[0], (i + 1) / n), z: lerp(p[1], q[1], (i + 1) / n), t: y }, { mat: O.brickP, h: 1.25, t: .55, capH: .2, ...o, s: L * i / n }); };
    const e = w / 2 - .12, z1 = tz - .1; line([e, z1], [-e, z1]); line([-e + .0, -z1], [e, -z1], { solid: 1, h: .85 });
    for (const k of [1, -1]) { const P = [[k * e, wz + 1.0], [k * e, z1 - .55]], Q = [[k * e, -z1 + .55], [k * e, wz - 1.0]]; for (const s of [P, Q]) if (s[1][1] - s[0][1] > .4) line(...(k > 0 ? s : s.reverse()), { solid: 1 }); }
    g.push(f.x, y, f.z, f.ry);
    for (const k of [1, -1]) { g.push(k * (e - .28), 0, wz); sideDoor(g); g.pop(); g.push(k * (w / 2 + .02), -1.32, wz, k * Math.PI / 2); stairs(g, 2.6, 1.32, 2.4); g.pop(); }
    if (two) hanok(g, { w: 18.6, d: 8.2, bays: [5, 2], h: 3.7, h2: 2.5, w2: 15.2, d2: 5.4, base: .4, baseOut: .7, over: 2.0, roof: '우진각', tiers: 2, wall: 'open', wall2: 'shutter', ridge: 'white', jap: 5, step: false, flood: .44 }), plaque(g, 8.58, 2.7 + .8, 2.75, 0, f.name === '장안문' ? 0 : 1);
    else hanok(g, { w: 10.6, d: 6.2, bays: [3, 2], h: 3.0, base: .4, baseOut: .6, over: 1.7, roof: '팔작', wall: 'open', ridge: 'white', jap: 3, step: false, flood: .44 }), plaque(g, 2.92, 3.1 + .8, 2.2, 0, f.name === '화서문' ? 2 : 3);
    g.pop();
    if (f.name === '팔달문') for (const Q of [[[24.6, 5.9], [w / 2 - .3, 5.2]], [[-w / 2 + .3, 5.2], [-24.6, 5.9]]]) rampart(track(f, Q, f.plat - 1.2, 2.2), { free: 1, T: 5.2, inMat: O.cut, closeA: Q[0][0] > 20, closeB: Q[0][0] < 0, closeM: O.cut, bank: false }); // 양옆 성벽이 끊겨 남은 짧은 토막
    if (two) ong2(f); else ong1(f);
    keep.push([f.x, f.z, w / 2 + 3]);
  }
  // 둥근 옹성(장안문 · 팔달문): 가운데에 홍예문과 작은 문루
  function ong2(f) {
    const { r, th } = f.ong, z0 = f.t / 2, top = f.plat - 1.2, Q = [[r, z0 - 1.2]], bw = 5.2, zb = z0 + Math.sqrt(r * r - bw * bw), a0 = Math.acos(bw / r); let s = 0;
    for (let i = 0; i <= 15; i++) { const a = a0 * i / 15; Q.push([Math.cos(a) * r, z0 + Math.sin(a) * r]); }
    for (let i = 15; i >= 0; i--) { const a = a0 * i / 15; Q.push([-Math.cos(a) * r, z0 + Math.sin(a) * r]); } Q.push([-r, z0 - 1.2]);
    const P = track(f, Q, top, 2.4); let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    const W = fr(f), c = W(0, zb), g0 = H(...c), sl = []; for (const k of [1, -1]) for (const q of [9.5, 14, 18.5, 23, 27.5, 32]) sl.push(L / 2 + k * q);
    rampart(P, { mat: O.brick, base: O.cut, T: th, free: 1, inMat: O.brick, open: [{ s: L / 2, w: 4.6, h: 4.6, g: g0, sk: 0 }], slits: sl, par: 'step', parMat: O.brickP, deckO: { c: '#bdb3a3', m: M.pave }, batter: .35 });
    const g = G(f.x, f.z); g.push(f.x, 0, f.z, f.ry).push(0, g0, zb); archBand(g, 4.6, 4.6, .02, 1, .5); doors(g, 4.6, 2.85, -.75, 2.2, 1.4); g.push(0, 0, -th); archBand(g, 4.6, 4.6, 0, -1, .45); g.pop();
    for (let i = -2; i <= 2; i++) { g.push(i * .62, top - g0 - .5, -.34); if (LV) { if (LV < 2) g.face([...Array(8)].map((_, k) => [Math.cos(k * Math.PI / 4) * .17, Math.sin(k * Math.PI / 4) * .17, .05]), { ...O.dark, flood: .05 }); g.pop(); continue; } const A = k => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)], Rg = (k, r, e) => [A(k)[0] * r, A(k)[1] * r, e], u = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.face([...Array(12)].map((_, k) => Rg(k, .15, .045)), { ...O.dark, flood: 0 }); for (let k = 0; k < 12; k++) { quad(g, [Rg(k, .15, .12), Rg(k, .23, .12), Rg(k + 1, .23, .12), Rg(k + 1, .15, .12)], O.lip, u, .5); quad(g, [Rg(k, .23, .12), Rg(k, .23, 0), Rg(k + 1, .23, 0), Rg(k + 1, .23, .12)], O.lip, u, .5); quad(g, [Rg(k + 1, .15, .12), Rg(k + 1, .15, .045), Rg(k, .15, .045), Rg(k, .15, .12)], { ...O.lip, c: mixHex(C.band, C.dark, .5) }, u, .2); } g.pop(); } // 오성지 다섯 구멍
    g.push(0, top - g0, -th / 2 - .1); hanok(g, { w: 6.6, d: 2.9, bays: [3, 1], h: 2.0, base: .15, baseOut: .25, over: 1.0, roof: '우진각', wall: 'rail', ridge: 'white', jap: 2, step: false, flood: .7 }); g.pop(); g.pop().pop();
    const m = W(0, z0 + 11); keep.push([m[0], m[1], r + 1]); void s;
  }
  // 한쪽이 트인 옹성(화서문 · 창룡문): 밖을 볼 때 왼쪽이 트임
  function ong1(f) {
    const k = f.w / 14.5, z0 = f.t / 2, top = f.y + 4.0, Q0 = [[9.4, 10.4], [8.6, 11.9], [7.1, 13.3], [4.5, 14.8], [1.6, 15.5], [-1.4, 15.3], [-4.7, 14.0], [-7.7, 11.2], [-9.6, 7.3], [-10.1, 2.5], [-10.1, -.9]].map(q => [q[0] * k, z0 + q[1] * k]);
    const cv = new THREE.CatmullRomCurve3(Q0.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal').getSpacedPoints(16).map(v => [v.x, v.z]);
    rampart(track(f, cv, top, 3), { mat: O.brick, base: O.cut, T: f.ong.th, free: 1, inMat: O.brick, batter: .3, closeA: 1, closeM: O.brick, parMat: O.brickP, deckO: { c: '#bdb3a3', m: M.pave }, inPar: .7 });
    const m = fr(f)(0, z0 + 7); keep.push([m[0], m[1], 12 * k]);
  }

  // ───────── 성벽 줄 ─────────
  const byLine = i => D.fac.filter(f => f.line === i && f.p);
  const lineAll = () => D.lines.forEach((l, i) => {
    const P = l.top.map((t, k) => ({ x: l.pts[k * 2], z: l.pts[k * 2 + 1], t })), skip = byLine(i).map(f => { const e = f.type === 'gongsim1' ? 1.25 : .68; const nw = f.name === '서북공심돈'; return [f.s - f.w / 2 + (nw ? 2.3 : e), f.s + f.w / 2 - (nw ? .95 : e)]; }), open = D.open.filter(o => o.line === i);
    for (let k = 0; k < P.length; k += 3) keep.push([P[k].x, P[k].z, l.ridge ? 6 : 8]);
    if (l.ridge) return ridge(l, P, skip);
    const gate = n => /^(장안|창룡|화서)문$/.test(n);
    rampart(P, { skip, open, bank: [l.a && !gate(l.a) && !era ? 1 : .05, l.len - (l.b && !gate(l.b) && !era ? 1 : .05)], ...(era && { endA: l.a === '팔달문', endB: l.b === '팔달문' }), climb: 125, noBank: l.nb, closeA: !l.a || l.a === '남수문', closeB: !l.b || l.b === '남수문', mats: open.filter(o => o.am).map(o => ({ a: o.s - 2.75, b: o.s + 2.75, mat: O.brick })), noPar: open.filter(o => o.am).map(o => [o.s - 1.78, o.s + 1.78]) });
  });
  // 용도: 양쪽에 여장이 있는 성벽 위 길
  function ridge(l, P, skip) {
    rampart(P, { skip, bank: false, deck: false, mat: O.wall });
    const e = P.findIndex(p => p.z > 757), e2 = P.length - 1 - P.slice().reverse().findIndex(p => p.z > 757), A = P.slice(0, e + 1), Bq = P.slice(e2).reverse(), n = Math.max(A.length, Bq.length), at = (Q, f) => { const q = f * (Q.length - 1), i = Math.min(Q.length - 2, q | 0), k = q - i; return [lerp(Q[i].x, Q[i + 1].x, k), lerp(Q[i].t, Q[i + 1].t, k), lerp(Q[i].z, Q[i + 1].z, k)]; };
    for (let i = 0; i < n; i++) { const a = at(A, i / n), b = at(A, (i + 1) / n), c = at(Bq, (i + 1) / n), d = at(Bq, i / n), p = up([a, d, c, b]); quad(G(a[0], a[2]), p, O.path, p.map(q => [q[0], q[2]]), .3, [0, 1, 0]); }
    fillFlat(P.slice(e, e2 + 1).map(p => [p.x, p.z]), P[e].t + .01, O.path);
  }

  // ───────── 둥근 몸통 쌓기 ─────────
  // L = [{ y, rx, rz, n(2 = 타원, 클수록 네모), cx, cz }], 겉면을 아래에서 위로 이음
  function loft(g, L, o, N = 28, fl = [1, .3]) {
    N = few(N);
    const pt = (l, a) => { const s = Math.sin(a), c = Math.cos(a), k = l.n && l.n !== 2 ? (Math.abs(s) ** l.n + Math.abs(c) ** l.n) ** (-1 / l.n) : 1; return [s * k * l.rx + (l.cx || 0), c * k * l.rz + (l.cz || 0)]; }, sc = o.k || 1, y0 = L[0].y, y1 = L[L.length - 1].y;
    const ring = L.map(l => { const P = []; let u = 0; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, p = pt(l, a), q = pt(l, a + .02), r = pt(l, a - .02), t = [q[0] - r[0], q[1] - r[1]], m = Math.hypot(...t) || 1; if (i) u += Math.hypot(p[0] - P[i - 1].p[0], p[1] - P[i - 1].p[1]); P.push({ p, n: [-t[1] / m, t[0] / m], u }); } return P; }); if (o.m === M.stone) for (const r of ring) r.forEach((q, i) => q.u = ring[0][i].u);
    for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < N; i++) { const A = ring[j], B2 = ring[j + 1], w = (r, k, l) => [r[k].p[0], l.y, r[k].p[1]], ry = (L[j].rx - L[j + 1].rx) / Math.max(.05, L[j + 1].y - L[j].y), nn = q => { const m = Math.hypot(1, ry); return [q.n[0] / m, ry / m, q.n[1] / m]; }, f = y => lerp(fl[0], fl[1], clamp((y - y0) / (y1 - y0), 0, 1)); quad(g, [w(A, i, L[j]), w(A, i + 1, L[j]), w(B2, i + 1, L[j + 1]), w(B2, i, L[j + 1])], o, [[A[i].u * sc, L[j].y * sc], [A[i + 1].u * sc, L[j].y * sc], [A[i + 1].u * sc, L[j + 1].y * sc], [A[i].u * sc, L[j + 1].y * sc]], [f(L[j].y), f(L[j].y), f(L[j + 1].y), f(L[j + 1].y)], [nn(A[i]), nn(A[i + 1]), nn(B2[i + 1]), nn(B2[i])]); }
    if (o.m === M.stone && g.t) for (let j = 0; j < L.length - 1; j++) {
      const A = ring[j], B2 = ring[j + 1], y0 = L[j].y, y1 = L[j + 1].y, fy = y => (y - y0) / (y1 - y0), at = (u, y, e) => { const q = fy(y), ur = i => lerp(A[i].u, B2[i].u, q); let i = 0; while (i < N - 1 && ur(i + 1) < u) i++; const k = (u - ur(i)) / (ur(i + 1) - ur(i) || 1), n = [lerp(A[i].n[0], A[i + 1].n[0], k), lerp(A[i].n[1], A[i + 1].n[1], k)]; return g.pt([lerp(lerp(A[i].p[0], A[i + 1].p[0], k), lerp(B2[i].p[0], B2[i + 1].p[0], k), q) + n[0] * e, y, lerp(lerp(A[i].p[1], A[i + 1].p[1], k), lerp(B2[i].p[1], B2[i + 1].p[1], k), q) + n[1] * e]); };
      if (y1 - y0 > .8) relief(.05, Math.min(A[N].u, B2[N].u) * sc - .05, Math.max(y0, -.3) * sc, y1 * sc, (u, v, e) => at(u / sc, v / sc, e), o, 0, (a, b, c, d, q, q2) => { const p = at(a / sc, c / sc, 0), r = at(b / sc, c / sc, 0), m = at((a + b) / 2 / sc, c / sc, 0), h = Math.hypot(m[0] - (p[0] + r[0]) / 2, m[2] - (p[2] + r[2]) / 2), p2 = at(a / sc, d / sc, 0), r2 = at(b / sc, d / sc, 0), w1 = [r[0] - p[0], r[2] - p[2]], w2 = [r2[0] - p2[0], r2[2] - p2[2]]; return q < .44 && h < .02 && (w1[0] * w2[0] + w1[1] * w2[1]) / Math.hypot(...w1) / Math.hypot(...w2) > .996 ? [.032 + .045 * q2, .8] : 0; });
    }
    return a => { const l = L[L.length - 1]; return pt(l, a); };
  }
  const disc = (g, l, o, N = 28, f = .3) => { N = few(N); const P = []; for (let i = 0; i < N; i++) { const s = Math.sin(i / N * Math.PI * 2), c = Math.cos(i / N * Math.PI * 2), k = l.n && l.n !== 2 ? (Math.abs(s) ** l.n + Math.abs(c) ** l.n) ** (-1 / l.n) : 1; P.push([s * k * l.rx + (l.cx || 0), l.y, c * k * l.rz + (l.cz || 0)]); } g.face(P, { ...o, flood: f }, null, [0, 1, 0]); };
  // 포혈: 밝은 돌테를 두른 네모 구멍. 제자리 z = 벽 면
  const port = (g, x, y, z, w = .42, h = .46, ry = 0) => { g.push(x, y, z, ry); if (LV) { const a = w / 2, b = h / 2, u = [[0, 0], [1, 0], [1, 1], [0, 1]], q = (a, b, e, o, f) => quad(g, [[-a, -b, e], [a, -b, e], [a, b, e], [-a, b, e]], o, u, f); q(a + .13, b + .13, .05, LV > 1 ? { ...O.lip, c: mixHex(C.band, C.dark, .35) } : O.lip, .5); if (LV < 2) q(a, b, .08, O.dark, .05); g.pop(); return; } const a = w / 2, b = h / 2, t = .13, d = .085, F = { ...O.lip, flood: .55 }, u = [[0, 0], [1, 0], [1, 1], [0, 1]], q = (x0, x1, y0, y1, o, zz = d) => quad(g, [[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]], o, u, o.flood); q(-a - t, a + t, b, b + t, F); q(-a - t, a + t, -b - t, -b, F); q(-a - t, -a, -b, b, F); q(a, a + t, -b, b, F); q(-a, a, -b, b, { ...O.dark, flood: .05 }, .012); { const I = { ...O.lip, c: mixHex(C.band, C.dark, .42), flood: .25 }, k = [[-a, -b], [a, -b], [a, b], [-a, b]]; k.forEach((p, i) => { const n = k[(i + 1) % 4]; quad(g, [[p[0], p[1], d], [n[0], n[1], d], [n[0], n[1], .012], [p[0], p[1], .012]], I, u, .25); }); } const A = a + t, Bb = b + t, K = [[-A, -Bb], [A, -Bb], [A, Bb], [-A, Bb]]; K.forEach((k, i) => { const n = K[(i + 1) % 4]; quad(g, [[k[0], k[1], -.12], [n[0], n[1], -.12], [n[0], n[1], d], [k[0], k[1], d]], F, u, .5); }); g.pop(); };
  // 현판: 아랫변이 (y, z), 위로 갈수록 앞으로 숙임. i = 글자판(hyeonpan.png)의 칸
  const plaque = (g, y, z, w, _, i) => {
    if (LV) return;
    const h = w * .375, tl = .3, C2 = Math.cos(tl), S2 = Math.sin(tl), P = (x, v, e) => [x, y + v * C2 - e * S2, z + v * S2 + e * C2], b = w * .062, u = [[0, 0], [1, 0], [1, 1], [0, 1]], a = w / 2, up1 = i / 2 | 0, U0 = i % 2 / 2, V = v => (up1 + 1 - v) / 5;
    quad(sign, [P(-a, 0, .02), P(a, 0, .02), P(a, h, .02), P(-a, h, .02)].map(p => g.pt(p)), { c: '#ffffff', m: 0 }, [[U0, V(0)], [U0 + .5, V(0)], [U0 + .5, V(1)], [U0, V(1)]], .6);
    const I = [[-a, 0], [a, 0], [a, h], [-a, h]], E = [[-a - b, -b], [a + b, -b], [a + b, h + b], [-a - b, h + b]], c1 = { c: '#7b3a2a', m: M.lacquer ?? M.plain }, c2 = { c: '#3f6f5c', m: M.lacquer ?? M.plain }, c3 = { c: PAL.woodDark, m: M.wood }; // 테두리: 안쪽 붉은 단, 바깥 초록 단
    I.forEach((p, k) => { const j = (k + 1) % 4, q = I[j], A = E[k], B2 = E[j], m = (p, A, t) => [lerp(p[0], A[0], t), lerp(p[1], A[1], t)], p1 = m(p, A, .4), q1 = m(q, B2, .4); quad(g, [P(...p, .02), P(...p1, .06), P(...q1, .06), P(...q, .02)], c1, u, .6); quad(g, [P(...p1, .06), P(...A, .11), P(...B2, .11), P(...q1, .06)], c2, u, .6); quad(g, [P(...A, .11), P(...A, .03), P(...B2, .03), P(...B2, .11)], c3, u, .5); });
    quad(g, [E[1], E[0], E[3], E[2]].map(p => P(...p, .03)), c3, u, .4);
  };
  const slot = (g, x, y0, z0, y1, z1, w = .32) => {
    const a = w / 2, t = .11, d = .07, F = { ...O.cut, flood: .7 }, u = [[0, 0], [1, 0], [1, 1], [0, 1]], v0 = -.12 / (y1 - y0), v1 = 1 - v0, P = (q, v, e) => [x + q, lerp(y0, y1, v), lerp(z0, z1, v) + e], K = (a0, a1, b0, b1, e, o, f) => quad(g, [P(a0, b0, e), P(a1, b0, e), P(a1, b1, e), P(a0, b1, e)], o, u, f), sd = (p, q, e0, e1, o, f) => quad(g, [P(...p, e0), P(...q, e0), P(...q, e1), P(...p, e1)], o, u, f);
    K(-a, a, 0, 1, LV ? .05 : .01, O.dark, .05); if (LV) return; K(-a - t, -a, v0, v1, d, F, .7); K(a, a + t, v0, v1, d, F, .7); K(-a, a, v0, 0, d, F, .7); K(-a, a, 1, v1, d, F, .7);
    const I = { ...O.cut, c: mixHex(C.cut, C.dark, .45) }, B2 = a + t; sd([-a, 1], [-a, 0], .01, d, I, .3); sd([a, 0], [a, 1], .01, d, I, .3); sd([-a, 0], [a, 0], .01, d, I, .3); sd([a, 1], [-a, 1], .01, d, I, .2); sd([-B2, v0], [-B2, v1], -.08, d, F, .6); sd([B2, v1], [B2, v0], -.08, d, F, .6); sd([B2, v0], [-B2, v0], -.08, d, F, .6); sd([-B2, v1], [B2, v1], -.08, d, F, .6);
  };
  // 귀면 판문: 흰 바탕에 초록 · 노랑 물결과 눈구멍
  function facePanels(g, w, d, h, bx, bz) {
    const u = [[0, 0], [1, 0], [1, 1], [0, 1]], K = [[w, bx, d / 2, 0], [w, bx, d / 2, Math.PI], [d, bz, w / 2, Math.PI / 2], [d, bz, w / 2, -Math.PI / 2]], y0 = .42, y1 = h - .1;
    for (const [len, n, off, ry] of K) { g.push(0, 0, 0, ry); const W = len / n, z = off - .02; const q = (a, b, c, e, col, zz) => quad(g, [[a, c, zz], [b, c, zz], [b, e, zz], [a, e, zz]], { c: col, m: M.wood }, u.map(v => [v[0] * (b - a), v[1] * (e - c)]), .5); q(-len / 2, len / 2, 0, h, PAL.woodDark, z - .06);
      for (let i = 0; i < n; i++) { const a = -len / 2 + W * i + .2, b = a + W - .4; q(a, b, .08, y0 - .06, PAL.greenDark, z); q(a, b, y0, y1, LV ? '#c3bd9d' : '#e6dcc4', z); if (LV) continue; const m = Math.max(2, Math.round((b - a) / .62)), s = (b - a) / m, H1 = y1 - y0; for (let k = 0; k < m; k++) { const c = a + s * k; quad(g, [[c, y0 + .001, z + .012], [c + s, y0 + .001, z + .012], [c + s / 2, y0 + H1 * .34, z + .012]], { c: PAL.green, m: M.plain }, [[0, 0], [1, 0], [.5, 1]], .5); quad(g, [[c + s, y1, z + .012], [c, y1, z + .012], [c + s / 2, y1 - H1 * .3, z + .012]], { c: '#c7863d', m: M.plain }, [[0, 0], [1, 0], [.5, 1]], .5); q(c + s * .36, c + s * .64, y0 + H1 * .5, y0 + H1 * .66, '#2a2c2e', z + .014); } }
      g.pop(); }
  }
  // 치 · 포루 위에 앉는 작은 누각
  const pavil = (g, o) => { hanok(g, { base: .22, baseOut: .28, over: 1.15, roof: '팔작', ridge: 'white', jap: 2, step: false, flood: .5, lod: 0, ...o, wall: o.face ? 'open' : o.wall || 'rail' }); if (o.face) { g.push(0, .24, 0); facePanels(g, o.w - .1, o.d - .1, o.h, o.bays[0], o.bays[1]); g.pop(); } };
  const inFrame = (f, y, fn) => { const g = G(f.x, f.z); g.push(f.x, y, f.z, f.ry); fn(g); g.pop(); };

  const make = {
    gate2: gate, gate1: gate, terrace,
    chi: f => bastion(f, f.top, { slits: f.name === '동삼치' ? [-1.3, 1.3] : f.w > 6 ? [0] : [] }),
    jeokdae: f => { bastion(f, f.top, { slits: [-1.6, 0, 1.6], parMat: O.brickP, base: O.cut, mat: O.cut }); },
    // 포루(砲樓): 벽돌로 높이 쌓고 포혈을 세 줄 낸 집
    poru: f => {
      const top = f.top + 2.1, w = f.w / 2, bt = .3; bastion(f, top, { mat: O.brick, base: O.cut, fl: 1, batter: bt, parMat: O.brickP, parO: { h: .75, capH: .2 }, deckO: { c: '#bdb3a3', m: M.pave }, floorZ: -1.3 });
      inFrame(f, 0, g => {
        const y0 = H(...fr(f)(0, f.p)), h = top - y0, d = y => prof((y - y0) / h, bt), rows = [y0 + h * .3, y0 + h * .55, y0 + h * .8];
        rows.forEach((y, r) => { const n = r % 2 ? 2 : 3, m = Math.max(2, Math.round((f.p - 1) / 1.9)); for (let i = 0; i < n; i++) port(g, (i - (n - 1) / 2) * f.w * .29, y, f.p - d(y)); for (let i = 0; i < m; i++) for (const k of [1, -1]) { const z = .9 + (f.p - 1.8) * (i + .5) / m; if (y > f.top - 3.4 || z > 1.2) port(g, k * (w - d(y)), y, z, .42, .46, k * Math.PI / 2); } });
        g.push(0, f.top - .6, -1.12).wall(f.w - .55, top - f.top + .6, .46, [{ x: 0, w: 1.3, h: 2.45 }], { ...O.brick, flood: .5 }).pop(); g.push(0, f.top, -1.0).box(1.3, 1.85, .1, { c: PAL.wood, m: M.wood, flood: .4 }).pop();
        g.push(0, top, f.p / 2 - .25, Math.PI / 2); pavil(g, { w: f.p - 2.1, d: f.w - 2.4, bays: [3, 1], h: 1.95, roof: '우진각', over: 1.2, face: 1 }); g.pop();
      });
    },
    // 포루(鋪樓): 치 위에 군사가 머무는 누각
    posa: f => {
      const hi = f.name === '동북포루' ? .9 : 0, top = f.top + hi; bastion(f, top, { parMat: O.brickP, parO: { h: .85, capH: .2 }, mat: hi ? O.cut : O.wall, ...(hi ? { floorZ: -1.3 } : {}) });
      inFrame(f, top, g => { if (hi) { g.push(0, -hi - .5, -1.1).box(f.w - .7, hi + .5, .5, { ...O.cut, flood: .5 }).pop(); g.push(0, -hi, -1.35, Math.PI); stairs(g, 2.2, hi, 1.5); g.pop(); } const op = f.name === '동일포루' ? 3 : f.name === '동이포루' ? 2 : 0; g.push(0, 0, f.p / 2 - .3, op ? Math.PI / 2 : 0); pavil(g, op ? { w: f.p - 2.8, d: f.w - 2.9, bays: [op, 1], h: 2.05, roof: '우진각', wall: 'none' } : { w: f.w - 2.7, d: f.p - 2.5, bays: [2, 2], h: 2.05, face: 1 }); g.pop(); });
    },
    // 서북공심돈: 돌 받침 → 벽돌 몸통 → 누각
    gongsim1: f => inFrame(f, f.y, g => {
      const c = f.p / 2 - .7, a = f.w / 2 + .25, b = f.p / 2 + 1.0, hs = f.top - f.y + .15, hb = hs + 5.45, dx = f.name === '서북공심돈' ? -1.65 : 0, dw = dx ? 1.05 : 1.2, S = (y, k, n = 7) => ({ y, rx: a - k, rz: b - k, n, cz: c });
      loft(g, [S(-1.6, 0), S(0, 0), S(hs * .5, .32), S(hs, .5)], { ...O.cut, k: 1 }, 36, [1, .7]); loft(g, [S(hs, .5), S(hs, .4), S(hs + .16, .4), S(hs + .16, .55)], O.lip, 36, [.6, .6]);
      const L = loft(g, [S(hs + .16, .55), S(hb, .95)], O.brick, 36, [.65, .3]); void L; loft(g, [S(hb, .95), S(hb, .85), S(hb + .14, .8), S(hb + .14, .95)], O.lip, 36, [.4, .4]); disc(g, S(hb + .13, .9), { c: '#bdb3a3', m: M.pave }, 36);
      for (const x of [-1.7, 0, 1.7]) slot(g, x, hs * .22, c + b - .13, hs * .72, c + b - .35);
      for (const [y, n] of [[hs + 1.25, 4], [hs + 2.85, 3], [hs + 4.4, 4]]) { const k = lerp(.55, .95, (y - hs) / (hb - hs)); for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 1.2; port(g, q, y, c + b - k, .34, .36); if (y > hs + 2 || Math.abs(q - dx) > 1.15) port(g, q, y, c - b + k, .34, .36, Math.PI); for (const e of [1, -1]) port(g, e * (a - k), y, c + q, .34, .36, e * Math.PI / 2); } }
      loft(g, [S(hb + .14, .95), S(hb + 1.15, .98)], O.brick, 36, [.35, .3]); loft(g, [S(hb + 1.15, .98), S(hb + 1.15, .9), S(hb + 1.28, .9)], O.cap, 36, [.3, .3]); loft(g, [S(hb + 1.28, .9), S(hb + 1.42, 1.15), S(hb + 1.28, 1.42), S(hb + 1.2, 1.36)], O.capTop, 36, [.3, .3]); inner(g, S(hb + .1, 1.36), S(hb + 1.26, 1.36), 36);
      for (let i = 0; i < 3; i++) for (const e of [0, 1, 2, 3]) { const q = (i - 1) * 1.7, r = e * Math.PI / 2, off = (e % 2 ? a : b) - .97; g.push(0, 0, c, r); port(g, q, hb + .68, off, .26, .3); g.pop(); }
      g.push(0, hb + .12, c); pavil(g, { w: 3.9, d: 3.7, bays: [2, 2], h: 2.25, over: 1.35, wall: 'shutter', jap: 3 }); g.pop();
      g.push(dx, hs - .3, c - b + .38, Math.PI); g.push(0, 0, .04).box(dw, 1.9, .1, { c: PAL.wood, m: M.wood, flood: .5 }).pop(); archBand(g, dw, 2.0, .06, 1, .24); g.pop();
    }),
    // 동북공심돈: 소라처럼 둥근 벽돌 돈대와 가운데 누각
    gongsim2: f => {
      const y = f.top, W = fr(f), gb = B(f.x, f.z), R0 = 7.5, N = 36, LP = D.lines[1].pts, near = w => { for (let i = 0; i < LP.length; i += 2) if (Math.hypot(LP[i] - w[0], LP[i + 1] - w[1]) < 3.4) return true; return false; };
      for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { // 성 안쪽을 흙으로 돋운 자리
        const A = k => i + k, P = (k, e) => { const a = A(k) / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); let w0 = W(s * R0, c * R0), d = 0; for (; d < 20; d += .4) { const w = W(s * (R0 + d), c * (R0 + d)); if (y - d / 2.5 < H(...w) - .2 || near(w)) break; } const r = R0 + (d + .4) * e, w = W(s * r, c * r); void w0; return [w[0], Math.min(y - .02 - (r - R0) / 2.5, e === 1 ? H(...w) - .3 : 1e9), w[1]]; };
        const a = (i + .5) / N * Math.PI * 2; if (Math.cos(a) > -.12) continue; const q0 = [P(0, j / 4), P(0, (j + 1) / 4), P(1, (j + 1) / 4), P(1, j / 4)], p = up(q0), nn = p.map(q => { const X = q[0] - f.x, Z = q[2] - f.z, l = Math.hypot(X, Z); return [X / l * .36, .93, Z / l * .36]; }); quad(gb, p, { c: PAL.grass, m: 0 }, p.map(q => [q[0], q[2]]), 0, nn);
      }
      inFrame(f, y, g => {
        const S = (h, k) => ({ y: h, rx: 6.15 - k, rz: 5.9 - k });
        disc(g, { y: .01, rx: R0, rz: R0 }, O.path, 36); loft(g, [S(-.4, -.06), S(.5, -.02), S(.5, .05)], { ...O.cut, k: 1.2 }, 40, [1, .95]); loft(g, [S(.5, .05), S(3.7, .3)], O.brick, 40, [1, .5]); loft(g, [S(3.7, .3), S(3.7, .2), S(3.86, .2), S(3.86, .34)], O.lip, 40, [.5, .5]); loft(g, [S(3.86, .32), S(5.0, .38)], O.brick, 40, [.62, .4]); disc(g, S(4.1, .5), { c: '#bdb3a3', m: M.pave }, 40); loft(g, [S(5.0, .38), S(5.0, .9)], O.brick, 40, [.3, .3]);
        inner(g, { y: 4.08, rx: 5.27, rz: 5.02 }, { y: 5.02, rx: 5.27, rz: 5.02 }, 40);
        for (const [h, n, q] of [[1.5, 5, .1], [2.8, 8, .3], [4.4, 9, .2]]) for (let i = 0; i < n; i++) { const a = (i + q) / n * Math.PI * 2 + .3, k = h > 3.7 ? .35 : lerp(.05, .3, (h - .5) / 3.2), s = Math.sin(a), c = Math.cos(a), x = s * (6.15 - k), z = c * (5.9 - k); if (h < 2 && c < -.9) continue; port(g, x, h, z, .3, .34, Math.atan2(s / 6.15, c / 5.9)); }
        g.push(0, 0, -5.93, Math.PI); g.push(0, 0, .02).box(1.35, 1.95, .1, { c: PAL.woodDark, m: M.wood, flood: .7 }).pop(); for (let i = 0; i < 6; i++) g.push((i - 2.5) * .215, .04, .1).box(.2, 1.9, .06, { c: mixHex(PAL.wood, PAL.woodDark, i % 2 * .25), m: M.wood, flood: .7 }).pop(); for (const y of [.35, 1.62]) g.push(0, y, .15).box(1.26, .1, .05, { c: PAL.woodDark, m: M.wood, flood: .7, bottom: true }).pop();
        g.push(0, 1.0, .175); { const R1 = .27, ar = (cx, r, a, b, n = 10) => [...Array(n + 1)].map((_, i) => { const t = lerp(a, b, i / n) * Math.PI; return [cx + Math.cos(t) * r, Math.sin(t) * r]; }), half = (P, c) => { for (const t of THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), [])) { const T = t.map(i => P[i]), q = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]); g.face((q > 0 ? T : T.reverse()).map(p => [p[0], p[1], .012]), { c, m: M.plain, flood: .7 }); } }; g.face(ar(0, R1 + .035, 0, 1.9, 19).map(p => [p[0], p[1], 0]), { c: PAL.white, m: M.plain, flood: .7 }); const S1 = [...ar(-R1 / 2, R1 / 2, 1, 2), ...ar(R1 / 2, R1 / 2, 1, 0).slice(1)]; half([...ar(0, R1, 0, 1), ...S1.slice(1, -1)], '#a8432f'); half([...ar(0, R1, 1, 2), ...S1.slice(1, -1).reverse()], '#3f5f8a'); } g.pop(); archBand(g, 1.35, 2.1, .06, 1, .3); g.pop();
        g.push(0, 4.1, 0); pavil(g, { w: 4.8, d: 3.4, bays: [3, 2], h: 2.3, over: 1.35, wall: 'rail', jap: 3, roof: '우진각' }); g.pop();
      });
      const M2 = 12, w = p => W(p[0], p[1]); // 여장 열두 타
      for (let i = 0; i < M2; i++) { const at = a => { const q = w([Math.sin(a) * 5.77, Math.cos(a) * 5.52]); return { x: q[0], z: q[1], t: y + 5.0 }; }, a0 = (i + .04) / M2 * Math.PI * 2, a1 = (i + .96) / M2 * Math.PI * 2; for (let k = 0; k < 2; k++) merlon(at(lerp(a1, a0, k / 2)), at(lerp(a1, a0, (k + 1) / 2)), { mat: O.brickP, h: .62, t: .5, capH: .2, solid: 1 }); }
    },
    // 봉돈: 벽돌로 쌓은 봉수대와 굴뚝 다섯
    bongdon: f => {
      const top = f.top + 1.5; bastion(f, top, { slits: [-4.2, 4.2], mat: O.brick, base: O.cut, batter: .3, par: 'step', parO: { hs: [.7, 1.1, 1.55], t: .8 }, deckO: { c: '#a9a199', m: M.brick }, floorZ: -1.3 });
      inFrame(f, 0, g => {
        const w = f.w / 2, F = { ...O.brick, flood: .8, flood2: .4 }, wl = (x, z, W, D2, h, y = top) => { g.push(x, y, z).box(W, h, D2, F); g.push(0, h, 0).box(W + .14, .12, D2 + .14, { ...O.cap, flood: .35, bottom: true }).pop(); g.pop(); };
        g.push(0, f.top - .8, -1.1).box(f.w - .6, 2.3, .5, F).pop(); // 안쪽 단
        { const g0 = H(...fr(f)(0, f.p)), d = y => prof((y - g0) / (top - g0), .3); for (let i = 0; i < 6; i++) port(g, (i - 2.5) * 2.4, top - 1.15, f.p - d(top - 1.15), .3, .34); for (const k of [1, -1]) for (const z of [1.0, 2.9]) port(g, k * (w - d(top - 1.15)), top - 1.15, z, .3, .34, k * Math.PI / 2); }
        for (let i = 0; i < 5; i++) { const x = (i - 2) * 2.95, z = f.p - 1.75; g.push(x, top, z); loft(g, [{ y: -.1, rx: .98, rz: .98 }, { y: .9, rx: 1.06, rz: 1.06 }, { y: 1.9, rx: 1.0, rz: 1.0 }, { y: 2.7, rx: .84, rz: .84 }, { y: 3.15, rx: .68, rz: .68 }], O.brick, 18, [1, .55]); loft(g, [{ y: 3.15, rx: .68, rz: .68 }, { y: 3.15, rx: .72, rz: .72 }, { y: 3.28, rx: .72, rz: .72 }, { y: 3.28, rx: .42, rz: .42 }], O.cap, 18, [.4, .4]); disc(g, { y: 3.02, rx: .43, rz: .43 }, O.dark, 18, 0); inner(g, { y: 3.0, rx: .42, rz: .42 }, { y: 3.28, rx: .42, rz: .42 }, 18); port(g, 0, .95, -1.05, .34, .6, Math.PI); g.pop(); if (i < 4) wl(x + 1.475, f.p - 1.2, 1.2, .5, 1.75); }
        // 성 안쪽 마당과 담
        const T = f.top, B0 = T - 4.6, i0 = g.f.length / 4; g.push(0, B0 - 1, -4.4).box(f.w - .4, T - B0 + 1, 6.5, { ...F, flood: 1, flood2: .3, topO: { c: '#b7ad9d', m: M.pave, flood: .4 } }).pop(); pools(g, i0);
        for (const k of [1, -1]) { wl(k * (w - .5), -4.6, .55, 5.6, 1.9, T); wl(k * (w * .56), -7.35, w * .78, .5, 1.9, T); port(g, k * w * .56, T + 1.1, -7.6, .34, .4, Math.PI); }
        g.push(0, T, -7.35); for (const k of [1, -1]) g.push(k * .95, 0, 0).box(.24, 2.2, .3, { c: PAL.wood, m: M.wood, flood: .6 }).pop(); g.push(0, 2.15, 0).box(2.2, .2, .32, { c: PAL.wood, m: M.wood, flood: .5, bottom: true }).pop(); miniRoof(g, 3.0, 1.5, 2.4); g.pop();
        g.push(0, 0, -7.6, Math.PI); const y0 = H(...fr(f)(0, -11)); g.push(0, y0, 0); stairs(g, 2.4, Math.max(.4, T - y0), Math.max(1, (T - y0) * 1.5)); g.pop().pop();
        g.push(0, T, -1.35, Math.PI); stairs(g, 2.2, 1.5, 2.3); g.pop();
      });
      const m = fr(f)(0, -6); keep.push([m[0], m[1], 10]);
    },
    // 동북노대: 쇠뇌를 쏘던 벽돌 대
    nodae: f => { bastion(f, f.top + .6, { mat: O.brick, base: O.cut, batter: .5, par: 'step', deckO: { c: '#bdb3a3', m: M.pave }, floorZ: -1.3 }); inFrame(f, f.top, g => { g.push(0, -.5, -1.1).box(f.w - .7, 1.1, .5, { ...O.brick, flood: .5 }).pop(); g.push(0, 0, -1.35, Math.PI); stairs(g, 2, .6, 1); g.pop(); }); },
    // 서노대: 여덟모 벽돌 대
    seonodae: f => {
      const W = fr(f), h = 3.7, y0 = Math.max(f.y, H(...W(-3, 0))), P = (r, i) => [Math.sin((i + .5) * Math.PI / 4) * r, Math.cos((i + .5) * Math.PI / 4) * r], g = G(f.x, f.z), r0 = 4.0, r1 = 3.45; g.push(f.x, y0, f.z, f.ry);
      for (let i = 0; i < 8; i++) { const a = P(r0, i), b = P(r0, i + 1), c = P(r1, i + 1), d = P(r1, i), L = Math.hypot(a[0] - b[0], a[1] - b[1]); quad(g, [[a[0], -2, a[1]], [b[0], -2, b[1]], [b[0], .55, b[1]], [a[0], .55, a[1]]], O.cut, [[0, 0], [L, 0], [L, 2.55], [0, 2.55]], 1); quad(g, [[a[0], .55, a[1]], [b[0], .55, b[1]], [c[0], h, c[1]], [d[0], h, d[1]]], O.brick, [[0, 0], [L, 0], [L, h], [0, h]], [.95, .95, .4, .4]); }
      g.face([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const p = P(r1, i); return [p[0], h, p[1]]; }), { c: '#bdb3a3', m: M.pave, flood: .3 }, null, [0, 1, 0]);
      g.push(0, 0, -r0 * .9, Math.PI); stairs(g, 1.9, h, 4.6); g.pop().pop();
      for (let i = 0; i < 8; i++) { if (i === 3) continue; const a = W(...P(r1 - .02, i + 1)), b = W(...P(r1 - .02, i)); stepMerlon({ x: a[0], z: a[1], t: y0 + h }, { x: b[0], z: b[1], t: y0 + h }, { t: .45, hs: [.5, .85, 1.2] }); }
    },
    // 서장대: 두 층, 네모지붕
    seojang: f => { const y0 = f.y + .3; inFrame(f, y0, g => {
      const S = { ...O.cut, flood: 1, flood2: .34, topO: { c: '#cdc2ae', m: M.pave, flood: .5 } }, i0 = g.f.length / 4; g.push(0, -2.4, 0).box(15.4, 3.1, 15.4, S).pop(); g.push(0, .7, 0).box(11.6, .55, 11.6, { ...S, flood: .6 }).pop(); pools(g, i0); for (const k of [1, -1]) { const gy = H(...fr(f)(k * 4, 9.4)) - y0, h = .7 - gy; g.push(k * 4, gy, 7.7); stairs(g, 2.1, h, h * 1.5); g.pop(); } g.push(0, .7, 5.8); stairs(g, 2.6, .55, .8); g.pop();
      g.push(0, 1.25, 0); for (let i = 0; i < 4; i++) for (const k of [1, -1]) { const q = (i - 1.5) * 2.75; for (const [x, z] of [[q, k * 4.125], [k * 4.125, q]]) g.push(x, 0, z).box(.52, 1.0, .52, { ...O.cut, flood: .8 }).pop(); }
      hanok(g, { w: 8.25, d: 8.25, bays: [3, 3], h: 3.3, base: 0, w2: 3.9, d2: 3.9, h2: 1.75, over: 1.75, roof: '사모', tiers: 2, wall: 'open', wall2: 'door', ridge: 'white', jap: 3, step: false, flood: .7, rise: 2.5 });
      const top = finTop(8.25, 3.9, 3.3, 1.75, 2.5); g.push(0, top, 0); [[0, .42, .5, .3], [.3, .3, .34, .28], [.58, .4, .4, .3], [.88, .22, .26, .25], [1.13, .3, .16, .26], [1.39, .1, .02, .6]].forEach(([y, a, b, h]) => g.push(0, y, 0).cyl(a, b, h, 10, { c: PAL.tileDark, m: M.paint, flood: .5 }).pop()); g.pop();
      plaque(g, finTop(8.25, 3.9, 3.3, 1.75, 2.5) - 2.5 - .3 + .12 - .4 - .72, 3.9 / 2 + .76, 1.95, 0, 6); g.pop();
    }); keep.push([f.x, f.z, 11]); },
    // 동장대(연무대): 단 위의 큰 팔작집과 담으로 두른 마당
    jangdae: f => { const y0 = Math.max(...[-10, 0, 10].flatMap(x => [-6, 6, 14, 24].map(z => H(...fr(f)(x, z))))) + .32, ft = (x, z) => H(...fr(f)(x, z)) - y0; inFrame(f, y0, g => {
      const S = { ...O.cut, flood: .7, topO: { c: '#d3c19b', m: M.plain, flood: .3 } }, z1 = 24; g.push(0, -5.2, (z1 - 8.6) / 2).box(24, 5.0, z1 + 8.6, S).pop(); g.push(0, -.2, 2.6).box(20.6, .65, 21.6, S).pop(); g.push(0, .45, -.5).box(18.4, .75, 14.6, { ...S, topO: { c: '#cdc2ae', m: M.pave, flood: .4 } }).pop();
      for (const x of [-5.4, 0, 5.4]) { g.push(x, .45, 6.8); stairs(g, 2.4, .75, 1.2); g.pop(); } for (const x of [-6.5, 6.5]) { g.push(x, -.2, 13.4); stairs(g, 2.4, .65, 1.1); g.pop(); const b = ft(x, z1 + 1.5); g.push(x, b, z1); stairs(g, 2.4, -.2 - b, (-.2 - b) * 1.5); g.pop(); }
      const ramp = (z, h, b, run) => { const w = 2.3, u = [[0, 0], [w, 0], [w, run], [0, run]], F = { c: '#cbb88f', m: M.plain, flood: .4 }; g.push(0, 0, z); quad(g, [[-w, b, run], [w, b, run], [w, h, 0], [-w, h, 0]], F, u, .4); for (const k of [1, -1]) { g.face(k > 0 ? [[w, b - .8, run], [w, b - .8, 0], [w, h, 0], [w, b, run]] : [[-w, b - .8, 0], [-w, b - .8, run], [-w, b, run], [-w, h, 0]], O.cut); g.bar([k * w, h - .1, 0], [k * w, b - .1, run], .4, .3, { ...O.lip, flood: .4 }); } g.pop(); }; // 말이 오르는 경사로
      ramp(13.4, .45, -.2, 3.2); const b = ft(0, z1 + 4); ramp(z1, -.2, b, Math.max(2.5, (-.2 - b) * 3.6));
      g.push(0, 1.2, -.5); hanok(g, { w: 15.2, d: 11.4, bays: [5, 4], h: 3.5, base: .3, baseOut: .5, over: 2.0, roof: '팔작', wall: 'none', ridge: 'white', jap: 3, step: false, flood: .65, rise: 4.9 }); plaque(g, 3.0, 5.7 + .78, 2.6, 0, 7); g.pop();
    });
      const W = fr(f), yard = [[-13.5, -11], [-13.5, 44], [-4, 47], [4, 47], [13.5, 44], [13.5, -11]]; tileWall(yard.slice(0, 3), W); tileWall(yard.slice(3), W); tileWall([[13.5, -11], [-13.5, -11]], W);
      const c = W(0, 47), g = G(...c), yg = H(...c); g.push(c[0], yg, c[1], f.ry); hanok(g, { w: 7.6, d: 2.6, bays: [3, 1], h: 2.5, base: .2, baseOut: .3, over: .9, roof: '맞배', wall: { f: ['door', 'none', 'door'], b: ['door', 'none', 'door'], s: 'plaster' }, dan: false, wood: PAL.wood, lod: 1, step: false, flood: .4 }); g.pop();
      for (let i = 0; i < 6; i++) { const m = W(0, i * 9); keep.push([m[0], m[1], 15]); }
    },
    // 각루
    gakru: f => {
      if (f.kind === '서남') { inFrame(f, f.top, g => { g.push(0, -.4, 0).box(8.2, .95, 11.2, { ...O.cut, flood: .7, topO: { c: '#cdc2ae', m: M.pave, flood: .4 } }).pop(); g.push(0, .55, 0); g.push(0, 0, 0, Math.PI / 2); hanok(g, { w: 8.4, d: 5.2, bays: [3, 2], h: 2.8, base: .15, baseOut: .3, over: 1.4, wall: { f: ['shutter', 'rail', 'none'], b: ['none', 'rail', 'shutter'], s: 'none', s2: 'shutter' }, ridge: 'white', jap: 3, roof: '팔작', step: false, flood: .6 }); { const F = { c: PAL.woodDark, m: M.wood, flood: .5 }; for (const [x, z, q, b] of [[-2.8, 2.42, 0, 2.6], [-2.8, -2.42, 0, 2.6], [-4.02, 0, Math.PI / 2, 4.9]]) { g.push(x, .2, z, q).box(b, 2.7, .05, F).pop(); } } g.pop(); g.push(0, 0, 0, Math.PI); plaque(g, 2.62, 4.2 + .76, 1.5, 0, 8); g.pop(); g.push(0, -.55, -5.6, Math.PI); stairs(g, 2.2, .55, .9); g.pop().pop(); }); return; }
      const nw = f.kind === '서북', w = nw ? 7.4 : 5.2, d = nw ? 6.0 : 5.0, y = f.top + .02; inFrame(f, y, g => { if (!nw) g.push(0, 0, -1.9); g.push(0, -5, 0).box(w + 1.5, 5.75, d + 1.5, { ...(nw ? O.cut : O.brick), flood: .9, flood2: .45, topO: { c: '#cdc2ae', m: M.pave, flood: .4 } }).pop(); g.push(0, .75, 0); hanok(g, { w, d, bays: nw ? [3, 2] : [2, 2], h: 2.6, base: .12, baseOut: .25, over: 1.4, roof: nw ? '팔작' : '우진각', wall: nw ? 'rail' : 'open', ridge: 'white', jap: nw ? 3 : 2, step: false, flood: .6 }); if (nw) { g.push(0, -.75, -d / 2 - .7, Math.PI); stairs(g, 2, .75, 1.2); g.pop(); } else { g.push(0, .14, 0); facePanels(g, w - .1, d - .1, 2.6, 2, 2); g.pop(); g.push(w / 2 + .7, -.75, .9, Math.PI / 2); stairs(g, 1.6, .75, 1.2); g.pop(); g.push(0, -2.9, -d / 2 - .74, Math.PI); g.push(0, 0, .03).box(1.2, 1.75, .08, { c: PAL.wood, m: M.wood, flood: .6 }).pop(); archBand(g, 1.2, 1.9, .04, 1, .26, O.cut); g.pop(); } g.pop(); if (!nw) g.pop(); });
    },
    // 방화수류정: 벽돌 받침 위에 여러 갈래 지붕이 얽힌 정자
    banghwa: f => inFrame(f, f.top, g => {
      g.push(0, 0, -.6); const h0 = 1.55, F = { ...O.brick, flood: .9, flood2: .5, topO: { c: '#a3764f', m: M.wood, flood: .4 } }, A = [8.7, 4.7], Bx = [4.5, 9.0], post = { c: PAL.wood, m: M.wood, flood: .6 };
      const base = (w, d) => { g.push(0, -.4, 0).box(w + .7, .5, d + .7, { ...O.cut, flood: .9 }).pop(); g.push(0, 0, 0).box(w - .1, h0, d - .1, F).pop(); }; base(...A); base(...Bx);
      for (const [w, d, nx, nz] of [[...A, 3, 1], [Bx[0], Bx[1], 1, 3]]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) g.push(-w / 2 + w * i / nx, 0, -d / 2 + d * j / nz).box(.4, h0, .4, post).pop();
      g.push(0, h0, 0); const k = { h: 2.75, base: 0, over: 1.45, roof: '팔작', ridge: 'white', step: false, flood: .65, jap: 2 };
      hanok(g, { ...k, w: A[0], d: A[1], bays: [3, 1], wall: { f: ['rail', 'none', 'rail'], b: ['rail', 'none', 'rail'], s: 'rail' }, rise: 2.7 });
      g.push(0, .012, 0, Math.PI / 2); hanok(g, { ...k, w: Bx[1], d: Bx[0], bays: [3, 1], wall: { f: ['rail', 'none', 'rail'], b: ['rail', 'none', 'rail'], s: 'rail' }, rise: 2.95, h: 2.78 }); g.pop();
      g.push(0, 2.78 + .75 - .1 + 2.95 + .2, 0); [[0, .4, .46, .26], [.26, .24, .34, .24], [.5, .34, .2, .26], [.76, .1, .02, .55]].forEach(([y, a, b, h]) => g.push(0, y, 0).cyl(a, b, h, 10, { c: '#3f746f', m: M.paint, flood: .5 }).pop()); g.pop(); g.pop();
      for (const [x, z, r] of [[A[0] / 2 - .03, 0, Math.PI / 2], [-A[0] / 2 + .03, 0, -Math.PI / 2]]) { g.push(x, 0, z, r); g.push(0, 0, 0).box(1.2, 1.3, .06, { c: PAL.woodDark, m: M.wood, flood: .5 }).pop(); archBand(g, 1.2, 1.36, .0, 1, .24, { ...O.brick, c: '#b7aea5' }); g.pop(); }
      g.push(-3.3, 0, -A[1] / 2, Math.PI); stairs(g, 1.5, h0, 2.1, { c: PAL.wood, m: M.wood }); g.pop(); g.push(0, 0, 0, Math.PI); plaque(g, h0 + 2.42, Bx[1] / 2 + .76, 1.9, 0, 5); g.pop(); g.pop();
    }),
    // 화홍문: 무지개 수문 일곱과 누각. 바닥돌은 물 밑까지
    hwahong: f => {
      const hw = f.y - 3.6, h = f.deck - hw, w = f.w, t = f.t, n = 7, sp = 3.95, ah = h - 1.0; inFrame(f, hw, g => {
        const holes = [...Array(n)].map((_, i) => ({ x: (i - 3) * sp, w: 2.65, h: ah })), S = { c: '#d0c7b6', m: M.stone, flood: 1, flood2: .55 };
        g.wall(w, h, t, holes, S, { ...O.cut, c: '#c0b196', flood: .8, glow: .22 }); for (const q of holes) { g.push(q.x, 0, 0); archBand(g, 2.65, ah, t / 2, 1, .5); archBand(g, 2.65, ah, -t / 2, -1, .5); g.pop(); }
        for (let i = 0; i <= n; i++) for (const k of [1, -1]) if (i && i < n) { const x = (i - 3.5) * sp; g.push(x, 0, k * (t / 2 + .28)).box(1.0, 1.5, .62, { ...S, c: C.cut }).pop(); } // 물가름돌
        g.push(0, h, 0).box(w + .1, .16, t + .3, { ...O.lip, flood: .5, bottom: true, topO: { c: '#cfc5b2', m: M.pave, flood: .5 } }).pop();
        // 성 안쪽(남) 난간: 돌받침 · 나무 기둥 · 줄
        const zR = -t / 2 + .1; for (let i = 0; i <= 14; i++) { const x = (i / 14 - .5) * (w - .6); g.push(x, h + .16, zR).box(.46, .32, .4, { ...O.cut, flood: .6 }); g.push(0, .32, 0).cyl(.08, .07, .85, 6, { c: '#c07a3a', m: M.wood, flood: .5 }).pop().pop(); } for (const y of [.75, 1.1]) g.push(0, h + y, zR).box(w - .6, .05, .05, { c: '#d9cfbb', m: M.plain, flood: .4, bottom: true }).pop();
        // 누각: 북쪽으로 붙여 세우고, 마루 밑은 무늬 벽돌
        g.push(0, h + .16, .85); g.push(0, 0, 0).box(9.4, .22, 5.9, { ...O.cut, flood: .7 }).pop(); g.push(0, .22, 0).box(8.6, .95, 5.1, { c: '#d6d0c4', m: M.brick, flood: .7, topO: { c: '#b7936a', m: M.wood, flood: .4 } }).pop(); for (let i = 0; i <= 3; i++) for (const k of [1, -1]) g.push((i - 1.5) * 2.93, .22, k * 2.65).box(.42, .95, .42, { c: PAL.wood, m: M.wood, flood: .6 }).pop();
        g.push(0, 1.17, 0); hanok(g, { w: 8.8, d: 5.3, bays: [3, 2], h: 2.9, base: 0, over: 1.75, roof: '팔작', wall: 'rail', ridge: 'white', jap: 3, step: false, flood: .7 }); g.push(0, 0, 0, Math.PI); plaque(g, 2.52, 2.65 + .76, 2.0, 0, 4); g.pop(); g.push(0, -.95, -2.65, Math.PI); stairs(g, 1.6, .95, 1.5, { c: PAL.wood, m: M.wood }); g.pop().pop().pop();
      });
      const W = fr(f), L = f.w / 2 - .1, z = f.t / 2 - .02, y = f.deck + .16; for (let i = 0; i < 6; i++) { const a = W(lerp(L, -L, (i + .03) / 6), z), b = W(lerp(L, -L, (i + .97) / 6), z); merlon({ x: a[0], z: a[1], t: y }, { x: b[0], z: b[1], t: y }, { mat: O.brickP, h: 1.15 }); }
      for (const k of [1, -1]) { // 다리 양 끝의 돌 디딤터와 땅으로 내려가는 계단
        const lx = k * (f.w / 2 + 2.35), c = W(lx, .3), g = G(...c), top = f.deck + .16, gy = Math.min(H(...W(lx, -7)), H(...W(lx + k * 2, -4))), P = { ...O.cut, flood: .7, topO: { c: '#cfc5b2', m: M.pave, flood: .4 } }; g.push(f.x, 0, f.z, f.ry); g.push(lx, gy - 1.2, .3).box(4.7, top - gy + 1.2, 9.6, P).pop();
        g.push(k * (f.w / 2 + 4.5), top, -.9).box(.36, .62, 7.2, { ...O.par, flood: .4 }); g.push(0, .62, 0).box(.46, .12, 7.3, { ...O.capLight, flood: .3, bottom: true }).pop().pop();
        g.push(lx, gy, -4.5, Math.PI); stairs(g, 3.2, top - gy, (top - gy) * 1.6); for (const q of [1, -1]) g.bar([q * 1.78, top - gy - .16, -.1], [q * 1.78, -.1, (top - gy) * 1.6 + .2], .34, .36, { ...O.lip, flood: .35 }); g.pop().pop(); keep.push([c[0], c[1], 7]); steps.push([...W(lx, -4.5 - (top - gy) * 1.6)].flatMap((v, i) => i ? [gy, v] : [v]));
      } keep.push([f.x, f.z, 17]); for (const x of [-7.5, 7.5]) for (const z of [-15, -9, 9, 15, 20]) keep.push([f.x + x, f.z + z, 9.5]); // 다리 앞뒤 물길
    },
    // 남수문: 홍예 아홉과 그 위의 벽돌벽
    namsu: f => {
      const hw = f.y - 3.6, h1 = f.y + .95 - hw, h = f.deck - hw, w = f.w, n = 9, sp = 3.12, ah = h1 - .85, z1 = f.t / 2, W = fr(f); inFrame(f, hw, g => {
        const holes = [...Array(n)].map((_, i) => ({ x: (i - 4) * sp, w: 2.2, h: ah })), S = { c: '#d0c7b6', m: M.stone, flood: 1, flood2: .6 }, tt = 9.2, c = z1 - tt / 2;
        g.push(0, 0, c).wall(w, h1, tt, holes, S, { ...O.cut, c: '#c0b196', flood: .8, glow: .22 }); for (const q of holes) { g.push(q.x, 0, 0); archBand(g, 2.2, ah, tt / 2, 1, .42); archBand(g, 2.2, ah, -tt / 2, -1, .42); g.pop(); } g.push(0, h1, 0).box(w + .1, .16, tt + .3, { ...O.lip, flood: .5, bottom: true, topO: { c: '#cfc5b2', m: M.pave, flood: .5 } }).pop();
        for (let i = 1; i < n; i++) for (const k of [1, -1]) g.push((i - 4.5) * sp, 0, k * (tt / 2 + .25)).box(.8, 1.5, .55, { ...S, c: C.cut }).pop(); for (const k of [1, -1]) g.push(0, -.4, k * (tt / 2 + 1.6)).box(w - 3, .95, 3.2, { c: '#b9ae9b', m: M.pave, flood: .3 }).pop(); g.pop();
        const hb = h - h1 - .16, zb = z1 - .1; g.push(0, h1 + .16, zb - 3.1).wall(w - .1, hb, 1.0, [...Array(n)].map((_, i) => ({ x: (i - 4) * sp, w: 1.9, h: Math.min(2.7, hb - .5) })), { ...O.brick, flood: .7, flood2: .35 }).pop(); g.push(0, h1 + .16, zb - 1.3).box(w - .1, hb, 2.6, { ...O.brick, flood: .9, flood2: .35 }).pop();
        for (let i = 0; i < n * 2 - 1; i++) port(g, (i - (n - 1)) * sp / 2, h1 + .16 + hb * (i % 2 ? .34 : .62), zb, .36, .4); g.push(0, h - .02, zb - 1.8).box(w + .02, .14, 3.9, { ...O.lip, flood: .35, bottom: true, topO: { c: '#cdc1ab', m: M.pave, flood: .3 } }).pop();
        for (let i = 0; i <= 14; i++) { const x = (i / 14 - .5) * (w - .6); g.push(x, h1 + .16, z1 - tt + .2).box(.4, .95, .34, { ...O.cut, flood: .6 }).pop(); } g.push(0, h1 + .72, z1 - tt + .2).box(w - .6, .16, .2, { ...O.cut, flood: .5, bottom: true }).pop();
      });
      const L = w / 2 - .1, z = z1 - .12, y = f.deck + .12; for (let i = 0; i < 9; i++) { const a = W(lerp(L, -L, (i + .02) / 9), z), b = W(lerp(L, -L, (i + .98) / 9), z); stepMerlon({ x: a[0], z: a[1], t: y }, { x: b[0], z: b[1], t: y }); }
      { const a = W(-L, z - 3.55), b = W(L, z - 3.55); for (let i = 0; i < 6; i++) merlon({ x: lerp(a[0], b[0], i / 6), z: lerp(a[1], b[1], i / 6), t: y }, { x: lerp(a[0], b[0], (i + 1) / 6), z: lerp(a[1], b[1], (i + 1) / 6), t: y }, { mat: O.brickP, h: .7, t: .4, capH: .16, solid: 1 }); } keep.push([f.x, f.z, 17]); for (const x of [-7.5, 7.5]) for (const z of [-15, -9, 9, 15, 20]) keep.push([f.x + x, f.z + z, 9.5]); // 다리 앞뒤 물길
    },
    // 암문: 문 위에 둥근(북) · 세모(동) 여장. 서암문은 닫힌 문, 서남암문은 위에 포사
    ammun: f => {
      if (f.kind === '서남') { // 양옆 성벽과 이어지도록 왼쪽으로 2.3m 더 냄
        const h = f.deck - f.y, y = f.deck, w = f.w + 2.3, cx = 1.15; inFrame(f, f.y, g => { g.push(cx, -1.5, 0).wall(w, h + 1.5, f.t, [{ x: -cx, w: 2.1, h: 2.7 + 1.5 }], { ...O.cut, flood: 1, flood2: .35 }, { ...O.brick, flood: .7 }).pop(); archBand(g, 2.1, 2.7, f.t / 2, 1, .4, O.brick); archBand(g, 2.1, 2.7, -f.t / 2, -1, .4, O.brick); g.push(cx, h - .02, 0).box(w + .1, .14, f.t + .2, { ...O.lip, flood: .35, bottom: true, topO: { c: '#cdc1ab', m: M.pave, flood: .3 } }).pop(); g.push(0, h + .1, -.35); pavil(g, { w: 4.4, d: 3.2, bays: [1, 1], h: 2.1, face: 1, over: 1.1 }); g.pop(); });
        const W = fr(f), a = W(cx + w / 2, f.t / 2 - .1), b = W(cx - w / 2, f.t / 2 - .1); for (let i = 0; i < 4; i++) merlon({ x: lerp(a[0], b[0], (i + .02) / 4), z: lerp(a[1], b[1], (i + .02) / 4), t: y + .1 }, { x: lerp(a[0], b[0], (i + .98) / 4), z: lerp(a[1], b[1], (i + .98) / 4), t: y + .1 }, { mat: O.brickP }); return;
      }
      if (f.kind === '서') return inFrame(f, f.y, g => { g.push(0, 0, .02).box(1.6, 2.2, .16, { c: PAL.wood, m: M.wood, flood: .7 }).pop(); archBand(g, 1.6, 2.3, .12, 1, .36, O.brick); });
      inFrame(f, f.top, g => { g.push(0, 0, -PD - PT / 2); const N = 12, nb = f.kind === '북', rr = nb ? 1.7 : 1.15, P = [...(nb ? [] : [[1.7, .5], [1.7, 1.05]]), ...[...Array(N + 1)].map((_, i) => [Math.cos(i / N * Math.PI) * rr, Math.sin(i / N * Math.PI) * (nb ? 1.75 : 1.2) + (nb ? .55 : 1.05)]), ...(nb ? [] : [[-1.7, 1.05], [-1.7, .5]])], t = PT / 2, Q = [[1.7, -.05], ...P, [-1.7, -.05]], F = { ...O.brick, flood: .4 };
        const S = THREE.ShapeUtils.triangulateShape(Q.map(q => new THREE.Vector2(...q)), []); for (const s of S) { const T = s.map(i => Q[i]), a = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]), V = a > 0 ? T : T.slice().reverse(); quad(g, V.map(q => [q[0], q[1], t]), F, V.map(q => [q[0], q[1]])); quad(g, V.slice().reverse().map(q => [q[0], q[1], -t]), F, V.slice().reverse().map(q => [q[0], q[1]])); }
        for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1], e = t + .07; quad(g, [[a[0], a[1], e], [a[0], a[1], -e], [b[0], b[1], -e], [b[0], b[1], e]], { ...O.cap, flood: .3 }, [[0, 0], [1, 0], [1, 1], [0, 1]]); } g.pop(); });
    },
    naeposa: f => inFrame(f, f.y - .1, g => { g.push(0, 0, 0); hanok(g, { w: 3.4, d: 3.0, bays: [1, 1], h: 2.2, base: .5, over: 1.0, wall: 'rail', roof: '맞배', step: true, flood: .3, dan: false, wood: PAL.wood }); g.pop(); })
  };
  const finTop = (d, d2, h, h2, rise) => h + .75 + Math.max(1.3, (d - d2) * .42 + 1.1) - .35 + h2 + .675 - .12 + rise + .3; // 두 층 네모지붕 꼭대기
  // 여장 안쪽 면(안을 보는 벽)
  function inner(g, a, b, N) { N = few(N); const P = (l, i) => { const q = i / N * Math.PI * 2, s = Math.sin(q), c = Math.cos(q), k = l.n && l.n !== 2 ? (Math.abs(s) ** l.n + Math.abs(c) ** l.n) ** (-1 / l.n) : 1; return [s * k * l.rx + (l.cx || 0), l.y, c * k * l.rz + (l.cz || 0)]; }; for (let i = 0; i < N; i++) quad(g, [P(a, i + 1), P(a, i), P(b, i), P(b, i + 1)], { ...O.brick, flood: .3 }, [[i + 1, a.y], [i, a.y], [i, b.y], [i + 1, b.y]]); }
  // 기와를 얹은 낮은 담(땅을 따라감)
  function tileWall(P, W, h = 1.7) {
    for (let i = 0; i < P.length - 1; i++) { const n = Math.max(1, Math.round(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 5)); for (let k = 0; k < n; k++) { const a = W(lerp(P[i][0], P[i + 1][0], k / n), lerp(P[i][1], P[i + 1][1], k / n)), b = W(lerp(P[i][0], P[i + 1][0], (k + 1) / n), lerp(P[i][1], P[i + 1][1], (k + 1) / n)), y = Math.max(H(...a), H(...b)), lo = Math.min(H(...a), H(...b)), L = Math.hypot(a[0] - b[0], a[1] - b[1]), g = G(...a); g.push((a[0] + b[0]) / 2, lo - .6, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); g.box(L, y - lo + h + .6, .46, { ...O.par, flood: .4, flood2: .2, top: false }); const t = y - lo + h + .6; quad(g, [[-L / 2, t - .04, .42], [L / 2, t - .04, .42], [L / 2, t + .38, .06], [-L / 2, t + .38, .06]], { c: TILE, m: M.tile }, [[0, 0], [L, 0], [L, .6], [0, .6]], .15); quad(g, [[L / 2, t - .04, -.42], [-L / 2, t - .04, -.42], [-L / 2, t + .38, -.06], [L / 2, t + .38, -.06]], { c: TILE, m: M.tile }, [[0, 0], [L, 0], [L, .6], [0, .6]], .15); g.push(0, t + .36, 0).box(L, .14, .24, { c: PAL.ridgeDark, m: M.plain, flood: .15 }).pop(); for (const e of [1, -1]) g.face(e > 0 ? [[L / 2, t - .04, .42], [L / 2, t - .04, -.42], [L / 2, t + .38, -.06], [L / 2, t + .38, .06]] : [[-L / 2, t - .04, -.42], [-L / 2, t - .04, .42], [-L / 2, t + .38, .06], [-L / 2, t + .38, -.06]], { ...O.capLight, flood: .15 }); quad(g, [[-L / 2, t - .04, -.42], [L / 2, t - .04, -.42], [L / 2, t - .04, .42], [-L / 2, t - .04, .42]], O.capLight, [[0, 0], [1, 0], [1, 1], [0, 1]], .1); g.pop(); } }
  }
  const facAll = () => { for (const f of D.fac) { if (make[f.type]) make[f.type](f); else if (f.p) bastion(f, f.top); if (f.p) { const m = fr(f)(0, f.p / 2); keep.push([m[0], m[1], Math.max(f.w, f.p) / 2 + 2]); } else if (!/^gate/.test(f.type)) keep.push([f.x, f.z, Math.max(f.w, f.t || 0) / 2 + 2]); } };
  for (LV = 0; LV < 3; LV++) { const n = [keep.length, steps.length, holes.length]; lineAll(); if (LV) climbs.forEach(climb); facAll(); if (LV) [keep.length, steps.length, holes.length] = n; }
  LV = 0;

  // 안내판: 돌색 받침에 비스듬한 글판
  if (!era) for (const f of D.fac) { if (!f.p || f.line === undefined || /터|곡성/.test(f.name)) continue; const l = D.lines[f.line]; if (!l || l.ridge) continue; let b = 1e9, t = 0, q = null; const p = fr(f)(-f.w / 2 - 1.4, 0); for (let k = 0; k < l.top.length; k++) { const d = Math.hypot(l.pts[k * 2] - p[0], l.pts[k * 2 + 1] - p[1]); if (d < b) { b = d; t = l.top[k]; q = k; } } if (b > 4 || q === null) continue;
    const c = fr(f)(-f.w / 2 - 1.4, -3.95); if (onWalk(c[0], c[1], 1.1)) continue; const g = FM(c[0], c[1]), y = t, st = { c: '#4e4a45', m: M.metal, flood: .4 }; g.push(c[0], y - .15, c[1], f.ry); for (const k of [1, -1]) g.push(k * .36, 0, 0).box(.07, 1.0, .07, st).pop();
    const u = [[0, 0], [1, 0], [1, 1], [0, 1]], A = [[-.52, 0], [.52, 0], [.52, .62], [-.52, .62]];
    const Q = (x, v, e) => [x, .92 + v * .643 + e * .766, .2 - v * .766 + e * .643]; quad(g, A.map(a => Q(a[0], a[1], .03)), { c: '#e4dccb', m: M.plain }, u, .4); A.forEach((a, i) => { const b = A[(i + 1) % 4]; quad(g, [Q(...b, .03), Q(...a, .03), Q(...a, -.02), Q(...b, -.02)].reverse(), st, u, .3); }); quad(g, A.slice().reverse().map(a => Q(a[0], a[1], -.02)), st, u, .3);
    const ln = (x0, x1, v0, v1, c) => quad(g, [Q(x0, v0, .034), Q(x1, v0, .034), Q(x1, v1, .034), Q(x0, v1, .034)], { c, m: M.plain }, u, .4); ln(-.52, .52, .55, .62, '#6d4336'); ln(-.44, -.05, .43, .49, '#3c3833'); for (let i = 0; i < 5; i++) ln(-.44, i === 4 ? -.16 : .02, .33 - i * .06, .35 - i * .06, '#8a8276'); ln(.1, .44, .1, .46, '#b9b39f'); g.pop(); }

  // ───────── 묶기 ─────────
  const nears = [], addNear = (box, cast, far, now) => { for (const k in box) { const m = mesh(box[k], melt(0, 0, N0, N1, era ? 'old' : now ? 'now' : ''), false, true); if (now) m.customDepthMaterial = dmN; m.name = 'fort-near'; m.userData.n = box[k].tris; m.geometry.computeBoundingBox(); m.visible = false; group.add(m); nears.push({ m, b: m.geometry.boundingBox, cast, far, now }); } }, dmN = era ? null : riseDepth('now');
  const floors = g => { const f = g.f, n = g.n; for (let i = 0; i < f.length / 4; i++) { const j = i * 4; if (f[j + 3] === 1) { f[j + 3] = 0; continue; } if (!f[j + 1] && n[i * 3 + 1] > .7) f[j + 2] = Math.min(f[j + 2], 31); } }; // 31 = .12
  for (const g of [...LC.flatMap(c => Object.values(c)), ...Object.values(fine), ...Object.values(modern)]) floors(g);
  const nearTris = Object.values(rel).concat(Object.values(fine), Object.values(modern)).reduce((a, g) => a + g.tris, 0); addNear(rel, false, N1); addNear(fine, true, N1); addNear(modern, true, N1, 1);
  if (sign.tris) { const tx = new THREE.Texture(await createImageBitmap(await (await fetch('data/hyeonpan.png')).blob())); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.needsUpdate = true; const m = mesh(sign, patch(new THREE.MeshLambertMaterial({ map: tx }), { key: 'fsign', fColor: 'snowAmt = 0.; floodAmt = .6;' }), false, true); m.name = 'fort-sign'; group.add(m); }
  const grass = patch(new THREE.MeshLambertMaterial({ vertexColors: false }), { key: era ? 'fslopeO' : 'fslope', ...(era && { vMove: RISE.old }), fBase: 'diffuseColor.rgb = lawnCol( vWP.xz, max( fwidth( vWP.x ), fwidth( vWP.z ) ) );' });
  const tag = era ? 'old' : '', base = era ? MAT.old : MAT.solid, mixL = [melt(0, 0, A0, A1, tag), melt(A0 - 3, A1 - 3, B0, B1, tag), melt(B0 - 6, B1 - 6, 0, 0, tag)], lods = [], lodTris = [0, 0, 0]; for (const [L3, mat, cast, nm] of [[LC, era ? MAT.old : MAT.solid, true, 'fort-'], [LB, grass, false, 'fort-slope']]) for (const k of new Set(L3.flatMap(c => Object.keys(c)))) { const ms = L3.map((c, j) => { if (!c[k]) return null; lodTris[j] += c[k].tris; const m = mesh(c[k], cast ? mixL[j] : mat, cast, true); m.name = cast ? nm + k : nm; m.userData.n = c[k].tris; m.visible = j === 2; m.geometry.computeBoundingBox(); group.add(m); return m; }), b = new THREE.Box3(); for (const m of ms) if (m) b.union(m.geometry.boundingBox); lods.push({ ms, b, lv: 2, mix: cast }); }
  if (era) { const dm = riseDepth('old'); group.traverse(o => { if (o.isMesh) o.customDepthMaterial = dm; }); }
  const path = []; for (let i = 0; i < D.loop.length; i += 3) path.push([D.loop[i], D.loop[i + 1], D.loop[i + 2]]);
  const size = { gate2: 60, gate1: 42, chi: 22, jeokdae: 26, poru: 26, posa: 26, gongsim1: 32, gongsim2: 34, bongdon: 34, nodae: 24, seonodae: 24, seojang: 34, jangdae: 48, gakru: 30, banghwa: 36, hwahong: 46, namsu: 46, ammun: 20, chi2: 24, naeposa: 14 };
  const spots = D.fac.filter(f => f.type !== 'terrace').map(f => { const m = f.p ? fr(f)(0, f.p / 2) : [f.x, f.z]; const n = /^(.+)\((.+)\)$/.exec(f.name); return { name: n ? n[1] : f.name, ...(n && { kind: n[2] }), x: m[0], y: (f.plat || f.top || f.deck || f.y) + 1.5, z: m[1], ry: f.ry, size: size[f.type] || 26, type: f.type }; });
  // 거리: A 가까이↔중간, B 중간↔멀리, N 가까이용. 섞이는 구간에서는 두 벌이 같이 켜지고 화소마다 하나만 그려짐. 한 벌만 보이는 칸은 버리는 계산이 없는 원래 재질로
  let left = 0; const first = m => m.userData.on || (left > 0 && (left -= m.userData.n, m.userData.on = 1)), off = f => f + Math.max(40, f * .1), far = new THREE.Vector3(); // first: 처음 켜는 덩어리는 한 프레임에 4만 삼각형까지만 올림
  const tick = (dt, t, cam) => {
    const p = cam?.cam?.position, E = U.era.value, past = E.w > .5 && E.z > 2900; if (!p) return; left = 4e4;
    for (const c of lods) {
      const d = c.b.distanceToPoint(p), { min, max } = c.b, e = far.set(Math.max(p.x - min.x, max.x - p.x), Math.max(p.y - min.y, max.y - p.y), Math.max(p.z - min.z, max.z - p.z)).length(); let v = c.lv; // d 가장 가까운 끝, e 가장 먼 끝
      while (v < 2 && d > off(v ? B0 : A0)) v++; while (v > 0 && d < (v > 1 ? B0 : A0)) v--; c.lv = v;
      const on = [d < A1, e > A0 && d < B1, e > B0], one = on[0] + on[1] + on[2] === 1; // 비탈도 바뀌는 구간에서는 두 단계를 같이 그림(칸 경계가 단계마다 달라 한쪽만 바뀌면 틈이 보임)
      const up = c.ms.map((m, j) => !!(m && on[j] && first(m))), whole = one || c.ms.some((m, j) => m && on[j] && !up[j]); // 아직 못 올린 단계가 있으면 올라온 것만 통째로 그림(섞는 재질로 두면 구멍이 남음)
      c.ms.forEach((m, j) => { if (!m) return; if (c.mix) { m.material = whole ? base : mixL[j]; m.castShadow = on[j]; } m.visible = up[j]; }); // 그림자도 바뀌는 구간에서는 두 단계를 같이 드리움(칸 경계에 틈이 없게)
      if (c.ms.some((m, j) => m && on[j]) && !c.ms.some(m => m?.visible)) { const m = c.ms.find(m => m?.userData.on) || c.ms[2] || c.ms[1] || c.ms[0]; if (c.mix) { m.material = base; m.castShadow = true; } m.visible = true; } // 아직 못 올린 칸은 있던 모양으로
    }
    for (const n of nears) { const d = n.b.distanceToPoint(p); n.v = d < n.far && first(n.m); n.m.visible = n.v && !(n.now && past); n.sh = d < (n.sh ? 105 : 90); n.m.castShadow = n.cast && n.sh; }
  };
  return { group, tick, nearTris, lodTris, lods, nears, mixL, path, spots, flags: D.flags, walk: D.walk, holes, keep, steps, tris: lodTris[0] };
}
