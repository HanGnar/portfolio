// 차 · 신호 · 사람의 움직임 계산(그림 없음). 자료는 data/roads.json
// 값의 뜻
//  cars  x,y,z = 차 한가운데의 땅 자리 · ry 앞 방향 · pitch 앞이 들리면 + · steer 왼쪽으로 꺾으면 + · blink 왼쪽 +1 오른쪽 -1 · brake 0/1 · color 0~15 · fade 0~1(0이면 그리지 않음)
//  peds  y = 발바닥 · v 0이면 서 있음 · act 0 걷기 1 서 있기 2 앉기 3 사진 찍기 4 활쏘기 · kind 0 남 1 여 2 아이 3 노인 4 한복 여 5 한복 남 · fade 0~1
//  lights x,y,z = 기둥 밑 · ry = 등이 바라보는 쪽 · kind 0 차량 1 보행 · arm 가로대 길이(m) · state 차량 0 빨강 1 노랑 2 초록 3 초록+좌회전 4 빨강+좌회전, 보행 0 빨강 1 초록 깜빡임 2 초록
//  crossings ry = 사람이 건너는 방향, len 건너는 길이, w 폭 4m · stops ry = 차가 가는 방향, len 정지선 길이
//  trolley [견인차, 객차, 객차, 객차] {x,y,z,ry,pitch,v}
//  set({ night 0~1, season 0봄 1여름 2가을 3겨울, hour 0~24, density 0~1, pause, speed })
const G = .5, TAU = Math.PI * 2, RES = 6;
const LEN = [4.7, 4.8, 4.7, 11, 5.1, 2.1, 18.4], WB = [2.75, 2.8, 2.75, 5.6, 2.9, 1.35, 2.2], FO = [.9, .92, .9, 2.65, 1.05, .35, .6], ACC = [1.7, 1.6, 1.8, 1.05, 1.3, 2.1, .7], WID = [1.84, 1.9, 1.84, 2.5, 1.9, .8, 1.9];
const UNIT = [[0, 3.6], [4.15, 8.45], [9, 13.3], [13.85, 18.15]]; // 화성어차: 앞 끝에서 잰 네 칸의 앞 · 뒤
// 시각마다 다니는 차 · 사람의 비율(0시부터 23시)
const DAYC = [.2, .14, .1, .1, .16, .34, .6, .95, 1, .93, .88, .88, .9, .88, .88, .92, .97, 1, 1, .93, .8, .66, .5, .32], DAYP = [.12, .07, .05, .05, .08, .2, .42, .68, .82, .84, .9, .97, 1, 1, 1, 1, 1, 1, 1, .95, .85, .66, .42, .22];
const day = (T, e) => { const h = ((e.hour ?? 12) % 24 + 24) % 24, a = h | 0; return T[a] + (T[(a + 1) % 24] - T[a]) * (h - a); };
const wrap = a => a - TAU * Math.floor((a + Math.PI) / TAU), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function dec(a) { const n = a.length / 2, X = new Float64Array(n), Z = new Float64Array(n); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += a[i * 2]; z += a[i * 2 + 1]; X[i] = x / 100; Z[i] = z / 100; } return [X, Z]; }
function resample(X, Z, step, extra) { // 같은 간격의 점으로. extra = 같이 옮길 값들
  const n = X.length, S = new Float64Array(n); for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]);
  const L = S[n - 1], m = Math.max(1, Math.round(L / step)), out = [new Float64Array(m + 1), new Float64Array(m + 1)], ex = (extra || []).map(() => new Float64Array(m + 1)); let k = 0;
  for (let j = 0; j <= m; j++) { const s = L * j / m; while (k < n - 2 && S[k + 1] < s) k++; const t = S[k + 1] > S[k] ? (s - S[k]) / (S[k + 1] - S[k]) : 0; out[0][j] = X[k] + (X[k + 1] - X[k]) * t; out[1][j] = Z[k] + (Z[k + 1] - Z[k]) * t; ex.forEach((e, q) => { e[j] = extra[q][k] + (extra[q][k + 1] - extra[q][k]) * t; }); }
  return { X: out[0], Z: out[1], L, m, ex };
}

