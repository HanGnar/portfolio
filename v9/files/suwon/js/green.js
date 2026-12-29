// 나무 · 풀 · 억새 · 흩날리는 꽃잎과 눈. 바람에 흔들리고 계절마다 색과 모양이 바뀜
import { loadBin, THREE, U, H, Geo, M, patch, shared, GLSL_V, LOW } from './core.js';
import { GU, GLSL_G } from './ground.js';
const C = s => new THREE.Color(s), TAU = Math.PI * 2;
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
// 종류: 0 소나무 1 벚나무 2 느티나무 3 은행나무 4 단풍나무 5 버드나무 6 참나무 7 떨기나무 8 이팝나무
const KIND = ['소나무', '벚나무', '느티나무', '은행나무', '단풍나무', '버드나무', '참나무', '떨기나무', '이팝나무'];
const COL = [ // [봄 밝음, 봄 어두움, 여름, 여름, 가을, 가을, 겨울, 겨울]
  ['#7d9468', '#48604a', '#6f8a5e', '#3f5a42', '#7c8b62', '#4a6046', '#728464', '#435742'],
  ['#fbe9ea', '#eec3cd', '#86a263', '#4f6e42', '#cd9162', '#9c5f46', '#9c8c80', '#75685f'],
  ['#a9bb78', '#6f8c50', '#82a064', '#4a6a3f', '#cfa462', '#98693f', '#a09080', '#786a5c'],
  ['#b1c17f', '#7b9656', '#8da866', '#557545', '#e8ca68', '#c49a45', '#a29484', '#7a6e61'],
  ['#b3b677', '#7f8b52', '#7f9a5a', '#486640', '#c76f50', '#8f4538', '#9a887c', '#6f6259'],
  ['#b7c88a', '#86a162', '#98b272', '#5f7f49', '#c9bd74', '#978a50', '#ab9d84', '#837762'],
  ['#9fb272', '#667f4a', '#79965a', '#44603a', '#bd9360', '#83603d', '#9d8c7b', '#746657'],
  ['#a0b472', '#688150', '#7a9759', '#4a673e', '#ac7b52', '#726241', '#8c8b6e', '#666a51'],
  ['#f5f4ee', '#c3d0a4', '#87a363', '#527144', '#caac60', '#957a43', '#a09284', '#786c5f']
].map(r => r.map(C));

