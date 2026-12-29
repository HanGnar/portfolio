// 땅 · 길 · 물 · 모형 받침. 길과 풀밭의 경계는 거리 그림(g1~g5)으로 그려 가까이서도 또렷함
import { THREE, U, H, Geo, M, MAT, PAL, patch, mesh, LOW } from './core.js';
const C = s => new THREE.Color(s);
export const GU = { // 계절에 따라 바뀌는 땅 색
  g1: { value: null }, g2: { value: null }, g3: { value: null }, g4: { value: null }, g5: { value: null }, o1: { value: null }, o2: { value: null },
  uGa: U.lawnA, uGb: U.lawnB, uWd: { value: C('#7d8a52') }, uSim: { value: 0 }
};
const SEASON = { uGa: ['#a5b57c', '#8fa56d', '#c1ad79', '#c0b492'], uGb: ['#879c69', '#718d5a', '#a3915e', '#a69a7a'], uWd: ['#848c5a', '#627a44', '#a08257', '#8d8268'] };
const SC = Object.fromEntries(Object.entries(SEASON).map(([k, v]) => [k, v.map(C)]));
export function groundSeason(w) { for (const k in SC) { const c = GU[k].value.setRGB(0, 0, 0); SC[k].forEach((q, i) => { c.r += q.r * w[i]; c.g += q.g * w[i]; c.b += q.b * w[i]; }); } }

