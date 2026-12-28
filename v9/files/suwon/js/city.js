// 도시 건물: 주택 · 빌라 · 상가 · 학교 · 시장 · 교회. 벽의 창과 가게는 그림 묶음(배열 텍스처), 옥상 물건과 간판은 도형
import { THREE, U, H, Geo, M, MAT, PAL, patch, hanok, mixHex, RISE, riseDepth, SURF, melt, LOW } from './core.js';
import { tileTone } from './hanok.js';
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
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 512; const c = cv.getContext('2d'), CO = [['#f4efe2', '#3a3a38'], ['#2f4d43', '#f3ead2'], ['#a9402f', '#fbf1dc'], ['#e6b54a', '#4a3320'], ['#34506f', '#f4f0e6'], ['#f7f4ec', '#a9402f'], ['#5d3b2a', '#f1dcae'], ['#efe9db', '#2f5a4d'], ['#434649', '#f4efe4'], ['#d98a5a', '#fff6e6']];
  WORDS.forEach((w, i) => { const x = i % 8 * 256, y = (i >> 3) * 64, k = CO[(i * 7 + (i >> 3) * 3) % CO.length]; c.fillStyle = k[0]; c.fillRect(x, y, 256, 64); c.strokeStyle = k[1]; c.globalAlpha = .35; c.lineWidth = 3; c.strokeRect(x + 5, y + 5, 246, 54); c.globalAlpha = 1; c.fillStyle = k[1]; c.font = `700 ${w.length > 3 ? 36 : 42}px Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '4px'; c.fillText(w, x + 130, y + 34); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const wallMat = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
  key: 'city', uniforms: CU, vMove: RISE.now, vHead: 'attribute vec4 aC; attribute vec2 aM; varying vec4 vC4; varying vec2 vM, vF;', vTail: 'vC4 = aC; vM = aM; vF = uv;',
  fHead: SURF + 'precision highp sampler2DArray; uniform sampler2DArray uFac; uniform float uLitH, uLitS; varying vec4 vC4; varying vec2 vM, vF;', fBase: 'vec3 tint = lin( vColor.rgb );',
  fColor: `
	float lay = floor( vC4.x + .5 ), pt = vC4.y, sd = vC4.z; vec4 t = texture( uFac, vec3( vF, lay ) ); float f = max( fwidth( vM.x ), fwidth( vM.y ) ), nr = 1. - smoothstep( .03, .1, f ), rev = 0.;
	vec3 V = normalize( cameraPosition - vWP ), Tw = vec3( wN.z, 0., - wN.x ); vec3 vt = vec3( dot( V, Tw ), V.y, max( .22, dot( V, wN ) ) ), lt = vec3( dot( uSunDir, Tw ), uSunDir.y, dot( uSunDir, wN ) ); vec2 pg = vF; const vec2 PM = vec2( 1. / 3.4, 1. / 3.2 );
	if ( nr > 0. && t.a > .7 ) { // 유리는 벽보다 17cm 안쪽: 비스듬히 보면 창틀 옆면이 보이고, 햇빛이 비스듬하면 그늘이 짐
		pg = vF - vt.xy / vt.z * .17 * PM * nr; vec4 t2 = texture( uFac, vec3( pg, lay ) ); if ( t2.a > .7 ) t = t2; else { rev = 1.; t = vec4( t2.rgb * .62, .5 ); }
		if ( rev < .5 && lt.z > .02 ) { vec2 so = lt.xy / max( .1, lt.z ) * .17 * PM; float k = step( .7, texture( uFac, vec3( pg + so, lay ) ).a ) + step( .7, texture( uFac, vec3( pg + so * .72, lay ) ).a ) + step( .7, texture( uFac, vec3( pg + so * 1.25, lay ) ).a ); hjSelf = mix( 1., .1 + .3 * k, nr ); }
	}
	vec3 tl = lin( t.rgb );
	vec2 brk = vec2( 0. ); vec3 w = tint; float n2 = texture2D( uNoise, vM / 17. + sd * .13 ).r, n3 = texture2D( uNoise, vM / 2.3 ).b;
	if ( pt < .5 ) w *= .93 + .1 * n2 + .05 * n3;
	else if ( pt < 1.5 ) { float k = 1. - smoothstep( .03, .13, f ), r = floor( vM.y / .13 ); vec2 q = vec2( fract( vM.x / .42 + .5 * mod( r, 2. ) ), fract( vM.y / .13 ) ); w *= mix( 1., .84 + .3 * h21( vec2( floor( vM.x / .42 + .5 * mod( r, 2. ) ), r ) ), k ); float j = min( min( q.x, 1. - q.x ) * .42, min( q.y, 1. - q.y ) * .13 ); w = mix( w, w * 1.18 + .05, k * .7 * ( 1. - smoothstep( .003, .014 + f * .7, j ) ) ); w *= .9 + .2 * n2; brk = edgeG( q, vec2( .42, .13 ), .012 ) * .7 + ( vec2( h21( floor( vM.xy / vec2( .42, .13 ) ) ), h21( floor( vM.yx / vec2( .13, .42 ) ) ) ) - .5 ) * .16; }
	else { float k = 1. - smoothstep( .06, .3, f ); vec2 q = abs( fract( vM / vec2( .9, .6 ) ) - .5 ); w *= 1. - .12 * k * smoothstep( .47, .5, max( q.x, q.y ) ); w *= .95 + .08 * n2; }
	float msk = t.a, isW = 1. - smoothstep( .15, .4, msk ), gl = smoothstep( .7, .92, msk );
	w *= mix( .62, 1., smoothstep( - .3, 2.4, vM.y ) ) * mix( 1., .9, smoothstep( .55, .7, texture2D( uNoise, vec2( vM.x / 1.7, vM.y / 26. ) ).b ) * .5 ); // 바닥 그늘과 빗물 자국
	vec3 c = mix( tl, w * tl, isW );
	vec2 cell = floor( pg + vec2( .0001 ) ); float rn = h21( cell + sd * 7.3 ), r2 = h21( cell * 1.7 + sd * 3.1 );
	float shop = step( 10.5, lay ) * step( lay, 18.5 ) + step( 19.5, lay ) * step( lay, 20.5 ), rt = mix( uLitH, uLitS, shop ), lit = step( rn, rt ), blurW = smoothstep( .25, .9, max( fwidth( vF.x ), fwidth( vF.y ) ) ); lit = mix( lit, rt, blurW );
	// 창 안의 방: 바닥 · 천장 · 안벽을 눈길 따라 찾음. 아래쪽은 가게 진열
	float rk = nr * gl * ( 1. - blurW ); vec3 rm = vec3( 0. ); if ( rk > .01 ) { vec3 d = - vec3( vt.xy * PM, vt.z / ( shop > .5 ? 5.5 : 4. ) ), q0 = vec3( fract( pg ), 1. ), t1 = ( vec3( greaterThan( d, vec3( 0. ) ) ) - q0 ) / d; float k = min( t1.x, min( t1.y, t1.z ) ); vec3 h = q0 + d * k; float back = step( t1.z, min( t1.x, t1.y ) + 1e-4 ), up = step( t1.y, min( t1.x, t1.z ) ) * step( 0., d.y ), dn = step( t1.y, min( t1.x, t1.z ) ) * step( d.y, 0. );
		vec3 wc = mix( lin( vec3( .82, .76, .66 ) ), lin( vec3( .7, .74, .74 ) ), rn ); rm = wc * ( .5 + .5 * h.z ) * mix( .8, 1., back ); rm = mix( rm, lin( vec3( .93, .9, .84 ) ), up ); rm = mix( rm, lin( mix( vec3( .5, .4, .3 ), vec3( .62, .6, .57 ), r2 ) ), dn );
		float fu = h21( vec2( floor( h.x * 5. ), floor( h.y * 5. ) ) + cell + sd ), sh2 = back * step( h.y, .62 ); rm = mix( rm, mix( lin( vec3( .45, .33, .24 ) ), lin( vec3( .5 + .45 * fu, .45 + .3 * r2, .35 + .4 * fract( fu * 7. ) ) ), shop * .8 ), sh2 * step( .35, fu ) * mix( .5, .85, shop ) ); rm *= .55 + .7 * smoothstep( 1., .0, distance( h, vec3( .5, .95, .45 ) ) ); }
	float cur = step( .58, r2 ) * step( lay, 10.5 ), cx = fract( pg.x ); cur *= step( .5, r2 ) * ( step( cx, .36 + .3 * fract( r2 * 9. ) ) + step( .72, cx ) ); cur = min( 1., cur ) * nr; // 커튼
	c = mix( c, mix( c * .5, rm * .34, .8 ), rk ); c = mix( c, lin( vec3( .86, .82, .74 ) ) * ( .72 + .28 * sin( pg.x * 90. ) ) * .62, gl * cur );
	vec3 Rf = reflect( - V, wN ); float fr = .2 + .72 * pow( 1. - max( 0., dot( V, wN ) ), 3. );
	{ float ho = .02 + .1 * texture2D( uNoise, vec2( atan( Rf.x, Rf.z ) * 1.9 + vWP.x * .004, .3 ) ).b; vec3 en = mix( mix( uSkyCol * vec3( .56, .56, .55 ), uSkyCol * vec3( .8, .81, .82 ), smoothstep( - .3, ho, Rf.y ) ), mix( uSkyCol * 1.08, uSkyCol * vec3( .66, .8, 1. ), smoothstep( .1, .8, Rf.y ) ), smoothstep( ho, ho + .03, Rf.y ) ); en *= 1. + ( h21( cell * 3.1 + sd ) - .5 ) * .2; diffuseColor.rgb = c * ( 1. - gl * fr ); totalEmissiveRadiance += en * gl * fr * .82 * ( 1. - uNight * .86 ); } // 유리에 비친 하늘과 맞은편 지붕선
	snowAmt *= .5; if ( pt > .5 && pt < 1.5 && isW > .5 && f < .05 ) { frame( vM ); wN = tilt( wN, brk * ( 1. - smoothstep( .012, .05, f ) ) ); normal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz ); }
	vec3 warm = mix( vec3( 1., .62, .27 ), mix( vec3( 1., .76, .45 ), vec3( .84, .92, 1. ), step( .9, r2 ) ), step( .45, r2 ) ); warm = mix( warm, vec3( 1., .7, .38 ), blurW );
	totalEmissiveRadiance += warm * gl * lit * uLamp * mix( .4 + .95 * pow( h21( cell + 9.1 ), 1.6 ), 1.25, blurW ) * mix( vec3( .7 + .5 * tl.g ), rm * 2.1 + .12, rk ) * ( 1. - .45 * cur ) * 1.12;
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
  0: ['#cc9277', '#d6a68b', '#eadcc4', '#f1e9d8', '#c48a72', '#e0c7ad', '#ecdfc9'], 1: ['#cd967c', '#c18872', '#d8ae95', '#e8dac1', '#f1eadd', '#e0d6c7', '#d2cbc0', '#bda595', '#ece5d9', '#dcc5ac', '#d3a58d'],
  2: ['#f0ebe1', '#e4ddd1', '#d8d1c6', '#e9dac4', '#cfcbc2', '#dbc9b5', '#f5f1e9', '#bfc1c2', '#dcae95'], 3: ['#ecedea', '#dde0e0', '#d3d8da', '#e8e2d7', '#f1ece2'], 4: ['#f6f3ec', '#f1ede5'], 5: ['#e8cdae', '#f0e3ca', '#dbae90', '#ece5d7'], 6: ['#efe7d6'], 7: ['#d8cdbd'], 8: ['#efe8dc', '#cb9078', '#e4dccd'], 9: ['#a9bcc6', '#c9cfd1', '#9cb1c0', '#d3c8b4', '#bcc6bb'], 10: ['#e6e4de']
};
const ROOFS = ['#9cc0ae', '#a8c9b9', '#8fb5a3', '#b5d0c3', '#cfccc4', '#dcd8ce', '#c4c1b9', '#cfa58e', '#e0d9ca', '#a6c0c0'];