// ───── 잎 그림(칸 여덟: 넓은 잎 · 솔잎 · 버들가지 · 겨울 가지 / 꽃송이 · 잔잎 · 부채잎 · 떨기잎). r 밝기, g 누런 기운, a 잎이 있는 곳 ─────
function leafTex() {
  const h = 512, cv = document.createElement('canvas'); cv.width = h * 4; cv.height = h * 2; const c = cv.getContext('2d', { willReadFrequently: true });
  const cell = (k, f) => { c.save(); c.beginPath(); c.rect(k % 4 * h + 2, (k >> 2) * h + 2, h - 4, h - 4); c.clip(); c.translate((k % 4 + .5) * h, ((k >> 2) + .5) * h); f(); c.restore(); };
  const L = (v, y = 0) => `rgb(${Math.max(0, Math.min(255, v)) | 0},${Math.max(0, Math.min(255, 110 + y)) | 0},0)`, spot = (p, R) => { const a = rnd() * TAU, r = Math.pow(rnd(), p) * h * R; return [Math.cos(a) * r, Math.sin(a) * r, r / (h * R)]; };
  // 잎 하나: 어두운 쪽과 밝은 쪽, 잎맥
  const leaf = (x, y, a, s, w, v, yl) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = L(v * .82, yl); c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * w * 1.5, s, 0); c.quadraticCurveTo(0, s * w * 1.5, -s, 0); c.fill(); c.fillStyle = L(v, yl); c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * w * 1.5, s, 0); c.lineTo(-s, 0); c.fill(); c.restore(); };
  const many = (n, R, p, s0, s1, w, lo, hi) => { for (let i = 0; i < n; i++) { const [x, y, e] = spot(p, R), t = i / n; leaf(x, y, rnd() * TAU, rr(s0, s1), w, lo + (hi - lo) * t + rr(-26, 26) - e * 10, rr(-60, 80)); } };
  cell(0, () => many(430, .47, .62, 15, 25, .5, 96, 236));
  cell(1, () => { for (let i = 0; i < 62; i++) { const [x, y] = spot(.6, .4), t = i / 62, tw = rr(0, TAU); for (let k = 0; k < 30; k++) { const b = tw + rr(-1.5, 1.5) * (k % 5 ? 1 : 2), l = rr(26, 52); c.strokeStyle = L(84 + 130 * t + rr(-26, 34), rr(-50, 50)); c.lineWidth = rr(1.7, 3.2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); } } });
  cell(2, () => { for (let i = 0; i < 17; i++) { const t = i / 17, x0 = (((i * 7) % 17 + .5) / 17 - .5) * h * .92 + rr(-8, 8), e = h * rr(.02, .48), bend = rr(-30, 30), at = y => x0 + bend * ((y / h + .49) ** 2); let y = -h * .49; c.strokeStyle = L(110 + 60 * t, 20); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x0, y); for (let q = y; q < e; q += 20) c.lineTo(at(q), q); c.stroke(); for (; y < e; y += 11) for (const s of [1, -1]) { const k = 1 - .45 * Math.max(0, (y + h * .1) / (h * .6)); leaf(at(y) + s * 5 * k, y + 8, Math.PI / 2 - s * rr(.2, .55), rr(11, 17) * k, .17, 100 + 118 * t + rr(-22, 22), rr(-40, 60)); } } }); // 버들가지: 사이가 비치게 드문드문
  cell(3, () => { const br = (x, y, a, l, w) => { if (l < 24) return; const mx = x + Math.cos(a) * l * .5 + rr(-5, 5), my = y + Math.sin(a) * l * .5 + rr(-5, 5), x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.strokeStyle = L(rr(140, 225)); c.lineWidth = Math.max(2.4, w); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x2, y2); c.stroke(); const n = l > 70 ? 3 : 2; for (let k = 0; k < n; k++) br(x + (x2 - x) * (k ? rr(.55, .95) : 1), y + (y2 - y) * (k ? rr(.55, .95) : 1), a + (k ? (k & 1 ? 1 : -1) * rr(.35, .85) : rr(-.18, .18)), l * rr(.62, .8), w * .66); }; for (const t of [-.95, -.32, .28, .9]) br(t * 40, h * .47, -Math.PI / 2 + t * .75 + rr(-.1, .1), rr(128, 158), 10); }); // 겨울 잔가지: 하늘이 비치게 성글게
  cell(4, () => { for (let i = 0; i < 330; i++) { const [x, y] = spot(.6, .455), t = i / 330, s = rr(9, 15), v = 128 + 118 * t + rr(-16, 18), w = rnd() * TAU; for (let k = 0; k < 5; k++) { const b = w + k / 5 * TAU; c.fillStyle = L(v - (k % 2) * 12, rr(-30, 30)); c.beginPath(); c.ellipse(x + Math.cos(b) * s * .62, y + Math.sin(b) * s * .62, s * .62, s * .5, b, 0, TAU); c.fill(); } c.fillStyle = L(v * .72, 90); c.beginPath(); c.arc(x, y, s * .22, 0, TAU); c.fill(); } }); // 다섯 장 꽃잎
  cell(5, () => many(760, .47, .6, 10, 17, .46, 88, 238));
  cell(6, () => { for (let i = 0; i < 360; i++) { const [x, y] = spot(.6, .46), t = i / 360, s = rr(15, 24), a = rnd() * TAU, v = 100 + 130 * t + rr(-20, 20); c.fillStyle = L(v, rr(-30, 60)); c.beginPath(); c.moveTo(x, y); c.arc(x, y, s, a - .85, a + .85); c.fill(); c.fillStyle = L(v * .8); c.beginPath(); c.moveTo(x, y); c.arc(x, y, s, a - .06, a + .06); c.fill(); } });
  cell(7, () => many(620, .48, .55, 9, 16, .62, 84, 232));
  const W = h * 4, d = c.getImageData(0, 0, W, h * 2), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = 170; a[i + 1] = 110; } // 투명한 곳에도 평균색을 깔아 테두리 얼룩 방지
  const t = new THREE.DataTexture(new Uint8Array(a.buffer.slice(0)), W, h * 2, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ───── 나무 한 그루의 모양(키 1로 맞춘 크기) ─────
// 덩어리(속) + 잎 조각(겉) + 줄기. part: 0 줄기 1 덩어리 2 잎 조각
function treeGeo(kind, lod = 0) {
  const sv = seed; seed = 100 + kind * 7; const P = [], N = [], T = [], A = [], I = []; // 자리 · 방향 · uv · [부분, 밝기, 흔들림, 제비뽑기]
  const v = (p, n, u, a) => { P.push(...p); N.push(...n); T.push(...u); A.push(...a); return P.length / 3 - 1; };
  // 줄기와 가지: 뿌리목이 벌어지고 위로 갈수록 가늘어짐
  const stem = (a, b, r0, r1, n = 7, root = 0) => { if (lod > 2 || lod === 2 && a[1] > .05) return; if (lod) n = 4; const R = root && !lod ? [[0, 1.55], [.07, 1.12], [.3, 1], [1, 1]] : [[0, 1], [1, 1]], base = P.length / 3; R.forEach(([t, k]) => { const q = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), r = (r0 + (r1 - r0) * t) * k; for (let i = 0; i <= n; i++) { const th = i / n * TAU, c = Math.cos(th), s = Math.sin(th), w = root && t < .1 ? 1 + .16 * Math.sin(th * 3 + kind) : 1; v([q[0] + c * r * w, q[1], q[2] + s * r * w], [c, 0, s], [i / n * 1.6, q[1] * 9], [0, .55 + .45 * Math.min(1, q[1] * 6), q[1] * q[1] * .6, 0]); } }); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i, l = k + n + 1; I.push(k, l, k + 1, k + 1, l, l + 1); } };
  const ico = lod === 0 ? new THREE.IcosahedronGeometry(1, 1) : lod > 2 ? new THREE.OctahedronGeometry(1.08, 0) : new THREE.IcosahedronGeometry(1, 0), ip = ico.attributes.position;
  const uniq = new Map(), iv = [], ii = []; for (let i = 0; i < ip.count; i++) { const k = [ip.getX(i), ip.getY(i), ip.getZ(i)].map(x => x.toFixed(4)).join(); if (!uniq.has(k)) { uniq.set(k, iv.length); iv.push([ip.getX(i), ip.getY(i), ip.getZ(i)]); } ii.push(uniq.get(k)); }
  const lumps = [], cy = kind === 0 ? .8 : kind === 7 ? .5 : .66;
  const lump = (x, y, z, r, sy = .85) => { // 잎 덩어리의 속
    if (lod > 1) { if (lumps.length > (lod === 4 ? 0 : 5 - lod)) return; r *= lod === 2 ? 1.12 : 1.24; if (lod === 4) { x = z = 0; y = kind === 0 ? .76 : kind === 7 ? .42 : .64; r = kind === 7 ? .5 : kind === 3 ? .27 : .36; sy = kind === 0 ? .55 : .92; } } // 4: 휴대폰에서 전체를 볼 때 덩어리 하나
    lumps.push([x, y, z, r, sy]); const base = P.length / 3;
    for (const q of iv) { const j = .84 + .3 * (Math.sin(q[0] * 7 + x * 31) * Math.cos(q[1] * 6 + z * 17) * .5 + .5), p = [x + q[0] * r * j, y + q[1] * r * sy * j, z + q[2] * r * j], c = [p[0], (p[1] - cy) * 1.1, p[2]], l = Math.hypot(...c) || 1, n = [q[0] * .6 + c[0] / l * .5, q[1] * .6 + c[1] / l * .5 + .12, q[2] * .6 + c[2] / l * .5], m = Math.hypot(...n), ao = Math.min(1, .42 + .36 * (q[1] * .5 + .5) + .38 * Math.min(1, Math.hypot(p[0], p[2]) / .3) * .6 + (p[1] - .45) * .4); v(p, n.map(a => a / m), [Math.atan2(q[2], q[0]) / TAU * 5 + .5, q[1] * 1.6], [1, ao, p[1] * p[1], 0]); }
    for (let i = 0; i < ii.length; i += 3) I.push(base + ii[i], base + ii[i + 1], base + ii[i + 2]);
  };
  const OFF = {}, BIG = 1.85, card = (x, y, z, s, nx, ny, nz, cell, up, sun = 0, own = false) => { // 잎가지 한 장. own = 중간 모양에도 있는 잎
    if (lod > 1) return; if (lod === 1) s *= BIG;
    const c = [x, (y - cy) * 1.1, z], l = Math.hypot(...c) || 1, w = [rr(-.35, .35), rr(-.2, .35), rr(-.35, .35)], n = [c[0] / l * .5 + nx * .55 + w[0], c[1] / l * .5 + ny * .55 + .22 + w[1], c[2] / l * .5 + nz * .55 + w[2]], m = Math.hypot(...n); n.forEach((_, i) => n[i] /= m);
    const f = [nx + w[2] * 1.3, ny + w[1], nz + w[0] * 1.3], fl = Math.hypot(...f); [nx, ny, nz] = f.map(q => q / fl); let a = [ny * .3 - nz, nz * .1 + nx * .2, nx - ny * .3]; const la = Math.hypot(...a) || 1; a = a.map(q => q / la); let b = [ny * a[2] - nz * a[1], nz * a[0] - nx * a[2], nx * a[1] - ny * a[0]];
    if (up === -1) { const h = Math.hypot(c[0], c[2]) || 1, hx = c[0] / h, hz = c[2] / h, dn = Math.min(1.35, .25 + h / .3 * 1.1); b = [-hx * Math.cos(dn), Math.sin(dn), -hz * Math.cos(dn)]; a = [-hz, 0, hx]; } // 버들: 둥근 갓을 따라 바깥 아래로 늘어짐
    else if (up) { b = [0, 1, 0]; a = [Math.cos(up), 0, Math.sin(up)]; } else { const t = rnd() * TAU, ct = Math.cos(t), st = Math.sin(t), a2 = a.map((q, i) => q * ct + b[i] * st); b = b.map((q, i) => q * ct - a[i] * st); a = a2; }
    const ao = Math.min(1.12, .5 + .34 * Math.min(1, l / .34) + (y - .5) * .5 + sun), rd = rnd(); if (lod === 1 && !own) return; const kk = lod === 1 ? 2.8 : own ? 2 : 2.4, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => v([x, y, z], n, [(cell % 4 + .5 + p * .49) * .25, ((cell >> 2) + .5 - q * .49) * .5], [kk, ao, y * y, rd]));
    k.forEach((id, i) => { const [p, q] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i]; OFF[id] = [a[0] * p * s + b[0] * q * s, a[1] * p * s + b[1] * q * s, a[2] * p * s + b[2] * q * s]; }); I.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  };
  const leaves = (n, s0, s1, cell, up = 0) => { n = Math.round(n * 1.5); s0 *= .84; s1 *= .84; const tot = lumps.reduce((s, l) => s + l[3] * l[3], 0); lumps.forEach(([x, y, z, r, sy]) => { const m = Math.max(1, Math.round(n * r * r / tot)), o = rnd() * TAU; for (let i = 0; i < m; i++) { const u = 1 - 1.72 * (i + .5) / m, a = i * 2.39996 + o, q = Math.sqrt(1 - u * u), d = [Math.cos(a) * q, u, Math.sin(a) * q], k = r * rr(.86, 1.1); card(x + d[0] * k, y + d[1] * k * sy, z + d[2] * k, rr(s0, s1), d[0], d[1], d[2], cell, up, u * .1, i % 5 === 2); } }); };
  if (kind === 0) { // 소나무: 굽은 붉은 줄기 + 층층이 납작한 솔 뭉치
    const b = [[0, 0, 0], [.035, .2, .01], [-.025, .42, .035], [.03, .66, 0], [.02, .82, 0]]; for (let i = 0; i < 4; i++) stem(b[i], b[i + 1], .027 - i * .0055, .0215 - i * .0055, 7, i === 0);
    for (const [x, y, z, r] of [[.02, .88, .01, .19], [-.18, .745, .06, .165], [.19, .72, -.06, .175], [.02, .685, .2, .15], [-.05, .7, -.2, .15], [.07, .56, .15, .1], [-.13, .59, -.08, .1]]) { lump(x, y, z, r * .92, .36); stem([lerpX(b, y - .1), y - .13, 0], [x * .82, y - .02, z * .82], .0095, .005, 4); } leaves(150, .062, .092, 1);
  } else if (kind === 5) { // 버드나무: 늘어진 가지
    stem([0, 0, 0], [.02, .4, 0], .038, .026, 7, 1); stem([.02, .38, 0], [.13, .66, .05], .02, .01, 5); stem([.02, .38, 0], [-.13, .64, -.05], .02, .01, 5); stem([.02, .38, 0], [0, .72, -.1], .017, .008, 5);
    for (const [x, y, z, r] of [[0, .79, 0, .23], [.18, .71, .08, .165], [-.18, .7, -.06, .165], [.03, .69, -.2, .155], [-.05, .69, .2, .155]]) lump(x, y, z, r * .96, .66); leaves(84, .06, .092, 5); leaves(46, .1, .13, 2, -1);
    const n = 150; for (let i = 0; i < n; i++) { const a = i * 2.39996, t = (i + .5) / n, r = .15 + .26 * Math.sqrt(t), y = .76 - .3 * t * t - rr(0, .12); card(Math.cos(a) * r, y, Math.sin(a) * r, rr(.1, .15), Math.cos(a), .1, Math.sin(a), 2, a + Math.PI / 2 + rr(-.35, .35) + .001, -.12 * (1 - t), i % 4 === 1); }
  } else if (kind === 7) { for (const [x, y, z, r] of [[0, .46, 0, .42], [.32, .34, .12, .3], [-.3, .34, -.14, .32], [.02, .3, .34, .28], [-.04, .32, -.36, .28]]) lump(x, y, z, r * .92, .82); leaves(86, .12, .19, 7); }
  else {
    const slim = kind === 3, W = slim ? .72 : kind === 4 ? 1.04 : 1; stem([0, 0, 0], [.012, .34, 0], slim ? .025 : .034, .021, 7, 1); stem([.012, .33, 0], [.02, .76, .01], .02, .007, 6);
    const F = [[.17, .05, .6], [-.16, .08, .58], [.02, -.18, .62], [-.03, .19, .6]]; for (const [x, z, y] of F) { stem([.012, .32, 0], [x * W * .55, .45, z * .55], .0145, .01, 5); stem([x * W * .55, .45, z * .55], [x * W, y, z], .01, .005, 4); }
    const L = slim ? [[0, .85, 0, .14], [.09, .7, .05, .15], [-.09, .68, -.04, .15], [.03, .54, -.1, .155], [-.03, .55, .1, .15], [.02, .42, .06, .13], [0, .7, 0, .17]] : kind === 4 ? [[0, .74, 0, .2], [.23, .64, .07, .18], [-.22, .65, -.05, .18], [.05, .62, -.24, .17], [-.06, .61, .24, .17], [.17, .5, .19, .13], [-.19, .5, -.18, .13]] : [[0, .8, 0, .2], [.21, .68, .06, .18], [-.2, .69, -.05, .18], [.04, .66, -.22, .17], [-.05, .65, .22, .17], [.15, .53, .18, .14], [-.17, .53, -.17, .14], [.18, .55, -.15, .12]];
    for (const [x, y, z, r] of L) lump(x * W, y, z * W, r * .95, .84); leaves(slim ? 128 : 168, .068, .106, slim ? 6 : kind === 2 || kind === 1 ? 5 : 0);
  }
  const n = P.length / 3, off = new Float32Array(n * 3); for (const k in OFF) off.set(OFF[k], k * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aP', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aO', new THREE.BufferAttribute(off, 3));
  g.setIndex(I); seed = sv; return g;
}
const lerpX = (b, y) => { for (let i = 1; i < b.length; i++) if (y <= b[i][1]) return b[i - 1][0] + (b[i][0] - b[i - 1][0]) * (y - b[i - 1][1]) / (b[i][1] - b[i - 1][1]); return b[b.length - 1][0]; };