export const GLSL_G = `
uniform sampler2D g1, g2, g3, g4, g5, o1, o2; uniform vec3 uGa, uGb, uWd; uniform float uSim;
float A( float v ) { float d = ( v * 255. - 128. ) / 25.4, w = max( fwidth( d ) * .75, .025 ); return smoothstep( - w, w, d ); }
float D( float v ) { return ( v * 255. - 128. ) / 25.4; }
float An( float v, float n ) { float d = ( v * 255. - 128. ) / 25.4, w = max( fwidth( d ) * .75, .04 ); return smoothstep( - w, w, d + n ); } // 가장자리가 들쭉날쭉한 경계
float yard = 0.; // 1796년 밤, 불 켠 집 마당
vec3 grassCol( vec2 p, float f ) { return lawn0( p, nzw( p ), f ); }
`;
const GROUND = `
	vec2 p = vWP.xz, q = ( p + 1000. ) / 2000.; float f = max( fwidth( p.x ), fwidth( p.y ) ), near = 1. - smoothstep( .04, .35, f );
	vec3 a = texture2D( g1, q ).rgb, b = texture2D( g2, q ).rgb, e = texture2D( g3, q ).rgb, o = texture2D( g4, q ).rgb;
	#ifdef CUT
	if ( D( e.b ) > 0. ) discard;
	#endif
	float n5 = .5, n6 = .5; vec2 bp = vec2( 0. ); if ( near > 0. ) { vec4 q1 = texture2D( uNoise, p / 5.3 ), q2 = texture2D( uNoise, mat2( .8, .6, -.6, .8 ) * p / 1.31 ); n5 = q1.b; n6 = q2.b; bp = ( vec2( q1.b, q2.b ) - .5 ) * near; } // 가까이서 보이는 알갱이와 요철
	vec2 nw = nzw( p ); float n1 = texture2D( uNoise, p / 140. + nw * .2 ).r, n2 = nz2( p, nw, f ), n3 = .5, n4 = .5; if ( near > 0. ) { n3 = texture2D( uNoise, p / 2.7 ).b; n4 = texture2D( uNoise, p * 1.7 ).g; }
	float al = A( a.g ), dl = D( a.g ), rd = A( a.r ), dr = D( a.r ), sw = A( a.b ), pz = A( b.g ), hard = max( max( rd, al ), max( sw, pz ) ), pk = A( o.g ); bool open = max( hard, pk ) < .998; // 덮이지 않은 땅
	// 집 사이 마당
	vec3 c = lin( mix( vec3( .715, .695, .645 ), vec3( .765, .735, .67 ), smoothstep( .35, .65, n1 ) ) ) * ( .9 + .2 * n2 ) * mix( 1., .93 + .14 * n3, near );
	if ( open ) { vec2 yq = p / 9.5 + nw * .7, yi = floor( yq ), yf = abs( fract( yq ) - .5 ); float yk = 1. - smoothstep( .25, 1.2, f ); c *= 1. + ( h21( yi ) - .5 ) * .2 * yk; c *= 1. - .16 * ( 1. - smoothstep( .012, .02 + f * .12, .5 - max( yf.x, yf.y ) ) ) * near; if ( near > 0. ) c *= 1. - .13 * near * smoothstep( .54, .7, textureLod( uNoise, p / 8.7 + .6, max( 0., log2( f * 29.4 ) ) ).b ); } // 터마다 다른 톤 · 시멘트 이음 · 때
	c = mix( c, uGb * 1.02, smoothstep( .6, .68, n2 ) * smoothstep( .45, .6, n1 ) * .55 );
	{ vec2 lf = abs( fract( p / 4.6 ) - .5 ); c = mix( c, lin( vec3( .765, .735, .675 ) ) * ( .92 + .16 * n2 ) * ( 1. - .1 * near * ( 1. - smoothstep( .012, .022 + f * .25, .5 - max( lf.x, lf.y ) ) ) ), A( o.b ) ); }
	float ty = A( b.b ); c = mix( c, lin( vec3( .85, .785, .675 ) ) * ( .9 + .2 * n2 ) * mix( 1., .86 + .2 * n5 + .1 * n4, near ), ty );
	float ej = ( n5 - .5 ) * .5 + ( n6 - .5 ) * .34, gr = An( e.r, ej * near ), wd = A( e.g );
	float ok = oldK( p ); vec3 lw = c; if ( gr > .002 && open || ok > .002 ) { lw = lawn0( p, nw, f ); c = mix( c, lw, gr ); }
	c = mix( c, uWd * ( .78 + .44 * n2 ) * mix( 1., .8 + .4 * n3, near ), smoothstep( -1.2, 1.2, D( e.g ) + ( n3 - .5 ) * 2.4 ) );
	if ( pk > .002 ) c = mix( c, lin( vec3( .555, .56, .565 ) ) * ( .88 + .22 * n2 ) * mix( 1., .92 + .16 * n5, near ) * ( 1. - .1 * smoothstep( .5, .66, textureLod( uNoise, p / 29. + .1, max( 0., log2( f * 8.8 ) ) ).b ) ), pk );
	// 광장 · 보행로
	if ( pz > .002 ) { vec2 t = p / 3.; vec2 g = abs( fract( t ) - .5 ); float j = 1. - smoothstep( .0, .03 + f * .4, .5 - max( g.x, g.y ) ); vec2 s = p / .75, sg = abs( fract( s ) - .5 ); float js = 1. - smoothstep( .0, .05 + f * 1.4, .5 - max( sg.x, sg.y ) );
		vec3 z = lin( vec3( .85, .825, .775 ) ) * ( .9 + .16 * h21( floor( t ) ) * ( 1. - smoothstep( .3, 1.4, f ) ) + .06 * n2 + ( .1 * h21( floor( s ) + 7. ) + .1 * ( n5 - .5 ) ) * near ); z *= 1. - .2 * j * ( 1. - smoothstep( .2, .9, f ) ) - .12 * js * near; c = mix( c, z, pz ); }
	if ( sw > .002 ) { float r = floor( p.y / .42 ); vec2 s = vec2( p.x / .84 + .5 * mod( r, 2. ), p.y / .42 ), sg = abs( fract( s ) - .5 ); float js = 1. - smoothstep( 0., .06 + f * 2., .5 - max( sg.x * 1., sg.y ) );
		vec3 z = lin( mix( vec3( .765, .735, .69 ), vec3( .83, .785, .73 ), h21( floor( s ) ) * near + .5 * ( 1. - near ) ) ) * ( .9 + .18 * n2 ) * mix( 1., .92 + .16 * n5, near ); z *= 1. - .22 * js * near; c = mix( c, z, sw ); }
	float pt = An( b.r, ej * near * .8 ); c = mix( c, mix( lin( vec3( .83, .765, .645 ) ), lin( vec3( .765, .7, .585 ) ), smoothstep( .42, .66, n2 + ( n5 - .5 ) * .3 ) * .6 ) * ( .92 + .16 * n2 ) * mix( 1., .82 + .24 * n5 + .14 * n4, near ), pt ); // 흙길: 다져진 자리와 모래
	// 골목 · 큰 길
	if ( al > .002 && rd < .998 ) { vec3 z = lin( mix( vec3( .575, .575, .572 ), vec3( .69, .675, .645 ), smoothstep( .47, .53, n1 + ( n2 - .5 ) * .05 ) ) ) * ( .9 + .2 * n2 ) * mix( 1., .9 + .12 * n5 + .1 * n4, near ); z *= 1. - .1 * smoothstep( 1.3, .5, dl ); { float pc = h21( floor( p / 6.3 + nw * .4 ) ); vec2 pq = abs( fract( p / 6.3 + nw * .4 ) - .5 ); z *= mix( 1., pc > .5 ? .9 : 1.05, step( .72, abs( pc * 2. - 1. ) ) * step( max( pq.x, pq.y * 1.4 ), .36 ) * ( 1. - smoothstep( .15, .9, f ) ) ); } /* 덧씌운 자리 */ { float gt = smoothstep( .52, .46, dl ), gk = 1. - smoothstep( .12, .7, f ), gj = 1. - smoothstep( .0, .03 + f * .6, abs( fract( ( p.x + p.y ) / 1.6 ) - .5 ) * 1.6 ); vec3 gz = lin( vec3( .755, .74, .7 ) ) * ( .9 + .18 * n5 ) * ( 1. - .28 * gj * near ); z = mix( z, gz, gt * mix( .35, .9, gk ) ); z *= 1. - .34 * gk * ( 1. - smoothstep( .0, .05 + f * .5, abs( dl - .5 ) ) ); } /* 양옆 배수로 */ c = mix( c, z, al ); }
	if ( rd > .002 ) { vec3 z = lin( vec3( .512, .516, .524 ) ) * ( .88 + .24 * n2 ) * mix( 1., .9 + .1 * n5 + .12 * n4, near ); float pn = texture2D( uNoise, p / 47. + 3. ).b; z *= 1. - .12 * smoothstep( .46, .62, pn ) + .1 * smoothstep( .44, .3, pn ); { float a1 = abs( texture2D( uNoise, p / 37. + .2 ).r - .5 ), nk = 1. - smoothstep( .03, .16, f ); z *= 1. - .34 * nk * ( 1. - smoothstep( .0012, .005, a1 ) ) * smoothstep( .5, .6, pn ); } z = mix( z, lin( vec3( .66, .65, .63 ) ) * ( .92 + .16 * n5 ), smoothstep( .46, .4, dr ) * smoothstep( .1, .16, f < .5 ? .2 : 0. ) ); z *= 1. - .25 * smoothstep( .05, .0, abs( dr - .44 ) ) * near; /* 아스팔트: 얼룩 · 잔금 · 길가 물홈 */ c = mix( c, z, rd ); }
	float curb = smoothstep( -.34, -.28, dr ) * ( 1. - smoothstep( -.05, .02, dr ) ) * max( sw, .0 ); c = mix( c, lin( vec3( .86, .85, .815 ) ) * mix( 1., .78 + .22 * step( .03, abs( fract( ( p.x + p.y ) / 1.1 ) - .5 ) ), near ), curb * .92 ); c *= 1. - .3 * smoothstep( .3, .02, dr ) * rd * max( .4, near );
	c *= mix( .5, 1., pow( o.r, .9 ) ); { float sf = max( gr, wd ) * ( 1. - hard ); vec2 g = bp * mix( .22, .85, sf ) + ( vec2( n2, n1 ) - .5 ) * .25 * sf; g.x -= curb * 0.; wN = normalize( wN + vec3( g.x, 0., g.y ) ); normal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz ); hjGloss = rd * .25; hjRough = .62; }
	snowAmt *= mix( 1., .14 + .5 * smoothstep( .55, .7, n2 ), max( rd, max( al * .85, max( sw, pt ) * .8 ) ) );
	if ( ok > .002 ) { // 1796년: 풀밭 · 논밭 · 집터 · 흙길
		vec3 u = texture2D( o1, q ).rgb; vec4 w = texture2D( o2, q ); vec2 wq = q * 1024. - .5, wf = fract( wq ); ivec2 wi = ivec2( floor( wq ) ), wx = ivec2( 1, 0 ); float wo = mix( mix( texelFetch( o2, wi, 0 ).b, texelFetch( o2, wi + wx, 0 ).b, wf.x ), mix( texelFetch( o2, wi + wx.yx, 0 ).b, texelFetch( o2, wi + 1, 0 ).b, wf.x ), wf.y ); // 옛 숲 가장자리를 부드럽게 읽음
		float wdm = smoothstep( -4.4, 2.4, D( wo ) + ( n3 - .5 ) * 2.4 + ( n2 - .5 ) * 6. ), fd = A( u.g ), dd = D( u.g ), rk = 1. - smoothstep( .2, 1.1, f ), an = w.r * 3.1416;
		vec3 gc = lawnOld( lw, n2 );
		vec3 co = mix( gc, lin( vec3( .79, .71, .56 ) ) * ( .9 + .2 * n2 ), smoothstep( .52, .7, n2 ) * .4 );
		float pa = smoothstep( .42, .58, texture2D( uNoise, p / 83. + .37 ).r ), row = abs( fract( dot( p, vec2( cos( an ), sin( an ) ) ) / 1.25 ) - .5 ) * 2., wet = step( .5, w.g ), pt2 = pa * .55 + .45 * ( .5 + .5 * sin( w.r * 90. ) ); // 논밭마다 조금씩 다른 색
		vec3 dry = uSeason.x * mix( lin( vec3( .655, .585, .465 ) ), lin( vec3( .6, .6, .43 ) ), pa ) + uSeason.y * mix( lin( vec3( .5, .57, .375 ) ), lin( vec3( .6, .625, .43 ) ), pt2 ) + uSeason.z * mix( lin( vec3( .66, .61, .48 ) ), lin( vec3( .6, .56, .465 ) ), pa ) + uSeason.w * lin( vec3( .72, .65, .53 ) );
		vec3 rice = uSeason.x * mix( lin( vec3( .62, .59, .45 ) ), lin( vec3( .56, .62, .4 ) ), pa ) + uSeason.y * mix( lin( vec3( .47, .585, .365 ) ), lin( vec3( .565, .64, .41 ) ), pt2 ) + uSeason.z * mix( lin( vec3( .77, .68, .46 ) ), lin( vec3( .81, .735, .51 ) ), pt2 ) + uSeason.w * lin( vec3( .74, .68, .55 ) );
		vec3 crop = mix( dry * ( 1. - .3 * rk * smoothstep( .4, 1., row ) ), rice * ( 1. - ( .13 + .12 * uSeason.x ) * rk * smoothstep( .5, 1., row ) ), wet ) * ( .92 + .16 * n2 );
		co = mix( co, uWd * ( .78 + .44 * n2 ) * mix( 1., .8 + .4 * n3, near ), wdm ); co = mix( co, crop, fd ); { vec2 dr = vec2( cos( an ), sin( an ) ); wN = normalize( wN + vec3( dr.x, 0., dr.y ) * sin( dot( p, dr ) / 1.25 * 6.2832 ) * .42 * rk * fd * ok ); normal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz ); } /* 고랑 */ co *= 1. - .2 * fd * ( 1. - smoothstep( 0., .7, dd ) );
		co = mix( co, lin( vec3( .85, .765, .625 ) ) * ( .93 + .14 * n2 ) * mix( 1., .92 + .16 * n4, near ), max( A( u.b ), A( b.b ) * step( abs( p.x + 275. ), 130. ) * step( abs( p.y - 5. ), 185. ) ) );
		co = mix( co, lin( vec3( .88, .8, .67 ) ) * ( .93 + .14 * n2 ) * mix( 1., .92 + .16 * n4, near ), A( u.r ) );
		co = mix( vec3( dot( co, vec3( .3, .59, .11 ) ) ), co, 1. - uVivid * 1.35 ); c = mix( c, co, ok ); yard = ok * smoothstep( -1.5, 2., D( u.b ) ) * smoothstep( .44, .56, texture2D( uNoise, floor( p / 13. ) * .173 ).r );
	}
	diffuseColor.rgb = c;
`;
// 그림 풀기는 화면 밖에서 하고(멈춤 없음), 안 되는 브라우저에서는 보통 방식으로
const load = async (n, srgb) => {
  const u = window.HSF?.[n] || n; let t;
  try { const r = await fetch(u); if (!r.ok) throw r.status; const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, b = await r.blob(); let m = await createImageBitmap(b, o); if (LOW && m.width > 1024) { m.close(); m = await createImageBitmap(b, { ...o, resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'medium' }); } t = new THREE.Texture(m); t.onUpdate = () => { t.onUpdate = null; t.image.close?.(); }; } catch (e) { t = await new Promise((ok, no) => new THREE.TextureLoader().load(u, ok, undefined, no)); }
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
};