export class Life {
  constructor(data, H, { cars = 260, peds = 1100, seed = 7 } = {}) {
    if (!data) return; this.H = H; this.R = rng(seed * 7919 + 13); this.t = 0; this.env = { night: 0, season: 1, hour: 12, density: 1, pause: false, speed: 1 };
    this.roads(data); this.signals(data); this.walks(data);
    this.initCars(cars); this.initPeds(peds, data); this.out();
  }
  // ───────── 길
  roads(D) {
    const NL = this.NL = D.lane.length, NC = this.NC = D.con.length, NP = NL + NC, T = []; this.lane = D.lane; this.con = D.con; this.jn = D.jn;
    for (const l of D.lane) { const [X, Z] = dec(l.p); T.push(resample(X, Z, G)); }
    for (const c of D.con) { const [X, Z] = dec(c[8]); T.push(resample(X, Z, G)); }
    this.off = new Int32Array(NP); this.cnt = new Int32Array(NP); this.len = new Float64Array(NP); this.st = new Float64Array(NP); let n = 0; T.forEach((t, i) => { this.off[i] = n; this.cnt[i] = t.m; this.len[i] = t.L; this.st[i] = t.L / t.m; n += t.m + 1; });
    const PX = this.PX = new Float64Array(n), PZ = this.PZ = new Float64Array(n), V = this.CAP = new Float32Array(n);
    T.forEach((t, i) => {
      PX.set(t.X, this.off[i]); PZ.set(t.Z, this.off[i]); const o = this.off[i], m = t.m, d = this.st[i], con = i >= NL ? D.con[i - NL] : null, top = con ? Math.min(D.lane[con[0]].m, D.lane[con[1]].m) : D.lane[i].m, w = Math.max(1, Math.round(2 / d));
      for (let k = 0; k <= m; k++) { // 굽은 정도에 맞춘 속도
        const a = Math.max(0, k - w), b = Math.min(m, k + w), c = clamp(k, a + 1, Math.max(a + 1, b - 1)); let v = top;
        if (b - a >= 2 && c < b) { const h1 = Math.atan2(t.X[c] - t.X[a], t.Z[c] - t.Z[a]), h2 = Math.atan2(t.X[b] - t.X[c], t.Z[b] - t.Z[c]), kap = Math.abs(wrap(h2 - h1)) / (d * (b - a) / 2); if (kap > .004) v = Math.min(v, Math.max(2.2, Math.sqrt(2.1 / kap))); }
        V[o + k] = v;
      }
      for (let k = m - 1; k >= 0; k--) V[o + k] = Math.min(V[o + k], Math.sqrt(V[o + k + 1] ** 2 + 2 * 1.5 * d));
    });
    this.outs = D.lane.map(() => []); D.con.forEach((c, k) => this.outs[c[0]].push(k));
    this.prio = D.con.map(c => { const l = D.lane[c[0]], j = D.jn[l.b]; return (j[1] && l.a >= 0 && D.jn[l.a][1] ? 50 : 0) + l.r * 10 + (c[2] === 0 ? 2 : c[2] === 1 ? 1 : 0); }); // 로터리 안 > 큰길 > 골목, 직진 > 우회전 > 좌회전
    this.arc = D.lane.map(l => l.a >= 0 && l.b >= 0 && D.jn[l.a][1] && D.jn[l.b][1] ? 1 : 0); this.arcs = []; this.arc.forEach((v, i) => v && this.arcs.push(i)); this.arcMax = Math.round(this.arcs.reduce((a, i) => a + this.len[i], 0) / 17); // 로터리 안에 들일 대수
    // 같은 차로에서 갈라지는 두 연결이 차 폭만큼 벌어지는 자리
    const near = (A, s, B) => { const [x, z] = this.at(A, s); let d = 1e9; for (let u = Math.max(0, s - 9); u <= Math.min(this.len[B], s + 9); u += .5) { const [a, b] = this.at(B, u); d = Math.min(d, Math.hypot(a - x, b - z)); } return d; };
    this.sep = D.lane.map((l, i) => { const m = new Map(), o = this.outs[i]; for (const a of o) for (const b of o) if (a !== b) { let s = this.len[NL + a]; while (s > 0 && near(NL + a, s, NL + b) > 2.5) s -= .5; m.set(a * NC + b, s >= this.len[NL + a] ? 1e9 : s + .5); } return m; }); // a로 나간 앞차의 꼬리가 이만큼 가면 b로 가는 뒤차와 닿지 않음
    this.crossings = D.cross.map(c => ({ x: c[0], z: c[1], ry: c[2], len: c[3], w: c[4], sig: c[6], j: c[5] })); this.X = D.cross.map(c => ({ sig: c[6], st: 0, t: -9, on: 0, wait: 0, cars: 0, cw: -99, go: false, left: 0 })); this.stops = D.stops.map(s => ({ x: s[0], z: s[1], ry: s[2], len: s[3] }));
    const used = new Set(D.we.map(e => e[3])); this.crossings = this.crossings.filter((c, i) => c.sig || used.has(i)); this.XC = D.cross;
  }
  at(p, s) { const o = this.off[p], m = this.cnt[p], f = s / this.st[p], i = clamp(Math.floor(f), 0, m - 1), t = f - i, a = o + i; return [this.PX[a] + (this.PX[a + 1] - this.PX[a]) * t, this.PZ[a] + (this.PZ[a + 1] - this.PZ[a]) * t]; }
  cap(p, s) { const m = this.cnt[p], i = clamp(Math.round(s / this.st[p]), 0, m); return this.CAP[this.off[p] + i]; }
  // ───────── 신호
  signals(D) {
    this.sig = D.sig.map(s => { const st = s[1].map(([g, d]) => ({ g, d })); if (s[2]) st.push({ g: [], d: s[2], walk: 1 }); return { st, x: s[3], i: this.R() * st.length | 0, m: 2, e: this.R() * 12, n: 0, jam: 0 }; });
    this.gst = new Int8Array(D.con.reduce((m, c) => Math.max(m, c[5] + 1), 1)); this.grem = new Float32Array(this.gst.length); this.gcon = D.con.reduce((m, c) => (c[5] >= 0 && (m[c[5]] = m[c[5]] || []).push(c[2]), m), []);
    this.LD = D.light; this.lights = D.light.map(l => ({ x: l[0], y: this.H(l[0], l[1]), z: l[1], ry: l[2], kind: l[3], state: 0, arm: l[6] || 0 })); this.tickSignals(0);
  }
  need(s, q) { // 이 차례에 기다리는 차나 사람이 있나(나갈 길이 꽉 찬 줄은 빼고)
    if (q.walk) return s.x.some(x => this.X[x].wait > 0); if (!this.fq) return true;
    for (const l of q.l || (q.l = [...new Set(q.g.flatMap(g => this.con.filter(c => c[5] === g).map(c => c[0])))])) {
      const Q = this.fq[l], h = Q[this.gc[l]]; if (h === undefined || this.cp[h] !== l || this.len[l] - this.cs[h] > 42 || !this.q[h].length) continue; const c = this.con[this.q[h][this.ng[h]] ?? this.q[h][0]]; if (!q.g.includes(c[5])) continue;
      const b = c[1], B = this.fq[b]; let u = 0; for (let k = this.gc[b]; k < B.length; k++) u += LEN[this._c.type[B[k]]] + 2.4; if (u > 0 && u + LEN[this._c.type[h]] + .8 > this.len[b]) continue; return true;
    } return false;
  }
  tickSignals(dt = 0) {
    this.gst.fill(0); const YEL = 3, RED = 1.5;
    for (const s of this.sig) {
      let q = s.st[s.i]; s.e += dt; s.c = (s.c || 0) + 1; const look = s.c % 5 === 0;
      if (s.m === 2) { if (!q.walk && look) s.n = this.need(s, q) ? 0 : s.n + dt * 5; if (s.e >= q.d || !q.walk && s.e > 6 && s.n > 1.5) { s.m = q.walk ? 0 : 1; s.e = 0; } }
      else if (s.m === 1) { if (s.e >= YEL) { s.m = 0; s.e = 0; } }
      else if (s.e >= RED && look) { for (let k = 1; k <= s.st.length; k++) { const a = (s.i + k) % s.st.length; if (this.need(s, s.st[a])) { s.i = a; s.m = 2; s.e = 0; s.n = 0; break; } } if (s.m === 0 && s.e > 4) { s.i = 0; s.m = 2; s.e = 0; s.n = 0; } q = s.st[s.i]; }
      const on = s.m === 2, walk = on && q.walk; for (const g of q.g) { this.gst[g] = s.m; this.grem[g] = on ? s.n > .4 && s.e > 5 ? Math.min(2, q.d - s.e) : q.d - s.e : 0; }
      for (const x of s.x) { const X = this.X[x]; X.go = !!walk; X.left = walk ? q.d - s.e : 0; }
    }
    for (let i = 0; i < this.LD.length; i++) {
      const l = this.LD[i], o = this.lights[i];
      if (l[3]) { const X = this.X[l[5][0]]; o.state = !X.go ? 0 : X.left > this.XC[l[5][0]][3] / 1.05 + 1.5 ? 2 : 1; continue; }
      let main = 0, left = 0, hasMain = false; for (const g of l[5]) { const L = this.gcon[g].every(t => t === -1); if (L) left = Math.max(left, this.gst[g]); else { main = Math.max(main, this.gst[g]); hasMain = true; } if (!L && this.gst[g] === 2 && this.gcon[g].includes(-1)) left = 2; }
      o.state = main === 1 || left === 1 && main === 0 ? 1 : main === 2 ? left === 2 ? 3 : 2 : left === 2 ? 4 : 0;
    }
  }
  // 신호 없는 횡단보도: 기다리는 사람이 있으면 새 차를 막고, 지나던 차가 다 빠지면 건넘
  tickCross() {
    const t = this.t; for (const X of this.X) {
      if (X.sig) continue;
      if (X.st === 0) { if (X.wait > 0 && (X.cars === 0 && t - X.cw > .8 || t - X.t > 3.5)) { X.st = X.cars ? 2 : 1; X.t = t; } }
      else if (X.st === 2) { if (!X.cars) { X.st = 1; X.t = t; } }
      else if (X.st === 1) { if (t - X.t > 2.5 && (t - X.cw < 1 || !X.wait) || t - X.t > 14) X.st = 3; }
      else if (!X.on) { X.st = 0; X.t = t; }
    }
  }
  // ───────── 차
  initCars(n) {
    const N = n + 1, F = () => new Float32Array(N), D = () => new Float64Array(N), I = v => new Int32Array(N).fill(v); this.nC = n;
    Object.assign(this, { cp: I(-1), cs: D(), cv: D(), od: D(), nH: I(0), hist: new Int32Array(N * RES), on_: new Uint8Array(N), wt: F(), dl: new Int32Array(N).fill(0), fac: F(), fd: F(), ft: F(), dw: F(), sv: I(-1), la: F(), ca: F(), rot: 0 });
    this.q = Array.from({ length: N }, () => []); this.ng = I(0); this.hold = Array.from({ length: N }, () => []); this.fq = this.lane.map(() => []); this.gc = new Int32Array(this.NL); this.occ = new Int32Array(this.NC); this.dep = this.lane.map(() => []); this.pl = Array.from({ length: this.NL + this.NC }, () => []); this.starve = new Int32Array(this.jn.length).fill(-1); this.sw = new Float32Array(N); this.res = [0, 1].map(() => ({ t: new Float32Array(this.NL), r: new Float32Array(this.NL), l: new Int32Array(this.NL) })); // res: 옆길에서 오래 기다린 차 몫으로 비워 둘 길이
    const c = this._c = { x: F(), y: F(), z: F(), ry: F(), pitch: F(), v: F(), steer: F(), type: new Uint8Array(N), color: new Uint8Array(N), brake: new Uint8Array(N), blink: new Int8Array(N), fade: F() }; this.cars = { n }; for (const k in c) this.cars[k] = c[k].subarray(0, n);
    const R = this.R; for (let i = 0; i < n; i++) { const r = R(); c.type[i] = i < n * .055 ? 3 : r < .5 ? 0 : r < .78 ? 1 : r < .87 ? 2 : r < .94 ? 4 : 5; c.color[i] = R() * 16 | 0; this.fac[i] = .9 + R() * .2; this.la[i] = (R() - .5) * .22; }
    c.type[n] = 6; this.fac[n] = 1;
    const W = r => r === 3 ? 1 : r === 2 ? .5 : .11; this.lw = this.lane.map((l, i) => this.len[i] > 14 && !l.d ? this.len[i] * W(l.r) : 0); this.lws = this.lw.reduce((a, b) => a + b, 0); this.bus = this.lane.map((l, i) => l.u ? this.lw[i] : 0); this.buss = this.bus.reduce((a, b) => a + b, 0);
    this.entry = []; this.lane.forEach((l, i) => { if (l.a < 0 && !l.d && this.outs[i].length) this.entry.push([i, l.r === 3 ? 5 : l.r === 2 ? 2 : .6]); }); this.es = this.entry.reduce((a, b) => a + b[1], 0);
    this.route = this.data_tr; // 화성어차
    if (this.route && this.route.length) { const [l] = this.route[0]; this.ri = 0; this.place(n, l, Math.min(this.len[l] - 2, 24)); this.on_[n] = 1; this.fd[n] = 1; this.ft[n] = 1; }
    for (let i = 0; i < n; i++) this.drop(i, 1);
  }
  want() { return Math.round(this.nC * clamp(this.env.density, 0, 1) * day(DAYC, this.env)); }
  pick(w, s) { let r = this.R() * s; for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return i; return w.length - 1; }
  place(i, l, s) { // 차로 l의 s 자리에 넣음(줄 순서에 맞게)
    const P = this.pl[l], Q = this.fq[l]; let k = 0; while (k < P.length && this.cs[P[k]] > s) k++; P.splice(k, 0, i); Q.splice(k, 0, i); this.cp[i] = l; this.cs[i] = s; this.nH[i] = 0; this.q[i].length = 0; this.ng[i] = 0; this.hold[i].length = 0; this.wt[i] = 0; this.sw[i] = 0; this.sv[i] = -1; this.dw[i] = 0; this.od[i] = 0;
  }
  drop(i, fade) { // 달리는 길 가운데 빈 자리에 넣음
    const bus = this._c.type[i] === 3, L = LEN[this._c.type[i]];
    for (let t = 0; t < 30; t++) {
      const l = bus ? this.pick(this.bus, this.buss) : this.pick(this.lw, this.lws), LL = this.len[l], lo = this.lane[l].a < 0 ? L + 12 : L + 1, hi = LL - (this.lane[l].b < 0 ? 14 : 3); if (hi <= lo) continue;
      const s = lo + this.R() * (hi - lo), P = this.pl[l]; if (P.some(j => this.cs[j] - LEN[this._c.type[j]] - 5 < s && this.cs[j] + 9 > s - L)) continue;
      const Q = this.fq[l]; let k = 0; while (k < P.length && this.cs[P[k]] > s) k++; if (k < this.gc[l] || Q.length !== P.length || this.dep[l].length && s > LL - 12) continue; // 이미 허락받은 차 앞에는 끼우지 않음
      this.place(i, l, s); this.on_[i] = 1; this.ft[i] = 1; this.fd[i] = fade; this.cv[i] = this.cap(l, s) * .6; return true;
    }
    return false;
  }
  enter(i) { // 지도 끝에서 새로 들어옴
    const t = this._c.type[i]; for (let k = 0; k < 6; k++) {
      let r = this.R() * this.es, e = this.entry[0]; for (const q of this.entry) if ((r -= q[1]) <= 0) { e = q; break; }
      const l = e[0]; if (t === 3 && !this.lane[l].u || t === 4 && this.lane[l].r === 1) continue;
      const P = this.pl[l]; if (P.length !== this.fq[l].length || P.length && this.cs[P[P.length - 1]] - LEN[this._c.type[P[P.length - 1]]] < 9) continue;
      this.place(i, l, .1); this.on_[i] = 1; this.ft[i] = 1; this.fd[i] = 1; this.cv[i] = Math.min(this.lane[l].m * .7, P.length ? this.cv[P[P.length - 2 < 0 ? 0 : P.length - 2]] + 1 : 99); return true;
    }
    return false;
  }
  remove(i) { // 어느 자리에서든 빼냄
    const p = this.cp[i]; if (p < 0) return; const P = this.pl[p]; P.splice(P.indexOf(i), 1);
    for (let k = 0; k < this.ng[i]; k++) this.free(this.q[i][k]); for (const h of this.hold[i]) this.free(h[0]); this.hold[i].length = 0;
    for (let l = 0; l < this.NL; l++) { const Q = this.fq[l], k = Q.indexOf(i); if (k >= 0) { Q.splice(k, 1); if (k < this.gc[l]) this.gc[l]--; } const d = this.dep[l].findIndex(e => e[0] === i); if (d >= 0) this.dep[l].splice(d, 1); }
    for (let k = 0; k < this.starve.length; k++) if (this.starve[k] === i) this.starve[k] = -1; this.cp[i] = -1; this.on_[i] = 0; this.ng[i] = 0; this._c.fade[i] = 0; this._c.y[i] = -99;
  }
  free(c) { this.occ[c]--; for (const x of this.con[c][7]) this.X[x].cars--; }
  plan(i) { // 앞으로 지날 연결을 셋까지 정함
    const q = this.q[i], p = this.cp[i]; let l = q.length ? this.con[q[q.length - 1]][1] : p < this.NL ? p : this.con[p - this.NL][1]; const t = this._c.type[i];
    while (q.length < 3 && this.lane[l].b >= 0) {
      let c = -1; if (t === 6) { c = this.route[this.ri][1]; this.ri = (this.ri + 1) % this.route.length; }
      else { const o = this.outs[l]; let s = 0; const w = k => { const c = this.con[k], r = this.lane[c[1]].r; if (t === 3) return c[4] ? c[3] : 0; return c[3] * (t === 4 && r === 1 ? .15 : 1) * (this.outs[c[1]].length || this.lane[c[1]].b < 0 ? 1 : 0); }; for (const k of o) s += w(k); if (s <= 0) { if (!o.length) return; c = o[0]; } else { let r = this.R() * s; for (const k of o) if (w(k) > 0 && (r -= w(k)) <= 0) { c = k; break; } if (c < 0) c = o[o.length - 1]; } }
      q.push(c); l = this.con[c][1];
    }
  }
  can(i, c, D) { // 이 연결에 들어가도 되는지. 안 되면 this.no에 까닭(1 신호 2 겹치는 길 3 횡단보도 4 나갈 자리 5 오래 기다린 차에 양보 6 우선순위 7 로터리 참)
    const C = this.con[c], j = this.lane[C[0]].b, v = this.cv[i], L = LEN[this._c.type[i]], b = C[1];
    if (C[5] >= 0 && (this.gst[C[5]] !== 2 || this.grem[C[5]] + 1.6 < D / Math.max(v, 3.5))) { this.no = 1; return false; }
    if (this.lane[b].b >= 0) { const Q = this.fq[b]; let u = 0; for (let k = this.gc[b]; k < Q.length; k++) u += LEN[this._c.type[Q[k]]] + 2.4; const V = this.res[0], e = V.t[b] > 0 && V.l[b] !== C[0] ? V.r[b] : 0; if (u > 0 && u + L + .8 + e > this.len[b]) { this.no = 4; return false; } }
    if (this.arc[b] && !this.arc[C[0]]) { let k = 0; for (const l of this.arcs) k += this.fq[l].length; if (k >= this.arcMax) { this.no = 7; return false; } }
    for (const x of C[7]) { const X = this.X[x]; if (X.on > 0 || X.sig && X.go || !X.sig && X.st !== 0) { X.cw = this.t; this.no = 3; return false; } }
    for (const k of C[6]) if (this.occ[k] > 0) { this.no = 2; return false; }
    const s = this.starve[j]; if (s >= 0 && s !== i) { const sc = this.q[s][this.ng[s]]; if (!this.on_[s] || sc === undefined || this.cp[s] !== this.con[sc][0] || this.lane[this.con[sc][0]].b !== j) this.starve[j] = -1; else if (C[6].includes(sc) && C[0] !== this.con[sc][0]) { this.no = 5; return false; } }
    if (C[5] < 0 && this.wt[i] < 11) { const p = this.prio[c]; for (const k of C[6]) if (this.prio[k] > p) { const a = this.con[k][0], q = this.fq[a][this.gc[a]]; if (q === undefined || q === i || this.cp[q] !== a) continue; const d = this.len[a] - this.cs[q], w = this.cv[q]; if (w > 1 && d < w * 3.2 + 2) { this.no = 6; return false; } } }
    this.no = 0; return true;
  }
  back(i, d) { let s = this.cs[i] - d, p = this.cp[i], k = 0; const n = this.nH[i]; while (s < 0 && k < n) { p = this.hist[i * RES + k++]; s += this.len[p]; } const o = this.off[p], m = this.cnt[p], f = s / this.st[p], a = clamp(Math.floor(f), 0, m - 1), t = f - a; this._x = this.PX[o + a] + (this.PX[o + a + 1] - this.PX[o + a]) * t; this._z = this.PZ[o + a] + (this.PZ[o + a + 1] - this.PZ[o + a]) * t; this._p = p; this._i = o + a; }
  lead(i) { // 앞차까지의 빈 거리와 앞차 속도
    const p = this.cp[i], s = this.cs[i], P = this.pl[p], ty = this._c.type, NL = this.NL; let g = 1e9, v = 99, k = P.indexOf(i);
    if (k > 0) { const a = P[k - 1]; g = this.cs[a] - LEN[ty[a]] - s; v = this.cv[a]; }
    const see = (l, c, base) => { // 차로 l에서 먼저 나간 차들
      for (const e of this.dep[l]) { const a = e[0]; if (a === i) break; const tail = this.od[a] - e[2] - LEN[ty[a]], sp = e[1] === c ? 1e9 : this.sep[l].get(e[1] * this.NC + c) ?? 1e9; if (tail < sp) { const d = tail + base; if (d < g) { g = d; v = this.cv[a]; } } }
    };
    const last = (l, base) => { const Q = this.pl[l]; if (Q.length) { const a = Q[Q.length - 1]; if (a !== i) { const d = this.cs[a] - LEN[ty[a]] + base; if (d < g) { g = d; v = this.cv[a]; } } } };
    let D, q = 0; const Q = this.q[i];
    if (p >= NL) { const c = p - NL; see(this.con[c][0], c, -s); D = this.len[p] - s; last(this.con[c][1], D); D += this.len[this.con[c][1]]; } else D = this.len[p] - s;
    while (g > 1e8 && D < 70 && q < Q.length) { const c = Q[q++]; see(this.con[c][0], c, D); const M = this.pl[NL + c]; if (M.length) { const a = M[M.length - 1]; if (a !== i) { const d = this.cs[a] - LEN[ty[a]] + D; if (d < g) { g = d; v = this.cv[a]; } } } D += this.len[NL + c]; last(this.con[c][1], D); D += this.len[this.con[c][1]]; }
    this._g = g; this._v = v;
  }
  stepCars(dt) {
    const n = this.nC + 1, c = this._c, NL = this.NL, H = this.H;
    // 신호가 바뀌면 아직 들어가지 않은 차의 허락을 뒤차부터 거둠
    for (let l = 0; l < NL; l++) { let k = this.gc[l]; if (!k) continue; const Q = this.fq[l]; while (k > 0) { const i = Q[k - 1]; 
      const gi = this.q[i].findIndex(e => this.con[e][0] === l); if (gi < 0 || gi >= this.ng[i]) break; const g = this.con[this.q[i][gi]][5]; if (g < 0 || this.gst[g] === 2) break;
      let D = this.cp[i] < NL ? this.len[this.cp[i]] - this.cs[i] : this.len[this.cp[i]] - this.cs[i] + this.len[this.con[this.cp[i] - NL][1]]; for (let a = 0; a < gi; a++) D += this.len[NL + this.q[i][a]] + this.len[this.con[this.q[i][a]][1]];
      const v = this.cv[i]; if (this.gst[g] === 1 && v * v / 5.2 + .3 > D) break;
      while (this.ng[i] > gi) this.ungrant(i); k = Math.min(k - 1, this.gc[l]); } }
    for (const d of this.dep) while (d.length && this.od[d[0][0]] - d[0][2] - LEN[c.type[d[0][0]]] > this.len[NL + d[0][1]] + .5) d.shift();
    { const V = this.res[1]; this.res[1] = this.res[0]; this.res[0] = V; const w = this.res[1]; w.t.fill(0); } // 앞 계산에서 적은 몫을 이번에 씀
    // 허락 받기 → 가속도
    for (let i = 0; i < n; i++) {
      if (!this.on_[i]) continue; const p = this.cp[i], v = this.cv[i], ty = c.type[i], Q = this.q[i]; if (Q.length < 2) this.plan(i);
      let D = p < NL ? this.len[p] - this.cs[i] : this.len[p] - this.cs[i] + this.len[this.con[p - NL][1]], k = 0, l = p < NL ? p : this.con[p - NL][1]; const need = v * v / 3.6 + v * .9 + 3.5; let stop = 1e9, why = 0, vmax = this.cap(p, this.cs[i]) * this.fac[i]; if (ty === 6) vmax = Math.min(vmax, 4.3); else if (ty === 3) vmax = Math.min(vmax, 11.5);
      if (p >= NL) { const u = this.con[p - NL][1], w = this.cap(u, 0), d = this.len[p] - this.cs[i]; vmax = Math.min(vmax, Math.sqrt(w * w + 3 * d)); }
      while (true) {
        if (this.lane[l].b < 0) break; if (k >= Q.length) { stop = D; break; }
        const cc = Q[k]; if (k < this.ng[i]) { const w = this.cap(NL + cc, 0); if (D < 60) vmax = Math.min(vmax, Math.sqrt(w * w + 3 * Math.max(0, D))); D += this.len[NL + cc]; l = this.con[cc][1]; const w2 = this.cap(l, 0); if (D < 60) vmax = Math.min(vmax, Math.sqrt(w2 * w2 + 3 * D)); D += this.len[l]; k++; continue; }
        why = 0; if (D < need && this.fq[l][this.gc[l]] === i) { if (this.can(i, cc, D)) { this.grant(i, cc, l); continue; } why = this.no; }
        stop = D; break;
      }
      this.lead(i); const A = ACC[ty], T = ty === 5 ? .9 : ty === 6 ? 1.5 : 1.15, s0 = 1.9; let a = A * (1 - (v / Math.max(.4, vmax)) ** 4), gap = this._g; if (v > vmax) a = Math.max(-2.6, (vmax - v) * 1.6);
      const idm = (g, u) => { const ss = s0 + Math.max(0, v * T + v * (v - u) / (2 * Math.sqrt(A * 2))); return A * (1 - (v / Math.max(.4, vmax)) ** 4 - (ss / Math.max(.15, g)) ** 2); };
      if (gap < 90) a = Math.min(a, idm(gap, this._v)); if (stop < 90) a = Math.min(a, idm(stop + 1.45, 0));
      let halt = 1e9; if (ty === 3 && p < NL && this.lane[p].t) { // 버스 정류장
        const S = this.lane[p].t; for (let z = 0; z < S.length; z++) if (this.sv[i] !== p * 8 + z && S[z] > this.cs[i] - 1) { const d = S[z] - this.cs[i]; if (d > 3 || v < 3) { halt = Math.max(0, d); a = Math.min(a, idm(d + 1.6, 0)); if (d < .9 && v < .12) { this.dw[i] += dt; if (this.dw[i] > 7 + (i % 5) * 1.4) { this.dw[i] = 0; this.sv[i] = p * 8 + z; } } } break; } }
      this.ca[i] = clamp(a, -7, A); this._st = stop; let vv = Math.max(0, v + this.ca[i] * dt); if (vv < .12 && a < .15) vv = 0; let ds = vv * dt; const room = Math.min(gap - .7, stop - .02, halt + .9); if (ds > room) { ds = Math.max(0, room); vv = Math.min(vv, ds / dt); }
      this.sw[i] = vv < .5 && stop < 6 ? this.sw[i] + dt : vv > 1.5 ? 0 : this.sw[i];
      if (this.sw[i] > 14 && k < Q.length && this.fq[l][this.gc[l]] === i) { const e = this.con[Q[k]], V = this.res[1], b = e[1]; if (this.sw[i] > (e[5] < 0 ? 14 : 45) && this.sw[i] > V.t[b]) { V.t[b] = this.sw[i]; V.l[b] = l; V.r[b] = LEN[ty] + 2.4 + (this.pl[l].length > 2 ? 7 : 0); } }
      const wasStop = v < .3; this.cv[i] = vv; this.dl[i] = wasStop ? this.dl[i] + 1 : 0; this.wt[i] = vv < .5 && stop < 6 && Q.length && this.con[Q[this.ng[i]] ?? Q[0]][5] < 0 ? this.wt[i] + dt : vv > 1.5 ? 0 : this.wt[i];
      { const j = this.lane[l].b; if (j >= 0) { if (this.starve[j] === i && (why === 4 || why === 7 || why === 1)) this.starve[j] = -1; else if (this.wt[i] > 16 && this.starve[j] < 0 && (why === 2 || why === 6 || why === 5)) this.starve[j] = i; } }
      c.brake[i] = vv < .05 || this.ca[i] < (c.brake[i] ? -.25 : -.7) ? 1 : 0; this.dsA[i] = ds;
    }
    for (let i = 0; i < n; i++) if (this.on_[i]) this.move(i, this.dsA[i]);
    // 대수 맞추기
    let act = 0; for (let i = 0; i < this.nC; i++) if (this.on_[i] && this.ft[i]) act++; const W = this.want();
    for (let i = 0; i < this.nC; i++) { const sp = dt / 1.6; if (this.on_[i]) { if (!this.ft[i]) { this.fd[i] -= sp; if (this.fd[i] <= 0) { this.fd[i] = 0; this.remove(i); } } else this.fd[i] = Math.min(1, this.fd[i] + sp); } else c.fade[i] = 0; }
    if (this.t - (this.tC || 0) > .12 / (1 + Math.abs(act - W) / 40)) { this.tC = this.t; if (act > W + 3) { const i = this.R() * this.nC | 0; if (this.on_[i] && this.ft[i] && this.cp[i] < NL && this.gone !== i) this.ft[i] = 0; } else if (act < W) { const s = this.R() * this.nC | 0; for (let k = 0; k < this.nC; k++) { const i = (s + k) % this.nC; if (!this.on_[i]) { act < W - 6 && this.R() < .6 ? this.drop(i, 0) : this.enter(i); break; } } } }
  }
  grant(i, c, l) { this.ng[i]++; this.gc[l]++; this.occ[c]++; for (const x of this.con[c][7]) this.X[x].cars++; this.fq[this.con[c][1]].push(i); this.wt[i] = 0; const j = this.lane[l].b; if (this.starve[j] === i) this.starve[j] = -1; }
  ungrant(i) { const c = this.q[i][--this.ng[i]], C = this.con[c], Q = this.fq[C[1]]; this.free(c); this.gc[C[0]]--; const k = Q.lastIndexOf(i); if (k >= 0) { Q.splice(k, 1); if (k < this.gc[C[1]]) this.gc[C[1]]--; } }
  move(i, ds) {
    const NL = this.NL, c = this._c, ty = c.type[i], L = LEN[ty]; this.od[i] += ds; let s = this.cs[i] + ds, p = this.cp[i];
    while (s >= this.len[p]) {
      if (p < NL) {
        if (this.lane[p].b < 0) { if (ty === 6) { s = this.len[p]; break; } this.remove(i); return; }
        if (!this.ng[i]) { s = this.len[p] - .001; break; }
        const k = this.q[i].shift(); this.ng[i]--; s -= this.len[p]; this.pl[p].shift(); this.fq[p].shift(); this.gc[p]--; this.dep[p].push([i, k, this.od[i] - s]); this.pushH(i, p); p = NL + k; this.pl[p].push(i); this.hold[i].push([k, 1e12]);
        if (this.con[k][5] >= 0 && this.gst[this.con[k][5]] === 0) this.redrun = (this.redrun || 0) + 1;
      } else { const k = p - NL, b = this.con[k][1]; s -= this.len[p]; this.pl[p].shift(); this.pushH(i, p); p = b; this.pl[b].push(i); this.hold[i][this.hold[i].length - 1][1] = this.od[i] - s + L + .4; }
    }
    this.cp[i] = p; this.cs[i] = s; const h = this.hold[i]; while (h.length && this.od[i] > h[0][1]) this.free(h.shift()[0]);
  }
  pushH(i, p) { const o = i * RES; for (let k = RES - 1; k > 0; k--) this.hist[o + k] = this.hist[o + k - 1]; this.hist[o] = p; if (this.nH[i] < RES) this.nH[i]++; }
  outCars() {
    const c = this._c, n = this.nC, NL = this.NL, H = this.H;
    for (let i = 0; i < n; i++) {
      if (!this.on_[i]) { c.fade[i] = 0; continue; } const t = c.type[i], wb = WB[t], fo = FO[t], L = LEN[t];
      this.back(i, fo); const fx = this._x, fz = this._z, pi = this._i, hx = this.PX[pi + 1] - this.PX[pi], hz = this.PZ[pi + 1] - this.PZ[pi]; this.back(i, fo + wb); const rx = this._x, rz = this._z, dx = fx - rx, dz = fz - rz, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, la = this.la[i] * (t === 5 ? 2.2 : t === 3 || t === 4 ? .3 : 1), k = fo - L / 2;
      const ry = Math.atan2(ux, uz), x = fx + ux * k + uz * la, z = fz + uz * k - ux * la, ya = H(fx, fz), yb = H(rx, rz); c.x[i] = x; c.z[i] = z; c.ry[i] = ry; c.y[i] = ya + (yb - ya) * (L / 2 - fo) / wb; c.pitch[i] = Math.atan2(ya - yb, d); c.v[i] = this.cv[i];
      const st = clamp(wrap(Math.atan2(hx, hz) - ry), -.62, .62); c.steer[i] += (st - c.steer[i]) * .35;
      const p = this.cp[i]; let b = 0; if (p >= NL) b = this.con[p - NL][2]; else if (this.q[i].length && this.len[p] - this.cs[i] < 34) b = this.con[this.q[i][0]][2]; c.blink[i] = -b;
      let f = this.fd[i]; if (p < NL) { const l = this.lane[p]; if (l.a < 0) f = Math.min(f, clamp((this.cs[i] - L - .5) / 9, 0, 1)); if (l.b < 0) f = Math.min(f, clamp((this.len[p] - this.cs[i] - .5) / 10, 0, 1)); } c.fade[i] = f;
    }
    if (this.route && this.route.length) { const i = n; UNIT.forEach((u, k) => { this.back(i, u[0] + .5); const ax = this._x, az = this._z; this.back(i, u[1] - .5); const bx = this._x, bz = this._z, o = this.trolley[k], ya = H(ax, az), yb = H(bx, bz); o.x = (ax + bx) / 2; o.z = (az + bz) / 2; o.y = (ya + yb) / 2; o.ry = Math.atan2(ax - bx, az - bz); o.pitch = Math.atan2(ya - yb, Math.hypot(ax - bx, az - bz)); o.v = this.cv[i]; }); }
  }
  // ───────── 사람
  walks(D) {
    this.data_tr = D.trolley; this.trolley = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, ry: 0, pitch: 0, v: 0 })); this.dsA = new Float64Array(9999);
    const E = this.E = []; this.ND = D.wn.map(n => ({ x: n[0] / 100, z: n[1] / 100, k: n[2], e: [] }));
    D.we.forEach((e, i) => {
      const [X, Z] = dec(e[5]), hw = e[6].map(v => v / 100), y = e[7] ? e[7].map(v => v / 100) : null, r = resample(X, Z, 1, y ? [hw, y] : [hw]), m = r.m; const x = r.X, z = r.Z, h = r.ex[0];
      const nx = new Float32Array(m + 1), nz = new Float32Array(m + 1); for (let k = 0; k <= m; k++) { const a = Math.max(0, k - 1), b = Math.min(m, k + 1), dx = x[b] - x[a], dz = z[b] - z[a], d = Math.hypot(dx, dz) || 1; nx[k] = -dz / d; nz[k] = dx / d; }
      E.push({ a: e[0], b: e[1], k: e[2], xi: e[3], w: e[4], L: r.L, m, st: r.L / m, x, z, h, nx, nz, y: y ? r.ex[1] : null, dy: e[2] === 6 ? -2.9 : 0 }); this.ND[e[0]].e.push(i); if (e[0] !== e[1]) this.ND[e[1]].e.push(i);
    });
    this.exits = []; this.ND.forEach((n, i) => { if (n.k === 1 && n.e.length === 1) this.exits.push([i, E[n.e[0]].w]); }); this.xs = this.exits.reduce((a, b) => a + b[1], 0);
    this.slot = D.cross.map(() => [new Int32Array(24).fill(-1), new Int32Array(24).fill(-1)]); this.ew = E.map(e => e.k === 0 ? 0 : e.w * e.L); this.ews = this.ew.reduce((a, b) => a + b, 0);
  }
  initPeds(n, D) {
    const F = () => new Float32Array(n), R = this.R; const p = this.peds = { n, x: F(), y: F(), z: F(), ry: F(), v: F(), phase: F(), kind: new Uint8Array(n), look: new Uint8Array(n), act: new Uint8Array(n), fade: F() }; this.nP = n;
    Object.assign(this, { pe: new Int32Array(n).fill(-1), pd: new Int8Array(n), ps: F(), po: F(), pf: F(), pv: F(), pt: F(), pm: new Uint8Array(n), px: new Int32Array(n).fill(-1), pk: new Int32Array(n), pfd: F(), pon: new Uint8Array(n), prn: F(), vx: F(), st_: new Uint8Array(n), pside: F(), pc: F(), gl: new Int32Array(n).fill(-1), go: F(), gf: F(), pph: F(), vc: F(), pl2: new Int32Array(n).fill(-1), pn: new Int32Array(n), pdx: new Int8Array(n) });
    const ST = [...D.arch, ...D.sit]; this.nS = Math.min(ST.length, n * (this.old ? .5 : .3) | 0);
    if (this.old) { this.HX = [[0, 0, 9999]]; this.PH = []; } else { const HX = [[-95, 58, 260], [-620, -355, 200], [-225, -715, 200], [120, -600, 200]]; this.HX = HX; this.PH = [[-207, 50, 75], [-231, -736, 60], [-634, -361, 55], [742, -604, 55], [110, -565, 90], [78, -576, 45], [3, 521, 75], [548, -671, 60]]; } // 사진 찍을 거리
    for (let i = 0; i < n; i++) {
      const r = R(), S = i < this.nS ? ST[i] : null, act = S ? S[3] : 0; p.look[i] = R() * 256 | 0; p.kind[i] = act === 4 ? R() < .75 ? 0 : 1 : r < .37 ? 0 : r < .75 ? 1 : r < .83 ? 2 : r < .92 ? 3 : r < .97 ? 4 : 5; if (S && act !== 4 && p.kind[i] > 3 && Math.hypot(S[0] + 95, S[1] - 58) > 200) p.kind[i] = 1;
      this.pv[i] = [1.36, 1.27, 1.15, .84, .98, 1.02][p.kind[i]] * (.88 + R() * .24); this.pside[i] = clamp(.42 + (R() - .5) * 1.1, -.55, 1); this.prn[i] = R();
      if (S) { this.st_[i] = 1; p.x[i] = S[0]; p.z[i] = S[1]; p.ry[i] = S[2]; p.act[i] = act; p.y[i] = this.H(S[0], S[1]); this.pon[i] = 1; this.pfd[i] = 1; continue; }
      if (i > this.nS && this.gk > 0) { const l = i - this.gn; this.gk--; this.gn++; this.gl[i] = l; this.gl[l] = l; this.go[i] = this.gn === 2 ? .66 : -.66; this.prn[i] = this.prn[l]; this.pv[i] = this.pv[l]; if (p.kind[i] > 3 !== p.kind[l] > 3) p.kind[i] = p.kind[l] > 3 ? 4 + (R() * 2 | 0) : R() < .5 ? 1 : 0; } else { this.gn = 1; const g = R(); this.gk = g < .3 ? 1 : g < .43 ? 2 : 0; } // 열에 여섯은 두세 명씩 같이 걸음
      this.seat(i, 1);
    }
    this.memo = new Map();
    this.hc = 2; this.HN = 1 << 14; this.head = new Int32Array(this.HN); this.next = new Int32Array(n + 8);
  }
  seat(i, fade) { // 길 위 아무 자리에 세움. 한복은 행궁 · 문 가까이
    const hb = this.peds.kind[i] > 3; let e = 0, s = 0; for (let t = 0; t < 40; t++) { e = this.pick(this.ew, this.ews); s = this.R() * this.E[e].L; if (!hb) break; const k = clamp(Math.round(s / this.E[e].st), 0, this.E[e].m), x = this.E[e].x[k], z = this.E[e].z[k]; if (this.HX.some(h => Math.hypot(x - h[0], z - h[1]) < h[2])) break; }
    const gl = this.gl[i], mate = gl >= 0 && gl !== i && this.pon[gl] && this.pe[gl] >= 0 && this.E[this.pe[gl]].k !== 0; if (mate) { e = this.pe[gl]; s = clamp(this.ps[gl] - this.pd[gl] * .25, 0, this.E[e].L); }
    this.pe[i] = e; this.pd[i] = mate ? this.pd[gl] : this.R() < .5 ? 1 : -1; this.ps[i] = s; this.pm[i] = 0; this.pt[i] = 0; this.pon[i] = 1; this.pfd[i] = fade; this.px[i] = -1; { const W = this.wide(e, s); this.po[i] = mate ? clamp(this.po[gl] + this.go[i] * this.pd[i], -W, W) : this.pside[i] * this.pd[i] * W; } this.goal(i); this.peds.x[i] = this._tx; this.peds.z[i] = this._tz; const E = this.E[e], k = clamp(Math.round(s / E.st), 0, E.m); this.peds.ry[i] = Math.atan2(E.nz[k], -E.nx[k]) + (this.pd[i] < 0 ? Math.PI : 0); this.vc[i] = this.pv[i]; this.ground(i);
  }
  wide(e, s) { const E = this.E[e], f = clamp(s / E.st, 0, E.m), i = Math.min(E.m - 1, f | 0), t = f - i; return E.h[i] + (E.h[i + 1] - E.h[i]) * t; }
  goal(i) { const E = this.E[this.pe[i]], f = clamp(this.ps[i] / E.st, 0, E.m), k = Math.min(E.m - 1, f | 0), t = f - k, o = this.po[i]; this._tx = E.x[k] + (E.x[k + 1] - E.x[k]) * t + (E.nx[k] + (E.nx[k + 1] - E.nx[k]) * t) * o; this._tz = E.z[k] + (E.z[k + 1] - E.z[k]) * t + (E.nz[k] + (E.nz[k + 1] - E.nz[k]) * t) * o; }
  ground(i) { const E = this.E[this.pe[i]], p = this.peds, x = p.x[i], z = p.z[i]; if (!E || !E.y) { p.y[i] = this.H(x, z) + (E ? E.dy : 0); return; } const f = clamp((this.ps[i] - .8 * this.pd[i]) / E.st, 0, E.m), k = Math.min(E.m - 1, f | 0); p.y[i] = E.y[k] + (E.y[k + 1] - E.y[k]) * (f - k); }
  nextEdge(i, nd, from, ux, uz) { // 갈림길에서 다음 길: 붐비는 쪽 · 가던 방향을 더 고름
    const N = this.ND[nd]; let S = 0, best = -1; const W = [], hb = this.peds.kind[i] > 3; for (const e of N.e) { if (e === from) { W.push(0); continue; } const E = this.E[e], a = E.a === nd, k = a ? Math.min(E.m, 3) : Math.max(0, E.m - 3), dx = E.x[k] - N.x, dz = E.z[k] - N.z, d = Math.hypot(dx, dz) || 1; let w = E.w * Math.exp(1.25 * (dx * ux + dz * uz) / d); if (E.k === 0) { const s = a ? 0 : 1, L = this.slot[E.xi][s], n = this.XC[E.xi][7][s].length / 2; let f = 0; for (let q = 0; q < n; q++) if (L[q] < 0) f++; if (f < 1) w = 0; } if (hb && !this.HX.some(h => Math.hypot(E.x[E.m >> 1] - h[0], E.z[E.m >> 1] - h[1]) < h[2])) w *= .05; W.push(w); S += w; }
    if (S <= 0) return -1; let r = this.R() * S; for (let k = 0; k < W.length; k++) if (W[k] > 0) { best = N.e[k]; if ((r -= W[k]) <= 0) break; } return best;
  }
  wantP(i) { // 이 시각 · 계절에 나와 있을 사람인지
    const e = this.env, d = day(DAYP, e), seat = !this.st_[i] ? 1 : this.peds.act[i] === 4 ? (d > .75 ? 9 : 0) : this.peds.act[i] === 2 ? (e.season === 3 ? .15 : 1) * (d > .6 ? 1 : 0) : d > .4 ? 1 : 0; return this.prn[i] < clamp(e.density, 0, 1) * d * seat;
  }
  stepPeds(dt, i0 = 0, i1 = this.nP) { // i0~i1번 사람만
    const n = this.nP, p = this.peds, X = p.x, Z = p.z, HN = this.HN, head = this.head, next = this.next, C = 1 / 1.5; if (!i0) head.fill(-1);
    if (!i0) for (let i = 0; i < n; i++) { if (!this.pon[i]) continue; const h = ((Math.floor(X[i] * C) * 73856093) ^ (Math.floor(Z[i] * C) * 19349663)) & (HN - 1); next[i] = head[h]; head[h] = i; }
    if (!i0) for (const x of this.X) x.wait = 0; if (!i0) for (let i = 0; i < n; i++) if (this.px[i] >= 0 && this.pm[i] === 1 && this.vc[i] < .5) this.X[this.px[i]].wait++;
    const sp = dt / 1.4;
    for (let i = i0; i < i1; i++) {
      const want = this.wantP(i); if (!this.pon[i]) { if (want) { if (this.st_[i]) { this.pon[i] = 1; this.pfd[i] = 0; } else this.seat(i, 0); } else { p.fade[i] = 0; continue; } }
      if (!want && this.pm[i] !== 2) { this.pfd[i] -= sp; if (this.pfd[i] <= 0) { this.pfd[i] = 0; this.leave(i); this.pon[i] = 0; p.fade[i] = 0; continue; } } else this.pfd[i] = Math.min(1, this.pfd[i] + sp); p.fade[i] = this.pfd[i];
      if (this.st_[i]) { p.v[i] = 0; continue; }
      let E = this.E[this.pe[i]], x = X[i], z = Z[i], hx = Math.sin(p.ry[i]), hz = Math.cos(p.ry[i]), m = this.pm[i], v0 = this.pv[i], look = 1;
      // 서로 비켜 가기
      let push = 0, slow = 1; const cx = Math.floor(x * C), cz = Math.floor(z * C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { let j = head[(((cx + a) * 73856093) ^ ((cz + b) * 19349663)) & (HN - 1)]; for (; j >= 0; j = next[j]) { if (j === i) continue; const dx = X[j] - x, dz = Z[j] - z, d2 = dx * dx + dz * dz; if (d2 > 3.2 || Math.abs(p.y[j] - p.y[i]) > 1.5) continue; const fwd = dx * hx + dz * hz, lat = dx * -hz + dz * hx, d = Math.sqrt(d2) + 1e-6; // lat + 는 오른쪽
        if (fwd > -.15 && Math.abs(lat) < .62) { const k = (.62 - Math.abs(lat)) * (1.9 - Math.max(0, fwd)) * .9, side = Math.abs(lat) < .06 ? (i > j ? 1 : -1) * 1 : Math.sign(lat); push -= side * k; const rel = v0 - p.v[j] * Math.cos(p.ry[j] - p.ry[i]); if (fwd > 0 && fwd < .95 && Math.abs(lat) < .46 && rel > 0) slow = Math.min(slow, clamp((fwd - .42) / .5, Math.cos(p.ry[j] - p.ry[i]) > .3 ? .12 : .35, 1)); } else if (d < .5) push -= Math.sign(lat || 1) * .5; } }
      if (this.cn) { const q = this.cartPush(x, z, hx, hz, this.wide(this.pe[i], this.ps[i])); push += q; if (this._cs < slow) slow = this._cs; } // 소달구지를 비켜 감
      if (m === 3) { // 사진 찍는 중
        this.pt[i] -= dt; const h = this.PH[this.pk[i]], w = wrap(Math.atan2(h[0] - x, h[1] - z) - p.ry[i]); p.ry[i] = wrap(p.ry[i] + clamp(w, -2.2 * dt, 2.2 * dt)); this.vc[i] = Math.max(0, this.vc[i] - 2 * dt); p.v[i] = this.vc[i] < .05 ? 0 : this.vc[i]; p.act[i] = p.v[i] ? 0 : 3; if (this.pt[i] <= 0) { this.pm[i] = 0; p.act[i] = 0; } else continue;
      }
      if (m === 1) { // 횡단보도 앞에서 기다림
        const xi = this.px[i], Q = this.X[xi], c = this.XC[xi], T = c[3] / (v0 * 1.12) + 1.6; const ok = Q.sig ? Q.go && Q.left > T && !Q.cars : Q.st === 1; const [tx, tz] = this.spot(i);
        if (ok) { this.pm[i] = 2; Q.on++; this.unslot(i); const a = this.pl2[i], S = this.E[a], fwd = S.a === this.pn[i]; this.pe[i] = a; this.pd[i] = this.pdx[i] = fwd ? 1 : -1; this.ps[i] = fwd ? 2 : S.L - 2; E = S; const k = fwd ? 0 : E.m; this.po[i] = clamp((x - E.x[k]) * E.nx[k] + (z - E.z[k]) * E.nz[k], -1.5, 1.5); m = 2; }
        else { this.walkTo(i, tx, tz, v0, dt, 0, 1); if (this.vc[i] < .05) { const w = wrap(Math.atan2(c[0] - x, c[1] - z) - p.ry[i]); p.ry[i] = wrap(p.ry[i] + clamp(w, -2.5 * dt, 2.5 * dt)); } p.act[i] = this.vc[i] < .08 ? 1 : 0; this.ground(i); continue; }
      }
      if (this.pc[i] > 0) { this.pc[i] -= dt; v0 *= .7; } { const gl = this.gl[i]; if (gl >= 0 && gl !== i && m === 0 && this.pon[gl] && this.pm[gl] !== 1) { const lx = X[gl] - x, lz = Z[gl] - z; if (lx * lx + lz * lz < 200) v0 *= clamp(1 + .45 * (lx * hx + lz * hz - this.gf[i]), .55, 1.25); } } const cross = m === 2; if (cross) v0 = Math.max(1.05, v0 * 1.12); const d1 = this.pd[i]; this.goal(i); const dist = Math.hypot(this._tx - x, this._tz - z);
      this.ps[i] += d1 * v0 * dt * (this.pc[i] > 0 && dist > .3 ? 0 : clamp((1.15 - dist) / .55, 0, 1.6)) * Math.max(.25, slow); const W = this.wide(this.pe[i], this.ps[i]);
      const gl = this.gl[i]; let tgt = clamp(this.pside[i] * d1 * W, -W, W); if (gl >= 0 && gl !== i && this.pe[gl] === this.pe[i] && this.pd[gl] === d1) { let c = this.po[gl], k = this.go[i] > 0 ? 0 : 1, got = 0; for (const o of [.66, -.66, 1.32, -1.32]) if (Math.abs(c + o * d1) <= W && k-- === 0) { tgt = c + o * d1; got = 1; break; } this.gf[i] = got ? 0 : this.go[i] > 0 ? .85 : 1.7; if (!got) tgt = clamp(c, -W, W); } let o = this.po[i]; o += clamp(tgt - o, -.22 * dt, .22 * dt) + clamp(push, -1, 1) * d1 * .85 * dt; this.po[i] = clamp(o, -W, W);
      if (cross) { // 건너편 보도에 닿으면 횡단보도에서 내려옴
        const c = this.XC[this.px[i]], S = this.E[this.pl2[i]], sx = Math.sin(c[2]), sz = Math.cos(c[2]), q = (x - c[0]) * sx + (z - c[1]) * sz, dir = ((S.x[S.m] - S.x[0]) * sx + (S.z[S.m] - S.z[0]) * sz > 0 ? 1 : -1) * this.pdx[i]; if (q * dir > c[3] / 2 + .25) { this.X[this.px[i]].on--; this.px[i] = -1; this.pm[i] = 0; }
      }
      if (this.ps[i] >= E.L && d1 > 0 || this.ps[i] <= 0 && d1 < 0) { // 갈림길
        if (this.pm[i] === 2 && this.pe[i] === this.pl2[i]) { this.X[this.px[i]].on--; this.px[i] = -1; this.pm[i] = 0; } const nd = d1 > 0 ? E.b : E.a, N = this.ND[nd], over = d1 > 0 ? this.ps[i] - E.L : -this.ps[i];
        if (N.k === 1) { this.ps[i] = d1 > 0 ? E.L : 0; this.pd[i] = -d1; }
        else {
          const k = d1 > 0 ? E.m : 0, ux = E.nz[k] * d1, uz = -E.nx[k] * d1, gm = this.gl[i], mk = gm >= 0 ? this.memo.get(gm) : null; let ne = -2; if (mk) for (const q of mk) if (q[0] === nd && q[1] === this.pe[i] && this.t - q[3] < 25) ne = q[2]; if (ne === -2) { ne = this.nextEdge(i, nd, this.pe[i], ux, uz); if (gm >= 0) { const q = mk || []; q.push([nd, this.pe[i], ne, this.t]); if (q.length > 5) q.shift(); this.memo.set(gm, q); } }
          if (ne < 0) { this.ps[i] = d1 > 0 ? E.L : 0; this.pd[i] = -d1; }
          else { const M = this.E[ne], f = M.a === nd ? 1 : -1; if (M.k === 0) { this.ps[i] = d1 > 0 ? E.L : 0; if (this.pm[i] === 0) { this.pl2[i] = ne; this.px[i] = M.xi; this.pm[i] = 1; this.pn[i] = nd; this.takeSlot(i, nd === M.a ? 0 : 1); continue; } } else { this.pe[i] = ne; this.pd[i] = f; this.ps[i] = f > 0 ? over : M.L - over; const q = f > 0 ? 0 : M.m; if (M.nz[q] * f * ux - M.nx[q] * f * uz < .55) { this.pc[i] = 1.5; this.ps[i] = f > 0 ? 0 : M.L; } this.po[i] = clamp((x - M.x[q]) * M.nx[q] + (z - M.z[q]) * M.nz[q], -M.h[q], M.h[q]); } }
        }
      }
      if (Math.abs(this.po[i]) < W - .02) { const q = clamp(push, -1, 1) * .3 * dt; X[i] -= hz * q; Z[i] += hx * q; } this.goal(i); this.walkTo(i, this._tx, this._tz, v0 * slow, dt, 1, 0); p.act[i] = 0; if (this.cn) this.offCart(i, dt); this.ground(i);
      if (!cross && this.pm[i] === 0 && gl >= 0 && gl !== i && this.pm[gl] === 3 && Math.hypot(X[gl] - x, Z[gl] - z) < 3.5) { this.pm[i] = 3; this.pk[i] = this.pk[gl]; this.pt[i] = this.pt[gl]; } else if (!cross && this.pm[i] === 0 && !(gl >= 0 && gl !== i) && this.R() < dt * .02) { for (let k = 0; k < this.PH.length; k++) { const h = this.PH[k]; if (Math.hypot(h[0] - x, h[1] - z) < h[2] && this.E[this.pe[i]].k !== 0) { this.pm[i] = 3; this.pk[i] = k; this.pt[i] = 6 + this.R() * 9; break; } } }
    }
  }
  takeSlot(i, side) { const S = this.slot[this.px[i]][side]; let k = 0; const n = Math.max(1, this.XC[this.px[i]][7][side].length / 2); while (k < n - 1 && S[k] >= 0) k++; S[k] = i; this.pk[i] = side * 32 + k; }
  unslot(i) { const S = this.slot[this.px[i]][this.pk[i] >> 5], k = this.pk[i] & 31; if (S[k] === i) S[k] = -1; }
  leave(i) { if (this.px[i] >= 0) { if (this.pm[i] === 1) this.unslot(i); else if (this.pm[i] === 2) this.X[this.px[i]].on--; } this.px[i] = -1; this.pm[i] = 0; }
  spot(i) { // 횡단보도 앞에서 기다리는 자리
    const c = this.XC[this.px[i]], side = this.pk[i] >> 5, k = this.pk[i] & 31, a = c[7][side], n = a.length / 2; if (!n) { const S = this.E[this.pl2[i]], q = side ? S.m : 0; return [S.x[q], S.z[q]]; }
    const u = Math.min(k, n - 1); return [c[0] + a[u * 2] / 100, c[1] + a[u * 2 + 1] / 100];
  }
  walkTo(i, tx, tz, v, dt, keep, stop) { // 목표 쪽으로 몸을 틀며 걸음
    const p = this.peds, dx = tx - p.x[i], dz = tz - p.z[i], d = Math.hypot(dx, dz); let w = 0; if (d > .06) { w = wrap(Math.atan2(dx, dz) - p.ry[i]); const r = (d > .3 ? 3.6 : 2.2) * dt; if (!(stop && d < .22)) p.ry[i] = wrap(p.ry[i] + clamp(w, -r, r)); }
    let u = v * Math.max(.12, Math.cos(clamp(w, -1.5, 1.5))); if (stop) u = d < .16 ? 0 : Math.min(u, d * 1.6 + .12); else if (d < .5) u *= clamp((d - .06) / .44, 0, 1); this.vc[i] += clamp(u - this.vc[i], -3 * dt, 1.9 * dt); if (this.vc[i] < .04 && u === 0) this.vc[i] = 0;
    const s = Math.min(this.vc[i] * dt, stop ? d : 1); if (stop && d < .35) { if (d > .001) { p.x[i] += dx / d * s; p.z[i] += dz / d * s; } } else { p.x[i] += Math.sin(p.ry[i]) * s; p.z[i] += Math.cos(p.ry[i]) * s; } p.v[i] = this.vc[i]; p.phase[i] = (p.phase[i] + s * 4.4) % TAU;
  }
  // ───────── 바깥에서 부르는 것
  set(o) { const e = this.env; for (const k in o) if (o[k] !== undefined && k in e) e[k] = o[k]; }
  // 셈은 0.05초마다 한 번. 그 한 번을 세 토막으로 나눠 그림 석 장에 고르게 하고, 화면에는 앞뒤 두 자리 사이를 이어서 보여 줌(view)
  step(dt) {
    if (this.env.pause) return; dt = Math.min(dt, 2) * this.env.speed; if (!(dt > 0)) return; const h = .05, K = this.cut_ || (this.cut_ = this.cuts()); this.ac = (this.ac || 0) + dt; this.sl = this.sl || 0;
    for (;;) { const full = this.ac >= h - 1e-6, due = full ? K.length : Math.min(K.length, Math.ceil(this.ac / h * K.length - 1e-3)); while (this.sl < due) K[this.sl++](h); if (!full) break; this.ac = Math.max(0, this.ac - h); this.sl = 0; this.commit(); }
    this.blend(this.ac / h);
  }
  cuts() { const m = this.nP >> 1; return [h => { this.t += h; this.tickSignals(h); this.tickCross(); this.stepCars(h); }, h => this.stepPeds(h, 0, m), h => { this.stepPeds(h, m, this.nP); this.outCars(); }]; }
  // 화면용 자리: 앞 자리(a)와 뒤 자리(b) 사이. 나머지 값은 원래 것을 그대로 가리킴
  get view() {
    if (this.vw) return this.vw; const mk = (o, ks) => { const v = { ...o }, a = {}, b = {}; for (const k of ks) { v[k] = Float32Array.from(o[k]); a[k] = Float32Array.from(o[k]); b[k] = Float32Array.from(o[k]); } return { o, v, a, b, ks }; };
    this.vs = [mk(this.cars, ['x', 'y', 'z', 'ry', 'pitch', 'steer', 'v']), mk(this.peds, ['x', 'y', 'z', 'ry', 'v'])]; this.vt = this.trolley.map(o => ({ o, v: { ...o }, a: { ...o }, b: { ...o } }));
    const T = this; return this.vw = { sim: this, cars: this.vs[0].v, peds: this.vs[1].v, trolley: this.vt.map(q => q.v), get lights() { return T.lights; } };
  }
  commit() { if (!this.vw) return; for (const q of this.vs) { const t = q.a; q.a = q.b; q.b = t; for (const k of q.ks) q.b[k].set(q.o[k]); } for (const q of this.vt) { Object.assign(q.a, q.b); Object.assign(q.b, q.o); } }
  blend(k) {
    if (!this.vw) return; for (const { v, a, b, ks } of this.vs) { const n = v.x.length, ax = a.x, az = a.z, bx = b.x, bz = b.z, ar = a.ry, br = b.ry, vr = v.ry;
      for (const f of ks) { if (f === 'ry') continue; const A = a[f], B = b[f], V = v[f]; for (let i = 0; i < n; i++) V[i] = Math.abs(bx[i] - ax[i]) + Math.abs(bz[i] - az[i]) > 3 ? B[i] : A[i] + (B[i] - A[i]) * k; }
      for (let i = 0; i < n; i++) vr[i] = Math.abs(bx[i] - ax[i]) + Math.abs(bz[i] - az[i]) > 3 ? br[i] : ar[i] + wrap(br[i] - ar[i]) * k; }
    for (const { v, a, b } of this.vt) { for (const f of ['x', 'y', 'z', 'pitch', 'v']) v[f] = a[f] + (b[f] - a[f]) * k; v.ry = a.ry + wrap(b.ry - a.ry) * k; }
  }
  out() { this.outCars(); for (let i = 0; i < this.nP; i++) this.peds.fade[i] = this.pon[i] ? this.pfd[i] : 0; }
}