const LK = LOW ? .6 : 1, LQ = LK * LK; // 나무 모양이 바뀌는 거리 비율
export async function buildGreen({ THREE: _, PAL }, city, fort) {
  const group = new THREE.Group(), tex = leafTex(), tone = Array.from({ length: 18 }, () => new THREE.Color()), un = { uLeaf: { value: tex }, uTone: { value: tone }, uBare: { value: 0 }, uCardR: { value: new THREE.Vector2(380 * LK, 620 * LK) }, uMid: { value: new THREE.Vector2(55 * LK, 122 * LK) }, uEye: { value: new THREE.Vector3() } };
  let A; try { A = await loadBin('data/trees.bin'); if (A.byteLength < 600) throw 0; } catch (e) { A = null; }
  const D = A ? new DataView(A) : null, cnt = D ? A.byteLength / 6 | 0 : 0, list = [];
  const keep = new Map(); for (const [x, z, r] of fort?.keep || []) { const k = (x / 20 | 0) + ',' + (z / 20 | 0); if (!keep.has(k)) keep.set(k, []); keep.get(k).push([x, z, r]); }
  const blocked = (x, z, m) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of keep.get(((x / 20 | 0) + i) + ',' + ((z / 20 | 0) + j)) || []) if (Math.hypot(x - q[0], z - q[1]) < q[2] + m) return true; return false; };
  for (let i = 0; i < cnt; i++) { const x = D.getInt16(i * 6, true) / 10, z = D.getInt16(i * 6 + 2, true) / 10, raw = D.getUint8(i * 6 + 4), k = raw & 15, h = D.getUint8(i * 6 + 5) / 10; if (Math.abs(x) > 997 || Math.abs(z) > 997 || blocked(x, z, k === 7 ? .3 : 1.2)) continue; list.push([x, z, Math.min(8, k), h || 6, raw & 32 ? 2 : raw & 16 ? 1 : 0]); } // 다섯째: 1 지금만, 2 1796년에만
  // ── 재질
  const vHead = `attribute vec4 aP; attribute vec3 aO; attribute vec4 aI; varying vec4 vP; varying vec3 vTone, vOb; varying vec2 vUv2; uniform vec3 uTone[18]; uniform vec2 uCardR, uMid; uniform vec3 uEye; uniform float uBare;
	vec3 sway( vec3 p, vec4 wp, float k, float ph ) { float t = uTime, g = .55 + .45 * sin( t * .37 + dot( wp.xz, uWind.xy ) * .012 ); float a = ( sin( t * 1.25 + ph ) * .6 + sin( t * 2.3 + ph * 1.7 ) * .3 + .5 ) * g * uWind.z; return vec3( uWind.x, 0., uWind.y ) * a * k; }`;
  const vMove = `
	vec4 iw = instanceMatrix * vec4( 0., 0., 0., 1. ); float ph = aI.y * 6.2832 + dot( iw.xz, vec2( .031, .043 ) ), sc = length( instanceMatrix[ 1 ].xyz ), kd = aI.x, ever = step( kd, .5 ), bush = step( 6.5, kd ) * step( kd, 7.5 ), bare = uBare * ( 1. - ever ) * ( 1. - bush );
	float far = distance( uEye, iw.xyz ), cs = 1. - smoothstep( uCardR.x, uCardR.y, far ), mo = smoothstep( uMid.x, uMid.y, far );
	vP = aP; vUv2 = uv; vOb = position * sc + aI.y * 7.;
	if ( aP.x > 1.5 ) { float s = cs * ( 1. + bare * .3 ) * ( aP.x > 2.6 ? 1. : aP.x > 2.2 ? 1. - mo : 1. + .85 * mo ); float fl = sin( uTime * 3.6 + ph * 3. + aP.w * 40. ) * .09 * uWind.z; vec3 o = aO * s; transformed += o + vec3( - o.y, o.x * .6, o.z * .2 ) * fl; vec2 ce = floor( uv * vec2( 4., 2. ) ); if ( bare > .5 ) vUv2 = uv + ( vec2( 3., 0. ) - ce ) * vec2( .25, .5 ); else if ( uSeason.x > .5 && ( abs( kd - 1. ) < .5 || abs( kd - 8. ) < .5 ) ) vUv2 = uv + ( vec2( 0., 1. ) - ce ) * vec2( .25, .5 ); }
	else if ( aP.x > .5 ) { transformed = mix( transformed, vec3( 0., .62, 0. ) + ( transformed - vec3( 0., .62, 0. ) ) * .94, bare ); vP.y *= mix( 1., .56, cs ); transformed -= normal * .02 * cs; if ( bare > .5 && cs > .5 ) transformed = vec3( 0. ); }
	transformed += sway( position, iw, aP.z * .055, ph );
	int ti = int( kd + .5 ) * 2; float mx = clamp( aI.z * .62 + ( aP.y - .72 ) * .9 + ( aP.w - .5 ) * ( kd > 4.5 && kd < 5.5 ? .2 : .5 ) * step( 1.5, aP.x ), 0., 1. ); vTone = mix( uTone[ ti + 1 ], uTone[ ti ], mx ); float er = floor( aI.w * .5 + .0005 ); vTone *= .9 + .2 * ( aI.w - er * 2. );
	if ( aP.x < .5 ) { float hy = smoothstep( .08, .5, position.y ); vTone = ( kd < .5 ? mix( vec3( .13, .095, .075 ), vec3( .36, .17, .1 ), hy ) : kd < 1.5 ? mix( vec3( .1, .08, .07 ), vec3( .17, .125, .11 ), hy ) : kd < 2.5 ? mix( vec3( .19, .165, .14 ), vec3( .25, .215, .18 ), hy ) : kd < 3.5 ? vec3( .22, .195, .165 ) : kd < 5.5 && kd > 4.5 ? vec3( .15, .125, .1 ) : vec3( .19, .155, .125 ) ) * ( .85 + .3 * aI.z ); }
	vP.w = bare; if ( er > .5 ) { float ek = oldK( iw.xz ); transformed *= er < 1.5 ? 1. - ek : ek; }`;
  const fHead = 'varying vec4 vP; varying vec3 vTone, vOb; varying vec2 vUv2; uniform sampler2D uLeaf;';
  const cut = `
	vec3 tcol = vTone; float part = vP.x;
	if ( part < .5 ) { float b1 = texture2D( uNoise, vUv2 * vec2( .5, .11 ) ).b, b2 = texture2D( uNoise, vUv2 * vec2( 1.3, .4 ) ).b, kn = 1. - smoothstep( 90., 260., vPrev.w ); tcol *= .6 + .62 * b1 + .3 * ( b2 - .5 ) * kn; }
	else if ( part > 1.5 ) { vec4 lf = texture2D( uLeaf, vUv2 ); float al = lf.a * ( 1. + .3 * max( 0., log2( max( fwidth( vUv2.x ) * 2., fwidth( vUv2.y ) ) * 1024. ) ) ); if ( vP.w > .5 ) al = lf.a * ( 1. + 1.1 * max( 0., log2( max( fwidth( vUv2.x ) * 2., fwidth( vUv2.y ) ) * 1024. ) ) );
	#ifndef NOCUT
	al *= smoothstep( .06, .4, abs( dot( normalize( cross( dFdx( vWP ), dFdy( vWP ) ) ), normalize( cameraPosition - vWP ) ) ) ); // 옆으로 누운 잎가지는 늘어져 보이므로 옅게
	if ( al < .5 ) discard;
	#endif
	float vv = lf.r * lf.r; tcol *= .42 + 1.02 * vv; tcol *= mix( vec3( 1. ), vec3( 1.1, 1.02, .78 ), ( lf.g - .43 ) * 1.6 ); }
	else if ( vP.w > .5 ) { vec2 u = vUv2 * vec2( .23, .31 ); float t = texture2D( uLeaf, vec2( .76, .01 ) + fract( u + vec2( .1, 0. ) ) * vec2( .23, .48 ) ).a; float n = texture2D( uNoise, vUv2 * vec2( .61, .53 ) ).b;
	#ifndef NOCUT
	if ( max( t, step( .57, n ) ) < .5 ) discard;
	#endif
	}
	else { vec3 q = vOb; float n = texture2D( uNoise, q.xz / 5.3 + q.y * .23 ).b, n2 = texture2D( uNoise, q.zy / 1.9 + q.x * .31 ).b; tcol *= .6 + .52 * n + .34 * n2; }`;
  const mk = nocut => patch(new THREE.MeshLambertMaterial({ side: nocut ? THREE.FrontSide : THREE.DoubleSide }), { key: 'tree' + nocut, uniforms: un, defines: nocut ? { NOCUT: 1 } : {}, vHead, vMove, fHead, fColor: cut + ` 
	if ( ! gl_FrontFacing ) { normal = - normal; }
	float av = clamp( vP.y, 0., 1.12 ); diffuseColor.rgb = tcol * mix( .5, 1.1, av * av * .5 + av * .5 ); snowAmt *= part > 1.5 && vP.w > .5 ? .3 : part > .5 ? .85 : .4; wN = normalize( ( vec4( normal, 0. ) * viewMatrix ).xyz );
	hjLeaf = part > 1.5 ? .5 * ( 1. - vP.w ) : part > .5 ? .12 : 0.; hjAO = mix( 1., hjAO, part > .5 ? .62 : 1. );
	if ( uLamp * uSeason.x > .01 && part > .5 ) { float pk = smoothstep( .03, .14, tcol.r - tcol.g ); if ( pk > 0. ) totalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .7, .5 ) * ( pk * uLamp * uSeason.x * ( .66 + 1. * min( .5, texture2D( uLampMap, ( vWP.xz + 1000. ) / 2000. ).r ) ) * ( 1.15 - .85 * av ) * ( 1. - .85 * oldK( vWP.xz ) ) ); } // 밤 벚꽃: 나무 밑 등이 꽃을 비춤` });
  const mat = mk(''), matFar = mk('n'); // 멀리 있는 나무는 뚫린 곳이 없어 가려진 만큼 계산을 덜 함
  // 그림자용. q 1 = 250~330m에서 점점 빠짐, 2 = 거기서 점점 나타남(자세한 그림자와 간단한 그림자가 섞이며 바뀜)
  const dep = q => { const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); depth.onBeforeCompile = s => { Object.assign(s.uniforms, shared(), un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_V + vHead + (q ? 'varying float vFr;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vMove + (q ? ' vFr = far;' : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; ' + fHead + (q ? 'varying float vFr;' : '')).replace('#include <alphatest_fragment>', (q ? `{ float g = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( .06711056, .00583715 ) ) ) ); if ( g ${q === 1 ? '<' : '>='} smoothstep( ${(250 * LK).toFixed(1)}, ${(330 * LK).toFixed(1)}, vFr ) ) discard; } ` : '') + 'if ( vP.x > 1.5 && texture2D( uLeaf, vUv2 ).a < .45 ) discard; if ( vP.w > .5 && vP.x > .5 && vP.x < 1.5 && texture2D( uNoise, vUv2 * vec2( .61, .53 ) ).b < .55 ) discard;'); }; depth.customProgramCacheKey = () => 'treeD' + q; return depth; }, depth = dep(0), depN = dep(1), depF = dep(2);
  // ── 나무마다 거리를 재어 그릴 모양을 고르고, 화면 밖 나무는 넘기지 않음
  const geos = KIND.map((_, k) => [0, 1, 2, 3, 4].map(l => treeGeo(k, l))), nT = list.length, NK = KIND.length, CN = 20, CS = 2000 / CN, cellOf = t => Math.min(CN - 1, (t[0] + 1000) / CS | 0) + Math.min(CN - 1, (t[1] + 1000) / CS | 0) * CN;
  const RV = ((window.app?.parts?.ground?.W || await fetch('data/water.json').then(r => r.json()).catch(() => 0))?.walls || []).filter(v => v.k === 0).map(v => v.p); // 수원천 둑 벽의 윤곽
  const low = (x, z) => { let c = false; for (const p of RV) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c ? 2.45 : 0; };
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), Yax = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s3 = new THREE.Vector3();
  const ord = list.map((t, i) => [cellOf(t), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), TX = new Float32Array(nT), TY = new Float32Array(nT), TZ = new Float32Array(nT), TH = new Float32Array(nT), TK = new Uint8Array(nT), TE = new Uint8Array(nT), TM = new Float32Array(nT * 16), TI = new Float32Array(nT * 4), nK = new Array(NK).fill(0), cells = [];
  ord.forEach(([c, id], i) => {
    const [x, z, k, h, era] = list[id], y = H(x, z) - .15 - low(x, z), w = h * (k === 7 ? rr(1.1, 1.6) : rr(.92, 1.16)); q.setFromAxisAngle(Yax, rnd() * TAU); mt.compose(p.set(x, y, z), q, s3.set(w, h, w)).toArray(TM, i * 16); TX[i] = x; TY[i] = y; TZ[i] = z; TH[i] = h; TK[i] = k; TE[i] = era; nK[k]++; TI.set([k, rnd(), rnd(), rnd() * .999 + era * 2], i * 4);
    let e = cells[cells.length - 1]; if (!e || e.id !== c) cells.push(e = { id: c, a: i, b: i, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }); e.b = i + 1; const r = h * .62; e.x0 = Math.min(e.x0, x - r); e.x1 = Math.max(e.x1, x + r); e.y0 = Math.min(e.y0, y); e.y1 = Math.max(e.y1, y + h * 1.15); e.z0 = Math.min(e.z0, z - r); e.z1 = Math.max(e.z1, z + r);
  });
  for (const e of cells) { e.x = (e.x0 + e.x1) / 2; e.y = (e.y0 + e.y1) / 2; e.z = (e.z0 + e.z1) / 2; e.r = Math.hypot(e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0) / 2; }
  const shell = (k, l) => { const g = new THREE.InstancedBufferGeometry(), src = geos[k][l]; for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index); return g; };
  const B = []; // 묶음: 종류마다 가까이 · 중간 · 멀리 · 그림자 둘
  const box = (k, l, cap, cast, dm = depth) => { const g = shell(k, l), m = new THREE.InstancedMesh(g, l > 1 ? matFar : mat, cap), aI = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = { m, l, n: 0, cap, cast, M: m.instanceMatrix, I: aI, a: m.instanceMatrix.array, i: aI.array }; aI.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', aI); m.frustumCulled = false; m.customDepthMaterial = dm; m.count = 0; if (cast) { m.castShadow = true; m.onBeforeShadow = (R, o, c, sc) => { m.count = sc === LN() ? b.n : 0; }; m.onAfterShadow = () => { m.count = 0; }; } else m.receiveShadow = true; group.add(m); B.push(b); return b; };
  const LN = () => window.app?.light?.near.shadow.camera, LF = () => window.app?.light?.far.shadow.camera;
  const set = nK.map((n, k) => n ? [box(k, 0, Math.min(n, 1200)), box(k, 1, Math.min(n, 5000)), box(k, 2, n), box(k, 1, Math.min(n, 5000), true, depN), box(k, 3, n, true, depF), box(k, 3, n)] : null);
  const put = (b, i) => { const a = b.a, c = b.i, o = b.n * 16, e = b.n * 4, s = i * 16, u = i * 4; for (let j = 0; j < 16; j++) a[o + j] = TM[s + j]; c[e] = TI[u]; c[e + 1] = TI[u + 1]; c[e + 2] = TI[u + 2]; c[e + 3] = TI[u + 3]; b.n++; };
  // 전체를 볼 때와 전체 그림자는 종류마다 한 번에
  const all = []; for (let k = 0; k < NK; k++) for (let e = 0; e < 3; e++) { const L = []; for (let i = 0; i < nT; i++) if (TK[i] === k && TE[i] === e) L.push(i); if (!L.length) continue; const g = shell(k, LOW ? 4 : 3), m = new THREE.InstancedMesh(g, matFar, L.length), I = new Float32Array(L.length * 4), o = { m, era: e, n: L.length, on: false }; L.forEach((i, j) => { m.instanceMatrix.array.set(TM.subarray(i * 16, i * 16 + 16), j * 16); I.set(TI.subarray(i * 4, i * 4 + 4), j * 4); }); g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth; m.count = 0; m.onBeforeShadow = (R, x, c, sc) => { m.count = sc === LF() && !o.off ? o.n : 0; }; m.onAfterShadow = () => { m.count = o.on ? o.n : 0; }; group.add(m); all.push(o); }
  const PV = new THREE.Matrix4(), pl = new Float32Array(24), was = new Float32Array(20), Lx = new THREE.Vector3(), Ly = new THREE.Vector3(), Up = new THREE.Vector3();
  function pick(cam) {
    const c = cam.cam; c.updateMatrixWorld(); PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const e = PV.elements, E = U.era.value, st = E.z < 1 ? 1 - E.w : E.z > 2900 ? E.w : -1, wide = cam.now.d > 2500, D = U.sunDir.value;
    let same = was[16] === st && Math.abs(was[17] - D.x) + Math.abs(was[18] - D.y) + Math.abs(was[19] - D.z) < 1e-4; for (let i = 0; i < 16; i++) if (Math.abs(was[i] - e[i]) > 1e-6 * Math.max(1, Math.abs(e[i]))) { same = false; break; } if (same) return; was.set(e); was[16] = st; was[17] = D.x; was[18] = D.y; was[19] = D.z;
    un.uEye.value.copy(c.position); const cx = c.position.x, cy = c.position.y, cz = c.position.z; for (const a of all) { a.off = a.era && st >= 0 && (a.era === 1) === (st === 1); a.on = wide && !a.off; a.m.count = a.on ? a.n : 0; }
    for (let i = 0; i < 6; i++) { const r = i >> 1, g = i & 1 ? -1 : 1, x = e[3] + g * e[r], y = e[7] + g * e[4 + r], z = e[11] + g * e[8 + r], w = e[15] + g * e[12 + r], l = Math.hypot(x, y, z); pl[i * 4] = x / l; pl[i * 4 + 1] = y / l; pl[i * 4 + 2] = z / l; pl[i * 4 + 3] = w / l; }
    for (const b of B) b.n = 0;
    if (!wide) {
      const d = cam.now.d, sh = d < 1060, sr = (window.app?.light?.r || d * .67) * 1.07 + 3, T = cam.target; Up.set(0, 1, 0); if (Math.abs(D.y) > .99) Up.set(1, 0, 0); Lx.copy(Up).cross(D).normalize(); Ly.copy(D).cross(Lx);
      for (const q of cells) {
        let v = 2; for (let i = 0; i < 24; i += 4) { const s = pl[i] * q.x + pl[i + 1] * q.y + pl[i + 2] * q.z + pl[i + 3]; if (s < -q.r) { v = 0; break; } if (s < q.r) v = 1; }
        const rx = q.x - T.x, ry = q.y - T.y, rz = q.z - T.z, si = sh && Math.abs(rx * Lx.x + ry * Lx.y + rz * Lx.z) < sr + q.r && Math.abs(rx * Ly.x + ry * Ly.y + rz * Ly.z) < sr + q.r; if (!v && !si) continue;
        for (let i = q.a; i < q.b; i++) {
          const era = TE[i]; if (era && st >= 0 && (era === 1) === (st === 1)) continue; const h = TH[i], x = TX[i], y = TY[i] + h * .5, z = TZ[i], S = set[TK[i]], r = h * .8, dx = x - cx, dy = TY[i] - cy, dz = z - cz, dd = dx * dx + dy * dy + dz * dz;
          let w = v > 0; if (v === 1) for (let j = 0; j < 24; j += 4) if (pl[j] * x + pl[j + 1] * y + pl[j + 2] * z + pl[j + 3] < -r) { w = false; break; }
          if (w) { const b = dd < 15129 * LQ && S[0].n < S[0].cap ? S[0] : dd < 384400 * LQ && S[1].n < S[1].cap ? S[1] : dd < 1e6 * LQ ? S[2] : S[5]; put(b, i); }
          if (si) { const ax = x - T.x, ay = y - T.y, az = z - T.z; if (Math.abs(ax * Lx.x + ay * Lx.y + az * Lx.z) < sr + r && Math.abs(ax * Ly.x + ay * Ly.y + az * Ly.z) < sr + r) { if (dd < 108900 * LQ && S[3].n < S[3].cap) put(S[3], i); if (dd > 62500 * LQ) put(S[4], i); } }
        }
      }
    }
    for (const b of B) { if (!b.cast) b.m.count = b.n; if (b.n) { b.M.clearUpdateRanges(); b.M.addUpdateRange(0, b.n * 16); b.M.needsUpdate = true; b.I.clearUpdateRanges(); b.I.addUpdateRange(0, b.n * 4); b.I.needsUpdate = true; } }
  }
  const grass = buildGrass(), parts = buildParts(); group.add(grass.mesh, parts.mesh);
  return {
    group, count: list.filter(t => t[4] < 2).length, countOld: list.filter(t => t[4] !== 1).length, list,
    season(w) { for (let k = 0; k < 9; k++) for (let t = 0; t < 2; t++) { const c = tone[k * 2 + t].setRGB(0, 0, 0); for (let i = 0; i < 4; i++) { const s = COL[k][i * 2 + t]; c.r += s.r * w[i]; c.g += s.g * w[i]; c.b += s.b * w[i]; } } const bare = w[3] > .5 ? 1 : 0; if (un.uBare.value !== bare) { un.uBare.value = bare; for (const b of B) if (b.l > 1) b.m.material = bare ? mat : matFar; for (const a of all) a.m.material = bare ? mat : matFar; } grass.season(w); parts.season(w); },
    tick(dt, t, cam) { pick(cam); grass.tick(cam); parts.tick(dt, t, cam); }
  };
}