export async function buildGround(dir = 'data/') {
  const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true; GU.o1.value = GU.o2.value = none;
  const wait = Promise.all([1, 2, 3, 4, 5].map(i => load(dir + 'g' + i + '.webp').then(t => { GU['g' + i].value = t; }))), W = await fetch(dir + 'water.json').then(r => r.json()); wait.catch(() => 0); // 큰 그림 다섯 장은 받는 동안 다른 것을 먼저 만들고, 첫 그림을 그리기 직전에만 기다림
  const group = new THREE.Group(), mk = cut => patch(new THREE.MeshLambertMaterial(), { key: 'ground' + cut, uniforms: GU, defines: cut ? { CUT: 1 } : {}, fHead: GLSL_G, fColor: GROUND }), gm = mk(''), gc = mk('c');
  const wet = new Set(); for (const [x0, z, x1] of [...W.bed, ...W.pond]) for (const x of [x0 - 6, x1 + 6]) for (const y of [z - 6, z + 8]) wet.add(Math.floor((x + 1000) / 400) + ',' + Math.floor((y + 1000) / 400)); // 물이 지나는 조각만 뚫음
  // 땅을 5 x 5 조각으로
  const N = 80, st = 5, two = [];
  for (let cz = 0; cz < 5; cz++) for (let cx = 0; cx < 5; cx++) {
    const n = N + 1, pos = new Float32Array(n * n * 3), nor = new Int8Array(n * n * 4), idx = new Uint16Array(N * N * 6);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -1000 + (cx * N + i) * st, z = -1000 + (cz * N + j) * st, k = j * n + i, y = H(x, z), nx = H(x - st, z) - H(x + st, z), nz = H(x, z - st) - H(x, z + st), l = Math.hypot(nx, 2 * st, nz);
      pos.set([x, y, z], k * 3); nor[k * 4] = nx / l * 127; nor[k * 4 + 1] = 2 * st / l * 127; nor[k * 4 + 2] = nz / l * 127;
    }
    let w = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.set([a, c, b, b, c, d], w); w += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const g2 = new THREE.BufferGeometry(), i2 = new Uint16Array(N * N * 6 / 4); for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]); w = 0; for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) { const a = j * n + i, b = a + 2, c = a + n * 2, d = c + 2; i2.set([a, c, b, b, c, d], w); w += 6; } g2.setIndex(new THREE.BufferAttribute(i2, 1)); g2.boundingSphere = g.boundingSphere;
    const m = new THREE.Mesh(g, wet.has(cx + ',' + cz) ? gc : gm); m.receiveShadow = true; m.castShadow = false; m.renderOrder = 60; group.add(m); two.push([m, g, g2]);
  }
  group.add(...water(W), slab());
  let lite = false; const tick = (dt, t, cam) => { const q = cam.now.d > (lite ? 1500 : 1650); if (q !== lite) { lite = q; for (const [m, a, b] of two) m.geometry = q ? b : a; } };
  return { group, mat: gm, W, tick, wait };
}