export function buildCity(core, data, fort) {
  if (!data?.b) return null;
  CU.uFac.value = facades(); CU.uSign.value = signs();
  const group = new THREE.Group(), wm = wallMat(), base0 = wm.onBeforeCompile;
  wm.onBeforeCompile = s => { base0(s); s.fragmentShader = s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity ); float gls = 0.;'); };
  const sm = patch(new THREE.MeshLambertMaterial({ map: CU.uSign.value }), { key: 'sign', uniforms: CU, vMove: RISE.now, fHead: 'uniform float uLitS;', fColor: 'snowAmt = 0.; totalEmissiveRadiance += diffuseColor.rgb * uLamp * ( 1.25 - .62 * dot( diffuseColor.rgb, vec3( .3, .59, .11 ) ) ) * step( .2, uLitS );' });
  const S = 250, ch = new Map(), get = (x, z) => { const k = ((x + 1000) / S | 0) + ',' + ((z + 1000) / S | 0); if (!ch.has(k)) ch.set(k, { w: { p: [], n: [], c: [], u: [], a: [], m: [], i: [] }, roof: new Geo(), top: new Geo(), mid: new Geo(), hk: new Geo(), hf: new Geo(), s: { p: [], n: [], u: [], i: [] } }); return ch.get(k); };
  const quad = (W, a, b, y0, y1, nx, nz, u0, u1, v0, v1, m0, m1, h0, col, lay, pat, sd) => { const k = W.p.length / 3; W.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); for (let i = 0; i < 4; i++) { W.n.push(nx, 0, nz); W.c.push(...col, 255); W.a.push(lay, pat, sd, 0); } W.u.push(u0, v0, u1, v0, u1, v1, u0, v1); W.m.push(m0, y0 - h0, m1, y0 - h0, m1, y1 - h0, m0, y1 - h0); W.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, pick = (a, r) => a[Math.floor(r * a.length) % a.length];
  // 한옥 한 채: 가까이용은 자세한 모양, 멀리용은 몸통과 지붕면만
  const house = (C, x, y, z, a, o) => {
    C.hk.push(x, y, z, a); hanok(C.hk, o); C.hk.pop(); const g = C.hf, tc = tileTone(x, z), e = o.base + o.h + .24, W = o.w / 2 + o.over, D = o.d / 2 + o.over, rs = o.d * .4 + .45, hp = o.roof === '맞배' ? 0 : D * .62, sl = Math.hypot(D, rs), To = { c: tc, m: M.tile }, uv = (p, q, r, s) => [[p, 0], [q, 0], [r, sl], [s, sl]], R1 = [-W + hp, e + rs, 0], R2 = [W - hp, e + rs, 0];
    g.push(x, y, z, a).box(o.w, e + .1, o.d, { c: mixHex('#e6dcc8', o.wood, .42), m: M.plaster });
    g.face([[-W, e, D], [W, e, D], R2, R1], To, uv(-W, W, W - hp, -W + hp)); g.face([[W, e, -D], [-W, e, -D], R1, R2], To, uv(-W, W, W - hp, -W + hp));
    if (hp) { g.face([[W, e, D], [W, e, -D], R2], To, [[-D, 0], [D, 0], [0, sl]]); g.face([[-W, e, -D], [-W, e, D], R1], To, [[-D, 0], [D, 0], [0, sl]]); } else for (const s of [1, -1]) g.face([[s * o.w / 2, e, s * D], [s * o.w / 2, e, -s * D], [s * o.w / 2, e + rs - .1, 0]], { c: '#e4dac6', m: M.plaster });
    g.bar(R1, R2, .42, .34, { c: mixHex(tc, '#3a3d40', .45) }).pop();
  };
  let nSign = 0, tall = []; const walls = [], roofs = []; // 벽과 지붕 목록: 실외기 · 배관 같은 바깥 물건을 붙일 때 씀(wall.js)
  for (const [kind, fl0, h0, seed, front, A, name] of data.b) {
    let P = []; for (let i = 0; i < A.length; i += 2) P.push([A[i], A[i + 1]]);
    let ar = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; ar += p[0] * q[1] - q[0] * p[1]; });
    let fe = front; if (ar > 0) { P.reverse(); if (fe >= 0) fe = P.length - 2 - fe; if (fe < 0) fe += P.length; } // 위에서 볼 때 반시계 → 벽이 밖을 봄
    const area = Math.abs(ar) / 2, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, r = k => hash(seed * 1.37 + cx * .31 + cz * .17, k), C = get(cx, cz), W = C.w, T = C.top, Rf = C.roof;
    const gy = P.map(p => H(...p)), y0 = Math.max(H(cx, cz), Math.min(...gy) + (Math.max(...gy) - Math.min(...gy)) * .6), yb = Math.min(...gy) - 1.2, fl = Math.max(1, Math.round(fl0)), fh = kind === 2 || kind === 3 ? 3.35 : 3, H0 = kind === 9 || kind === 7 || kind === 8 ? Math.max(4, h0) : Math.max(fl * fh, 3);
    // 한옥
    if (kind === 6 && Math.min(obb(P).w, obb(P).d) > 13) { // 큰 터는 마당을 두고 채를 둘러 세움
      const E = P.map((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, l, x: -(b[1] - a[1]) / l, z: (b[0] - a[0]) / l }; }).filter(e => e.l > 7).sort((p, q) => q.l - p.l), wood = { h: 2.4, base: .4, baseOut: .4, over: .85, wall: { f: 'door', b: 'plaster', s: 'plaster' }, dan: false, wood: '#a47a58', lod: 1, flood: 0, step: false };
      E.slice(0, 7).forEach((e, i) => { const dp = i ? 4.8 : 5.8, m = [(e.a[0] + e.b[0]) / 2 + e.x * (dp / 2 + .7), (e.a[1] + e.b[1]) / 2 + e.z * (dp / 2 + .7)], w = Math.min(30, e.l - 1.4); house(C, m[0], H(...m) - .1, m[1], Math.atan2(e.x, e.z), { ...wood, w, d: dp, h: i ? 2.3 : 2.6, bays: [Math.max(2, Math.round(w / 2.7)), 2], roof: i ? '맞배' : '팔작' }); }); continue;
    }
    if (kind === 6) { const b = obb(P), ry = Math.atan2(-b.u[1], b.u[0]); let w = b.w, d = b.d, a = ry; if (d > w) { [w, d] = [d, w]; a += Math.PI / 2; } if (w > 2.5) { house(C, b.c[0], y0 - .1, b.c[1], a, { w: w * .86, d: Math.min(8.4, Math.max(2.4, d * .78)), bays: [Math.max(1, Math.round(w / 2.7)), Math.max(1, Math.round(d / 3))], h: 2.35, base: .35, baseOut: .4, over: .85, roof: r(1) < .7 ? '팔작' : '맞배', wall: { f: 'door', b: 'plaster', s: 'plaster' }, dan: false, wood: '#a47a58', lod: 1, flood: 0, step: false }); } continue; }
    const tint = rgb(pick(TINTS[kind] || TINTS[1], r(2))), pat = kind <= 1 ? (r(3) < .62 ? 1 : 0) : kind === 2 ? (r(3) < .35 ? 1 : r(3) < .7 ? 2 : 0) : kind === 5 ? 1 : kind === 3 || kind === 10 ? 2 : 0, sd = seed % 251;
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
      if (kind === 8 || kind === 9) { quad(W, a, b, yb, yt, sx, sz, o, o + bays, (yb - y0) / fh, Math.max(1, Math.round(H0 / 4)), 0, l, y0, col, lu, pat, sd); }
      else {
        if (gl < 0 && !thin) { // 가게: 칸마다 다른 앞면 + 간판
          const u = Math.max(1, Math.round(l / 4.2)); for (let k = 0; k < u; k++) { const p = [a[0] + (b[0] - a[0]) * k / u, a[1] + (b[1] - a[1]) * k / u], q = [a[0] + (b[0] - a[0]) * (k + 1) / u, a[1] + (b[1] - a[1]) * (k + 1) / u], g = [L.shopA, L.shopB, L.diner, L.cafe, L.mart, L.shopA][Math.floor(r(60 + i * 9 + k) * 6)]; quad(W, p, q, y0, y0 + fh, sx, sz, o + k, o + k + 1, 0, 1, l * k / u, l * (k + 1) / u, y0, col, g, pat, sd + k);
            if (r(90 + i * 5 + k) < .9) { const wd = Math.min(l / u - .5, 3.4), sh = .72, cy = y0 + fh - .42, m = [(p[0] + q[0]) / 2 + sx * .22, (p[1] + q[1]) / 2 + sz * .22], tx = (q[0] - p[0]) / (l / u) * wd / 2, tz = (q[1] - p[1]) / (l / u) * wd / 2, id = Math.floor(r(120 + i * 7 + k) * WORDS.length), g2 = C.s, j = g2.p.length / 3, U0 = id % 8 / 8, V0 = 1 - (id >> 3) / 8; g2.p.push(m[0] - tx, cy - sh / 2, m[1] - tz, m[0] + tx, cy - sh / 2, m[1] + tz, m[0] + tx, cy + sh / 2, m[1] + tz, m[0] - tx, cy + sh / 2, m[1] - tz); for (let e = 0; e < 4; e++) g2.n.push(sx, 0, sz); g2.u.push(U0, V0 - .125, U0 + .125, V0 - .125, U0 + .125, V0, U0, V0); g2.i.push(j, j + 1, j + 2, j, j + 2, j + 3); nSign++; T.push((p[0] + q[0]) / 2 + sx * .1, cy - sh / 2 - .05, (p[1] + q[1]) / 2 + sz * .1, Math.atan2(sx, sz)).box(wd + .14, sh + .1, .2, { c: '#6c6a66' }).pop();
              if (r(150 + i + k) < .3) { const aw = pick(['#c96f4a', '#5f8f7b', '#d9b45f', '#8a5a4a', '#5f7f9f', '#e6dcc6'], r(170 + k + i)); T.push((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(sx, sz)); T.face([[-wd / 2, y0 + 2.15, 1.25], [wd / 2, y0 + 2.15, 1.25], [wd / 2, y0 + 2.62, .1], [-wd / 2, y0 + 2.62, .1]], { c: aw }); T.face([[-wd / 2, y0 + 1.95, 1.25], [wd / 2, y0 + 1.95, 1.25], [wd / 2, y0 + 2.15, 1.25], [-wd / 2, y0 + 2.15, 1.25]], { c: mixHex(aw, '#ffffff', .25) }); T.pop(); } } }
          if (yb < y0) quad(W, a, b, yb, y0, sx, sz, 0, bays, 0, .02, 0, l, y0, col, L.wall, pat, sd);
          if (isF && fl >= 2) for (let k = 1; k < Math.min(fl, 4); k++) if (r(200 + k) < .45) { const wd = 3, cy = y0 + fh * k + .42, t = .25 + .5 * r(210 + k), m = [a[0] + (b[0] - a[0]) * t + sx * .16, a[1] + (b[1] - a[1]) * t + sz * .16], tx = (b[0] - a[0]) / l * wd / 2, tz = (b[1] - a[1]) / l * wd / 2, id = Math.floor(r(220 + k) * WORDS.length), g2 = C.s, j = g2.p.length / 3, U0 = id % 8 / 8, V0 = 1 - (id >> 3) / 8; if (l < 7) continue; g2.p.push(m[0] - tx, cy - .33, m[1] - tz, m[0] + tx, cy - .33, m[1] + tz, m[0] + tx, cy + .33, m[1] + tz, m[0] - tx, cy + .33, m[1] - tz); for (let e = 0; e < 4; e++) g2.n.push(sx, 0, sz); g2.u.push(U0, V0 - .125, U0 + .125, V0 - .125, U0 + .125, V0, U0, V0); g2.i.push(j, j + 1, j + 2, j, j + 2, j + 3); }
        } else quad(W, a, b, yb, y0 + fh, sx, sz, o, o + bays, (yb - y0) / fh, 1, 0, l, y0, col, thin || gl < 0 ? L.wall : gl, pat, sd);
        if (fl > 1) quad(W, a, b, y0 + fh, y0 + fh * fl, sx, sz, o, o + bays, 1, fl, 0, l, y0, col, lu, pat, sd);
        if (H0 > fh * fl + .2) quad(W, a, b, y0 + fh * fl, yt, sx, sz, o, o + bays, 0, .5, 0, l, y0, col, L.wall, pat, sd);
        if (par) quad(W, a, b, yt, yt + par, sx, sz, 0, bays, .4, .6, 0, l, y0, col, L.wall, pat, sd);
      }
    }
    if (kind === 8 || kind === 9) if (par) for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; quad(W, a, b, yt, yt + par, -(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0, 1, .4, .6, 0, l, y0, col, L.wall, pat, sd); }
    // ── 지붕
    const rc = kind === 9 ? pick(['#93b1c2', '#bcc6c9', '#9dbba9', '#cfa585'], r(8)) : kind === 7 ? pick(['#9cb7c2', '#ccd2d0', '#a9c4b3'], r(8)) : kind === 5 ? '#a4c5b4' : kind >= 3 ? pick(['#d8d5cc', '#c8c6bf', '#e0dcd1'], r(8)) : pick(ROOFS, r(8));
    if (pitched) {
      const b = obb(P), a = Math.atan2(-b.u[1], b.u[0]); let w = b.w, d = b.d, an = a; if (d > w) { [w, d] = [d, w]; an += Math.PI / 2; }
      const ov = .55, W2 = w / 2 + ov, D2 = d / 2 + ov, rs = kind === 8 ? d * .55 : Math.min(2.6, d * .3), hipd = kind === 8 ? 0 : D2 * .95, tc = kind === 8 ? pick(['#5f6c78', '#8d5646', '#6b7f76'], r(9)) : pick(['#c4836a', '#7f93a5', '#7da793', '#a07c67', '#b9705a', '#6d7982'], r(9)), To = { c: tc, m: M.tile };
      Rf.push(b.c[0], yt, b.c[1], an); const R1 = [-W2 + hipd, rs, 0], R2 = [W2 - hipd, rs, 0], sl = Math.hypot(D2, rs), uv = (x0, x1, x2, x3) => [[x0, 0], [x1, 0], [x2, sl], [x3, sl]];
      Rf.face([[-W2, -.12, D2], [W2, -.12, D2], R2, R1], To, uv(-W2, W2, W2 - hipd, -W2 + hipd)); Rf.face([[W2, -.12, -D2], [-W2, -.12, -D2], R1, R2], To, uv(-W2, W2, W2 - hipd, -W2 + hipd));
      if (hipd) { Rf.face([[W2, -.12, D2], [W2, -.12, -D2], R2], To, [[-D2, 0], [D2, 0], [0, sl]]); Rf.face([[-W2, -.12, -D2], [-W2, -.12, D2], R1], To, [[-D2, 0], [D2, 0], [0, sl]]); }
      else for (const s of [1, -1]) { const g = [[s * w / 2, -.1, s * d / 2], [s * w / 2, -.1, -s * d / 2], [s * w / 2, rs - .15, 0]]; Rf.face(g, { c: '#e9e1d3', m: M.plaster }); }
      Rf.bar(R1, R2, .34, .22, { c: mixHex(tc, '#20242a', .35) }); Rf.face([[-W2, -.13, -D2], [W2, -.13, -D2], [W2, -.13, D2], [-W2, -.13, D2]], { c: '#a59a8a' });
      if (kind === 8) { // 종탑과 십자가(밤에 붉은빛)
        const tw = Math.min(5, d * .4), th = Math.max(9, H0 * .9 + rs); Rf.push(-w / 2 - tw * .1, -H0, 0).box(tw, H0 + th * .62, tw, { c: '#e6ddce', m: M.plaster }); Rf.push(0, H0 + th * .62, 0).cyl(tw * .78, .1, th * .5, 4, { c: '#5b6672', m: M.tile, top: false }); Rf.push(0, th * .5, 0).box(.28, 2.8, .28, { c: '#e2574a', glow: 1 }).push(0, 1.65, 0).box(1.7, .28, .28, { c: '#e2574a', glow: 1 }).pop().pop().pop().pop();
      }
      Rf.pop(); continue;
    }
    const Q = inset(P, .24), O = { c: rc, m: M.roof }, cp = mixHex(rc, '#ffffff', .4), cop = { c: '#' + tint.map(v => Math.round(v * .55 + 255 * .42).toString(16).padStart(2, '0')).join('') };
    if (Q) {
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = Q[(i + 1) % n], d = Q[i]; Rf.face([[a[0], yt + par, a[1]], [b[0], yt + par, b[1]], [c[0], yt + par, c[1]], [d[0], yt + par, d[1]]], cop, undefined, [0, 1, 0]); Rf.face([[c[0], yt, c[1]], [d[0], yt, d[1]], [d[0], yt + par, d[1]], [c[0], yt + par, c[1]]], { c: mixHex(cop.c, '#6b675f', .25) }); }
      Rf.prism(Q, yt - .5, yt, { ...O, side: false });
    } else Rf.prism(P, yt - .5, yt + par, { ...O, side: false });
    // ── 옥상 물건
    roofs.push({ P, Q, x: cx, z: cz, yt, par, kind, fl, area, seed: sd, col: tint, rc });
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
    if (kind === 5 && area > 250) put(0, 0, () => T.box(5, 2.6, 4, { c: '#e6ddcc', m: M.plaster, topO: { c: rc } }));
    if (kind === 4) { put(0, 0, () => T.box(Math.min(6, iw), 3, Math.min(5, id * 1.4), { c: '#e4dfd4', topO: { c: '#c9c6bd' } })); }
    if (name) tall.push({ name, x: cx, z: cz, y: yt });
  }
  // ── 덩어리로 굽기
  const parts = [], LODS = [['roof', MAT.now, 0, 9e9, 9e9], ['top', melt(0, 0, 380, 470), 0, 470, 260], ['mid', melt(380, 470, 1500, 1900), 380, 1900, 700], ['hk', melt(0, 0, 330, 420), 0, 420, 420], ['hf', melt(330, 420, 0, 0), 330, 9e9, 9e9]]; // 이름 · 재질 · 보이는 거리 · 그림자 거리
  for (const [, C] of ch) {
    const W = C.w; if (W.i.length) { const g = new THREE.BufferGeometry(), n = W.p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 0 : Math.round(W.n[(i >> 2) * 3 + i % 4] * 127)), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(W.c), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(W.u, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(W.m, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(W.a, 4)); g.setIndex(W.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, wm); m.castShadow = m.receiveShadow = true; group.add(m); }
    for (const [k, mat, lo, hi, sh] of LODS) if (C[k].i.length) { const m = new THREE.Mesh(C[k].build(), mat); m.castShadow = m.receiveShadow = true; group.add(m); if (hi < 9e9 || lo) parts.push({ m, lo, hi, sh, s: m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere) }); }
    if (C.s.i.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(C.s.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(C.s.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(C.s.u, 2)); g.setIndex(C.s.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, sm); m.receiveShadow = true; group.add(m); parts.push({ m, lo: 0, hi: 1250, sh: 0, s: g.boundingSphere }); }
  }
  for (const [, C] of ch) for (const k in C) delete C[k]; ch.clear(); // 만들 때 쓴 목록을 비움(메모리)
  const cp = new THREE.Vector3(), dm = riseDepth('now'); group.traverse(o => { if (o.isMesh && o.castShadow) o.customDepthMaterial = dm; });
  return {
    group, tall, walls, roofs, L, signs: nSign,
    // 시각에 따라 켜진 창의 비율
    hour(h) { const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, e = h < 12 ? h + 24 : h; CU.uLitH.value = .06 + .54 * s(17.5, 20, e) * (1 - s(22.5, 25.5, e)) + (h > 5 && h < 9 ? .22 * s(5, 6.5, h) * (1 - s(7.5, 9, h)) : 0); CU.uLitS.value = .1 + .85 * s(16.5, 18.5, e) * (1 - .8 * s(21.8, 24, e)); },
    tick(dt, t, cam) { cp.copy(cam.cam.position); for (const p of parts) { const d = cp.distanceTo(p.s.center), r = p.s.radius; p.m.visible = d - r < p.hi && d + r > p.lo; if (p.sh) p.m.castShadow = d - r < p.sh; } }
  };
}