// ───────── 풀: 카메라가 보는 둘레에만 깔리고 땅 그림을 보고 풀밭 위에만 남 ─────────
function buildGrass() {
  const group = new THREE.Group(), near = grassLayer(LOW ? 6000 : 15000, 64, 2), wide = grassLayer(LOW ? 7000 : 17000, 156, 1), up = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; group.add(near.mesh, wide.mesh);
  return { mesh: group, season() {}, tick(cam) { const d = cam.now.d, a = cam.now.az * Math.PI / 180, s = Math.sin(a), c = Math.cos(a); for (const [l, w] of [[near, 1 - up(66, 118, d)], [wide, up(56, 104, d) * (1 - up(165, 270, d))]]) { l.mesh.visible = w > .02; l.un.uC.value.set(cam.target.x + s * l.z * .12, cam.target.z + c * l.z * .12, l.z, w); } } };
}
function grassLayer(N, Z, seg) { // seg 1 = 멀리서 보는 층은 잎을 곧은 조각 하나로
  const g = new THREE.InstancedBufferGeometry(), P = [], A = [], I = []; // 한 포기 = 휜 잎 네 장
  for (let b = 0; b < 4; b++) { const a = b / 4 * TAU + .4, c = Math.cos(a), s = Math.sin(a), l = .75 + .25 * Math.sin(b * 7), w = .055, k = P.length / 3; for (const [t, ww] of seg === 1 ? [[0, 1.05], [1, .3]] : [[0, 1], [.5, .8], [1, .06]]) for (const sd of [-1, 1]) { const o = t * t * .42 * l; P.push(c * (.05 + o) - s * w * ww * sd, t * l, s * (.05 + o) + c * w * ww * sd); A.push(t); } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); if (seg > 1) I.push(k + 2, k + 3, k + 4, k + 4, k + 3, k + 5); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) o.set([rnd(), rnd(), rnd(), rnd()], i * 4); g.setAttribute('aI', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
  const un = { ...GU, uC: { value: new THREE.Vector4(0, 0, 120, 1) }, uReed: { value: 0 } };
  const mat = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
    key: 'grass', uniforms: un, vHead: `attribute float aT; attribute vec4 aI; uniform sampler2D g1, g2, g3, g4, o1; uniform vec4 uC; varying float vT; varying vec2 vR;
	float Dv( float v ) { return ( v * 255. - 128. ) / 25.4; } float hAt( vec2 p ) { return texture2D( uDem, ( ( p + 1000. ) / 5. + .5 ) / 401. ).r; }`,
    vMove: `vec2 w = ( aI.xy - .5 ) * uC.z; w += floor( ( uC.xy - w ) / uC.z + .5 ) * uC.z; vec2 uvg = ( w + 1000. ) / 2000.; vec4 e = texture2D( g3, uvg ), a = texture2D( g1, uvg ), b = texture2D( g2, uvg );
	float ok = smoothstep( .15, .6, Dv( e.r ) ) * step( Dv( b.r ), -.25 ) * step( Dv( b.g ), -.3 ) * step( max( Dv( a.r ), max( Dv( a.g ), Dv( a.b ) ) ), -.3 ) * step( Dv( e.b ), -.8 ) * step( Dv( b.b ), -.3 ); ok = max( ok, step( .3, Dv( e.g ) ) * step( Dv( b.r ), -.5 ) * step( Dv( a.g ), -.5 ) * step( Dv( a.r ), -.5 ) * .8 * step( .45, aI.w ) );
	float ek = oldK( w ); if ( ek > .5 ) { vec3 u = texture2D( o1, uvg ).rgb; ok = step( Dv( u.r ), -.4 ) * step( Dv( u.b ), -.4 ) * step( Dv( u.g ), -.25 ) * step( Dv( e.b ), -.8 ) * step( .25, aI.w ) * ( 1. - step( -.3, Dv( b.b ) ) * step( abs( w.x + 275. ), 130. ) * step( abs( w.y - 5. ), 185. ) ); } // 1796년: 흙길 · 마당 · 밭을 뺀 풀밭
	float ed = 1. - smoothstep( .36, .5, length( w - uC.xy ) / uC.z ), hh = ( .15 + .21 * aI.z ) * ok * ed * uC.w * ( 1. - uSnow * .6 ); float an = aI.w * 6.2832, cs = cos( an ), sn = sin( an ); vec3 gp = vec3( transformed.x * cs - transformed.z * sn, transformed.y, transformed.x * sn + transformed.z * cs ) * vec3( hh * 1.25, hh, hh * 1.25 );
	float gs = sin( uTime * 1.9 + dot( w, uWind.xy ) * .22 + aI.w * 2. ) * .5 + sin( uTime * 3.7 + dot( w, vec2( .7, .4 ) ) ) * .22 + .5; gp.xz += uWind.xy * aT * aT * gs * hh * .75 * uWind.z;
	transformed = gp + vec3( w.x, hAt( w ) - .02, w.y ); vT = aT; vR = aI.zw; if ( hh < .02 ) transformed = vec3( 0., -999., 0. );`,
    fHead: GLSL_G + 'varying float vT; varying vec2 vR;', fColor: 'hjAO = 1.; hjLeaf = .1 * vT; diffuseColor.rgb = grassCol( vWP.xz, 0. ) * ( .72 + .36 * vT ) * ( .84 + .28 * vR.y ); normal = normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ); snowAmt *= .6;'
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.receiveShadow = true;
  return { mesh, un, z: Z };
}