// ───────── 물 ─────────
function water(W) {
  const bank = (x, z) => H(x, z) - 2.9;
  const strips = (S, yf, step) => {
    const pos = [], idx = [];
    for (const [x0, z, x1] of S) {
      const n = Math.max(1, Math.round((x1 - x0) / 4));
      for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, k = pos.length / 3; for (const [x, y] of [[a, z], [b, z], [b, z + step], [a, z + step]]) pos.push(x, yf(x, y), y); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); return g;
  };
  const wm = patch(new THREE.MeshLambertMaterial(), {
    key: 'water', uniforms: GU, vHead: 'uniform sampler2D g5;', vMove: '{ float d = ( texture2D( g5, ( position.xz + 1000. ) / 2000. ).r * 255. - 128. ) / 25.4; transformed.y += .5 * smoothstep( .1, - 1., d ); }', fHead: GLSL_G + `uniform mat4 uPrevVP; uniform sampler2D uPrevCol, uPrevZ;
    // 물에 비친 모습: 반사된 빛줄기를 화면에서 따라가 처음 만나는 것을 바로 앞 장면에서 읽음
    vec4 mirror( vec3 o, vec3 d, float ph ) { float L = 1.2 + ph * 1.2, s = 1.16; vec3 a = o; float t0 = 0.;
      for ( int i = 0; i < 26; i ++ ) { t0 += L; L *= s; vec3 w = o + d * t0; vec4 c = uPrevVP * vec4( w, 1. ); vec2 u = c.xy / c.w * .5 + .5; if ( c.w < 1. || u.x < 0. || u.x > 1. || u.y > 1. || u.y < 0. ) return vec4( 0. ); float z = textureLod( uPrevZ, u, 0. ).r;
        if ( z < c.w - .15 && z > c.w - L * 1.6 - 2.5 ) { float t1 = t0 - L / s, tm = t0; for ( int k = 0; k < 5; k ++ ) { float m = ( t1 + tm ) * .5; vec4 e = uPrevVP * vec4( o + d * m, 1. ); vec2 v = e.xy / e.w * .5 + .5; if ( textureLod( uPrevZ, v, 0. ).r < e.w - .1 ) tm = m; else t1 = m; } vec4 e = uPrevVP * vec4( o + d * tm, 1. ); u = e.xy / e.w * .5 + .5; vec3 k = textureLod( uPrevCol, u, 0. ).rgb; vec2 b = abs( u * 2. - 1. ); return vec4( lin( k ), ( 1. - smoothstep( .8, 1., max( b.x, b.y ) ) ) * ( 1. - smoothstep( 60., 130., tm ) ) ); } }
      return vec4( 0. ); }
    vec2 rip( vec2 p, float t, vec2 fl ) { vec2 u = p / 7. - fl * t * .11, v = p / 3.1 - fl * t * .2 + 5.; float e = .012; 
      float a = texture2D( uNoise, u ).b + .6 * texture2D( uNoise, v ).b, bx = texture2D( uNoise, u + vec2( e, 0. ) ).b + .6 * texture2D( uNoise, v + vec2( e, 0. ) ).b, by = texture2D( uNoise, u + vec2( 0., e ) ).b + .6 * texture2D( uNoise, v + vec2( 0., e ) ).b; return vec2( a - bx, a - by ) / e; }`,
    fColor: `
	hjAO = mix( 1., hjAO, .4 ); vec2 p = vWP.xz, q = ( p + 1000. ) / 2000.; float f = max( fwidth( p.x ), fwidth( p.y ) ), n2 = texture2D( uNoise, p / 19. ).r, n3 = texture2D( uNoise, p / 2.7 ).b;
	if ( D( texture2D( g3, q ).b ) < -.35 ) discard;
	vec3 z = texture2D( g5, q ).rgb; float dw = D( z.r ) + ( n3 - .5 ) * .7, wet = smoothstep( -.12, .12, dw ), still = max( A( z.g ), A( z.b ) );
	vec2 fl = mix( normalize( vec2( .14, 1. ) ), vec2( .08, .03 ), still ); vec2 rr = rip( p, uTime, fl ); float cal = 1. - smoothstep( .1, 1.2, f );
	vec3 V = normalize( cameraPosition - vWP ), N = normalize( vec3( rr.x * mix( .034, .02, still ) * cal, 1., rr.y * mix( .034, .02, still ) * cal ) );
	float fr = .05 + .95 * pow( 1. - max( 0., dot( V, N ) ), 3.4 );
	vec3 deep = mix( lin( vec3( .2, .345, .35 ) ), lin( vec3( .2, .33, .3 ) ), still ), sh = lin( vec3( .47, .52, .43 ) ) * ( .8 + .4 * n3 );
	vec3 w = mix( sh, deep, smoothstep( .1, 2.4, dw ) );
	float foam = 0.;
	{ float d = p.y + 566.; foam = smoothstep( 3.2, .2, abs( d - 1.5 ) ) * step( abs( p.x - 78. ), 15. ); foam = max( foam, smoothstep( 13., 0., d ) * step( 0., d ) * smoothstep( .5, .72, texture2D( uNoise, vec2( p.x / 5., p.y / 16. - uTime * .22 ) ).b ) * step( abs( p.x - 78. ), 16. ) ); }
	foam = max( foam, ( 1. - still ) * .32 * smoothstep( .6, .8, texture2D( uNoise, vec2( p.x / 9., p.y / 47. - uTime * .05 ) ).r ) * smoothstep( .5, .75, texture2D( uNoise, vec2( p.x / 2.1, p.y / 6. - uTime * .3 ) ).b ) * cal );
	// 산책 바닥과 풀 둑
	vec3 walk = mix( grassCol( p, f ), lin( vec3( .8, .74, .64 ) ) * ( .92 + .16 * n2 ), smoothstep( -2.1, -2.4, dw ) );
	c0 = mix( walk, w, wet ); wetK = wet; foamK = foam * wet; frK = fr; nW = N;
	diffuseColor.rgb = mix( c0, vec3( .9, .94, .95 ), foamK ); snowAmt *= 1. - wet;`,
    fEmit: '',
    fOut: `if ( wetK > 0. ) { vec3 V = normalize( cameraPosition - vWP ), Rf = reflect( - V, nW ), Hh = normalize( V + uSunDir ); vec3 sk = mix( uSkyCol * vec3( .86, .94, 1. ), uSkyCol * .74 + vec3( .02, .05, .1 ), Rf.y ) * ( 1. - .35 * uNight ); vec4 mr = vPrev.w < 900. ? mirror( vWP, normalize( vec3( Rf.x, max( .06, Rf.y ), Rf.z ) ), fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) ) : vec4( 0. ); sk = mix( sk, mr.rgb, mr.a * ( 1. - smoothstep( 600., 900., vPrev.w ) ) ); outgoingLight = mix( outgoingLight, sk, clamp( frK * 1.25 + .05, 0., 1. ) * wetK * .9 * ( 1. - foamK ) ); float gK = smoothstep( 50., 300., vPrev.w ); outgoingLight += uSunCol * pow( max( 0., dot( nW, Hh ) ), mix( 220., 60., gK ) ) * mix( 2.2, .3, gK ) * wetK; outgoingLight += lampAt( vWP + vec3( nW.x, 0., nW.z ) * 30., 0. ) * uLamp * frK * wetK * .9; }`
  });
  const base = wm.onBeforeCompile; // 여러 단계에서 같이 쓰는 값 선언
  wm.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity ); vec3 c0 = vec3( 0. ), nW = vec3( 0., 1., 0. ); float wetK = 0., foamK = 0., frK = 0.;'); };
  const mk = g => { const m = new THREE.Mesh(g, wm); m.receiveShadow = true; return m; };
  const bed = mk(strips(W.bed, bank, 2)), pondY = {}, lvl = (x, z) => (x > 0 ? H(145, -619) - 1 : H(-160, 60) - .75), pond = mk(strips(W.pond, lvl, 2));
  // 둑 벽
  const g = new Geo();
  for (const w of W.walls) {
    const P = w.p, n = P.length / 2, dep = (x, z) => w.k === 0 ? H(x, z) - 3.1 : lvl(x, z) - .1;
    for (let i = 0; i < n; i++) {
      const a = [P[i * 2], P[i * 2 + 1]], b = [P[(i + 1) % n * 2], P[(i + 1) % n * 2 + 1]], t = w.t[i]; if (t === 2) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 6));
      for (let j = 0; j < k; j++) {
        const p = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], q = [a[0] + (b[0] - a[0]) * (j + 1) / k, a[1] + (b[1] - a[1]) * (j + 1) / k], yp = H(...p), yq = H(...q), top = .22;
        const F = (y0p, y1p, y0q, y1q, o) => { g.quad([p[0], y0p, p[1]], [q[0], y0q, q[1]], [q[0], y1q, q[1]], [p[0], y1p, p[1]], o, [[0, 0], [L / k, 0], [L / k, y1q - y0q], [0, y1p - y0p]]); };
        if (t === 1) { F(yp - .95, yp + top, yq - .95, yq + top, { c: '#cfc8ba', m: M.plain, flood: .08 }); F(dep(...p), yp - .95, dep(...q), yq - .95, { c: '#4a4c49', m: M.plain }); const e = g.c.length, lo = [118, 126, 121]; for (let v = 0; v < 6; v++) g.c[e - 12 + v] = lo[v % 3]; }
        else F(dep(...p), yp + top, dep(...q), yq + top, { c: w.k ? PAL.stoneLight : PAL.stone, m: M.stone, flood: w.k ? .1 : .05 });
        // 위쪽 갓돌
        const dx = (q[0] - p[0]) / (L / k), dz = (q[1] - p[1]) / (L / k), nx = dz, nz = -dx, wd = .45;
        g.face([[p[0], yp + top, p[1]], [q[0], yq + top, q[1]], [q[0] + nx * wd, yq + top, q[1] + nz * wd], [p[0] + nx * wd, yp + top, p[1] + nz * wd]], { c: '#ddd5c5', m: M.plain, flood: .06 }, undefined, [0, 1, 0]);
        g.face([[q[0] + nx * wd, yq - .2, q[1] + nz * wd], [p[0] + nx * wd, yp - .2, p[1] + nz * wd], [p[0] + nx * wd, yp + top, p[1] + nz * wd], [q[0] + nx * wd, yq + top, q[1] + nz * wd]], { c: '#cfc7b6', m: M.plain, flood: .05 });
      }
    }
  }
  // 다리 기둥(지금만): 다리 옆면이 이어진 길이를 고르게 나눔
  const pr = new Geo();
  for (const w of W.walls) {
    const P = w.p, n = P.length / 2, on = i => w.t[(i + n) % n] === 1, at = i => [P[(i + n) % n * 2], P[(i + n) % n * 2 + 1]]; if (w.k !== 0) continue;
    for (let i = 0; i < n; i++) if (on(i) && !on(i - 1)) {
      const E = []; let L = 0; for (let j = i; on(j) && E.length < n; j++) { const a = at(j), b = at(j + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > .01) E.push([a, b, L, l]); L += l; }
      const c = L > 10 ? Math.max(1, Math.round(L / 8.5) - 1) : 0;
      for (let k = 1; k <= c; k++) { const d = L * k / (c + 1), [a, b, s0, l] = E.find(e => d <= e[2] + e[3]) || E[E.length - 1], dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, x = a[0] + dx * (d - s0) + dz * .1, z = a[1] + dz * (d - s0) - dx * .1; pr.push(x, H(x, z) - 3.1, z, Math.atan2(-dz, dx)).box(1., 2.2, .95, { c: '#c4bcac', m: M.plain, top: false }).pop(); }
    }
  }
  const bankMesh = mesh(g, MAT.solid2), pierMesh = mesh(pr, MAT.now, false); bankMesh.name = 'bank'; pierMesh.name = 'pier';
  return [bed, pond, bankMesh, pierMesh];
}