// ───────── 1796년: 사람과 소달구지. paths = [[x,z]…] 또는 {p, w 폭(m), c 달구지 길}, people = [[x,z,ry,act]…]
//  peds.kind 0 평민 남 1 평민 여 2 아이 3 노인 4 장옷 입은 여인 5 갓 쓴 선비 6 군졸 · act 0 걷기 1 서기 2 걸터앉기 4 활쏘기 7 땅에 앉기
//  cars = 소달구지(길이 5.2m · 폭 1.7m, x,z는 한가운데) · color 0~15 짐 · steer 소가 왼쪽으로 돌면 + · lights · trolley는 빈 배열
const CL = 5.2, CW = 1.7, STEP_ = .5;
export class OldLife extends Life {
  constructor(paths, H, { peds = 500, carts = 14, seed = 5, people = null } = {}) {
    super(null); this.old = 1; this.H = H; this.R = rng(seed * 7919 + 13); this.t = 0; this.env = { night: 0, season: 1, hour: 12, density: 1, pause: false, speed: 1 };
    this.X = []; this.XC = []; this.crossings = []; this.stops = []; this.lights = []; this.cn = 0; const G = this.graph(paths);
    this.walks({ cross: [], wn: G.wn, we: G.we, trolley: [] }); this.trolley = []; this.cartNet(G); this.initCarts(carts);
    const st = (people || []).filter(q => q && q.length >= 4 && !this.nearCart(q[0], q[1], 1.5)).map(q => [q[0], q[1], q[2], q[3]]); this.initPeds(peds, { arch: st, sit: this.talkers(Math.min(60, peds * .12 | 0), st) }); this.dress(); for (let i = this.nS; i < peds; i++) for (let t = 0; t < 20 && this.cq.some((q, k) => Math.hypot(this.peds.x[i] - this.cars.x[k], this.peds.z[i] - this.cars.z[k]) < 6); t++) this.seat(i, 1); this.out();
  }
  graph(paths) { // 끝점 · 갈라지는 자리 · 엇갈리는 자리에서 길을 나눔
    const P = paths.map(q => Array.isArray(q) ? { p: q, w: 3 } : { p: q.p, w: q.w || 3, c: q.c }).filter(q => q.p && q.p.length > 1), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const q of P) { q.p = q.p.filter((v, i) => !i || D(v, q.p[i - 1]) > .02); q.s = [0]; for (let i = 1; i < q.p.length; i++) q.s.push(q.s[i - 1] + D(q.p[i], q.p[i - 1])); q.L = q.s[q.s.length - 1]; q.k = [0, q.L]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of q.p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } q.b = [a - 1.5, b - 1.5, c + 1.5, d + 1.5]; }
    const at = (q, s) => { let i = 0; while (i < q.p.length - 2 && q.s[i + 1] < s) i++; const t = clamp((s - q.s[i]) / (q.s[i + 1] - q.s[i] || 1), 0, 1); return [q.p[i][0] + (q.p[i + 1][0] - q.p[i][0]) * t, q.p[i][1] + (q.p[i + 1][1] - q.p[i][1]) * t]; };
    const near = (q, v) => { let r = 1e9, s = 0; for (let i = 0; i < q.p.length - 1; i++) { const [a, b] = q.p[i], dx = q.p[i + 1][0] - a, dz = q.p[i + 1][1] - b, l = dx * dx + dz * dz, t = clamp(((v[0] - a) * dx + (v[1] - b) * dz) / l, 0, 1), d = Math.hypot(a + dx * t - v[0], b + dz * t - v[1]); if (d < r) { r = d; s = q.s[i] + Math.sqrt(l) * t; } } return [r, s]; };
    for (const a of P) for (const b of P) { if (a === b || a.b[0] > b.b[2] || b.b[0] > a.b[2] || a.b[1] > b.b[3] || b.b[1] > a.b[3]) continue;
      for (const e of [0, 1]) { const v = a.p[e ? a.p.length - 1 : 0]; if (v[0] < b.b[0] || v[0] > b.b[2] || v[1] < b.b[1] || v[1] > b.b[3]) continue; const [d, s] = near(b, v); if (d < 1.1) b.k.push(s); }
      if (P.indexOf(a) < P.indexOf(b)) for (let i = 0; i < a.p.length - 1; i++) for (let k = 0; k < b.p.length - 1; k++) { const [x, z] = a.p[i], [u, w] = b.p[k], rx = a.p[i + 1][0] - x, rz = a.p[i + 1][1] - z, sx = b.p[k + 1][0] - u, sz = b.p[k + 1][1] - w, c = rx * sz - rz * sx; if (Math.abs(c) < 1e-9) continue; const t = ((u - x) * sz - (w - z) * sx) / c, o = ((u - x) * rz - (w - z) * rx) / c; if (t >= 0 && t <= 1 && o >= 0 && o <= 1) { a.k.push(a.s[i] + t * Math.hypot(rx, rz)); b.k.push(b.s[k] + o * Math.hypot(sx, sz)); } }
    }
    const N = [], cell = new Map(), node = v => { const cx = Math.floor(v[0] / 2), cz = Math.floor(v[1] / 2); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of cell.get((cx + a) + ',' + (cz + b)) || []) if (D(N[i], v) < 1.2) return i; const k = cx + ',' + cz; N.push([v[0], v[1]]); cell.set(k, [...(cell.get(k) || []), N.length - 1]); return N.length - 1; };
    let E = []; for (const q of P) { const k = [...new Set(q.k)].sort((a, b) => a - b).filter((s, i, A) => !i || s - A[i - 1] > 1.3 || s === q.L); let last = -1, ls = 0; for (const s of k) { const n = node(at(q, s)); if (last >= 0 && n !== last && s - ls > .6) E.push({ a: last, b: n, w: q.w, c: q.c, p: [N[last], ...q.p.filter((_, i) => q.s[i] > ls + .4 && q.s[i] < s - .4), N[n]] }); if (last < 0 || n !== last) { last = n; ls = s; } } }
    const seen = new Set(); E = E.filter(e => { const l = e.p.reduce((a, v, i) => i ? a + D(v, e.p[i - 1]) : 0, 0), k = Math.min(e.a, e.b) + '_' + Math.max(e.a, e.b) + '_' + Math.round(l / 3); e.L = l; if (seen.has(k)) return false; seen.add(k); return true; });
    const up = N.map((_, i) => i), f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (const e of E) up[f(e.a)] = f(e.b); const T = {}; for (const e of E) T[f(e.a)] = (T[f(e.a)] || 0) + e.L; E = E.filter(e => T[f(e.a)] > 90); // 외딴 조각은 뺌
    const deg = N.map(() => 0); for (const e of E) { deg[e.a]++; deg[e.b]++; }
    const HOT = [[8, 55, 90, 3], [105, 535, 60, 4.5], [-150, 54, 60, 2], [-200, -690, 50, 1.2], [5, 480, 50, 1.4]], enc = p => { const o = []; let x = 0, z = 0; for (const v of p) { const a = Math.round(v[0] * 100), b = Math.round(v[1] * 100); o.push(a - x, b - z); x = a; z = b; } return o; };
    const we = E.map(e => { const m = e.p[e.p.length >> 1], h = clamp(e.w / 2 - .5, .3, 3.4), pop = (e.w >= 5 ? 2.4 : e.w >= 3.5 ? 1 : .42) * (1 + HOT.reduce((s, [x, z, r, g]) => s + g * Math.exp(-((m[0] - x) ** 2 + (m[1] - z) ** 2) / (2 * r * r)), 0)) * (Math.max(Math.abs(m[0]), Math.abs(m[1])) > 760 ? .5 : 1); return [e.a, e.b, 1, -1, pop, enc(e.p), e.p.map(() => Math.round(h * 100))]; });
    return { wn: N.map((v, i) => [Math.round(v[0] * 100), Math.round(v[1] * 100), deg[i] === 1 ? 2 : 0]), we, N, E };
  }
  // ───────── 달구지 길: 넓은 길만 골라 오른쪽으로 다님
  cartNet(G) {
    const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), edge = n => Math.max(Math.abs(G.N[n][0]), Math.abs(G.N[n][1])) > 975, any = G.E.some(e => e.c); let E = G.E.filter(e => any ? e.c : e.w >= 3.9).map(e => ({ a: e.a, b: e.b, w: e.w, p: e.p }));
    const adj = () => { const m = new Map(); E.forEach(e => { for (const n of [e.a, e.b]) m.set(n, [...(m.get(n) || []), e]); }); return m; };
    for (let go = true; go;) { go = false; const m = adj(); for (const [n, v] of m) { // 이어진 토막은 하나로, 돌 수 없는 막다른 길은 뺌
      if (v.length === 2 && v[0] !== v[1]) { const [e, f] = v, p = e.b === n ? e.p : [...e.p].reverse(), a = e.b === n ? e.a : e.b, q = f.a === n ? f.p : [...f.p].reverse(), b = f.a === n ? f.b : f.a; if (a === b) continue; E = E.filter(x => x !== e && x !== f); E.push({ a, b, w: Math.min(e.w, f.w), p: [...p, ...q.slice(1)] }); go = true; break; }
      if (v.length === 1 && !edge(n)) { const e = v[0], L = e.p.reduce((s, x, i) => i ? s + D(x, e.p[i - 1]) : 0, 0); if (e.w < 5 || L < 30) { E = E.filter(x => x !== e); go = true; break; } }
    } }
    const STEP = .5; this.ce = E.map(e => { const r = resample(Float64Array.from(e.p, v => v[0]), Float64Array.from(e.p, v => v[1]), STEP); return { a: e.a, b: e.b, w: e.w, o: clamp(e.w / 2 - 1.05, .92, 1.25), X: r.X, Z: r.Z, m: r.m, L: r.L }; }); this.cadj = new Map(); this.ce.forEach((e, i) => { for (const n of new Set([e.a, e.b])) this.cadj.set(n, [...(this.cadj.get(n) || []), i]); }); this.cedge = edge; this.chunks = new Map();
    this.cexit = []; for (const [n, v] of this.cadj) if (v.length === 1 && edge(n)) this.cexit.push([v[0], this.ce[v[0]].a === n ? 1 : -1]);
    this.ctot = this.ce.reduce((s, e) => s + e.L, 0); const g = this.cgrid = new Set(); for (const e of this.ce) for (let k = 0; k <= e.m; k += 2) g.add(Math.round(e.X[k] / 2) + ',' + Math.round(e.Z[k] / 2));
  }
  nearCart(x, z, r) { for (const e of this.ce) for (let k = 0; k <= e.m; k += 2) { const a = Math.max(0, k - 1), b = Math.min(e.m, k + 1), dx = e.X[b] - e.X[a], dz = e.Z[b] - e.Z[a], d = Math.hypot(dx, dz) || 1, u = x - e.X[k], v = z - e.Z[k]; if (Math.abs(u) < 5 && Math.abs(v) < 5 && Math.abs((u * dx + v * dz) / d) < 1.2 && Math.abs((u * dz - v * dx) / d) < e.o + r - .15) return true; } return false; }
  // 한 길의 가운데에서 다음 길의 가운데까지. dir 1이면 a→b
  chunk(i, di, j, dj) {
    const key = i * 4 + (di > 0 ? 2 : 0) + (dj > 0 ? 1 : 0) + ':' + j, c = this.chunks.get(key); if (c) return c; const A = this.ce[i], B = j < 0 ? null : this.ce[j], X = [], Z = [], hA = A.m >> 1, push = (e, d, k, o) => { const q = d > 0 ? k : e.m - k, a = clamp(q - 1, 0, e.m), b = clamp(q + 1, 0, e.m); let dx = (e.X[b] - e.X[a]) * d, dz = (e.Z[b] - e.Z[a]) * d; const l = Math.hypot(dx, dz) || 1; X.push(e.X[q] - dz / l * o); Z.push(e.Z[q] + dx / l * o); };
    const n0 = di > 0 ? hA : A.m - hA, turn = j === i && dj === -di, R = 2.5; for (let k = n0; k <= A.m; k++) push(A, di, k, turn ? A.o + (R - A.o) * clamp(1 - (A.m - k - 4) / 18, 0, 1) : A.o); let mid = X.length - 1;
    if (B) { if (turn) { const q = di > 0 ? A.m : 0, a = q ? q - 1 : 1, dx = A.X[q] - A.X[a], dz = A.Z[q] - A.Z[a], h = Math.atan2(dx, dz); for (let k = 1; k < 16; k++) { const w = Math.PI * k / 16; X.push(A.X[q] + Math.sin(h) * R * Math.sin(w) - Math.cos(h) * R * Math.cos(w)); Z.push(A.Z[q] + Math.cos(h) * R * Math.sin(w) + Math.sin(h) * R * Math.cos(w)); } }
      const hB = B.m >> 1, e = dj > 0 ? hB : B.m - hB; for (let k = 0; k <= e; k++) push(B, dj, k, turn ? B.o + (R - B.o) * clamp(1 - (k - 4) / 18, 0, 1) : B.o); }
    if (!turn && B) { const s = 14; for (let t = 0; t < 70; t++) for (const V of [X, Z]) { let pv = V[Math.max(0, mid - s)]; for (let k = Math.max(1, mid - s + 1); k < Math.min(V.length - 1, mid + s + 1); k++) { const c = V[k]; V[k] = (pv + 2 * c + V[k + 1]) / 4; pv = c; } } }
    const r = resample(Float64Array.from(X), Float64Array.from(Z), STEP_); r.X = r.X || X; this.chunks.set(key, r); return r;
  }
  nextCart(i, d) { // 길 i를 d 쪽으로 가다가 만나는 다음 길
    const n = d > 0 ? this.ce[i].b : this.ce[i].a, o = this.cadj.get(n).filter(k => k !== i || this.ce[i].a === this.ce[i].b); if (!o.length) return this.cedge(n) ? [-1, 1] : [i, -d]; const j = o[this.R() * o.length | 0]; return [j, this.ce[j].a === n ? 1 : -1];
  }
  initCarts(n) {
    if (!this.ce.length) n = 0; n = Math.min(n, this.ctot / 60 | 0); this.cn = n; const F = () => new Float32Array(n), c = this.cars = { n, x: F(), y: F(), z: F(), ry: F(), pitch: F(), v: F(), steer: F(), type: new Uint8Array(n), color: new Uint8Array(n), brake: new Uint8Array(n), blink: new Int8Array(n), fade: F() }; this.cq = []; this.hx_ = F(); this.hz_ = F();
    for (let i = 0; i < n; i++) { c.color[i] = this.R() * 16 | 0; for (let t = 0; t < 60; t++) { const q = this.newCart(this.pick(this.ce.map(e => e.L), this.ctot), this.R() < .5 ? 1 : -1, 0); q.s = CL + 1 + this.R() * Math.max(0, q.c[0].L - CL - 2); q.f = 1; const [x, z] = this.pos(q, CL / 2); let ok = t > 50 || !(Math.max(Math.abs(x), Math.abs(z)) > 980); for (let k = 0; k < i; k++) { const [u, v] = this.pos(this.cq[k], CL / 2); if (Math.hypot(u - x, v - z) < 24) ok = false; } if (ok || t === 59) { this.cq[i] = q; break; } } this.cartOut(i); }
  }
  newCart(e, d) { const q = { c: [], e, d, s: 0, v: 0, f: 0, v0: .84 + this.R() * .24, w: 0 }; this.more(q); this.more(q); return q; }
  more(q) { if (q.end) return; const [j, dj] = this.nextCart(q.e, q.d); q.c.push(this.chunk(q.e, q.d, j, dj)); if (j < 0) q.end = 1; else { q.e = j; q.d = dj; } }
  pos(q, back) { let s = q.s - back, k = 0; while (k < q.c.length - 1 && s > q.c[k].L) s -= q.c[k++].L; if (s < 0 && q.pv) { s += q.pv.L; const r = q.pv, f = clamp(s / r.L * r.m, 0, r.m - 1e-6), i = f | 0, t = f - i; return [r.X[i] + (r.X[i + 1] - r.X[i]) * t, r.Z[i] + (r.Z[i + 1] - r.Z[i]) * t]; } const r = q.c[k], f = s / r.L * r.m, i = clamp(Math.floor(f), 0, r.m - 1), t = f - i; return [r.X[i] + (r.X[i + 1] - r.X[i]) * t, r.Z[i] + (r.Z[i + 1] - r.Z[i]) * t]; }
  cartOut(i) {
    const q = this.cq[i], c = this.cars, [ax, az] = this.pos(q, 1), [bx, bz] = this.pos(q, 4), [fx, fz] = this.pos(q, 0), d = Math.hypot(ax - bx, az - bz) || 1, ux = (ax - bx) / d, uz = (az - bz) / d, ry = Math.atan2(ux, uz), ya = this.H(ax, az), yb = this.H(bx, bz); c.x[i] = (ax + bx) / 2 - ux * .1; c.z[i] = (az + bz) / 2 - uz * .1; c.ry[i] = ry; c.y[i] = (ya + yb) / 2; c.pitch[i] = Math.atan2(ya - yb, d); c.v[i] = q.v; c.steer[i] += (clamp(wrap(Math.atan2(fx - ax, fz - az) - ry), -.6, .6) - c.steer[i]) * .2; c.brake[i] = q.v < .05 ? 1 : 0;
    const m = Math.max(Math.abs(c.x[i]), Math.abs(c.z[i])); c.fade[i] = Math.min(q.f, clamp((996 - m) / 10, 0, 1)); this.hx_[i] = ux; this.hz_[i] = uz;
  }
  stepCarts(dt) {
    const c = this.cars, p = this.peds, n = this.cn; for (let i = 0; i < n; i++) {
      const q = this.cq[i]; let room = 99; const hx = this.hx_[i], hz = this.hz_[i];
      for (let k = 0; k < n; k++) { if (k === i || c.fade[k] < .02) continue; const dx = c.x[k] - c.x[i], dz = c.z[k] - c.z[i]; if (dx * dx + dz * dz > 260) continue; // 다른 달구지
        for (let a = 1; a <= 9; a++) { const [x, z] = this.pos(q, -a), u = x - c.x[k], w = z - c.z[k], l = u * this.hx_[k] + w * this.hz_[k], b = u * this.hz_[k] - w * this.hx_[k]; if (Math.abs(l) < CL / 2 + .5 && Math.abs(b) < CW + .12) { const same = hx * this.hx_[k] + hz * this.hz_[k] > .5 && dx * hx + dz * hz > 0; if (same || i > k || this.cq[k].v < .05 && this.cq[k].by !== i || a < 2) { room = Math.min(room, a - 1.2); if (a < 9) q.by = k; } break; } } }
      if (p) for (let k = 0; k < this.nP; k++) { if (!this.pon[k]) continue; const dx = p.x[k] - c.x[i], dz = p.z[k] - c.z[i]; if (dx * dx + dz * dz > 42) continue; const l = dx * hx + dz * hz, w = dx * hz - dz * hx; if (l > CL / 2 - .3 && l < CL / 2 + 3 && Math.abs(w) < CW / 2 + .3) room = Math.min(room, l - CL / 2 - .45); else if (Math.abs(l) < CL / 2 + .3 && Math.abs(w) < CW / 2 + .2) room = Math.min(room, .3); }
      const want = room > 90 ? q.v0 : clamp(room * .8, 0, q.v0); q.v += clamp(want - q.v, -2.2 * dt, .5 * dt); if (q.v < .02 && want < .02) q.v = 0; q.w = q.v < .05 ? q.w + dt : 0; q.f = Math.min(1, q.f + dt / 2); q.s += Math.min(q.v * dt, Math.max(0, room));
      while (q.s > q.c[0].L && q.c.length > 1) { q.s -= q.c[0].L; q.pv = q.c.shift(); this.more(q); }
      if (q.end && q.c.length === 1 && q.s > q.c[0].L - 1) { const e = this.cexit[this.R() * this.cexit.length | 0]; this.cq[i] = this.newCart(e[0], e[1]); const r = this.cq[i]; r.c.unshift(this.lead_(e[0], e[1])); r.s = CL + .2; r.v = r.v0; }
      this.cartOut(i);
    }
  }
  lead_(e, d) { // 지도 끝에서 그 길 가운데까지
    const key = 'L' + e + '_' + d, g = this.chunks.get(key); if (g) return g; const E = this.ce[e], n = d > 0 ? E.m >> 1 : E.m - (E.m >> 1), X = [], Z = []; for (let k = 0; k <= n; k++) { const q = d > 0 ? k : E.m - k, a = clamp(q - 1, 0, E.m), b = clamp(q + 1, 0, E.m), dx = (E.X[b] - E.X[a]) * d, dz = (E.Z[b] - E.Z[a]) * d, l = Math.hypot(dx, dz) || 1; X.push(E.X[q] - dz / l * E.o); Z.push(E.Z[q] + dx / l * E.o); } const r = resample(Float64Array.from(X), Float64Array.from(Z), STEP_); this.chunks.set(key, r); return r;
  }
  cartPush(x, z, hx, hz, room) { // 달구지에서 옆으로 비켜 서게 미는 정도(오른쪽 +)
    let o = 0; this._cs = 1; const c = this.cars; for (let k = 0; k < this.cn; k++) { const dx = x - c.x[k], dz = z - c.z[k], r = dx * dx + dz * dz; if (r > 90 || c.fade[k] < .02) continue; const ux = this.hx_[k], uz = this.hz_[k], l = dx * ux + dz * uz, w = dx * -uz + dz * ux; // w + 는 달구지 오른쪽
      if (l < -CL / 2 - .7 || l > CL / 2 + 5.5 || Math.abs(w) > CW / 2 + .75) continue; const side = room < 2.35 ? -1 : w > -.35 ? 1 : -1, gx = -uz * side, gz = ux * side, k_ = (CW / 2 + .75 - (side > 0 ? w : -w)) * 2.2 + .25; o += (gx * -hz + gz * hx) * k_; const ah = -(dx * hx + dz * hz); if (Math.abs(w) < CW / 2 + .4 && ah > 0 && l > 0) this._cs = Math.min(this._cs, clamp((l - CL / 2 - .3) / 2.2, .12, 1)); }
    return o;
  }
  offCart(i, dt) { // 달구지 옆면에 바짝 붙으면 밖으로 한 걸음
    const p = this.peds, c = this.cars; for (let k = 0; k < this.cn; k++) { const dx = p.x[i] - c.x[k], dz = p.z[i] - c.z[k]; if (dx * dx + dz * dz > 12 || c.fade[k] < .02) continue; const ux = this.hx_[k], uz = this.hz_[k], l = dx * ux + dz * uz, w = dx * -uz + dz * ux, m = CW / 2 + .42; if (Math.abs(l) > CL / 2 + .35 || Math.abs(w) > m) continue; const s = w < 0 ? -1 : 1, d = Math.min(m - Math.abs(w), (Math.abs(w) < CW / 2 + .2 ? 1.4 : 1) * dt); p.x[i] -= uz * s * d; p.z[i] += ux * s * d; }
  }
  talkers(n, st) { // 길가에 서서 이야기하는 사람들
    const S = [], E = this.E, w = E.map(e => e.h[e.m >> 1] > 1.2 ? e.w * e.L : 0), T = w.reduce((a, b) => a + b, 0); for (let t = 0; t < 900 && S.length < n && T > 0; t++) {
      const e = E[this.pick(w, T)]; if (e.m < 6) continue; const k = 2 + this.R() * (e.m - 4) | 0, sd = this.R() < .5 ? 1 : -1, o = e.h[k] - .25, x = e.x[k] + e.nx[k] * o * sd, z = e.z[k] + e.nz[k] * o * sd; if (this.nearCart(x, z, 1.75) || [...S, ...st].some(q => Math.hypot(q[0] - x, q[1] - z) < 5)) continue;
      const g = this.R() < .6 ? 2 : 3, a0 = this.R() * TAU, r = .3 + .13 * g; const G_ = []; for (let i = 0; i < g; i++) { const a = a0 + TAU * i / g; G_.push([x + Math.sin(a) * r, z + Math.cos(a) * r, wrap(a + Math.PI + (this.R() - .5) * .4), 1]); } if (G_.every(q => !this.nearCart(q[0], q[1], 1.55))) S.push(...G_);
    } return S;
  }
  dress() { // 옷차림과 걸음 빠르기
    const p = this.peds, R = this.R; for (let i = 0; i < p.n; i++) { const r = R(), a = p.act[i]; p.kind[i] = a === 4 ? (R() < .6 ? 6 : 5) : a === 7 ? (r < .55 ? 1 : r < .85 ? 0 : 3) : r < .42 ? 0 : r < .68 ? 1 : r < .79 ? 2 : r < .87 ? 3 : r < .92 ? 4 : r < .975 ? 5 : 6; this.pv[i] = [1.22, 1.12, 1.1, .78, 1, .95, 1.2][p.kind[i]] * (.88 + R() * .24); }
  }
  cuts() { const m = this.nP >> 1; return [h => { this.t += h; this.stepCarts(h); }, h => this.stepPeds(h, 0, m), h => this.stepPeds(h, m, this.nP)]; }
  out() { for (let i = 0; i < this.cn; i++) this.cartOut(i); for (let i = 0; i < this.nP; i++) this.peds.fade[i] = this.pon[i] ? this.pfd[i] : 0; }
}
