// 도시 건물: 주택 · 빌라 · 상가 · 학교 · 시장 · 교회. 벽의 창과 가게는 그림 묶음(배열 텍스처), 옥상 물건과 간판은 도형
import { THREE, U, H, Geo, M, MAT, PAL, patch, hanok, mixHex, RISE, riseDepth, SURF, melt, LOW } from './core.js';
import { tileTone } from './hanok.js';
import { MARK } from './ground.js';
const TAU = Math.PI * 2, hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const CU = { uFac: { value: null }, uSign: { value: null }, uLitH: { value: 0 }, uLitS: { value: 0 } }; // 집 불빛 · 가게 불빛 비율

// ───────── 벽 그림 ─────────
const L = { wall: 0, wide: 1, small: 2, balcony: 3, ribbon: 4, office: 5, apt: 6, school: 7, stair: 8, house: 9, church: 10, shopA: 11, shopB: 12, diner: 13, piloti: 14, door: 15, gate: 16, cafe: 17, mart: 18, metal: 19, market: 20, tileWin: 21, fin: 22, twin: 23 };
function facades() {
  const S = 256, S2 = LOW ? 256 : 512, N = 24, out = new Uint8Array(S2 * S2 * 4 * N), cv = document.createElement('canvas'), mk = document.createElement('canvas'); cv.width = cv.height = mk.width = mk.height = S2;
  const c = cv.getContext('2d', { willReadFrequently: true }), m = mk.getContext('2d', { willReadFrequently: true }); c.scale(S2 / S, S2 / S); m.scale(S2 / S, S2 / S);
  const R = (x, y, w, h, col, a = 128) => { c.fillStyle = col; c.fillRect(x, y, w, h); m.fillStyle = `rgb(${a},${a},${a})`; m.fillRect(x, y, w, h); };
  const glass = (x, y, w, h, t = 0) => { const g = c.createLinearGradient(x, y, x + w * .4, y + h); g.addColorStop(0, t ? '#8fa9b8' : '#7f98a8'); g.addColorStop(.55, '#4f6676'); g.addColorStop(1, '#3f5463'); R(x, y, w, h, '#000', 255); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(x + w * .15, y); c.lineTo(x + w * .42, y); c.lineTo(x + w * .2, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h * .5); c.fill(); };
  // 틀 있는 창: 위쪽 안그늘, 아래 창턱
  const win = (x, y, w, h, n = 2, frame = '#f4f1ea') => { R(x - 7, y - 7, w + 14, h + 14, frame); glass(x, y, w, h); for (let i = 1; i < n; i++) R(x + w * i / n - 3, y, 6, h, frame); R(x, y, w, 7, 'rgba(20,28,36,.45)', 255); R(x - 12, y + h + 7, w + 24, 9, '#ded8cc'); R(x - 12, y + h + 16, w + 24, 5, 'rgba(0,0,0,.22)', 0); };
  const ac = (x, y) => { R(x, y, 44, 34, '#e9e8e3'); R(x + 5, y + 5, 26, 24, '#a9adae'); R(x + 9, y + 9, 18, 16, '#7f8587'); R(x, y + 34, 44, 5, 'rgba(0,0,0,.3)', 0); };
  const slab = () => { R(0, 250, S, 6, 'rgb(214,214,214)', 0); R(0, 0, S, 4, 'rgb(228,228,228)', 0); };
  const start = () => { c.clearRect(0, 0, S, S); c.fillStyle = '#fff'; c.fillRect(0, 0, S, S); m.fillStyle = '#000'; m.fillRect(0, 0, S, S); };
  const D = {
    wall: () => slab(),
    wide: () => { slab(); win(52, 74, 152, 104, 3); },
    small: () => { slab(); win(38, 82, 74, 78, 2); win(160, 82, 56, 60, 1); ac(166, 178); },
    balcony: () => { R(0, 246, S, 10, 'rgb(200,200,200)', 0); R(18, 46, 220, 190, '#efece4'); glass(26, 54, 204, 128); for (const x of [92, 160]) R(x, 54, 7, 128, '#efece4'); R(26, 54, 204, 9, 'rgba(20,28,36,.5)', 255); R(18, 186, 220, 48, '#c9ccca'); for (let x = 22; x < 236; x += 11) R(x, 186, 4, 48, '#8f9698'); R(14, 180, 228, 8, '#f3f1ea'); },
    ribbon: () => { slab(); R(0, 58, S, 120, '#d9d8d3'); glass(4, 66, 248, 104); for (const x of [84, 168]) R(x, 66, 6, 104, '#d9d8d3'); R(4, 66, 248, 8, 'rgba(20,28,36,.45)', 255); R(4, 98, 248, 4, '#d9d8d3'); },
    office: () => { glass(0, 0, S, S, 1); R(0, 196, S, 60, '#5d7180', 128); for (const x of [0, 85, 170]) R(x, 0, 6, S, '#c8cdcf'); R(0, 190, S, 7, '#c8cdcf'); R(0, 248, S, 8, '#c8cdcf'); },
    apt: () => { R(0, 240, S, 16, 'rgb(216,216,216)', 0); R(20, 40, 216, 190, '#f1eee7'); glass(28, 48, 200, 118); for (const x of [94, 162]) R(x, 48, 6, 118, '#f1eee7'); R(28, 48, 200, 9, 'rgba(20,28,36,.5)', 255); R(20, 172, 216, 56, '#dcdedb'); for (let x = 26; x < 232; x += 9) R(x, 172, 3, 56, '#a2a8a9'); R(0, 0, 10, S, 'rgb(226,226,226)', 0); },
    school: () => { slab(); win(18, 62, 220, 112, 4); R(0, 196, S, 10, 'rgb(205,205,205)', 0); },
    stair: () => { slab(); win(98, 40, 60, 70, 1); win(98, 160, 60, 56, 1); },
    house: () => { slab(); win(62, 82, 132, 96, 2, '#e8dfd0'); R(48, 62, 160, 12, 'rgb(190,190,190)', 0); },
    church: () => { slab(); for (const x of [70, 176]) { R(x - 26, 70, 52, 140, '#e8e2d4'); c.save(); glass(x - 19, 92, 38, 110); for (let i = 0; i < 5; i++) { c.fillStyle = ['#c98a5a', '#7fa0b8', '#c9b06a', '#8f6f9a', '#6fa08a'][i]; c.globalAlpha = .55; c.fillRect(x - 19, 92 + i * 22, 38, 22); } c.restore(); } },
    shopA: () => { R(0, 0, S, 60, 'rgb(226,226,226)', 0); R(8, 64, 240, 188, '#3d4448'); glass(16, 72, 140, 172, 1); glass(166, 72, 74, 172, 1); R(82, 72, 5, 172, '#3d4448'); R(160, 72, 6, 172, '#3d4448'); R(214, 150, 5, 34, '#d9dcdc'); R(16, 206, 140, 38, '#8d7a63', 255); R(0, 250, S, 6, '#8d8a84'); },
    shopB: () => { R(0, 0, S, 60, 'rgb(226,226,226)', 0); R(10, 64, 150, 188, '#b9bdbd'); for (let y = 66; y < 250; y += 9) R(10, y, 150, 3, '#969c9d'); glass(174, 76, 68, 168, 1); R(168, 68, 6, 184, '#6b5b4b'); R(242, 68, 6, 184, '#6b5b4b'); R(168, 68, 80, 8, '#6b5b4b'); },
    diner: () => { R(0, 0, S, 60, 'rgb(226,226,226)', 0); R(6, 62, 244, 190, '#7a573e'); glass(16, 84, 66, 118, 1); glass(92, 84, 66, 118, 1); glass(172, 76, 66, 168, 1); for (const x of [48, 124]) R(x, 84, 4, 118, '#7a573e'); R(16, 140, 142, 4, '#7a573e'); R(16, 210, 142, 34, '#916a4b'); R(6, 62, 244, 14, '#c98f5a'); for (let x = 12; x < 246; x += 30) R(x, 62, 15, 14, '#efe2c6'); },
    piloti: () => { R(0, 0, S, 34, 'rgb(214,214,214)', 0); R(0, 34, S, 222, '#3a3d3f'); R(0, 34, S, 26, '#2a2c2e'); R(104, 34, 34, 222, 'rgb(236,236,236)', 0); R(138, 34, 10, 222, 'rgb(180,180,180)', 0); R(14, 176, 82, 34, '#aeb4b8'); R(28, 152, 52, 28, '#5f6e78'); R(20, 208, 16, 16, '#1d1f20'); R(74, 208, 16, 16, '#1d1f20'); R(160, 178, 86, 32, '#d8d5cd'); R(176, 154, 52, 28, '#5f6e78'); R(168, 208, 16, 16, '#1d1f20'); R(224, 208, 16, 16, '#1d1f20'); R(0, 236, S, 20, '#8f8d87'); },
    door: () => { R(0, 0, S, 8, 'rgb(220,220,220)', 0); R(76, 52, 104, 200, '#d5cfc3'); R(86, 62, 84, 190, '#5f6d73'); glass(94, 72, 68, 120, 1); R(66, 40, 124, 14, '#b9b2a5'); win(20, 96, 34, 54, 1); R(200, 120, 34, 62, '#c9c3b7'); for (let y = 124; y < 178; y += 14) R(203, y, 28, 9, '#8f949a'); },
    gate: () => { win(28, 84, 92, 84, 2, '#e8dfd0'); R(156, 84, 74, 168, '#6b4a38'); R(162, 90, 62, 156, '#7d5843'); for (const y of [100, 172]) R(170, y, 46, 58, '#8d6750'); R(148, 70, 90, 14, 'rgb(196,196,196)', 0); },
    cafe: () => { R(0, 0, S, 52, 'rgb(230,230,230)', 0); R(6, 54, 244, 198, '#2f3335'); glass(14, 62, 228, 150, 1); R(128, 62, 5, 188, '#2f3335'); R(14, 108, 228, 4, '#2f3335'); R(14, 214, 110, 36, '#a57f5c'); glass(136, 150, 104, 100, 1); c.fillStyle = 'rgba(255,214,150,.35)'; c.fillRect(14, 62, 228, 150); R(40, 226, 58, 10, '#6f9150'); },
    mart: () => { R(0, 0, S, 50, 'rgb(230,230,230)', 0); R(4, 52, 248, 200, '#e9ebea'); glass(12, 70, 150, 176, 1); glass(170, 70, 74, 176, 1); R(4, 52, 248, 14, '#4d8a72'); R(4, 58, 248, 4, '#f1e6cf'); c.fillStyle = 'rgba(255,255,255,.4)'; for (let y = 110; y < 230; y += 24) c.fillRect(20, y, 134, 5); R(86, 70, 4, 176, '#e9ebea'); },
    metal: () => { for (let x = 0; x < S; x += 16) { R(x, 0, 8, S, 'rgb(236,236,236)', 0); R(x + 8, 0, 3, S, 'rgb(196,196,196)', 0); } win(88, 60, 80, 44, 2, '#d5d9da'); },
    market: () => { R(0, 0, S, 46, '#c96f4a'); for (let x = 0; x < S; x += 32) R(x, 0, 16, 46, '#efe3c9'); R(0, 46, S, 210, '#4a4038'); c.fillStyle = 'rgba(255,205,140,.35)'; c.fillRect(0, 46, S, 120); const F = ['#d9583c', '#e0a23c', '#7f9f4b', '#c9733f', '#e8d27a', '#8a4b5a', '#d98a8a', '#6f8f5a']; for (let i = 0; i < 8; i++) { R(i * 32 + 2, 168, 28, 26, '#b48a5a'); R(i * 32 + 4, 160, 24, 16, F[i]); R(i * 32 + 2, 206, 28, 28, '#a77d50'); R(i * 32 + 4, 198, 24, 16, F[(i * 3 + 2) % 8]); } },
    tileWin: () => { slab(); for (let y = 0; y < S; y += 32) R(0, y, S, 2, 'rgb(226,226,226)', 0); for (let x = 0; x < S; x += 64) R(x, 0, 2, S, 'rgb(226,226,226)', 0); win(40, 60, 72, 110, 1, '#cfd2d2'); win(146, 60, 72, 110, 1, '#cfd2d2'); },
    fin: () => { for (let x = 0; x < S; x += 32) { R(x, 0, 20, S, 'rgb(240,240,240)', 0); R(x + 20, 0, 12, S, 'rgb(150,150,150)', 0); } },
    twin: () => { slab(); win(30, 70, 80, 104, 2); win(146, 70, 80, 104, 2); }
  };
  for (const k in L) { start(); D[k](); const a = c.getImageData(0, 0, S2, S2).data, b = m.getImageData(0, 0, S2, S2).data, o = L[k] * S2 * S2 * 4; for (let i = 0; i < a.length; i += 4) { const y = S2 - 1 - (i / 4 / S2 | 0), x = i / 4 % S2, q = o + (y * S2 + x) * 4; out[q] = a[i]; out[q + 1] = a[i + 1]; out[q + 2] = a[i + 2]; out[q + 3] = b[i]; } }
  const t = new THREE.DataArrayTexture(out, S2, S2, N); t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}