// ───────── 모형 받침: 잘린 땅의 옆면과 바닥 그림자 ─────────
function slab() {
  const G = new THREE.Group(), m = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { key: 'slab', defines: { NO_SNOW: 1 }, fColor: `
	float u = abs( wN.x ) > .5 ? vWP.z : vWP.x, dp = demAt( vWP.xz ) - vWP.y, w = ( texture2D( uNoise, vec2( u / 210., .3 ) ).r - .5 ) * 16., y = dp + w * smoothstep( 1., 14., dp );
	vec3 c = lin( vec3( .53, .41, .29 ) ); c = mix( c, lin( vec3( .62, .5, .36 ) ), smoothstep( 9., 9.6, y ) ); c = mix( c, lin( vec3( .5, .39, .28 ) ), smoothstep( 21., 21.6, y ) ); c = mix( c, lin( vec3( .67, .56, .43 ) ), smoothstep( 33., 33.6, y ) ); c = mix( c, lin( vec3( .56, .45, .34 ) ), smoothstep( 48., 48.6, y ) );
	c *= .9 + .2 * texture2D( uNoise, vec2( u / 60., vWP.y / 9. ) ).b; c = mix( lin( vec3( .3, .25, .18 ) ), c, smoothstep( .5, 1.3, dp ) ); diffuseColor.rgb = c;` });
  for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const v = [], nn = [], id = [];
    for (let i = 0; i <= 400; i++) { const t = -1000 + i * 5, x = ax ? t : s * 1000, z = ax ? s * 1000 : t; v.push(x, H(x, z), z, x, -46, z); nn.push(ax ? 0 : s, 0, ax ? s : 0, ax ? 0 : s, 0, ax ? s : 0); if (i < 400) { const a = i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(id); const w = new THREE.Mesh(g, m); G.add(w); // 모형 옆면에는 건물 그림자가 얼룩지지 않게
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, sd: U.sunDir, night: U.night }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: 'varying vec2 p; uniform vec3 sd; uniform float night; void main(){ vec2 o = p + sd.xz / max( .35, sd.y ) * 46.; vec2 d = max( abs( o ) - 985., 0. ), e = max( abs( p ) - 990., 0. ); float a = .30 * exp( - length( d ) / 60. ) + .22 * exp( - length( e ) / 26. ) + .12 * exp( - length( e ) / 230. ); gl_FragColor = vec4( .16, .13, .12, a * ( 1. - .35 * night ) ); }' }));
  sh.position.y = -46.3; sh.renderOrder = -5; G.add(sh);
  return G;
}