// ───────── 흩날림: 봄 꽃잎 · 여름 풀씨 · 가을 잎 · 겨울 눈 ─────────
const SC = new THREE.Color();
function buildParts() {
  const N = 1200, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) o.set([rnd(), rnd(), rnd(), rnd()], i * 4); g.setAttribute('aI', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
  const same = { uMix: { value: new THREE.Vector4(1, 0, 0, 0) }, uAmb: { value: C('#fff') } }, layer = () => { const un = { ...shared(), ...same, uB: { value: new THREE.Vector4(0, 0, 0, 100) }, uAmt: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aI; uniform vec4 uB, uMix; uniform vec3 uWind; uniform float uTime, uAmt; varying vec2 vU; varying vec3 vC; varying float vA;
	void main(){ float S = uB.w, snow = uMix.w, sp = mix( .9, 1.7, snow ) * ( .7 + .6 * aI.w ); vec3 p = aI.xyz * S; p.y -= uTime * sp; p.xz += uWind.xy * uTime * ( 1.3 + aI.w ) + vec2( sin( uTime * .9 + aI.w * 20. ), cos( uTime * .7 + aI.z * 20. ) ) * .8; vec3 c = uB.xyz; p = mod( p - c + S * .5, S ) - S * .5 + c;
	float ed = 1. - smoothstep( .34, .5, max( max( abs( p.x - c.x ), abs( p.z - c.z ) ), abs( p.y - c.y ) ) / S ); float keep = step( aI.x * .999, uMix.x * .8 + uMix.y * .1 + uMix.z * .55 + uMix.w ); vA = ed * uAmt * keep;
	float sz = mix( .2, .17, snow ) * ( .7 + .6 * aI.z ) * S / 100. * ( 1. + uMix.z * .7 ); float a = uTime * ( 1.5 + aI.w * 2. ) + aI.x * 30.; vec2 q = position.xy; vU = q * 2.; vec3 mv = ( viewMatrix * vec4( p, 1. ) ).xyz; mv.xy += mix( vec2( q.x * cos( a ), q.y * sin( a * .7 ) * .8 + q.x * sin( a ) * .4 ), q, snow ) * sz * 2.;
	vC = vec3( .98, .8, .85 ) * uMix.x + vec3( .96, .96, .82 ) * uMix.y + mix( vec3( .87, .55, .2 ), vec3( .8, .3, .16 ), step( .5, aI.w ) ) * uMix.z + vec3( 1. ) * uMix.w; gl_Position = projectionMatrix * vec4( mv, 1. ); }`,
    fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vA; uniform vec3 uAmb; void main(){ float r = length( vU ); if ( r > 1. || vA < .01 ) discard; gl_FragColor = vec4( vC * vC * uAmb, vA * smoothstep( 1., .5, r ) ); 
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; return { mesh, un }; }, two = [layer(), layer()], group = new THREE.Group(); group.add(two[0].mesh, two[1].mesh);
  return { mesh: group, season(w) { same.uMix.value.set(...w); }, tick(dt, t, cam) {
    const d = cam.now.d, all = Math.min(1, Math.max(0, (900 - d) / 350)) * .9, x = Math.min(3, Math.max(0, Math.log2(d * .9 / 40))), k = Math.min(2, Math.floor(x)), f = x - k, e = f * f * (3 - 2 * f);
    for (const [i, w] of [[k, 1 - e], [k + 1, e]]) { const l = two[i % 2], S = 40 * 2 ** i; l.un.uB.value.set(cam.target.x, cam.target.y + S * .3, cam.target.z, S); l.un.uAmt.value = all * w; l.mesh.visible = all * w > .01; }
    const q = same.uAmb.value, nb = U.night.value; q.copy(U.skyCol.value).multiplyScalar(.75).add(SC.copy(U.sunCol.value).multiplyScalar(.5)).multiplyScalar(1 - nb * .75); q.r += .15 * nb; q.g += .17 * nb; q.b += .23 * nb;
  } };
}
