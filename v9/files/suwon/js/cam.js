// 카메라: 휴대폰 손가락 · 트랙패드 · 마우스 · 자판 조작, 부드러운 비행, 따라가기, 성곽 한 바퀴
import { THREE, H } from './core.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm5 = p => p * p * p * (p * (p * 6 - 15) + 10), wrap = a => ((a + 180) % 360 + 360) % 360 - 180, R = Math.PI / 180, E1 = 1000;
const wrapSum = h => h[h.length - 1] - h[0] + ((h[0] - h[h.length - 1] + 180) % 360 + 360) % 360 - 180;
const HH = (x, z) => H(clamp(x, -E1, E1), clamp(z, -E1, E1)), out = v => Math.abs(v) <= E1 ? v : Math.sign(v) * (E1 + 90 * (1 - Math.exp((E1 - Math.abs(v)) / 90))); // 모형 끝을 넘으면 갈수록 뻑뻑하게
const lim = (v, d, a, b, dt, k = 15) => { const q = 1 - Math.exp(-dt * k); return d > 0 ? Math.min(d, (b - v) * q) : d < 0 ? Math.max(d, (a - v) * q) : v > b ? (b - v) * q : v < a ? (a - v) * q : 0; }; // 끝에 가까워지면 서서히 멈춤
// 손이 준 값 r을 튀지 않게 따라가고, 손을 떼면 그 빠르기 그대로 미끄러지다 멈추는 값 하나
class Glide {
  constructor() { this.f = this.r = this.v = this.s = 0; this.w = 60; this.k = 3.4; this.free = true; }
  go(dt) { const f = this.f; if (this.free) { const e = Math.exp(-dt * this.k); this.f += this.v * (1 - e) / this.k; this.v *= e; this.r = this.f; } else { const w = this.w, x = f - this.r, t = (this.v + w * x) * dt, e = Math.exp(-w * dt); this.f = this.r + (x + t) * e; this.v = (this.v - w * t) * e; } this.s += ((this.f - f) / dt - this.s) * (1 - Math.exp(-dt * 30)); return this.f - f; } // s: 고르게 한 빠르기(입력이 한 장 늦거나 빠져도 놓는 순간 빠르기가 흔들리지 않게)
  add(d, w) { if (this.free) { this.free = false; this.r = this.f; } this.w = w; this.r += d; }
  at(v) { this.r += v - this.f; this.f = v; }
  let(k, top) { if (!this.free) this.v = this.s; this.free = true; this.r = this.f; this.k = k; this.v = clamp(this.v, -top, top); }
  stop() { this.v = this.s = 0; this.r = this.f; this.free = true; }
}
const LO = 7, HI = 89, NEAR = 34, TAP = 280, SLOP = 5;
export class Cam {
  constructor(el) {
    this.el = el; this.cam = new THREE.PerspectiveCamera(26, 1, 2, 14000);
    this.goal = { x: 0, z: 0, y: 0, az: 28, el: 36, d: 4300 }; this.now = { ...this.goal };
    this.target = new THREE.Vector3(); this.fly = null; this.follow = null; this.path = null; this.lift = 0; this.up = 0; this.top = this.base = this.leaf = null; this.shift = 1; this.off = 0; this.head = 0; this.turn = 0; this.onUser = () => {}; this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.A = new Glide(); this.E = new Glide(); this.Z = new Glide(); this.X = new Glide(); this.Y = new Glide(); // 도는 각 · 기울기 · 거리(로그) · 화면에서 잡은 점
    this.an = null; this.W = { x: 0, z: 0, k: 3.4 }; this.vel = { x: 0, z: 0, y: 0, az: 0, el: 0, l: 0 }; this.mode = 'free'; this.key = {}; this.kv = [0, 0, 0, 0, 0];
    this.pt = new Map(); this.g = null; this.space = false; this.used = false; this.soft = 9; this.sv = {}; this.uw = 5; this.mx = this.max(); this.dev = matchMedia('(pointer:coarse)').matches ? 'touch' : ''; this.onDev = () => {}; this.bind();
  }
  max() { const a = innerWidth / innerHeight; return 5600 * Math.max(1, 1.5 / a) ** .95 * (innerHeight < 500 ? 1.16 : 1); } // 가로로 든 휴대폰은 막대에 가리지 않게 조금 더 멀리
  home() { return { x: 0, z: 20, y: 0, az: 26, el: 37, d: this.max() * .92 }; }
  user(kind) { if (this.path) this.goal = { ...this.now }; if (this.fly) this.goal = { ...this.now }; this.fly = null; this.path = null; this.onUser(kind); }
  // ── 화면의 점이 가리키는 곳
  ray(cx, cy) { return new THREE.Vector3(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, .5).unproject(this.cam).sub(this.cam.position).normalize(); }
  pick(cx, cy) { // 땅이나 지붕
    const d = this.ray(cx, cy), o = this.cam.position; if (d.y > -.01) return null;
    const at = t => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, t }), inn = p => Math.abs(p.x) <= E1 && Math.abs(p.z) <= E1, h = p => inn(p) ? H(p.x, p.z) : -46;
    let t = Math.max(0, (o.y - 130) / -d.y), hit = null; for (let i = 0; i < 400; i++) { const p = at(t), g = p.y - h(p); if (g < .05) { hit = p; break; } t += Math.max(.04, g * .6); }
    if (!hit) return null;
    if (this.base && hit.t < 2500) { const a = Math.max(0, (o.y - 210) / -d.y), st = Math.max(1.2, (hit.t - a) / 500); for (let s = a; s < hit.t; s += st) { const p = at(s); if (inn(p) && this.base(p.x, p.z) > p.y) { hit = p; hit.roof = true; break; } } }
    hit.on = hit.roof || h(hit) > -40; return hit;
  }
  ground(cx, cy) { const p = this.pick(cx, cy); return p && { x: clamp(p.x, -E1, E1), z: clamp(p.z, -E1, E1), on: p.on }; }
  plane(cx, cy, y) { const d = this.ray(cx, cy), o = this.cam.position; if (d.y > -.004 || o.y <= y) return null; const t = (y - o.y) / d.y; return { x: o.x + d.x * t, y, z: o.z + d.z * t, t }; }
  low(cx, cy, y, m) { const ok = v => { const p = this.plane(cx, v, y); return p && p.t <= m; }; if (ok(cy)) return cy; let a = cy, b = innerHeight; for (let i = 0; i < 14; i++) { const c = (a + b) / 2; if (ok(c)) b = c; else a = c; } return b; } // 하늘이나 아주 먼 곳을 잡으면 그 아래 땅을 잡은 것으로
  hold(x, y, need) { let G = this.pick(x, y); if (need && !(G && G.on)) return null; const m = this.now.d * (need ? 8 : 4.5); if (!G || G.t > m) { if (need) return null; const h = this.target.y; y = this.low(x, y, h, m); G = this.plane(x, y, h); } return G && { G, x, y }; }
  ease(k, r, w, dt) { const o = this.sv, v = o[k] || 0, x = this[k] - r, t = (v + w * x) * dt, e = Math.exp(-w * dt); this[k] = r + (x + t) * e; o[k] = w < .02 ? 0 : (v - w * t) * e; } // 빠르기까지 이어지는 맞춤
  edge(v, d, B, dt) { return lim(v, d, -B, B, dt, Math.abs(v) > B ? this.soft : 15); } // 모형 끝을 넘은 채 놓으면 서서히 돌아옴
  far() { return this.now.d > this.max() * .6; }
  // ── 손
  rest() { for (const c of [this.A, this.E, this.Z, this.X, this.Y]) c.stop(); this.W.x = this.W.z = 0; this.kv.fill(0); this.an = null; }
  drag(x, y) { this.an = this.hold(x, y); this.X.stop(); this.Y.stop(); this.W.x = this.W.z = 0; if (this.an) this.an.grab = true; }
  // 손을 떼는 순간: 화면에서 움직이던 빠르기를 땅 위 빠르기로 바꿔 이어감
  release(k = 3.4, ka = 5) {
    const q = this.still ? 30 : k, a = this.an; this.soft = 0; this.A.let(Math.max(q, ka), 260); this.E.let(Math.max(q, 6), 140); this.Z.let(q * 2, 5);
    if (a && a.grab) { a.grab = false; const vx = this.X.s, vy = this.Y.s, s = Math.hypot(vx, vy); if (s > 8 && !this.follow) { const e = 2 / s, p = this.plane(a.x, a.y, a.G.y), r = this.plane(a.x - vx * e, a.y - vy * e, a.G.y); if (p && r) { let x = (r.x - p.x) / e, z = (r.z - p.z) / e; const c = Math.min(1, this.now.d * 3 / Math.hypot(x, z)); this.W = { x: x * c, z: z * c, k: q }; } } }
    this.X.stop(); this.Y.stop();
  }
  device(k) { if (this.dev !== k) { this.dev = k; this.onDev(k); } }
  bind() {
    const e = this.el, names = document.getElementById('names'), D = document, mine = t => t === e || !!t.closest?.('#names'); e.style.touchAction = 'none'; if (names) names.style.touchAction = 'none';
    D.addEventListener('contextmenu', v => { if (mine(v.target)) v.preventDefault(); });
    D.addEventListener('pointerdown', v => {
      if (!mine(v.target)) return; this.dragged = false; const touch = v.pointerType !== 'mouse'; if (touch) this.device('touch'); else if (this.dev === 'touch') this.device('');
      const p = { id: v.pointerId, x: v.clientX, y: v.clientY, x0: v.clientX, y0: v.clientY, t: v.timeStamp, touch, name: v.target !== e }; this.pt.set(v.pointerId, p); if (!p.name) this.grab(p);
      if (this.fly) { this.fly = null; this.goal = { ...this.now }; } this.brake();
      if (this.pt.size === 1) { const last = this.tap; this.multi = null; this.g = { m: '', pan: v.button === 1 || v.button === 2 || v.shiftKey || v.metaKey || v.ctrlKey || this.space, two: !!(touch && !p.name && last && v.timeStamp - last.t < 320 && Math.hypot(last.x - p.x, last.y - p.y) < 40) }; this.tap = null; if (this.space) this.used = true; }
      else if (this.pt.size === 2) this.pair(v.timeStamp);
    });
    D.addEventListener('pointermove', v => { const p = this.pt.get(v.pointerId); if (!p) return; if (!p.touch && !v.buttons) { this.end(v, true); return; } const dx = v.clientX - p.x, dy = v.clientY - p.y; if (!dx && !dy) return; p.x = v.clientX; p.y = v.clientY; if (this.pt.size === 1) this.one(p, dx, dy); else this.two(); });
    for (const k of ['pointerup', 'pointercancel']) D.addEventListener(k, v => this.end(v, k !== 'pointerup'));
    e.addEventListener('lostpointercapture', v => { if (this.pt.has(v.pointerId)) this.end(v, true); });
    addEventListener('blur', () => { if (this.pt.size) { this.pt.clear(); this.g = null; this.release(); } this.key = {}; this.space = false; }); addEventListener('resize', () => { this.an = null; const m = this.max(), k = m / this.mx, far = o => { if (o && o.d > this.mx * .6) o.d *= k; }; if (k !== 1) { far(this.goal); far(this.fly?.b); this.mx = m; } }); // 휴대폰을 돌려도 전체가 화면에 맞게
    D.addEventListener('click', v => { if (this.dragged && mine(v.target)) { v.stopPropagation(); v.preventDefault(); this.dragged = false; } }, true); // 이름표에서 끌기 시작했으면 누른 것으로 치지 않음
    e.addEventListener('dblclick', v => { if (this.dev !== 'touch' && !this.dragged) this.goTo(v.clientX, v.clientY); });
    D.addEventListener('wheel', v => { if (mine(v.target)) { v.preventDefault(); this.wheel(v); } else if (v.ctrlKey) v.preventDefault(); }, { passive: false });
    // 사파리 트랙패드: 벌리기 · 비틀기
    let q = null; D.addEventListener('gesturestart', v => { v.preventDefault(); if (this.pt.size || !mine(v.target)) { q = null; return; } this.device('pad'); q = { s: v.scale || 1, r: v.rotation || 0, on: false }; this.brake(); this.an = this.follow ? null : this.hold(v.clientX, v.clientY, true); }, { passive: false });
    D.addEventListener('gesturechange', v => { v.preventDefault(); if (!q || this.pt.size) return; this.user('zoom'); const s = Math.max(.01, v.scale); this.Z.add(Math.log(q.s / s), 40); q.s = s; if (!q.on && Math.abs(v.rotation - q.r) > 7) { q.on = true; q.r = v.rotation; } if (q.on) { this.A.add(v.rotation - q.r, 40); q.r = v.rotation; } }, { passive: false });
    D.addEventListener('gestureend', v => { v.preventDefault(); if (q) { q = null; this.release(6); } }, { passive: false });
  }
  grab(p) { try { this.el.setPointerCapture(p.id); } catch (_) { } }
  brake() { const f = (c, k) => { if (c.free) c.k = Math.max(c.k, k); else c.let(k, 1e3); }; for (const c of [this.A, this.E, this.Z]) f(c, 22); this.X.stop(); this.Y.stop(); this.W.k = 22; if (this.an) this.an.grab = false; }
  turnBy(dx, dy, w) { const k = this.dev === 'touch' ? clamp(170 / innerWidth, .2, .42) : .22; this.A.add(-dx * k, w); this.E.add(dy * k * .75, w); }
  // 한 손가락 또는 마우스
  one(p, dx, dy) {
    const g = this.g; if (!g) return; const far = Math.hypot(p.x - p.x0, p.y - p.y0);
    if (!g.m) {
      if (far < (g.wait ? 9 : p.touch ? SLOP : 2)) return; this.dragged = true; if (p.name) this.grab(p);
      g.m = g.two ? 'dz' : g.pan ? 'pan' : !p.touch ? 'turn' : this.follow || this.far() ? 'turn' : 'pan';
      if (g.m === 'pan') { if (g.wait) { this.drag(p.x, p.y); dx = dy = 0; } else { this.drag(p.x0, p.y0); dx = p.x - p.x0; dy = p.y - p.y0; } } else if (g.m === 'dz') { this.an = this.follow ? null : this.hold(p.x0, p.y0, true); } else { this.an = null; this.W.x = this.W.z = 0; }
      if (g.m !== 'pan') g.wait = false;
    }
    if (g.m === 'pan') { this.user('pan'); this.follow = null; this.X.add(dx, 70); this.Y.add(dy, 70); if (g.wait) g.wait = false; }
    else if (g.m === 'dz') { this.user('zoom'); this.Z.add(-dy * 6.4 / innerHeight, 34); }
    else { this.user('turn'); this.turnBy(dx, dy, 46); }
  }
  // 두 손가락: 벌리기 · 비틀기 · 함께 밀기 가운데 뚜렷한 것부터
  span() { const [a, b] = [...this.pt.values()]; return { a, b, gap: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), ang: Math.atan2(b.y - a.y, b.x - a.x) / R, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  pair(t) { const s = this.span(); for (const p of [s.a, s.b]) { p.x1 = p.x; p.y1 = p.y; if (p.name) this.grab(p); } this.multi = { t, ok: !this.g?.m, x: s.x, y: s.y }; this.g = { m: '', gap: s.gap, ang: s.ang, x: s.x, y: s.y, zoom: false, rot: false, tr: 0 }; if (this.an?.grab) this.release(14); this.dragged = true; }
  two() {
    const g = this.g, s = this.span(), { a, b } = s; if (!g || g.gap === undefined) return;
    if (!g.m) {
      const ay = a.y - a.y1, by = b.y - b.y1, t = ay * by > 0 ? Math.min(Math.abs(ay), Math.abs(by)) : 0, side = Math.max(Math.abs(a.x - a.x1), Math.abs(b.x - b.x1)), dg = Math.abs(s.gap - g.gap), tw = Math.abs(wrap(s.ang - g.ang)), arc = tw * R * s.gap / 2, mx = s.x - g.x, my = s.y - g.y, level = Math.abs(a.y1 - b.y1) < Math.abs(a.x1 - b.x1) * 1.7;
      if (level && t > 8 && side < t * .9 && dg < t * .9 && arc < t * .8) g.m = 'tilt';
      else if (dg > 10 || (tw > 6 && arc > 7) || Math.hypot(mx, my) > (level && Math.abs(my) > Math.abs(mx) ? 24 : 11)) { g.m = 'map'; g.zoom = dg > 10; g.rot = !g.zoom && tw > 6; if (!this.follow) { this.drag(g.x, g.y); this.X.add(s.x - g.x, 70); this.Y.add(s.y - g.y, 70); } g.gap = s.gap; g.ang = s.ang; }
      else return;
      this.multi = null; g.x = s.x; g.y = s.y; return;
    }
    const dx = s.x - g.x, dy = s.y - g.y; g.x = s.x; g.y = s.y;
    if (g.m === 'tilt') { this.user('turn'); this.E.add(dy * .2, 46); return; }
    this.user(this.follow ? 'zoom' : 'pan'); if (!this.follow) { this.X.add(dx, 70); this.Y.add(dy, 70); }
    if (!g.zoom && Math.abs(s.gap - g.gap) > 9) { g.zoom = true; g.gap = s.gap; }
    if (g.zoom) { const l = Math.log(g.gap / s.gap); g.tr += Math.abs(l); this.Z.add(l, 70); g.gap = s.gap; }
    if (!g.rot) { const tw = Math.abs(wrap(s.ang - g.ang)); if (tw > (g.zoom ? 12 : 6) && tw * R > g.tr * .4) { g.rot = true; g.ang = s.ang; } }
    if (g.rot) { this.A.add(wrap(s.ang - g.ang), 70); g.ang = s.ang; }
  }
  end(v, cut) {
    const p = this.pt.get(v.pointerId); if (!p) return; const n = this.pt.size, g = this.g; this.pt.delete(v.pointerId);
    if (n > 2) { if (this.pt.size === 2) this.pair(0); return; }
    if (n === 2) { // 하나를 먼저 떼도 튀지 않게: 남은 손가락은 다시 움직일 때부터 셈
      this.release(3.4, 7); const [q] = this.pt.values(); q.x0 = q.x; q.y0 = q.y; this.g = { m: '', wait: true, pan: false, two: false }; if (this.multi && (cut || Math.hypot(p.x - p.x1, p.y - p.y1) > 12)) this.multi = null; return;
    }
    const quick = !cut && v.timeStamp - p.t < TAP, m = this.multi; this.g = null; this.multi = null;
    if (m && m.ok && !cut && v.timeStamp - m.t < TAP + 40 && !g?.m) { this.zoomTo(2.3, m.x, m.y, 9); return; } // 두 손가락 탭
    if (g?.m) { this.release(); return; }
    if (g?.wait || p.name || !p.touch || !quick) return;
    if (g?.two) { this.now.d > 1500 && !this.follow ? this.goTo(p.x, p.y) : this.zoomTo(.42, p.x, p.y, 9); } else this.tap = { t: v.timeStamp, x: p.x, y: p.y };
  }
  goTo(x, y) { const g = this.pick(x, y); if (g && g.on) { this.user('pan'); this.follow = null; this.to({ x: clamp(g.x, -E1, E1), z: clamp(g.z, -E1, E1), y: 0, d: clamp(this.now.d * .4, 90, 700), el: clamp(this.now.el, 18, 42) }); } }
  // ── 휠과 트랙패드
  wheel(v) {
    const mo = v.deltaMode, t = v.timeStamp, a = v.deltaX, b = v.deltaY, w = v.wheelDeltaY, near = w && Math.abs(1 + w / 3 / b), q = t - (this.wt || -1e9) < 260 ? this.wk : ''; this.wt = t; let k = q;
    if (!k) { if (mo) k = 'mouse'; else if (v.ctrlKey) k = Math.abs(w) >= 120 && w % 120 === 0 && w !== -3 * b ? 'mouse' : 'pad'; else if (a && b) k = 'pad'; else if (b && w === -3 * b) k = 'pad'; else if (near > 0 && near < 5e-4) k = 'mouse'; /* 맥 휠은 4.0002와 12처럼 아주 조금 어긋남 */ else if (w && w % 120 === 0) k = 'mouse'; else if (b && b % 1) k = 'pad'; else k = this.wk || (Math.abs(b) >= 100 ? 'mouse' : 'pad'); }
    this.wk = k; this.device(k); if (this.an?.grab) return; const c = mo === 1 ? 30 : mo === 2 ? 400 : 1, big = v.ctrlKey || v.metaKey, x = a * c, y = b * c;
    if ((v.shiftKey || v.altKey) && !big) { this.user('turn'); if (!this.X.free) { this.X.stop(); this.Y.stop(); } this.an = null; if (k === 'mouse') this.A.add(clamp(x || y, -120, 120) * .16, 16); else this.turnBy(-x, -y, 36); return; }
    if (k === 'pad' && !big) { this.user('pan'); this.follow = null; if (!this.an?.slide || Math.hypot(this.an.cx - v.clientX, this.an.cy - v.clientY) > 3 || !q) { const s = this.hold(v.clientX, v.clientY); if (s) this.an = { ...s, slide: true, cx: v.clientX, cy: v.clientY }; } this.W.x = this.W.z = 0; this.X.add(-x, 44); this.Y.add(-y, 44); return; }
    const f = v.ctrlKey && k === 'pad' ? clamp(y, -60, 60) * .0115 : Math.sign(y) * clamp(Math.abs(y) * .0022, k === 'mouse' ? .11 : 0, .24); this.zoomBy(f, v.clientX, v.clientY, k === 'mouse' ? 15 : 40);
  }
  zoomBy(l, x, y, w) { this.user('zoom'); const c = this.zc; this.zc = { x, y }; if (!this.follow && !(c && (!this.an || this.an.zoom) && Math.hypot(c.x - x, c.y - y) < 3 && Math.abs(this.Z.v) + Math.abs(this.Z.r - this.Z.f) > 1e-4)) { this.X.stop(); this.Y.stop(); this.W.x = this.W.z = 0; const s = this.hold(x, y, true); this.an = s && { ...s, zoom: true }; } this.Z.add(l, w); }
  zoomTo(f, x, y, w) { this.zoomBy(Math.log(f), x, y, this.still ? 60 : w); }
  zoom(f, x, y) { this.zoomTo(f, x, y, 13); }
  pan(dx, dy) { this.follow = null; const x = innerWidth / 2, y = innerHeight / 2, s = this.hold(x, y); if (s) this.an = { ...s, slide: true, cx: x, cy: y }; this.X.add(dx, 12); this.Y.add(dy, 12); }
  // 자판을 누르고 있는 동안: x · y 옮기기, a · e 돌리기, z 거리
  press(k, v) { if (v) this.key[k] = v; else delete this.key[k]; }
  keys(dt) { const K = this.key, T = [0, 0, 0, 0, 0]; for (const k in K) K[k].forEach((v, i) => { T[i] += v; }); const q = 1 - Math.exp(-dt * 10); let on = false; for (let i = 0; i < 5; i++) { this.kv[i] += (T[i] - this.kv[i]) * q; if (Math.abs(this.kv[i]) < .004 && !T[i]) this.kv[i] = 0; else on = true; } return on; }
  // ── 부드러운 비행: 멀리 갈수록 살짝 떠올랐다가 내려앉음. 움직이던 중이면 그 빠르기에서 이어서 떠남
  to(g, T) {
    const a = { ...this.now }, b = { ...this.goal, y: 0, ...g }; b.az = a.az + wrap(b.az - a.az);
    const L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.abs(Math.log(b.d / a.d)); this.path = null; this.rest();
    if (this.still) { this.goal = b; this.now = { ...b }; this.fly = null; return; }
    this.fly = { a, b, v: { ...this.vel }, t: 0, T: T || clamp(1.1 + L / 900 + k * .5, 1.3, 3.4), up: clamp(L / Math.max(a.d, b.d, 200) - .5, 0, 2.2) };
  }
  from(o, dt) { const v = o.v, a = o.a, e = Math.exp(-dt * 4), s = (1 - e) / 4; if (!v) return; for (const k of ['x', 'z', 'y', 'az', 'el']) { a[k] += v[k] * s; v[k] *= e; } a.d *= Math.exp(v.l * s); v.l *= e; a.el = clamp(a.el, LO, HI); a.d = clamp(a.d, 20, this.max() * 1.3); }
  // 움직이는 것을 따라감: 처음 2초는 날아가 붙고, 그 뒤로는 가는 방향 뒤에서
  see(x, y, z, az, d) { const a = az * Math.PI / 180, S = Math.sin(a), C = Math.cos(a); let m = 0; if (!this.base) return 0; for (let r = 7; r < d; r += 3.5) { const X = x + S * r, Z = z + C * r; if (Math.abs(X) > 996 || Math.abs(Z) > 996) break; const t = (Math.max(this.base(X, Z), this.leaf ? this.leaf(X, Z) : -99, H(X, Z)) + 1.2 - y) / r; if (t > m) m = t; } return Math.atan(m) * 180 / Math.PI; }
  chase(o, k) { this.rest(); this.path = null; this.open = 0; this.fly = null; this.follow = o; this.fid = undefined; this.fx = o.pos.x; this.fz = o.pos.z; this.off = k.turn; this.head = o.ry * 180 / Math.PI; this.turn = k.turn; this.ch = { a: { ...this.now }, v: { ...this.vel }, t: 0, T: this.still ? .01 : 2.2 }; this.goal.d = k.d; this.goal.el = k.el; if (!k.turn) this.goal.az = this.now.az; }
  // 성벽을 따라 한 바퀴: 자리와 방향을 미리 부드럽게 만들어 두고 일정한 빠르기로 지나감
  along(P, v) {
    const st = 4, Q = [], n0 = P.length; let L = 0; const D = P.map((p, i) => { const q = P[(i + 1) % n0], l = Math.hypot(q[0] - p[0], q[2] - p[2]); L += l; return l; }), n = Math.round(L / st); let i = 0, acc = 0;
    for (let k = 0; k < n; k++) { const s = k * L / n; while (acc + D[i] < s && i < n0 - 1) acc += D[i++]; const f = D[i] ? (s - acc) / D[i] : 0, p = P[i], q = P[(i + 1) % n0]; Q.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]); }
    const blur = (A, r) => { const w = []; let t = 0; for (let j = -r * 3; j <= r * 3; j++) { const g = Math.exp(-j * j / (2 * r * r)); w.push(g); t += g; } return A.map((_, a) => { let s = 0; for (let j = -r * 3; j <= r * 3; j++) s += A[((a + j) % n + n) % n] * w[j + r * 3]; return s / t; }); };
    const X = blur(Q.map(q => q[0]), 7), Z = blur(Q.map(q => q[2]), 7), Y = blur(Q.map(q => q[1]), 9), hd = []; let last = 0; for (let k = 0; k < n; k++) { const a = Math.atan2(X[(k + 6) % n] - X[(k - 6 + n) % n], Z[(k + 6) % n] - Z[(k - 6 + n) % n]) * 180 / Math.PI; last = k ? last + wrap(a - last) : a; hd.push(last); }
    const tot = Math.round(wrapSum(hd) / 360) * 360, tr = hd.map((h, k) => h - tot * k / n), Hs = blur(tr, 13).map((h, k) => h + tot * k / n);
    let s0 = 0, best = 1e9; for (let k = 0; k < n; k++) { const d = Math.hypot(X[k] - this.now.x, Z[k] - this.now.z); if (d < best) { best = d; s0 = k; } }
    this.follow = null; this.fly = null; this.path = { X, Y, Z, H: Hs, n, tot, st: L / n, s: this.now.d > 1500 ? 0 : s0, v, t: 0, T: 3.2, a: { ...this.now } };
  }
  update(dt) {
    const n = this.now, g = this.goal, p0 = { ...n }, mode = this.path ? 'path' : this.follow ? 'follow' : this.fly ? 'fly' : 'free', cut = mode === 'free' && this.mode !== 'free'; this.mode = mode; dt = Math.max(1e-4, dt); if (mode !== 'free') { this.an = null; this.W.x = this.W.z = 0; }
    if (cut && !this.still) { const v = this.vel; Object.assign(g, n); this.W = { x: this.an?.grab ? 0 : v.x, z: this.an?.grab ? 0 : v.z, k: this.pt.size ? 14 : 5 }; for (const [c, s] of [[this.A, v.az], [this.E, v.el], [this.Z, v.l]]) { c.v += s; if (c.free) c.k = this.pt.size ? 14 : 5; } } // 저절로 움직이던 것이 멈출 때도 서서히
    const kb = this.keys(dt), K = this.kv, da = this.A.go(dt) + K[2] * dt, de = this.E.go(dt) + K[3] * dt, dz = this.Z.go(dt) + K[4] * dt, px = this.X.go(dt) + K[0] * dt, py = this.Y.go(dt) + K[1] * dt;
    this.soft += (9 - this.soft) * (1 - Math.exp(-dt * 6)); let free = false, B = E1;
    if (this.path) {
      const q = this.path; if (!q.v0) { q.v0 = 1; q.gl = { a: q.a, v: { ...this.vel } }; } this.from(q.gl, dt); q.t += dt; const e = sm5(Math.min(1, q.t / q.T)); q.s += q.v * dt * e / q.st; const u = q.s, k = Math.floor(u), f = u - k, at = A => A[k % q.n] * (1 - f) + A[(k + 1) % q.n] * f, hh = Math.floor(k / q.n) * q.tot + q.H[k % q.n], h2 = Math.floor((k + 1) / q.n) * q.tot + q.H[(k + 1) % q.n];
      const x = at(q.X), z = at(q.Z), b = { x, z, y: at(q.Y) - HH(x, z), az: hh + (h2 - hh) * f + 180 - 24, el: 21, d: 128 }, a = q.a; if (q.t - dt <= 0) a.az = b.az + wrap(a.az - b.az);
      for (const m of ['x', 'z', 'y', 'az', 'el']) n[m] = a[m] + (b[m] - a[m]) * e; n.d = a.d * (b.d / a.d) ** e; Object.assign(g, n);
    } else if (this.follow) {
      this.off += da; if (!this.turn) g.az += da; g.el += lim(g.el, de, LO, HI, dt); g.d *= Math.exp(lim(Math.log(g.d), dz, Math.log(NEAR * .7), Math.log(this.max()), dt));
      const o = this.follow, p = o.pos, L = Math.hypot(p.x - this.fx, p.z - this.fz); if (o.id !== this.fid || L > 8) { if (this.fid !== undefined) { this.ch = { a: { ...n }, v: { ...this.vel }, t: 0, T: this.still ? .01 : clamp(1.8 + L / 600, 2.2, 4) }; this.head = o.ry / R; } } this.fid = o.id; this.fx = p.x; this.fz = p.z; // 모형 밖으로 나가 다른 대상으로 바뀐 때
      const c = this.ch; this.from(c, dt); c.t += dt; const e = sm5(Math.min(1, c.t / c.T)), a = c.a, r = 1 - Math.exp(-dt * 14), hot = this.pt.size || !this.A.free || Math.abs(this.A.v) > .5;
      this.head += wrap(o.ry * 180 / Math.PI - this.head) * (1 - Math.exp(-dt * 1.3)); const az = this.turn ? this.head + 180 + this.off : g.az, y = p.y - HH(p.x, p.z);
      if (this.turn) { const q = this.head * Math.PI / 180, need = Math.max(this.see(p.x, p.y + 1.5, p.z, az, g.d), this.see(p.x + Math.sin(q) * 14, p.y + 1.5, p.z + Math.cos(q) * 14, az, g.d) * .96), w = clamp(need + 3 - g.el, 0, 66 - g.el); this.open += (w - this.open) * (1 - Math.exp(-dt * (w > this.open ? 1.9 : .7))); } else this.open = 0; const gl = g.el + this.open;
      if (e < 1) { n.x = a.x + (p.x - a.x) * e; n.z = a.z + (p.z - a.z) * e; n.y = a.y + (y - a.y) * e; n.az = a.az + wrap(az - a.az) * e; n.el = a.el + (gl - a.el) * e; n.d = a.d * (g.d / a.d) ** e * (1 + .35 * Math.sin(Math.PI * e) * clamp(Math.hypot(p.x - a.x, p.z - a.z) / 900, 0, 1)); }
      else { n.x = p.x; n.z = p.z; n.y = y; this.hz = (this.hz ?? 6) + ((hot ? 14 : 6) - (this.hz ?? 6)) * (1 - Math.exp(-dt * 4)); n.az += wrap(az - n.az) * (1 - Math.exp(-dt * this.hz)); n.el += (gl - n.el) * r; n.d *= (g.d / n.d) ** r; }
      g.x = n.x; g.z = n.z; g.y = n.y; if (this.turn) g.az = n.az;
    } else if (this.fly) {
      const f = this.fly; this.from(f, dt); f.t += dt; const p = Math.min(1, f.t / f.T), e = sm5(p), up = f.up * 16 * p * p * (1 - p) * (1 - p) * .55;
      for (const k of ['x', 'z', 'y', 'az', 'el']) n[k] = f.a[k] + (f.b[k] - f.a[k]) * e;
      n.d = f.a.d * (f.b.d / f.a.d) ** e * (1 + up); Object.assign(g, f.b);
      if (p >= 1) { Object.assign(n, f.b); this.fly = null; this.mode = 'free'; }
    } else {
      free = true; const s = 1 - Math.exp(-dt * 11), a = this.an; g.d = clamp(g.d, NEAR, this.max()); g.el = clamp(g.el, LO, HI);
      n.az += (g.az - n.az) * s; n.el += (g.el - n.el) * s; n.d *= (g.d / n.d) ** s; if (!a) { n.x += (g.x - n.x) * s; n.z += (g.z - n.z) * s; } // 밖에서 goal을 바꾼 경우(창 크기)
      n.az += da; g.az += da; const e1 = de ? lim(n.el, de, LO, HI, dt) : 0; n.el += e1; g.el += e1; const l1 = Math.abs(dz) < 1e-9 ? 0 : lim(Math.log(n.d), dz, Math.log(NEAR), Math.log(this.max()), dt, 12), m = Math.exp(l1); n.d *= m; g.d *= m;
      const w = this.W, q = Math.exp(-dt * w.k), wx = w.x * (1 - q) / w.k, wz = w.z * (1 - q) / w.k; w.x *= q; w.z *= q; const ux = wx, uz = wz;
      if (l1 > 0) { const t = clamp((n.d / this.max() - .4) / .5, 0, 1); B = E1 + (60 - E1) * t * t * (3 - 2 * t); } // 멀어질수록 모형이 가운데로
      if (a) { a.G.x += ux; a.G.z += uz; a.x += px; a.y += py; } else { const x = this.edge(n.x, ux, B, dt), z = this.edge(n.z, uz, B, dt); n.x += x; n.z += z; g.x += x; g.z += z; }
      this.dz = l1; if (kb && (K[0] || K[1]) && !a?.key && !a?.grab) { const x = innerWidth / 2, y = innerHeight * .55, h = this.hold(x, y); this.an = h && { ...h, slide: true, key: true, cx: x, cy: y }; }
    }
    // ── 자리 잡기
    const Y0 = HH(n.x, n.z) + n.y, hb = this.base && !this.follow && !this.path ? Math.max(0, this.base(clamp(n.x, -E1, E1), clamp(n.z, -E1, E1)) - HH(n.x, n.z)) * clamp((420 - n.d) / 220, 0, 1) : 0; const held = free && this.an && (this.an.grab || !this.X.free || Math.hypot(this.W.x, this.W.z) > n.d * .05 || K[0] || K[1]); this.uw += ((held ? 0 : 5) - this.uw) * (1 - Math.exp(-dt * (held ? 30 : 4))); this.ease('up', hb, this.uw, dt); // 건물 위를 볼 때는 지붕에 맞춤. 옮기는 동안에는 그대로 두고 멈춘 뒤에 천천히
    const A = n.az * R, E = n.el * R, c = this.cam.position; this.target.set(n.x, Y0 + this.up + Math.min(6, n.d * .02), n.z);
    c.set(this.target.x + n.d * Math.cos(E) * Math.sin(A), this.target.y + n.d * Math.sin(E), this.target.z + n.d * Math.cos(E) * Math.cos(A));
    let need = 0; if (Math.abs(c.x) < E1 && Math.abs(c.z) < E1) need = Math.max(0, H(c.x, c.z) + 5 - c.y, this.top ? this.top(c.x, c.z) + 4 - c.y : 0); this.ease('lift', need, need > this.lift ? 15 : 3.5, dt); c.y += this.lift;
    this.cam.near = clamp(n.d * .02, .6, 40); this.cam.far = 9100 + c.length(); this.cam.aspect = innerWidth / innerHeight; let oy = innerHeight * (.045 + .03 * clamp((n.d - 1200) / 2600, 0, 1) * (innerHeight < 500 ? 2 : 1)) * this.shift; const L = this.lead; if (L) { const e = sm5(clamp((L.t += dt) / L.T, 0, 1)); this.cam.fov = L.fov + (26 - L.fov) * e; oy = L.oy + (oy - L.oy) * e; if (e >= 1) this.lead = null; } /* 영상에서 넘겨받은 화면에서 제 화면으로 */ this.cam.setViewOffset(innerWidth, innerHeight, 0, oy, innerWidth, innerHeight); this.cam.lookAt(this.target); this.cam.updateMatrixWorld();
    // ── 잡은 땅이 손가락(커서) 아래에 그대로 있게 옆으로만 옮김
    if (free && this.an) {
      const a = this.an, y = this.low(a.x, a.y, a.G.y, n.d * 6), h = this.plane(a.x, y, a.G.y);
      if (h) { let x = a.G.x - h.x, z = a.G.z - h.z; const x9 = x, z9 = z; if (a.grab && B > 990) { x = out(n.x + x) - n.x; z = out(n.z + z) - n.z; } else { x = this.edge(n.x, x, B, dt); z = this.edge(n.z, z, B, dt); a.G.x += x - x9; a.G.z += z - z9; } n.x += x; n.z += z; c.x += x; c.z += z; this.target.x += x; this.target.z += z; this.cam.updateMatrixWorld(); }
      if (a.slide) { a.x = a.cx; a.y = a.cy; const r = this.plane(a.x, this.low(a.x, a.y, a.G.y, n.d * 6), a.G.y); if (r) { a.G = r; } }
      if (h || a.slide) { n.y = Y0 - HH(n.x, n.z); g.y = 0; } g.x = n.x; g.z = n.z;
    }
    if (free) { const mv = Math.hypot(n.x - p0.x, n.z - p0.z) / (n.d * .35) + Math.abs(this.dz || 0) * 1.2 + (this.pt.size ? 0 : dt * 2.2); n.y += (g.y - n.y) * (1 - Math.exp(-mv)); if (!this.an) { g.x = clamp(g.x, -E1, E1); g.z = clamp(g.z, -E1, E1); } }
    const v = this.vel; v.x = (n.x - p0.x) / dt; v.z = (n.z - p0.z) / dt; v.y = (n.y - p0.y) / dt; v.az = wrap(n.az - p0.az) / dt; v.el = (n.el - p0.el) / dt; v.l = Math.log(n.d / p0.d) / dt;
    this.moving = !free || this.pt.size > 0 || kb || Math.hypot(v.x, v.z) > n.d * .004 || Math.abs(v.az) > .2 || Math.abs(v.el) > .2 || Math.abs(v.l) > .004;
  }
}