// ───────── 차선 · 횡단보도 · 정지선 (roads.json) ─────────
export function buildMarks(R) {
  const g = new Geo(), Wt = { c: '#f2efe6', m: M.plain }, Yl = { c: '#dfae45', m: M.plain }, up = .05;
  const seg = (a, b, w, o) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < .02) return; const n = Math.max(1, Math.ceil(l / 5)), nx = -dz / l * w / 2, nz = dx / l * w / 2; for (let i = 0; i < n; i++) { const p = [a[0] + dx * i / n, a[1] + dz * i / n], q = [a[0] + dx * (i + 1) / n, a[1] + dz * (i + 1) / n]; const f = (x, z) => [x, H(x, z) + up, z]; g.face([f(p[0] + nx, p[1] + nz), f(q[0] + nx, q[1] + nz), f(q[0] - nx, q[1] - nz), f(p[0] - nx, p[1] - nz)], o, undefined, [0, 1, 0]); } };
  const walk = (P, on, off, w, o) => { let left = on, draw = true; for (let i = 0; i < P.length - 1; i++) { let a = P[i]; const b = P[i + 1]; let L = Math.hypot(b[0] - a[0], b[1] - a[1]); const ux = (b[0] - a[0]) / (L || 1), uz = (b[1] - a[1]) / (L || 1); while (L > .001) { const s = Math.min(L, left), c = [a[0] + ux * s, a[1] + uz * s]; if (draw) seg(a, c, w, o); a = c; L -= s; left -= s; if (left <= .001) { draw = !draw; left = draw ? on : off; } } } };
  const pts = A => { if (Array.isArray(A[0])) return A; const o = []; for (let i = 0; i < A.length; i += 2) o.push([A[i], A[i + 1]]); return o; };
  const off = (P, d) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
  const poly = (P, w, o) => { for (let i = 0; i < P.length - 1; i++) seg(P[i], P[i + 1], w, o); };
  for (const [k, w, A] of R.marks || []) { const P = pts(A); if (k === 0) poly(P, w || .15, Wt); else if (k === 1) walk(P, 3, 3.5, w || .15, Wt); else if (k === 2) poly(P, w || .15, Yl); else if (k === 3) { poly(off(P, .14), .13, Yl); poly(off(P, -.14), .13, Yl); } else if (k === 4) poly(P, w || .45, Wt); }
  for (const q of R.crossings || []) { // 얼룩말 무늬
    const c = Array.isArray(q) ? { x: q[0], z: q[1], ry: q[2], len: q[3], w: q[4] } : q, n = Math.max(2, Math.floor(c.len / .95)), sx = Math.sin(c.ry), sz = Math.cos(c.ry), w = c.w || 4;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n * c.len - c.len / 2, x = c.x + sx * t, z = c.z + sz * t; seg([x - sz * w / 2, z + sx * w / 2], [x + sz * w / 2, z - sx * w / 2], .48, Wt); }
  }
  for (const [x, z, ry, k] of R.arrows || []) { const s = Math.sin(ry), c = Math.cos(ry), P = (a, b) => [x + c * a + s * b, z - s * a + c * b], t = (a, b, d) => { const f = q => { const w = P(...q); return [w[0], H(...w) + up, w[1]]; }; g.face([f(a), f(b), f(d)], Wt, undefined, [0, 1, 0]); }; if (k === 0 || k > 2) { seg(P(0, -1.6), P(0, .8), .16, Wt); t([-.42, .8], [.42, .8], [0, 2]); t([.42, .8], [-.42, .8], [0, 2]); } if (k === 1 || k === 3) { seg(P(0, -1.6), P(0, .2), .16, Wt); seg(P(0, .2), P(.6, .5), .16, Wt); t([.55, .1], [.55, .95], [1.3, .6]); t([.55, .95], [.55, .1], [1.3, .6]); } if (k === 2 || k === 4) { seg(P(0, -1.6), P(0, .2), .16, Wt); seg(P(0, .2), P(-.6, .5), .16, Wt); t([-.55, .1], [-.55, .95], [-1.3, .6]); t([-.55, .95], [-.55, .1], [-1.3, .6]); } }
  const m = new THREE.Mesh(g.build(), MARK); m.receiveShadow = true; m.renderOrder = 61; m.name = 'marks';
  return m;
}
export const MARK = patch(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, transparent: true, depthWrite: false }), { key: 'mark', fBase: 'diffuseColor.rgb *= lin( vColor.rgb );', fColor: 'float wr = texture2D( uNoise, vWP.xz / 1.9 ).b; diffuseColor.rgb *= .86 + .14 * wr; diffuseColor.a = ( .9 - .25 * smoothstep( .55, .8, wr ) ) * ( 1. - .8 * uSnow ) * ( 1. - oldK( vWP.xz ) ); snowAmt = 0.;' });