// ───────── 간판 그림 ─────────
const WORDS = '통닭 분식 책방 꽃집 약국 카페 빵집 국수 칼국수 만두 떡집 방앗간 세탁소 미용실 철물점 안경 문구 사진관 한복 공방 찻집 과일 정육점 족발 순댓국 갈비 횟집 호프 노래방 당구장 피아노 태권도 치과 한의원 의원 부동산 슈퍼 옷가게 신발 시계 금은방 이불 그릇 가구 열쇠 인쇄소 화장품 도시락 김밥 냉면 커피 떡볶이 호떡 보리밥 두부 해장국 곱창 국밥 민박 자전거 전통주 도자기 기념품 수선'.split(' ');
function signs() {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 704; const c = cv.getContext('2d'), CO = [['#f4efe2', '#3a3a38'], ['#2f4d43', '#f3ead2'], ['#a9402f', '#fbf1dc'], ['#e6b54a', '#4a3320'], ['#34506f', '#f4f0e6'], ['#f7f4ec', '#a9402f'], ['#5d3b2a', '#f1dcae'], ['#efe9db', '#2f5a4d'], ['#434649', '#f4efe4'], ['#d98a5a', '#fff6e6']];
  WORDS.forEach((w, i) => { const x = i % 8 * 256, y = (i >> 3) * 64, k = CO[(i * 7 + (i >> 3) * 3) % CO.length]; c.fillStyle = k[0]; c.fillRect(x, y, 256, 64); c.strokeStyle = k[1]; c.globalAlpha = .35; c.lineWidth = 3; c.strokeRect(x + 5, y + 5, 246, 54); c.globalAlpha = 1; c.fillStyle = k[1]; c.font = `700 ${w.length > 3 ? 36 : 42}px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '4px'; c.fillText(w, x + 130, y + 34); });
  for (let i = 0; i < 24; i++) { const x = i % 8 * 256, y = 512 + (i >> 3) * 64; c.fillStyle = ACC[i % 4]; c.fillRect(x, y, 256, 64); c.fillStyle = '#fbf8f1'; c.font = '700 54px Pretendard, "Apple SD Gothic Neo", sans-serif'; c.letterSpacing = '0px'; c.fillText(String(101 + (i >> 2)), x + 128, y + 35); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

// 벽 네모를 쌓는 통: 처음부터 그래픽 메모리로 넘길 꼴의 배열에 적어서, 여는 시간과 쓰고 버리는 메모리를 줄임
class Walls {
  constructor() { this.k = 0; this.cap = 0; this.grow(64); }
  grow(c) { const T = (o, A, s) => { const a = new A(c * s); if (o) a.set(o); return a; }; this.p = T(this.p, Float32Array, 12); this.n = T(this.n, Int8Array, 16); this.c = T(this.c, Uint8Array, 16); this.u = T(this.u, Float32Array, 8); this.m = T(this.m, Float32Array, 8); this.a = T(this.a, Uint8Array, 16); this.cap = c; }
  add(ax, az, bx, bz, y0, y1, nx, nz, u0, u1, v0, v1, m0, m1, h0, col, lay, pat, sd) {
    if (this.k === this.cap) this.grow(this.cap * 2); const k = this.k++, { p, n, c, u, m, a } = this, r = col[0], g = col[1], b = col[2], X = Math.round(nx * 127), Z = Math.round(nz * 127); let i = k * 12;
    p[i] = p[i + 9] = ax; p[i + 1] = p[i + 4] = y0; p[i + 2] = p[i + 11] = az; p[i + 3] = p[i + 6] = bx; p[i + 5] = p[i + 8] = bz; p[i + 7] = p[i + 10] = y1;
    i = k * 8; u[i] = u[i + 6] = u0; u[i + 1] = u[i + 3] = v0; u[i + 2] = u[i + 4] = u1; u[i + 5] = u[i + 7] = v1; m[i] = m[i + 6] = m0; m[i + 1] = m[i + 3] = y0 - h0; m[i + 2] = m[i + 4] = m1; m[i + 5] = m[i + 7] = y1 - h0;
    i = k * 16; for (let e = i + 16; i < e; i += 4) { n[i] = X; n[i + 2] = Z; c[i] = r; c[i + 1] = g; c[i + 2] = b; c[i + 3] = 255; a[i] = lay; a[i + 1] = pat; a[i + 2] = sd; }
  }
  build() {
    const g = new THREE.BufferGeometry(), k = this.k, S = (n, a, s, z, norm) => g.setAttribute(n, new THREE.BufferAttribute(a.slice(0, k * 4 * s), z, norm)), I = new (k * 4 > 65535 ? Uint32Array : Uint16Array)(k * 6);
    S('position', this.p, 3, 3); S('normal', this.n, 4, 4, true); S('color', this.c, 4, 4, true); S('uv', this.u, 2, 2); S('aM', this.m, 2, 2); S('aC', this.a, 4, 4, false);
    for (let i = 0, q = 0, v = 0; i < k; i++, q += 6, v += 4) { I[q] = I[q + 3] = v; I[q + 1] = v + 1; I[q + 2] = I[q + 4] = v + 2; I[q + 5] = v + 3; }
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  }
}

const wallMat = (ml, far) => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { // ml 나타나고 사라지는 거리, far 멀리서만 쓰는 간단한 벽
  key: 'city' + (ml ? 'M' : '') + (far ? 'F' : ''), uniforms: ml ? { ...CU, uMl: { value: new THREE.Vector4(...ml) } } : CU, defines: far ? { FARW: 1 } : {}, vMove: RISE.now, vHead: 'attribute vec4 aC; attribute vec2 aM; varying vec4 vC4; varying vec2 vM, vF;', vTail: 'vC4 = aC; vM = aM; vF = uv;',
  fHead: (ml ? 'uniform vec4 uMl;' : '') + SURF + 'precision highp sampler2DArray; uniform sampler2DArray uFac; uniform float uLitH, uLitS; varying vec4 vC4; varying vec2 vM, vF;', fBase: 'vec3 tint = lin( vColor.rgb );',
  fColor: (ml ? '{ float md = distance( cameraPosition, vWP ), mr = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); if ( smoothstep( uMl.x, uMl.y, md ) <= mr || smoothstep( uMl.z, uMl.w, md ) > mr ) discard; }' : '') + `
	float lay = floor( vC4.x + .5 ), pt = vC4.y, sd = vC4.z; vec4 t = texture( uFac, vec3( vF, lay ) ); float f = max( fwidth( vM.x ), fwidth( vM.y ) ), nr = 1. - smoothstep( .03, .1, f ), rev = 0.;
	vec3 V = normalize( cameraPosition - vWP ), Tw = vec3( wN.z, 0., - wN.x ); vec3 vt = vec3( dot( V, Tw ), V.y, max( .22, dot( V, wN ) ) ), lt = vec3( dot( uSunDir, Tw ), uSunDir.y, dot( uSunDir, wN ) ); vec2 pg = vF; const vec2 PM = vec2( 1. / 3.4, 1. / 3.2 );
	#ifndef FARW
	if ( nr > 0. && t.a > .7 ) { // 유리는 벽보다 17cm 안쪽: 비스듬히 보면 창틀 옆면이 보이고, 햇빛이 비스듬하면 그늘이 짐
		pg = vF - vt.xy / vt.z * .17 * PM * nr; vec4 t2 = texture( uFac, vec3( pg, lay ) ); if ( t2.a > .7 ) t = t2; else { rev = 1.; t = vec4( t2.rgb * .62, .5 ); }
		if ( rev < .5 && lt.z > .02 ) { vec2 so = lt.xy / max( .1, lt.z ) * .17 * PM; float k = step( .7, texture( uFac, vec3( pg + so, lay ) ).a ) + step( .7, texture( uFac, vec3( pg + so * .72, lay ) ).a ) + step( .7, texture( uFac, vec3( pg + so * 1.25, lay ) ).a ); hjSelf = mix( 1., .1 + .3 * k, nr ); }
	}
	#endif
	vec3 tl = lin( t.rgb );
	vec2 brk = vec2( 0. ); vec3 w = tint; float n2 = texture2D( uNoise, vM / 17. + sd * .13 ).r, n3 = texture2D( uNoise, vM / 2.3 ).b;
	float old = h21( vec2( sd, 3.7 ) ); // 건물마다 다른 낡은 정도
	#ifdef FARW
	w *= .93 + .1 * n2;
	#else
	if ( pt < .5 ) w *= .93 + .1 * n2 + .05 * n3;
	else if ( pt < 1.5 ) { float k = 1. - smoothstep( .03, .13, f ), r = floor( vM.y / .13 ); vec2 q = vec2( fract( vM.x / .42 + .5 * mod( r, 2. ) ), fract( vM.y / .13 ) ); w *= mix( 1., .84 + .3 * h21( vec2( floor( vM.x / .42 + .5 * mod( r, 2. ) ), r ) ), k ); float j = min( min( q.x, 1. - q.x ) * .42, min( q.y, 1. - q.y ) * .13 ); w = mix( w, w * 1.18 + .05, k * .7 * ( 1. - smoothstep( .003, .014 + f * .7, j ) ) ); w *= .9 + .2 * n2; brk = edgeG( q, vec2( .42, .13 ), .012 ) * .7 + ( vec2( h21( floor( vM.xy / vec2( .42, .13 ) ) ), h21( floor( vM.yx / vec2( .13, .42 ) ) ) ) - .5 ) * .16; }
	else { float k = 1. - smoothstep( .06, .3, f ); vec2 q = abs( fract( vM / vec2( .9, .6 ) ) - .5 ); w *= 1. - .12 * k * smoothstep( .47, .5, max( q.x, q.y ) ); w *= .95 + .08 * n2; }
	#endif
	float msk = t.a, isW = 1. - smoothstep( .15, .4, msk ), gl = smoothstep( .7, .92, msk );
	w *= mix( .62, 1., smoothstep( - .3, 2.4, vM.y ) ) * mix( 1., .9, smoothstep( .55, .7, texture2D( uNoise, vec2( vM.x / 1.7 + sd * .31, vM.y / 26. ) ).b ) * ( .35 + .75 * old ) ); // 바닥 그늘과 빗물 자국
	w *= mix( 1., .9, smoothstep( .52, .74, n2 ) * old * old ); { float lw = dot( w, vec3( .3, .59, .11 ) ); w = mix( w, vec3( lw ) * vec3( 1.02, 1., .965 ), .15 * old ); } // 오래된 집은 색이 바래고 얼룩이 큼
	vec3 c = mix( tl, w * tl, isW );
	vec2 cell = floor( pg + vec2( .0001 ) ); float rn = h21( cell + sd * 7.3 ), r2 = h21( cell * 1.7 + sd * 3.1 );
	float shop = step( 10.5, lay ) * step( lay, 18.5 ) + step( 19.5, lay ) * step( lay, 20.5 ), rt = mix( uLitH, uLitS, shop ), lit = step( rn, rt ), blurW = smoothstep( .25, .9, max( fwidth( vF.x ), fwidth( vF.y ) ) ); lit = mix( lit, rt, blurW );
	// 창 안의 방: 바닥 · 천장 · 안벽을 눈길 따라 찾음. 아래쪽은 가게 진열
	vec3 rm = vec3( 0. ); float rk = 0., cur = 0.;
	#ifndef FARW
	rk = nr * gl * ( 1. - blurW ); if ( rk > .01 ) { vec3 d = - vec3( vt.xy * PM, vt.z / ( shop > .5 ? 5.5 : 4. ) ), q0 = vec3( fract( pg ), 1. ), t1 = ( vec3( greaterThan( d, vec3( 0. ) ) ) - q0 ) / d; float k = min( t1.x, min( t1.y, t1.z ) ); vec3 h = q0 + d * k; float back = step( t1.z, min( t1.x, t1.y ) + 1e-4 ), up = step( t1.y, min( t1.x, t1.z ) ) * step( 0., d.y ), dn = step( t1.y, min( t1.x, t1.z ) ) * step( d.y, 0. );
		vec3 wc = mix( lin( vec3( .82, .76, .66 ) ), lin( vec3( .7, .74, .74 ) ), rn ); rm = wc * ( .5 + .5 * h.z ) * mix( .8, 1., back ); rm = mix( rm, lin( vec3( .93, .9, .84 ) ), up ); rm = mix( rm, lin( mix( vec3( .5, .4, .3 ), vec3( .62, .6, .57 ), r2 ) ), dn );
		float fu = h21( vec2( floor( h.x * 5. ), floor( h.y * 5. ) ) + cell + sd ), sh2 = back * step( h.y, .62 ); rm = mix( rm, mix( lin( vec3( .45, .33, .24 ) ), lin( vec3( .5 + .45 * fu, .45 + .3 * r2, .35 + .4 * fract( fu * 7. ) ) ), shop * .8 ), sh2 * step( .35, fu ) * mix( .5, .85, shop ) ); rm *= .55 + .7 * smoothstep( 1., .0, distance( h, vec3( .5, .95, .45 ) ) ); }
	cur = step( .58, r2 ) * step( lay, 10.5 ); float cx = fract( pg.x ); cur *= step( .5, r2 ) * ( step( cx, .36 + .3 * fract( r2 * 9. ) ) + step( .72, cx ) ); cur = min( 1., cur ) * nr; // 커튼
	c = mix( c, mix( c * .5, rm * .34, .8 ), rk ); c = mix( c, lin( vec3( .86, .82, .74 ) ) * ( .72 + .28 * sin( pg.x * 90. ) ) * .62, gl * cur );
	#endif
	diffuseColor.rgb = c; if ( gl > .004 ) { vec3 Rf = reflect( - V, wN ); float fr = .2 + .72 * pow( 1. - max( 0., dot( V, wN ) ), 3. );
	{ float ho = .02 + .1 * textureLod( uNoise, vec2( atan( Rf.x, Rf.z ) * 1.9 + vWP.x * .004, .3 ), 0. ).b; vec3 en = mix( mix( uSkyCol * vec3( .56, .56, .55 ), uSkyCol * vec3( .8, .81, .82 ), smoothstep( - .3, ho, Rf.y ) ), mix( uSkyCol * 1.08, uSkyCol * vec3( .66, .8, 1. ), smoothstep( .1, .8, Rf.y ) ), smoothstep( ho, ho + .03, Rf.y ) ); en *= 1. + ( h21( cell * 3.1 + sd ) - .5 ) * .2; diffuseColor.rgb = c * ( 1. - gl * fr ); totalEmissiveRadiance += en * gl * fr * .82 * ( 1. - uNight * .86 ); } } // 유리에 비친 하늘과 맞은편 지붕선
	snowAmt *= .5; if ( pt > .5 && pt < 1.5 && isW > .5 && f < .05 ) { frame( vM ); wN = tilt( wN, brk * ( 1. - smoothstep( .012, .05, f ) ) ); normal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz ); }
	if ( uLamp > .001 && gl > .004 ) { vec3 warm = mix( vec3( 1., .62, .27 ), mix( vec3( 1., .76, .45 ), vec3( .84, .92, 1. ), step( .9, r2 ) ), step( .45, r2 ) ); warm = mix( warm, vec3( 1., .7, .38 ), blurW );
	totalEmissiveRadiance += warm * gl * lit * uLamp * mix( .4 + .95 * pow( h21( cell + 9.1 ), 1.6 ), 1.25, blurW ) * mix( vec3( .7 + .5 * tl.g ), rm * 2.1 + .12, rk ) * ( 1. - .45 * cur ) * 1.12; }
	gls = gl * ( 1. - uNight );`,
  fOut: 'if ( gls > .01 && hjSun > .02 ) { vec3 V = normalize( cameraPosition - vWP ); outgoingLight += uSunCol * pow( max( 0., dot( reflect( - V, normalize( ( vec4( normal, 0. ) * viewMatrix ).xyz ) ), uSunDir ) ), 160. ) * gls * 2.6 * hjSun; }'
});

// 위에서 볼 때 안쪽으로 d만큼 줄인 바닥 모양(꼭짓점 수 유지). 찌그러지면 null
function inset(P, d) {
  const n = P.length, o = []; let A = 0, B = 0;
  for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
  const sg = Math.sign(A);
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n]; let u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; const lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1; u = [u[0] / lu, u[1] / lu]; v = [v[0] / lv, v[1] / lv];
    const n1 = [-u[1] * sg, u[0] * sg], n2 = [-v[1] * sg, v[0] * sg], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], s = Math.min(3, 1 / Math.max(.2, k)) * d; o.push([b[0] + (n1[0] + n2[0]) * s, b[1] + (n1[1] + n2[1]) * s]);
  }
  for (let i = 0; i < n; i++) { const p = o[i], q = o[(i + 1) % n]; B += p[0] * q[1] - q[0] * p[1]; }
  return Math.sign(B) === sg && Math.abs(B) > Math.abs(A) * .35 ? o : null;
}
const obb = P => { let best = null; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) return; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { const s = p[0] * u[0] + p[1] * u[1], t = -p[0] * u[1] + p[1] * u[0]; x0 = Math.min(x0, s); x1 = Math.max(x1, s); y0 = Math.min(y0, t); y1 = Math.max(y1, t); } const A = (x1 - x0) * (y1 - y0); if (!best || A < best.A) best = { A, u, w: x1 - x0, d: y1 - y0, c: [(x0 + x1) / 2 * u[0] - (y0 + y1) / 2 * u[1], (x0 + x1) / 2 * u[1] + (y0 + y1) / 2 * u[0]] }; }); return best; };

const TINTS = {
  0: ['#c08b76', '#cfa48d', '#e8dbc6', '#f0e8d9', '#b07a66', '#dcc6af', '#eadfcc', '#d6cfc2'], 1: ['#c48f78', '#b27b68', '#cfa892', '#e6d9c3', '#efe8dc', '#dfd6c9', '#d1cabf', '#bba495', '#eae3d8', '#d9c4ad', '#a37463', '#cbc0b1'],
  2: ['#ebe6dc', '#ddd6ca', '#cfc9be', '#e2d3be', '#c4c1b9', '#d2c0ad', '#f0ece4', '#aeb1b3', '#c9977f', '#a59f97', '#c2ad98'], 3: ['#e4e4e0', '#d2d5d5', '#c2c8cb', '#ddd6ca', '#e9e4da'], 4: ['#f6f3ec', '#f1ede5'], 5: ['#dfc6a9', '#e9dcc5', '#c9987c', '#e4ddcf'], 6: ['#efe7d6'], 7: ['#d8cdbd'], 8: ['#efe8dc', '#cb9078', '#e4dccd'], 9: ['#a9bcc6', '#c9cfd1', '#9cb1c0', '#d3c8b4', '#bcc6bb'], 10: ['#dcd9d1', '#cfc8ba', '#c5c7c5']
};
const ROOFS = ['#8dae9c', '#9cb8a9', '#7c9f8c', '#aabfb2', '#d0cabd', '#c2bdb1', '#dbd5c8', '#b3b0a7', '#cdc5b6', '#d6d0c3', '#c29a85', '#a8b3b2']; // 바랜 초록 방수 · 콘크리트 · 시멘트
const BIGR = ['#c9c5ba', '#b9b8b0', '#d1cabb', '#bfbeb5', '#a3b3a8']; // 큰 건물 옥상
const ACC = ['#7d9a93', '#b08a68', '#74899c', '#a39a86']; // 아파트 단지마다 다른 띠 색

// 큰 건물 옥상: 설비 칸(가림막 · 공조기 · 냉각탑) · 덕트 · 천창 · 태양광 · 옥탑 · 점검길. T 가까이, mid 중간, far 멀리
function bigRoof({ T, mid, far, b, an, inP, yt, kind, area, r, rc, tint, iw, id, fl, gear }) {
  const lo = id > iw, A = an + (lo ? Math.PI / 2 : 0), hw = (lo ? id : iw) - .4, hd = (lo ? iw : id) - .4, q = (x, z) => lo ? inP(z, -x) : inP(x, z), wall = '#' + tint.map(v => v.toString(16).padStart(2, '0')).join('');
  const fit = (x, z, w, d) => { for (const i of [-1, -.33, .33, 1]) for (const j of [-1, 0, 1]) if (!q(x + i * (w / 2 + .5), z + j * (d / 2 + .5))) return false; return true; }, used = [];
  const old = []; if (kind <= 3) { const sx = r(50) < .5 ? -1 : 1, sz = r(51) < .5 ? -1 : 1, pz = sz * (id - .9); old.push([sx * (iw - 1.1), pz, 2.6], [-sx * (iw - .9), pz * .8, 1.6]); for (let k = 0; k < 6; k++) old.push([(r(56 + k) - .5) * iw * 1.5, -pz * .85, 1]); if (r(70) < .17) old.push([0, -pz * .15, 3.6]); } // 이미 놓인 작은 것
  const free = (x, z, w, d) => { const X = lo ? z : x, Z = lo ? -x : z, W = lo ? d : w, D = lo ? w : d; return fit(x, z, w, d) && !used.some(u => Math.abs(u[0] - x) < (u[2] + w) / 2 + .4 && Math.abs(u[1] - z) < (u[3] + d) / 2 + .4) && !old.some(o => Math.abs(o[0] - X) < W / 2 + o[2] && Math.abs(o[1] - Z) < D / 2 + o[2]); };
  const put = (x, z, w, d, f, big = true) => { if (!free(x, z, w, d)) return false; used.push([x, z, w, d]); gear.push([lo ? z : x, lo ? -x : z, Math.hypot(w, d) / 2, lo ? d : w, lo ? w : d, f === hut ? 3.18 : f === mech ? 2.6 : 1.2]); for (const [G, l] of big ? [[T, 0], [mid, 1], [far, 2]] : [[T, 0], [mid, 1]]) { G.push(b.c[0], yt, b.c[1], A).push(x, 0, z); f(G, l); G.pop().pop(); } return true; };
  const ME = { c: '#b9bcb8', m: M.metal }, DK = { c: '#6f7674', m: M.metal }, sd = r(301) < .5 ? -1 : 1, se = r(302) < .5 ? -1 : 1;
  // 옥탑: 계단과 승강기
  const hut = (G, l) => { G.box(5.4, 3, 4.2, { c: wall, m: M.plaster, topO: { c: rc, m: M.roof } }); if (l) return; G.push(0, 3, 0).box(5.8, .18, 4.6, { c: mixHex(wall, '#8b8880', .3) }).pop(); G.push(1.3, .05, 2.12).box(1, 2, .08, { c: '#6d7b80', m: M.metal }).pop(); G.push(-1.2, 1.5, 2.12).box(1.3, .8, .06, { c: '#56707e', m: M.glass }).pop(); G.push(1.3, 2.3, 2.5).box(1.7, .1, .9, { c: '#a7a59d' }).pop(); };
  for (const [x, z] of [[-sd * (hw - 3.4), se * (hd - 2.9)], [-sd * (hw - 3.4), 0], [-sd * hw * .5, se * (hd - 2.9)], [0, 0]]) if (put(x, z, 5.4, 4.2, hut)) break;
  // 설비 칸
  const zw = Math.min(15, Math.max(8, hw * .7)), zd = Math.min(9.5, Math.max(5.5, hd * 1.15)), nu = Math.max(1, Math.floor((zw - 1.6) / 3.6)), two = zd > 7.6, tw = r(303) < .55;
  const mech = (G, l) => {
    if (l < 2) for (const [x, z, w, d] of [[0, zd / 2, zw, .14], [0, -zd / 2, zw, .14], [zw / 2, 0, .14, zd], [-zw / 2, -zd * .18, .14, zd * .64]]) { G.push(x, .25, z).box(w, 1.75, d, { c: '#a9afab', m: M.metal }).pop(); if (!l) for (let y = .5; y < 1.9; y += .3) G.push(x, y, z).box(w + (w > d ? 0 : .06), .07, d + (w > d ? .06 : 0), { c: '#8e9692', m: M.metal }).pop(); }
    for (const s of two ? [-1, 1] : [0]) for (let k = 0; k < nu; k++) { const x = (k - (nu - 1) / 2) * 3.6, z = s * zd * .24; if (tw && s >= 0 && k === nu - 1) { G.push(x, .3, z).cyl(1.25, 1.12, 2.3, l ? 8 : 16, { c: '#c3cbc9', m: M.metal, top: false }).push(0, 2.3, 0).cyl(1.12, 1.12, .02, l ? 8 : 16, { c: '#4d5554' }).pop().pop(); continue; }
      G.push(x, .2, z).box(2.7, 1.5, 1.7, ME); if (!l) { G.push(0, .25, .86).box(2.3, .95, .03, DK).pop(); for (const e of [-.62, .62]) G.push(e, 1.5, 0).cyl(.5, .5, .1, 12, DK).pop(); G.push(0, -.2, 0).box(2.9, .2, 1.9, { c: '#8f8d85' }).pop(); } G.pop(); }
  };
  let mx = null; for (const [x, z] of [[sd * (hw - zw / 2 - 1), -se * (hd - zd / 2 - .8)], [sd * (hw - zw / 2 - 1), 0], [sd * hw * .4, 0], [0, 0], [-sd * hw * .4, 0]]) if (put(x, z, zw, zd, mech)) { mx = [x, z]; break; }
  // 덕트: 설비 칸에서 길게 뻗음
  if (mx && hw > 11) { const len = Math.min(26, hw * 1.05), x = mx[0] - Math.sign(mx[0] || 1) * (zw / 2 + len / 2 + .5); for (const z of [mx[1], mx[1] + 1.6, mx[1] - 1.6]) if (put(x, z, len, .8, (G, l) => { G.push(0, .35, 0).box(len, .62, .78, ME); if (!l) for (let u = -len / 2 + 1; u < len / 2; u += 2.4) G.push(u, -.01, 0).box(.08, .66, .84, { c: '#989e9b', m: M.metal }).push(0, -.35, 0).box(.12, .36, .7, DK).pop().pop(); G.pop(); }, false)) break; }
  // 천창 줄 또는 태양광 줄
  const solar = r(304) < (kind === 5 ? .7 : .45), rows = Math.min(solar ? 5 : 3, Math.max(1, Math.floor(hd * 1.7 / (solar ? 2.9 : 4.6)))), cw = solar ? 2.12 : 3.6;
  for (let j = 0; j < rows; j++) { const z = (j - (rows - 1) / 2) * (solar ? 2.9 : 4.6); let run = 0, x0 = 0; const n = Math.floor(hw * 1.86 / cw), flush = () => { if (run > 1) { const w = run * cw, c = x0 + w / 2, k = run; put(c, z, w - .3, solar ? 1.9 : 2, (G, l) => {
        if (solar) { for (let i = 0; i < (l ? 1 : k); i++) { const a = l ? -w / 2 : -w / 2 + i * cw, e = l ? w / 2 : a + cw - .07; G.face([[a, .3, .85], [e, .3, .85], [e, 1.15, -.75], [a, 1.15, -.75]], { c: '#3d5872', m: M.plain }); G.face([[e, .26, .85], [a, .26, .85], [a, 1.11, -.75], [e, 1.11, -.75]], { c: '#8a8f92' }); if (!l) G.push(a + cw / 2, 0, -.55).box(.07, 1, .07, DK).pop(); } }
        else for (let i = 0; i < k; i++) { const a = -w / 2 + i * cw + .35, e = a + cw - .7, g = { c: '#7fa0ad', m: M.glass }; G.push((a + e) / 2, 0, 0).box(e - a, .4, 2, { c: '#d2cfc6' }).pop(); G.face([[a, .4, 1], [e, .4, 1], [e, 1.05, 0], [a, 1.05, 0]], g).face([[e, .4, -1], [a, .4, -1], [a, 1.05, 0], [e, 1.05, 0]], g); for (const [p, s] of [[a, -1], [e, 1]]) G.face(s > 0 ? [[p, .4, 1], [p, .4, -1], [p, 1.05, 0]] : [[p, .4, -1], [p, .4, 1], [p, 1.05, 0]], { c: '#c4c2ba' }); } }); } run = 0; };
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * cw; if (Math.abs(x) < hw * .93 && free(x, z, cw, 2)) { if (!run) x0 = x - cw / 2; run++; if (run * cw > 17) flush(); } else flush(); } flush(); }
}
// 교회: 낮은 옆 칸(평지붕) 위로 높은 본당(맞배지붕과 위쪽 창), 앞쪽에 종탑. 바닥 모양이 네모가 아니어도 지붕이 벽 밖으로 삐져나오지 않게 본당을 안쪽에 맞춤
function church({ P, area, yt, H0, T, roofs, tint, r }) {
  const b = obb(P), n = P.length; let w = b.w, d = b.d, an = Math.atan2(-b.u[1], b.u[0]); if (d > w) { [w, d] = [d, w]; an += Math.PI / 2; } const c = Math.cos(an), s = Math.sin(an);
  const inP = (x, z) => { const X = b.c[0] + c * x + s * z, Z = b.c[1] - s * x + c * z; let k = false; for (let i = 0, j = n - 1; i < n; j = i++) { const p = P[i], q = P[j]; if ((p[1] > Z) !== (q[1] > Z) && X < (q[0] - p[0]) * (Z - p[1]) / (q[1] - p[1]) + p[0]) k = !k; } return k; };
  const wall = '#' + tint.map(v => v.toString(16).padStart(2, '0')).join(''), trim = mixHex(wall, '#ffffff', .45), tc = ['#626d77', '#7d5f52', '#66786f'][Math.floor(r(9) * 2.999)], dark = mixHex(tc, '#20242a', .35), To = { c: tc, m: M.tile }, Wo = { c: wall, m: M.plaster }, Gl = { c: '#48606f', m: M.glass };
  let k = .97, D = Math.min(d * .66, 11.5); const W0 = w, ok = () => [-1, -.5, 0, .5, 1].every(i => [-1, 1].every(j => inP(i * W0 / 2 * k, j * D / 2))); while (k > .5 && !ok()) { k -= .06; D *= .97; }
  const W = W0 * k, ch = 2.3, rs = D * .46, ov = .45, W2 = W / 2 + ov * .6, D2 = D / 2 + ov, sl = Math.hypot(D2, rs + .2), tw = Math.min(4.4, Math.max(3, D * .42)), tx = -W / 2 + tw * .42, th = ch + rs + 4.6, seg = Math.max(2, Math.floor((W - tw) / 2.7));
  const Q = inset(P, .3) || P;
  roofs.forEach((G, far) => {
    G.prism(P, yt - .3, yt + .32, { c: trim, m: M.plaster, topO: { c: trim, m: M.concrete } }); G.prism(Q, yt, yt + .34, { c: '#bdb9ae', m: M.roof, side: false });
    G.push(b.c[0], yt, b.c[1], an);
    G.push(0, .2, 0).box(W, ch, D, { ...Wo, top: false }).pop();
    const y = ch + .1, A = [-W2, y - .2, D2], B = [W2, y - .2, D2], E = [W2, y - .2, -D2], F = [-W2, y - .2, -D2], R1 = [-W2, y + rs, 0], R2 = [W2, y + rs, 0], uv = [[-W2, 0], [W2, 0], [W2, sl], [-W2, sl]];
    G.face([A, B, R2, R1], To, uv).face([E, F, R1, R2], To, uv).face([F, E, B, A], { c: '#a59a8a' }); G.bar(R1, R2, .26, .2, { c: dark });
    for (const e of [1, -1]) { const x = e * W / 2, q = [[x, y - .1, e * D / 2], [x, y - .1, -e * D / 2], [x, y + rs - .2, 0]]; G.face(q, Wo); }
    for (const e of [1, -1]) for (let i = 0; i < seg; i++) { const x = tx + tw / 2 + (W / 2 - tx - tw / 2) * (i + .5) / seg; if (!far) G.push(x, .95, e * (D / 2 + .02)).box(1.35, 1.25, .08, { c: trim }).pop(); G.push(x, 1.05, e * (D / 2 + .06)).box(1.05, 1.05, .06, Gl).pop(); }
    // 종탑
    G.push(tx, -H0 - .5, 0); G.box(tw, H0 + th, tw, Wo); const y1 = H0 + th; G.push(0, y1, 0).box(tw + .5, .4, tw + .5, { c: trim }).pop(); if (!far) G.push(0, y1 - 3.9, 0).box(tw + .24, .24, tw + .24, { c: trim }).pop();
    for (let i = 0; i < 4; i++) { G.push(0, 0, 0, i * Math.PI / 2); G.push(0, y1 - 3.2, tw / 2 + .02).box(tw * .42, 2.3, .06, { c: '#3c4248' }).pop(); if (!far) for (let j = 0; j < 5; j++) G.push(0, y1 - 3.05 + j * .44, tw / 2 + .09).box(tw * .42, .12, .1, { c: trim }).pop(); G.pop(); }
    G.push(0, y1 + .4, 0, Math.PI / 4).cyl(tw * .74, .08, tw * 1.35, 4, { c: tc, m: M.tile, top: false }).pop(); G.push(0, y1 + .4 + tw * 1.35 - .1, 0).box(.2, 2.3, .2, { c: '#d9604f', glow: 1 }).push(0, 1.4, 0).box(1.3, .2, .2, { c: '#d9604f', glow: 1 }).pop().pop(); G.pop();
    G.pop();
  });
  // 가까이서 보이는 것: 맞배 벽의 둥근 창, 옆 지붕의 물홈통 · 실외기
  T.push(b.c[0], yt, b.c[1], an); T.push(W / 2 + .05, ch + rs * .38, 0, Math.PI / 2); T.push(0, -.8, 0).box(1.9, 1.9, .06, { c: trim }).pop().push(0, -.65, .03).box(1.55, 1.55, .06, Gl).pop(); T.pop();
  for (const e of [1, -1]) { const z = e * (D / 2 + (d - D) / 4); for (const f of [-.2, .15]) if (d - D > 3 && inP(W * f + 1, z) && inP(W * f - 1, z)) T.push(W * f, .34, z).box(1.5, .9, .7, { c: '#cfd1cc', m: M.metal }).push(0, .1, .36).box(.9, .7, .03, { c: '#7c8381' }).pop().pop(); }
  T.pop();
}
// 주차 칸 · 학교 운동장: 바닥 선과 축구 골대
function yards(d) {
  const g = new Geo(), W = { c: '#efece2', m: M.plain }, S = { c: '#fffaf0', m: M.plain }, up = .05, v = (x, z) => [x, H(x, z) + up, z];
  const seg = (a, b, w, o) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .05) return; const n = Math.ceil(l / 5), nx = -dz / l * w / 2, nz = dx / l * w / 2; for (let i = 0; i < n; i++) { const p = [a[0] + dx * i / n, a[1] + dz * i / n], q = [a[0] + dx * (i + 1) / n, a[1] + dz * (i + 1) / n]; g.face([v(p[0] + nx, p[1] + nz), v(q[0] + nx, q[1] + nz), v(q[0] - nx, q[1] - nz), v(p[0] - nx, p[1] - nz)], o, undefined, [0, 1, 0]); } };
  for (const [x0, z0, x1, z1, dx, dz, n] of d.lots || []) { seg([x0, z0], [x1, z1], .11, W); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; seg([x, z], [x + dx, z + dz], .11, W); } }
  const G = new THREE.Group(), gp = new Geo();
  for (const [cx, cz, ry, L, D] of d.field || []) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (x, z) => [cx + c * x + s * z, cz - s * x + c * z], ln = (P, w = .17) => { for (let i = 0; i < P.length - 1; i++) seg(at(...P[i]), at(...P[i + 1]), w, S); }, track = L > D * 1.12 && D > 32, lanes = track ? 4 : 0, R0 = D / 2 - .6;
    for (let k = 0; k <= lanes && track; k++) { const R = R0 - k * 1.1, h = L / 2 - .6 - R0, P = []; for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 + Math.PI * i / 18; P.push([h + Math.cos(a) * R, Math.sin(a) * R]); } for (let i = 0; i <= 18; i++) { const a = Math.PI / 2 + Math.PI * i / 18; P.push([-h + Math.cos(a) * R, Math.sin(a) * R]); } P.push(P[0]); ln(P); }
    const fw = (track ? L - 13 : L * .9) / 2, fd = (track ? D - 13 : D * .82) / 2, pw = Math.min(8, fw * .3), pd = Math.min(11, fd * .62), cr = Math.min(6, fd * .36), ring = []; for (let i = 0; i <= 24; i++) ring.push([Math.cos(i / 24 * TAU) * cr, Math.sin(i / 24 * TAU) * cr]);
    ln([[-fw, -fd], [fw, -fd], [fw, fd], [-fw, fd], [-fw, -fd]]); ln([[0, -fd], [0, fd]]); ln(ring); for (const e of [-1, 1]) { ln([[e * fw, -pd], [e * (fw - pw), -pd], [e * (fw - pw), pd], [e * fw, pd]]);
      const [gx, gz] = at(e * (fw + .2), 0), o = { c: '#f4f3ee', m: M.paint }; gp.push(gx, H(gx, gz), gz, ry + (e > 0 ? Math.PI / 2 : -Math.PI / 2)); for (const x of [-2.5, 2.5]) { gp.push(x, 0, 0).box(.12, 2, .12, o).pop(); gp.push(x, 0, 1.2).box(.08, 1.3, .08, o).pop(); gp.push(x, .02, .6).box(.07, .07, 1.2, o).pop(); gp.face([[x - .03, 1.95, 0], [x + .03, 1.95, 0], [x + .03, 1.3, 1.2], [x - .03, 1.3, 1.2]], o); } gp.push(0, 1.94, 0).box(5.12, .12, .12, o).pop(); gp.push(0, 1.26, 1.2).box(5, .07, .07, o).pop(); gp.pop(); }
  }
  const a = new THREE.Mesh(g.build(), MARK); a.receiveShadow = true; a.renderOrder = 61; a.name = 'yardLines'; G.add(a); if (gp.i.length) { const m = new THREE.Mesh(gp.build(), MAT.now); m.castShadow = m.receiveShadow = true; G.add(m); } return G;
}

export function buildCity(core, data, fort) {
  if (!data?.b) return null;
  CU.uFac.value = facades(); CU.uSign.value = signs();
  const group = new THREE.Group(), wm = wallMat(), base0 = wm.onBeforeCompile;
  wm.onBeforeCompile = s => { base0(s); s.fragmentShader = s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity ); float gls = 0.;'); };
  const sm = patch(new THREE.MeshLambertMaterial({ map: CU.uSign.value }), { key: 'sign', uniforms: CU, vMove: RISE.now, fHead: 'uniform float uLitS;', fColor: 'snowAmt = 0.; totalEmissiveRadiance += diffuseColor.rgb * uLamp * ( 1.25 - .62 * dot( diffuseColor.rgb, vec3( .3, .59, .11 ) ) ) * step( .2, uLitS ) * step( .2728, vMapUv.y );' });
  const S = 250, ch = new Map(), get = (x, z) => { const k = ((x + 1000) / S | 0) + ',' + ((z + 1000) / S | 0); if (!ch.has(k)) ch.set(k, { w: new Walls(), roof: new Geo(), top: new Geo(), mid: new Geo(), hk: new Geo(), hf: new Geo(), s: { p: [], n: [], u: [], i: [] } }); return ch.get(k); };
  const fr = new Map(), getF = (x, z) => { const k = ((x + 1000) / 500 | 0) + ',' + ((z + 1000) / 500 | 0); if (!fr.has(k)) fr.set(k, { w: new Walls(), roof: new Geo() }); return fr.get(k); }; // 멀리서 쓰는 것: 벽 한 장과 지붕 한 장
  const quad = (W, a, b, y0, y1, nx, nz, u0, u1, v0, v1, m0, m1, h0, col, lay, pat, sd) => W.add(a[0], a[1], b[0], b[1], y0, y1, nx, nz, u0, u1, v0, v1, m0, m1, h0, col, lay, pat, sd);
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, pick = (a, r) => a[Math.floor(r * a.length) % a.length];
  // 한옥 한 채: 가까이용은 자세한 모양, 멀리용은 몸통과 지붕면만
  const house = (C, x, y, z, a, o) => {
    C.hk.push(x, y, z, a); hanok(C.hk, o); C.hk.pop(); const g = C.hf, tc = tileTone(x, z), e = o.base + o.h + .24, W = o.w / 2 + o.over, D = o.d / 2 + o.over, rs = o.d * .4 + .45, hp = o.roof === '맞배' ? 0 : D * .62, sl = Math.hypot(D, rs), To = { c: tc, m: M.tile }, uv = (p, q, r, s) => [[p, 0], [q, 0], [r, sl], [s, sl]], R1 = [-W + hp, e + rs, 0], R2 = [W - hp, e + rs, 0];
    g.push(x, y, z, a).box(o.w, e + .1, o.d, { c: mixHex('#e6dcc8', o.wood, .42), m: M.plaster });
    g.face([[-W, e, D], [W, e, D], R2, R1], To, uv(-W, W, W - hp, -W + hp)); g.face([[W, e, -D], [-W, e, -D], R1, R2], To, uv(-W, W, W - hp, -W + hp));
    if (hp) { g.face([[W, e, D], [W, e, -D], R2], To, [[-D, 0], [D, 0], [0, sl]]); g.face([[-W, e, -D], [-W, e, D], R1], To, [[-D, 0], [D, 0], [0, sl]]); } else for (const s of [1, -1]) g.face([[s * o.w / 2, e, s * D], [s * o.w / 2, e, -s * D], [s * o.w / 2, e + rs - .1, 0]], { c: '#e4dac6', m: M.plaster });
    g.bar(R1, R2, .42, .34, { c: mixHex(tc, '#3a3d40', .45) }).pop();
  };
  let nSign = 0, tall = [], apt = 0; const walls = [], roofs = []; // 벽과 지붕 목록: 실외기 · 배관 같은 바깥 물건을 붙일 때 씀(wall.js)
  for (const [kind, fl0, h0, seed, front, A, name] of data.b) {
    let P = []; for (let i = 0; i < A.length; i += 2) P.push([A[i], A[i + 1]]);
    let ar = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; ar += p[0] * q[1] - q[0] * p[1]; });
    let fe = front; if (ar > 0) { P.reverse(); if (fe >= 0) fe = P.length - 2 - fe; if (fe < 0) fe += P.length; } // 위에서 볼 때 반시계 → 벽이 밖을 봄
    const area = Math.abs(ar) / 2, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, r = k => hash(seed * 1.37 + cx * .31 + cz * .17, k), C = get(cx, cz), W = C.w, T = C.top, Rf = C.roof, FC = getF(cx, cz), Wf = FC.w;
    const gy = P.map(p => H(...p)), y0 = Math.max(H(cx, cz), Math.min(...gy) + (Math.max(...gy) - Math.min(...gy)) * .6), yb = Math.min(...gy) - 1.2, fl = Math.max(1, Math.round(fl0)), fh = kind === 2 || kind === 3 ? 3.35 : 3, H0 = kind === 9 || kind === 7 || kind === 8 ? Math.max(4, h0) : Math.max(fl * fh, 3);
    // 한옥
    if (kind === 6 && Math.min(obb(P).w, obb(P).d) > 13) { // 큰 터는 마당을 두고 채를 둘러 세움
      const E = P.map((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, l, x: -(b[1] - a[1]) / l, z: (b[0] - a[0]) / l }; }).filter(e => e.l > 7).sort((p, q) => q.l - p.l), wood = { h: 2.4, base: .4, baseOut: .4, over: .85, wall: { f: 'door', b: 'plaster', s: 'plaster' }, dan: false, wood: '#a47a58', lod: 1, flood: 0, step: false };
      E.slice(0, 7).forEach((e, i) => { const dp = i ? 4.8 : 5.8, m = [(e.a[0] + e.b[0]) / 2 + e.x * (dp / 2 + .7), (e.a[1] + e.b[1]) / 2 + e.z * (dp / 2 + .7)], w = Math.min(30, e.l - 1.4); house(C, m[0], H(...m) - .1, m[1], Math.atan2(e.x, e.z), { ...wood, w, d: dp, h: i ? 2.3 : 2.6, bays: [Math.max(2, Math.round(w / 2.7)), 2], roof: i ? '맞배' : '팔작' }); }); continue;
    }
    if (kind === 6) { const b = obb(P), ry = Math.atan2(-b.u[1], b.u[0]); let w = b.w, d = b.d, a = ry; if (d > w) { [w, d] = [d, w]; a += Math.PI / 2; } if (w > 2.5) { house(C, b.c[0], y0 - .1, b.c[1], a, { w: w * .86, d: Math.min(8.4, Math.max(2.4, d * .78)), bays: [Math.max(1, Math.round(w / 2.7)), Math.max(1, Math.round(d / 3))], h: 2.35, base: .35, baseOut: .4, over: .85, roof: r(1) < .7 ? '팔작' : '맞배', wall: { f: 'door', b: 'plaster', s: 'plaster' }, dan: false, wood: '#a47a58', lod: 1, flood: 0, step: false }); } continue; }
    const acc = (Math.floor(cx / 190) * 3 + Math.floor(cz / 230) * 5 & 3), acol = rgb(ACC[acc]), tint = rgb(pick(TINTS[kind] || TINTS[1], r(2))), pat = kind <= 1 ? (r(3) < .62 ? 1 : 0) : kind === 2 ? (r(3) < .35 ? 1 : r(3) < .7 ? 2 : 0) : kind === 5 ? 1 : kind === 3 || kind === 10 ? 2 : 0, sd = seed % 251;
    const upper = kind === 0 ? [L.house, L.wide, L.small] : kind === 1 ? [L.wide, L.balcony, L.small, L.twin] : kind === 2 ? [L.ribbon, L.wide, L.tileWin, L.twin] : kind === 3 ? [L.office, L.ribbon, L.tileWin] : kind === 4 ? [L.apt] : kind === 5 ? [L.school] : kind === 7 ? [L.metal] : kind === 8 ? [L.church] : kind === 9 ? [L.metal] : [L.ribbon, L.fin];
    const mainU = pick(upper, r(4)), sideU = kind === 4 ? L.wall : kind === 0 ? L.small : pick(upper, r(5)), pitched = (kind === 0 && P.length <= 5 && r(6) < .52) || kind === 8, par = pitched ? 0 : kind === 9 || kind === 7 ? .35 : .85, yt = y0 + H0, col = rgb(mixHex('#' + tint.map(v => v.toString(16).padStart(2, '0')).join(''), '#ffffff', .0)), pil = kind === 1 && fl >= 3 && r(7) < .6;
    const n = P.length; let far = -1, fl2 = -1; for (let i = 0; i < n; i++) { const q = P[(i + 1) % n], l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); if (l > fl2) { fl2 = l; far = i; } } if (!(fe >= 0 && fe < n)) fe = far;
    const Fq = P[(fe + 1) % n], Fl = Math.hypot(Fq[0] - P[fe][0], Fq[1] - P[fe][1]) || 1, Fx = (Fq[0] - P[fe][0]) / Fl, Fz = (Fq[1] - P[fe][1]) / Fl; // 앞벽 방향
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .15) continue; const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, isF = i === fe, bays = Math.max(1, Math.round(l / 3.4)), o = Math.floor(r(20 + i) * 50), thin = l < 2.2;
      const sx = nx, sz = nz; // 바깥 방향
      let gl = isF ? (kind === 0 ? L.gate : kind === 1 ? (pil ? L.piloti : L.door) : kind === 2 || kind === 3 ? -1 : kind === 7 ? L.market : kind === 5 || kind === 10 || kind === 4 ? L.door : L.metal) : pil ? L.piloti : kind === 2 && l > 6 && r(30 + i) < .55 ? -1 : kind === 7 ? L.market : kind <= 2 && l > 4 && r(30 + i) < (kind === 2 ? .8 : .6) ? (kind ? L.wide : L.small) : kind === 5 || kind === 10 ? L.school : L.wall;
      const al = ((b[0] - a[0]) * Fx + (b[1] - a[1]) * Fz) / l, aptU = l < 6.5 || (Math.abs(al) < .5 && l < 15 && l < Fl * .5 && n < 9) ? L.wall : al > -.5 ? L.apt : L.twin; // 아파트: 앞과 긴 옆벽은 베란다, 뒤는 창, 짧은 끝벽만 민벽(여러 번 꺾인 탑 모양은 끝벽에도 창)
      const up = kind === 4 ? (isF ? mainU : aptU) : isF || (l > 5 && r(40 + i) < (fl > 4 && l > 9 ? 2 : .8)) ? (isF ? mainU : sideU) : L.wall, lu = thin ? L.wall : up;
      if (l >= 2.2 && kind !== 8 && kind !== 9) walls.push({ a, b, l, nx: sx, nz: sz, y0, fh, fl, kind, front: isF, seed: sd, g: gl, u: lu, bays, yt, par, col: tint }); // g: 1층 그림 번호(0 가게), u: 위층 그림 번호
      { const top = yt + par, v0 = (yb - y0) / fh; if (kind === 8 || kind === 9) quad(Wf, a, b, yb, top, sx, sz, o, o + bays, v0, Math.max(1, Math.round(H0 / 4)), 0, l, y0, col, lu, pat, sd);
        else if (gl < 0 && !thin) { quad(Wf, a, b, yb, y0 + fh, sx, sz, o, o + bays, v0, 1, 0, l, y0, col, [L.shopA, L.cafe, L.mart][Math.floor(r(60 + i * 9) * 3)], pat, sd); quad(Wf, a, b, y0 + fh, top, sx, sz, o, o + bays, 1, (top - y0) / fh, 0, l, y0, col, lu, pat, sd); }
        else quad(Wf, a, b, yb, top, sx, sz, o, o + bays, v0, (top - y0) / fh, 0, l, y0, col, fl < 2 ? (thin || gl < 0 ? L.wall : gl) : lu, pat, sd); }
      if (kind === 4 && fl >= 5 && l > 2.2) { // 아파트: 아래 세 층은 짙은 칠, 끝벽에는 단지 색 띠와 동 번호
        const low = [Math.round(tint[0] * .8), Math.round(tint[1] * .765), Math.round(tint[2] * .7)], e = .05, pa = [a[0] + sx * e, a[1] + sz * e], pb = [b[0] + sx * e, b[1] + sz * e], end = lu === L.wall && l > 6, at = t => [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t];
        for (const Q of [W, Wf]) { quad(Q, pa, pb, yb, y0 + fh, sx, sz, o, o + bays, (yb - y0) / fh, 1, 0, l, y0, low, lu, pat, sd); quad(Q, pa, pb, y0 + fh, y0 + fh * 3, sx, sz, o, o + bays, 1, 3, 0, l, y0, low, lu, pat, sd); quad(Q, pa, pb, yt - .2, yt + par, sx, sz, 0, bays, .4, .6, 0, l, y0, acol, L.wall, 0, sd); if (end) quad(Q, at(.3), at(.7), y0 + fh * 3, yt - .2, sx, sz, 0, 1, .4, .6, 0, l * .4, y0, acol, L.wall, 0, sd); }
        if (end) { const id = 64 + acc + 4 * (apt++ % 6), wd = Math.min(5.2, l * .4), m = at(.5), tx = (pb[0] - pa[0]) / l * wd / 2, tz = (pb[1] - pa[1]) / l * wd / 2, cy = yt - 4.2, g2 = C.s, j = g2.p.length / 3, U0 = id % 8 / 8 + 1 / 32, V0 = 1 - (id >> 3) / 11, X = m[0] + sx * .05, Z = m[1] + sz * .05, h2 = wd / 4; g2.p.push(X - tx, cy - h2, Z - tz, X + tx, cy - h2, Z + tz, X + tx, cy + h2, Z + tz, X - tx, cy + h2, Z - tz); for (let q = 0; q < 4; q++) g2.n.push(sx, 0, sz); g2.u.push(U0, V0 - 1 / 11, U0 + 1 / 16, V0 - 1 / 11, U0 + 1 / 16, V0, U0, V0); g2.i.push(j, j + 1, j + 2, j, j + 2, j + 3); }
      }
      if (kind === 8 || kind === 9) { quad(W, a, b, yb, yt, sx, sz, o, o + bays, (yb - y0) / fh, Math.max(1, Math.round(H0 / 4)), 0, l, y0, col, lu, pat, sd); }
      else {
        if (gl < 0 && !thin) { // 가게: 칸마다 다른 앞면 + 간판
          const u = Math.max(1, Math.round(l / 4.2)); for (let k = 0; k < u; k++) { const p = [a[0] + (b[0] - a[0]) * k / u, a[1] + (b[1] - a[1]) * k / u], q = [a[0] + (b[0] - a[0]) * (k + 1) / u, a[1] + (b[1] - a[1]) * (k + 1) / u], g = [L.shopA, L.shopB, L.diner, L.cafe, L.mart, L.shopA][Math.floor(r(60 + i * 9 + k) * 6)]; quad(W, p, q, y0, y0 + fh, sx, sz, o + k, o + k + 1, 0, 1, l * k / u, l * (k + 1) / u, y0, col, g, pat, sd + k);
            if (r(90 + i * 5 + k) < .9) { const wd = Math.min(l / u - .5, 3.4), sh = .72, cy = y0 + fh - .42, m = [(p[0] + q[0]) / 2 + sx * .22, (p[1] + q[1]) / 2 + sz * .22], tx = (q[0] - p[0]) / (l / u) * wd / 2, tz = (q[1] - p[1]) / (l / u) * wd / 2, id = Math.floor(r(120 + i * 7 + k) * WORDS.length), g2 = C.s, j = g2.p.length / 3, U0 = id % 8 / 8, V0 = 1 - (id >> 3) / 11; g2.p.push(m[0] - tx, cy - sh / 2, m[1] - tz, m[0] + tx, cy - sh / 2, m[1] + tz, m[0] + tx, cy + sh / 2, m[1] + tz, m[0] - tx, cy + sh / 2, m[1] - tz); for (let e = 0; e < 4; e++) g2.n.push(sx, 0, sz); g2.u.push(U0, V0 - 1 / 11, U0 + .125, V0 - 1 / 11, U0 + .125, V0, U0, V0); g2.i.push(j, j + 1, j + 2, j, j + 2, j + 3); nSign++; T.push((p[0] + q[0]) / 2 + sx * .1, cy - sh / 2 - .05, (p[1] + q[1]) / 2 + sz * .1, Math.atan2(sx, sz)).box(wd + .14, sh + .1, .2, { c: '#6c6a66' }).pop();
              if (r(150 + i + k) < .3) { const aw = pick(['#c96f4a', '#5f8f7b', '#d9b45f', '#8a5a4a', '#5f7f9f', '#e6dcc6'], r(170 + k + i)); T.push((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(sx, sz)); T.face([[-wd / 2, y0 + 2.15, 1.25], [wd / 2, y0 + 2.15, 1.25], [wd / 2, y0 + 2.62, .1], [-wd / 2, y0 + 2.62, .1]], { c: aw }); T.face([[-wd / 2, y0 + 1.95, 1.25], [wd / 2, y0 + 1.95, 1.25], [wd / 2, y0 + 2.15, 1.25], [-wd / 2, y0 + 2.15, 1.25]], { c: mixHex(aw, '#ffffff', .25) }); T.pop(); } } }
          if (yb < y0) quad(W, a, b, yb, y0, sx, sz, 0, bays, 0, .02, 0, l, y0, col, L.wall, pat, sd);
          if (isF && fl >= 2) for (let k = 1; k < Math.min(fl, 4); k++) if (r(200 + k) < .45) { const wd = 3, cy = y0 + fh * k + .42, t = .25 + .5 * r(210 + k), m = [a[0] + (b[0] - a[0]) * t + sx * .16, a[1] + (b[1] - a[1]) * t + sz * .16], tx = (b[0] - a[0]) / l * wd / 2, tz = (b[1] - a[1]) / l * wd / 2, id = Math.floor(r(220 + k) * WORDS.length), g2 = C.s, j = g2.p.length / 3, U0 = id % 8 / 8, V0 = 1 - (id >> 3) / 11; if (l < 7) continue; g2.p.push(m[0] - tx, cy - .33, m[1] - tz, m[0] + tx, cy - .33, m[1] + tz, m[0] + tx, cy + .33, m[1] + tz, m[0] - tx, cy + .33, m[1] - tz); for (let e = 0; e < 4; e++) g2.n.push(sx, 0, sz); g2.u.push(U0, V0 - 1 / 11, U0 + .125, V0 - 1 / 11, U0 + .125, V0, U0, V0); g2.i.push(j, j + 1, j + 2, j, j + 2, j + 3); }
        } else quad(W, a, b, yb, y0 + fh, sx, sz, o, o + bays, (yb - y0) / fh, 1, 0, l, y0, col, thin || gl < 0 ? L.wall : gl, pat, sd);
        if (fl > 1) quad(W, a, b, y0 + fh, y0 + fh * fl, sx, sz, o, o + bays, 1, fl, 0, l, y0, col, lu, pat, sd);
        if (H0 > fh * fl + .2) quad(W, a, b, y0 + fh * fl, yt, sx, sz, o, o + bays, 0, .5, 0, l, y0, col, L.wall, pat, sd);
        if (par) quad(W, a, b, yt, yt + par, sx, sz, 0, bays, .4, .6, 0, l, y0, col, L.wall, pat, sd);
      }
    }
    if (kind === 8 || kind === 9) if (par) for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; quad(W, a, b, yt, yt + par, -(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0, 1, .4, .6, 0, l, y0, col, L.wall, pat, sd); }
    // ── 지붕
    const rc = kind === 9 ? pick(['#839fae', '#aab4b7', '#8aa595', '#b58d74'], r(8)) : kind === 7 ? pick(['#8aa3ad', '#b8bebb', '#94ab9c'], r(8)) : kind === 5 ? pick(['#8dae9d', '#99b4a4', '#bfbcb0', '#84a592'], r(8)) : kind >= 3 ? pick(BIGR, r(8)) : pick(ROOFS, r(8));
    if (kind === 8) { church({ P, area, yt, H0, T, roofs: [C.roof, FC.roof], tint, r }); continue; }
    if (pitched) {
      const b = obb(P), a = Math.atan2(-b.u[1], b.u[0]); let w = b.w, d = b.d, an = a; if (d > w) { [w, d] = [d, w]; an += Math.PI / 2; }
      const ov = .55, W2 = w / 2 + ov, D2 = d / 2 + ov, rs = Math.min(2.6, d * .3), hipd = D2 * .95, tc = pick(['#b98a79', '#8595a2', '#86a091', '#9d8171', '#ac7b6a', '#727d84'], r(9)), To = { c: tc, m: M.tile };
      for (const Rf of [C.roof, FC.roof]) { Rf.push(b.c[0], yt, b.c[1], an); const R1 = [-W2 + hipd, rs, 0], R2 = [W2 - hipd, rs, 0], sl = Math.hypot(D2, rs), uv = (x0, x1, x2, x3) => [[x0, 0], [x1, 0], [x2, sl], [x3, sl]];
      Rf.face([[-W2, -.12, D2], [W2, -.12, D2], R2, R1], To, uv(-W2, W2, W2 - hipd, -W2 + hipd)); Rf.face([[W2, -.12, -D2], [-W2, -.12, -D2], R1, R2], To, uv(-W2, W2, W2 - hipd, -W2 + hipd));
      Rf.face([[W2, -.12, D2], [W2, -.12, -D2], R2], To, [[-D2, 0], [D2, 0], [0, sl]]); Rf.face([[-W2, -.12, -D2], [-W2, -.12, D2], R1], To, [[-D2, 0], [D2, 0], [0, sl]]);
      Rf.bar(R1, R2, .34, .22, { c: mixHex(tc, '#20242a', .35) }); Rf.face([[-W2, -.13, -D2], [W2, -.13, -D2], [W2, -.13, D2], [-W2, -.13, D2]], { c: '#a59a8a' });
      Rf.pop(); } continue;
    }
    FC.roof.prism(P, yt - .5, yt + par, { c: mixHex(rc, '#8b8880', .1), m: M.roof, side: false });
    const Q = inset(P, .24), O = { c: rc, m: M.roof }, cp = mixHex(rc, '#ffffff', .4), cop = { c: '#' + tint.map(v => Math.round(v * .6 + 255 * .33).toString(16).padStart(2, '0')).join('') };
    if (Q) {
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = Q[(i + 1) % n], d = Q[i]; Rf.face([[a[0], yt + par, a[1]], [b[0], yt + par, b[1]], [c[0], yt + par, c[1]], [d[0], yt + par, d[1]]], cop, undefined, [0, 1, 0]); Rf.face([[c[0], yt, c[1]], [d[0], yt, d[1]], [d[0], yt + par, d[1]], [c[0], yt + par, c[1]]], { c: mixHex(cop.c, '#6b675f', .25) }); }
      Rf.prism(Q, yt - .5, yt, { ...O, side: false });
    } else Rf.prism(P, yt - .5, yt + par, { ...O, side: false });
    // ── 옥상 물건
    const gear = []; roofs.push({ gear, P, Q, x: cx, z: cz, yt, par, kind, fl, area, seed: sd, col: tint, rc });
    const b = obb(P), an = Math.atan2(-b.u[1], b.u[0]), iw = b.w / 2 - 1, id = b.d / 2 - 1, inP = (x, z) => { const c = Math.cos(an), s = Math.sin(an), wx = b.c[0] + c * x + s * z, wz = b.c[1] - s * x + c * z; let k = false; for (let i = 0, j = n - 1; i < n; j = i++) { const p = P[i], q = P[j]; if ((p[1] > wz) !== (q[1] > wz) && wx < (q[0] - p[0]) * (wz - p[1]) / (q[1] - p[1]) + p[0]) k = !k; } return k; };
    const put = (x, z, f, f2) => { if (!inP(x, z) || !inP(x + 1.2, z) || !inP(x - 1.2, z) || !inP(x, z + 1.2) || !inP(x, z - 1.2)) return false; T.push(b.c[0], yt, b.c[1], an).push(x, 0, z); f(); T.pop().pop(); if (f2) { const G = C.mid; G.push(b.c[0], yt, b.c[1], an).push(x, 0, z); f2(G); G.pop().pop(); } return true; };
    if (kind <= 3 && area > 42 && iw > 1.6 && id > 1.4) {
      const sx = r(50) < .5 ? -1 : 1, sz = r(51) < .5 ? -1 : 1; let px = sx * (iw - 1.1), pz = sz * (id - .9), has = false;
      if (fl >= 2 && r(52) < .8) has = put(px, pz, () => { T.box(2.7, 2.3, 2.9, { c: '#' + tint.map(v => v.toString(16).padStart(2, '0')).join(''), m: M.plaster, topO: { c: rc } }); T.push(-sx * 1.37, .05, 0, -sx * Math.PI / 2).box(.85, 1.9, .08, { c: '#6f7f86' }).pop(); }, G => G.box(2.7, 2.3, 2.9, { c: '#' + tint.map(v => v.toString(16).padStart(2, '0')).join(''), m: M.plaster, topO: { c: rc } }));
      if (r(53) < .62) { const c = pick(['#dcbd72', '#dcbd72', '#7d9fbd', '#cfd4d5', '#93aec2'], r(54)); put(-sx * (iw - .9), pz * .8, () => { T.box(1.7, .5, 1.7, { c: '#a9a59b' }); T.push(0, .5, 0).cyl(.82, .82, 1.25, 12, { c }).push(0, 1.25, 0).cyl(.84, .2, .28, 12, { c }).pop().pop(); }, G => G.push(0, .5, 0).cyl(.84, .84, 1.25, 6, { c, top: false }).push(0, 1.25, 0).cyl(.86, .12, .28, 6, { c }).pop().pop()); }
      const na = Math.floor(r(55) * (kind >= 2 ? 6 : 3)); for (let k = 0; k < na; k++) put((r(56 + k) - .5) * iw * 1.5, -pz * .85, () => { T.box(.95, .75, .42, { c: '#e8e7e1' }); T.push(0, .12, .215).box(.55, .5, .03, { c: '#9ba1a2' }).pop(); });
      if (r(70) < .17 && area > 90) for (let k = 0; k < 3; k++) put((k - 1) * 2.1, -pz * .15, () => { T.face([[-.95, .35, .8], [.95, .35, .8], [.95, 1.25, -.7], [-.95, 1.25, -.7]], { c: '#33485f', m: M.paint }); T.face([[.95, .3, .8], [-.95, .3, .8], [-.95, 1.2, -.7], [.95, 1.2, -.7]], { c: '#8a8f92' }); });
      if (kind <= 1 && r(71) < .4) { const k = Math.floor(2 + r(72) * 4); for (let j = 0; j < k; j++) put(sx * -.3 * iw + j * 1.15 - 1.5, pz * -.55, () => { T.box(.95, .32, .5, { c: '#a9623f' }); T.push(0, .3, 0).box(.82, .34, .4, { c: pick(['#7fa152', '#90b05c', '#6f9150', '#c97a5a'], r(73 + j)) }).pop(); }); }
    }
    if (kind !== 4 && kind !== 7 && area > 300) bigRoof({ T, mid: C.mid, far: FC.roof, b, an, inP, yt, kind, area, r, rc, tint, iw, id, fl, gear });
    else if (kind === 5 && area > 250) put(0, 0, () => T.box(5, 2.6, 4, { c: '#e6ddcc', m: M.plaster, topO: { c: rc } }));
    if (kind === 4) { const w = Math.min(6, iw), d = Math.min(5, id * 1.4), B = G => { G.box(w, 3, d, { c: '#ddd7cb', m: M.plaster, topO: { c: '#a9a69d', m: M.roof } }); G.push(0, 3, 0).box(w * .56, 1.7, d * .6, { c: ACC[acc], m: M.plaster, topO: { c: '#a9a69d' } }).pop(); }; put(0, 0, () => B(T), B); }
    if (name) tall.push({ name, x: cx, z: cz, y: yt });
  }
  // ── 덩어리로 굽기
  const parts = [], NR = 1050, NF = 1190, nearW = wallMat([-2, -1, NR, NF]), farW = wallMat([NR - 8, NF - 8, 1e8, 2e8], true), farS = wallMat(null, true), gls0 = f => s => { f(s); s.fragmentShader = s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity ); float gls = 0.;'); }, LODS = [['roof', melt(0, 0, NR, NF), 0, NF, 9e9, 0, NR], ['top', melt(0, 0, 270, 350), 0, 350, 230, 0, 270], ['mid', melt(270, 350, 1400, 1700), 270, 1700, 560, 350, 1400], ['hk', melt(0, 0, 300, 380), 0, 380, 380, 0, 300], ['hf', melt(300, 380, 0, 0), 300, 9e9, 9e9, 380, 9e9]]; // 이름 · 바뀌는 구간의 재질 · 보이는 거리 · 그림자 거리 · 온전히 보이는 거리
  for (const m of [nearW, farW, farS]) m.onBeforeCompile = gls0(m.onBeforeCompile); const roofF = melt(NR - 8, NF - 8, 0, 0);
  const bakeW = (W, mat) => { const m = new THREE.Mesh(W.build(), mat); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  for (const [, F] of fr) { if (F.w.k) { const m = bakeW(F.w, farS); parts.push({ m, lo: NR - 8, hi: 9e9, sh: 0, s: m.geometry.boundingSphere, near: farS, melt: farW, a: NF, b: 9e9 }); } if (F.roof.i.length) { const m = new THREE.Mesh(F.roof.build(), MAT.now); m.castShadow = m.receiveShadow = true; group.add(m); m.geometry.computeBoundingSphere(); parts.push({ m, lo: NR - 8, hi: 9e9, sh: 0, s: m.geometry.boundingSphere, near: MAT.now, melt: roofF, a: NF, b: 9e9 }); } } fr.clear();
  for (const w of [nearW, farW, roofF, ...LODS.map(l => l[1])]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), w); m.visible = false; group.add(m); } // 바뀌는 구간의 셰이더도 처음에 같이 준비되게
  for (const [, C] of ch) {
    if (C.w.k) { const m = bakeW(C.w, wm); m.name = 'wall'; parts.push({ m, lo: 0, hi: NF, sh: 0, s: m.geometry.boundingSphere, near: wm, melt: nearW, a: 0, b: NR }); }
    for (const [k, mt, lo, hi, sh, a, b] of LODS) if (C[k].i.length) { const m = new THREE.Mesh(C[k].build(), MAT.now); m.name = k; m.castShadow = m.receiveShadow = true; group.add(m); m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); parts.push({ m, lo, hi, sh: sh > 1e9 ? 0 : sh, s: m.geometry.boundingSphere, near: MAT.now, melt: mt, a, b }); }
    if (C.s.i.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(C.s.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(C.s.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(C.s.u, 2)); g.setIndex(C.s.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, sm); m.name = 'sign'; m.receiveShadow = true; group.add(m); parts.push({ m, lo: 0, hi: 1250, sh: 0, s: g.boundingSphere }); }
  }
  for (const [, C] of ch) for (const k in C) delete C[k]; ch.clear(); // 만들 때 쓴 목록을 비움(메모리)
  if (data.lots || data.field) group.add(yards(data));
  const cp = new THREE.Vector3(), held = [], todo = parts.slice().sort((a, b) => b.lo - a.lo), dm = riseDepth('now'); // todo 미리 올릴 칸, held 이번 장면에 올리는 칸
  group.traverse(o => { if (o.isMesh && o.castShadow && !o.customDepthMaterial) o.customDepthMaterial = dm; });
  return {
    group, tall, walls, roofs, L, signs: nSign,
    // 시각에 따라 켜진 창의 비율
    hour(h) { const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, e = h < 12 ? h + 24 : h; CU.uLitH.value = .06 + .54 * s(17.5, 20, e) * (1 - s(22.5, 25.5, e)) + (h > 5 && h < 9 ? .22 * s(5, 6.5, h) * (1 - s(7.5, 9, h)) : 0); CU.uLitS.value = .1 + .85 * s(16.5, 18.5, e) * (1 - .8 * s(21.8, 24, e)); },
    tick(dt, t, cam) {
      cp.copy(cam.cam.position); for (const p of held) { p.m.frustumCulled = true; p.m.castShadow = p.cast; p.m.geometry.setDrawRange(0, Infinity); } held.length = 0;
      for (const p of parts) { const d = cp.distanceTo(p.s.center), r = p.s.radius; p.m.visible = d - r < p.hi && d + r > p.lo; if (p.sh) p.m.castShadow = d - r < p.sh; if (p.near && p.m.visible) { const w = d - r >= p.a && d + r <= p.b ? p.near : p.melt; if (p.m.material !== w) p.m.material = w; } } // 점점이 바뀌는 재질은 가려진 면까지 셈하게 만들므로, 바뀌는 구간에 걸친 칸에만 씀
      // 첫 화면이 뜬 뒤, 아직 안 쓴 칸의 도형을 조금씩 그래픽 메모리로 올려 둠. 확대할 때 한꺼번에 올리느라 끊기지 않게
      if (window.app?.warm && group.visible) for (let n = 0; n < 30000 && todo.length;) { const p = todo.pop(), g = p.m.geometry; n += g.attributes.position.count; p.cast = p.m.castShadow; p.m.frustumCulled = false; if (!p.m.visible) { p.m.visible = true; p.m.castShadow = false; g.setDrawRange(0, 0); } held.push(p); }
    }
  };
}