// ───────── 밤에 바닥과 벽 아래에 퍼지는 불빛: R 가로등, G 성벽 조명, B 가게 앞 ─────────
export function buildLampMap(city, fort, alley, pal = []) {
  const S = LOW ? 1024 : 2048, k = S / 2000, P = v => (v + 1000) * k, px = new Uint8Array(S * S * 4);
  // 둥근 불빛 하나를 칸마다 더함(ch: 빨강 가로등 · 초록 성벽 · 파랑 가게 · 넷째 1796년 등불). 그림판에 그렸다가 다시 읽는 것보다 열 배쯤 빠름
  const stamp = (ch, x, z, r, v) => {
    const n = Math.ceil(r * k * 2) + 2, R = n / 2, X = P(x), Z = P(z), i0 = Math.max(0, Math.ceil(X - R - .5)), i1 = Math.min(S - 1, Math.floor(X + R - .5)), j1 = Math.min(S - 1, Math.floor(Z + R - .5));
    for (let j = Math.max(0, Math.ceil(Z - R - .5)); j <= j1; j++) { const b = (j + .5 - Z) / R, bb = b * b; for (let i = i0, q = (j * S + i0) * 4 + ch; i <= i1; i++, q += 4) { const a = (i + .5 - X) / R, d = a * a + bb; if (d >= 1) continue; const e = 1 - Math.sqrt(d), w = px[q] + v * 255 * e * e * (1 - d) + .5; px[q] = w > 255 ? 255 : w; } }
  };
  for (const [x, z, ry] of city?.lamps || []) stamp(0, x + Math.sin(ry || 0) * 1.4, z + Math.cos(ry || 0) * 1.4, 17, .8);
  for (const [x, , z] of alley || []) stamp(0, x, z, 12, .5); // 골목 보안등
  for (const [kind, , , seed, front, A] of city?.b || []) if (kind === 2 || kind === 3 || kind === 7) {
    const n = A.length / 2, i = ((front < 0 ? 0 : front) % n + n) % n, j = (i + 1) % n, x0 = A[i * 2], z0 = A[i * 2 + 1], x1 = A[j * 2], z1 = A[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.round(l / 5)); let cx = 0, cz = 0; for (let q = 0; q < n; q++) { cx += A[q * 2] / n; cz += A[q * 2 + 1] / n; }
    let nx = (z1 - z0) / (l || 1), nz = -(x1 - x0) / (l || 1); if (((x0 + x1) / 2 - cx) * nx + ((z0 + z1) / 2 - cz) * nz < 0) { nx = -nx; nz = -nz; }
    for (let q = 0; q < m; q++) if ((seed * 7 + q * 3) % 10 < 7) stamp(2, x0 + (x1 - x0) * (q + .5) / m + nx * 1.6, z0 + (z1 - z0) * (q + .5) / m + nz * 1.6, 6.5, .42);
  }
  for (const [x, z, r, v] of pal) stamp(0, x, z, r, v); // 행궁 등불
  const path = fort?.path || []; let acc = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], ax = a.x ?? a[0], az = a.z ?? (a[2] ?? a[1]), bx = b.x ?? b[0], bz = b.z ?? (b[2] ?? b[1]), l = Math.hypot(bx - ax, bz - az); if (l > 60) continue; for (let t = 9 - acc; t < l; t += 9) stamp(1, ax + (bx - ax) * t / l, az + (bz - az) * t / l, 13, .3); acc = (acc + l) % 9; }
  const t = new THREE.DataTexture(px, S, S, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.lampMap.value = t;
  t.stampOld = L => { for (const [x, z, r, v] of L) stamp(3, x, z, r, v); t.needsUpdate = true; t.stampOld = () => 0; };
  return t;
}
export const loadOld = async (dir = 'data/') => { GU.o1.value = await load(dir + 'o1.webp'); try { const t = await load(dir + 'o2.webp'); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1; t.needsUpdate = true; GU.o2.value = t; } catch (e) { void e; } }; // o1 흙길 · 논밭 · 집터, o2 고랑 방향 · 논
