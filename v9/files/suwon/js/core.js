// 수원화성 디오라마 · 모두가 함께 쓰는 도구(색 · 무늬 · 도형 쌓기 · 한옥 · 땅 높이)
import * as THREE from './three.module.min.js';
export { THREE };
// 휴대폰: 그림 크기 · 자세한 모양을 쓰는 거리 · 그림자 칸 수를 줄임
export const LOW = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

// ───────── 색 이름표 ─────────
export const PAL = {
  stone: '#cfc1a7', stoneDark: '#b5a78e', stoneLight: '#dfd4c0', // 성돌(화강석)
  brick: '#8f8a86', brickWarm: '#9d8474', brickDark: '#74706d', // 전돌
  tile: '#525a63', tileDark: '#3d444c', ridge: '#e9e3d6', ridgeDark: '#444b53', // 기와와 회마루
  wood: '#9b4f3a', woodDark: '#6e392b', woodLight: '#b98a62', // 석간주 기둥, 맨 나무
  green: '#46806e', greenDark: '#2f5a4d', blue: '#41628f', red: '#b2442f', yellow: '#d8a648', // 단청
  plaster: '#f1eadb', paper: '#efe5cd', earth: '#c9ae86', sand: '#dccba9', grass: '#9db262',
  metal: '#8b9095', dark: '#33363a', white: '#f6f3ec', black: '#232528'
};
export const M = { plain: 0, stone: 1, brick: 2, tile: 3, plaster: 4, door: 5, dan: 6, rafter: 7, wood: 8, pave: 9, thatch: 10, glass: 11, paint: 12, glow: 13, cloth: 14, roof: 15, metal: 16, concrete: 17, bark: 18, lacquer: 19 };

// ───────── 함께 쓰는 값 ─────────
const V3 = THREE.Vector3, C = s => new THREE.Color(s);
export const U = {
  vivid: { value: 0 }, lawnA: { value: new THREE.Color('#abba78') }, lawnB: { value: new THREE.Color('#8ea267') },
  time: { value: 0 }, wind: { value: new V3(.8, .6, 1) }, season: { value: new THREE.Vector4(1, 0, 0, 0) },
  snow: { value: 0 }, night: { value: 0 }, lamp: { value: 0 }, cloud: { value: .3 },
  sunDir: { value: new V3(-.5, .7, .4).normalize() }, sunCol: { value: C('#fff0d8') }, skyCol: { value: C('#cfe0ee') },
  floodCol: { value: C('#ffffff').multiplyScalar(1.75) }, lampCol: { value: C('#ffc98a').multiplyScalar(1.2) }, glowCol: { value: C('#ffcf94').multiplyScalar(1.6) },
  bounce: { value: C('#000') }, era: { value: new THREE.Vector4(14, 86, 0, 1) }, haze: { value: new THREE.Vector4(.85, .88, .9, 0) }, noise: { value: null }, lampMap: { value: null }, dem: { value: null },
  prevVP: { value: new THREE.Matrix4() }, ao: { value: null }, prevCol: { value: null }, prevZ: { value: null }, // 바로 앞 장면: 자리 · 구석 그늘 · 작은 그림 · 거리(post.js가 채움)
  shZ: { value: null }, shK: { value: new THREE.Vector4(1 / 4096, 100, 3600, .03) }, shN: { value: 0 }, aoK: { value: 1.7 }
};
const names = { uVivid: 'vivid', uLawnA: 'lawnA', uLawnB: 'lawnB', uTime: 'time', uWind: 'wind', uSeason: 'season', uSnow: 'snow', uNight: 'night', uLamp: 'lamp', uCloud: 'cloud', uSunDir: 'sunDir', uSunCol: 'sunCol', uSkyCol: 'skyCol', uFloodCol: 'floodCol', uLampCol: 'lampCol', uGlowCol: 'glowCol', uHaze: 'haze', uBounce: 'bounce', uEra: 'era', uNoise: 'noise', uLampMap: 'lampMap', uDem: 'dem', uPrevVP: 'prevVP', uAO: 'ao', uPrevCol: 'prevCol', uPrevZ: 'prevZ', uShZ: 'shZ', uShK: 'shK', uShN: 'shN', uAoK: 'aoK' };
export const shared = () => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, U[v]]));

// 무늬에 쓰는 이어 붙는 잡티 그림
(function makeNoise() {
  const N = 256, a = new Uint8Array(N * N * 4);
  let s = 11;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const layer = n => { const g = Float32Array.from({ length: n * n }, r); return (x, y) => { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, f = u - i, h = v - j, sx = f * f * (3 - 2 * f), sy = h * h * (3 - 2 * h), q = (p, w) => g[(w % n) * n + p % n]; return (q(i, j) * (1 - sx) + q(i + 1, j) * sx) * (1 - sy) + (q(i, j + 1) * (1 - sx) + q(i + 1, j + 1) * sx) * sy; }; };
  const L = [4, 8, 16, 32, 64, 128].map(layer), F = [8, 16, 32].map(layer);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4;
    a[k] = 255 * (L[0](x, y) * .42 + L[1](x, y) * .28 + L[2](x, y) * .16 + L[3](x, y) * .09 + L[4](x, y) * .05);
    a[k + 1] = 255 * r();
    a[k + 2] = 255 * (F[0](x, y) * .5 + F[1](x, y) * .3 + F[2](x, y) * .2);
    a[k + 3] = 255 * L[5](x, y);
  }
  const t = new THREE.DataTexture(a, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  U.noise.value = t;
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  black.needsUpdate = true;
  U.lampMap.value = black; U.prevCol.value = black; const far = new THREE.DataTexture(new Float32Array([6e4]), 1, 1, THREE.RedFormat, THREE.FloatType); far.needsUpdate = true; U.prevZ.value = U.shZ.value = far; const one = new THREE.DataTexture(new Float32Array(8), 2, 2, THREE.RGFormat, THREE.FloatType); one.needsUpdate = true; U.ao.value = one;
})();

// ───────── 땅 높이 ─────────
let dem = new Float32Array(401 * 401);
// 이진 자료: 올린 곳에서는 글자로 바꿔 둔 .json을 읽음
export async function loadBin(u) {
  if (location.hostname === 'd.local') { const r = await fetch(u); if (!r.ok) throw r.status; return r.arrayBuffer(); }
  const r = await fetch(u.replace(/\.bin$/, '.b.json')); if (!r.ok) throw r.status; const s = atob((await r.json()).b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer;
}
export async function loadBase(dir = 'data/') {
  const a = new Uint16Array(await loadBin(dir + 'dem.bin'));
  dem = Float32Array.from(a, v => v / 100);
  const t = new THREE.DataTexture(Uint16Array.from(dem, v => THREE.DataUtils.toHalfFloat(v)), 401, 401, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  U.dem.value = t;
  return dem;
}
export function H(x, z) {
  const u = Math.min(399.999, Math.max(0, (x + 1000) / 5)), v = Math.min(399.999, Math.max(0, (z + 1000) / 5)), a = u | 0, b = v | 0, s = u - a, t = v - b, k = b * 401 + a;
  return (dem[k] * (1 - s) + dem[k + 1] * s) * (1 - t) + (dem[k + 401] * (1 - s) + dem[k + 402] * s) * t;
}

// ───────── 그림자: 가까운 곳은 촘촘한 그림자, 먼 곳은 전체 그림자 ─────────
// 방향빛 0번 = 해(가까운 그림자), 1번 = 빛 없이 그림자만 주는 전체용. 닿은 곳은 또렷하고 가린 물건이 멀수록 가장자리가 흐려짐
// 읽는 자리를 배열로 두면 그래픽 장치가 점마다 배열을 새로 만들어 느려지므로, 자리마다 한 줄씩 풀어 씀
const TAPS = (L, f) => L.map(([x, y]) => f(`R * vec2( ${x.toFixed(4)}, ${y.toFixed(4)} )`)).join(' '), HB = [ [ 0.0036, 0.0092 ], [ -0.0568, 0.0935 ], [ -0.2761, 0.03 ], [ -0.3557, -0.3725 ], [ -0.5555, 0.4444 ], [ 0.52, 0.7812 ], [ -0.0317, -0.0157 ], [ 0.0658, -0.0192 ], [ -0.0307, -0.1548 ], [ 0.1725, 0.1266 ], [ 0.2305, -0.2623 ], [ 0.0089, 0.4282 ], [ 0.608, 0.0407 ], [ 0.1263, -0.8113 ] ], HP = [ [0.25, 0.0], [-0.3193, 0.2925], [0.0489, -0.5569], [0.4024, 0.5249], [-0.7385, -0.1306], [0.6996, -0.445], [-0.234, 0.8705], [-0.4463, -0.8593] ], HF = [ [ 0.2887, 0 ], [ -0.3687, 0.3378 ], [ 0.0564, -0.643 ], [ 0.4647, 0.6061 ], [ -0.8528, -0.1509 ], [ 0.8078, -0.5139 ] ];
THREE.ShaderChunk.shadowmap_pars_fragment += `
#if defined( HJ ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
uniform sampler2D uShZ; uniform float uShN; uniform vec4 uShK; // 1/칸 수, 그림자 폭(m), 깊이 범위(m), 해의 번짐
vec2 hjPlane( vec3 c, float lim ) { vec3 a = dFdx( c ), b = dFdy( c ); float d = a.x * b.y - a.y * b.x; return abs( d ) < 1e-16 ? vec2( 0. ) : clamp( vec2( b.y * a.z - a.y * b.z, a.x * b.z - b.x * a.z ) / d, - lim, lim ); }
float hjWide = 0.; // 그림자 가장자리가 화면 점 몇 개에 걸쳐 번지는지
float hjQuad( float v, float w ) { vec2 q = .5 - mod( floor( gl_FragCoord.xy ), 2. ); float a = v + q.x * dFdx( v ); a += q.y * dFdy( a ); return mix( v, clamp( a, 0., 1. ), w ); } // 붙어 있는 네 점의 값을 고르게 나눔
mat2 hjRot( float ph ) { float c = cos( ph ), s = sin( ph ); return mat2( c, s, - s, c ); }
// 잎: 네 번만 읽음
float hjLeafSh( vec3 c, float ph ) { mat2 R = hjRot( ph ) * ( 2. * uShK.x ); float v = 0.; ${TAPS(HF.slice(0, 4), o => `v += texture( directionalShadowMap[ 0 ], vec3( c.xy + ${o}, c.z ) );`)} return v * .25; }
float hjNear( vec4 co, float ph ) {
	vec3 c = co.xyz / co.w; float W = uShK.y, D = uShK.z, tx = W * uShK.x; vec2 pl = hjPlane( c, 4. * W / D ), o; c.z -= ( .01 + tx * .5 ) / D; mat2 R = hjRot( ph ); float v = 0.;
	if ( W > 560. ) { R *= 1.5 * uShK.x; ${TAPS(HF.slice(0, 5), o => `o = ${o}; v += texture( directionalShadowMap[ 0 ], vec3( c.xy + o, c.z + dot( o, pl ) ) );`)} return v * .2; } // 멀리 볼 때는 번지는 폭이 한두 칸이라 다섯 번으로 충분
	float pm = W * length( vec2( length( dFdx( co.xy ) ), length( dFdy( co.xy ) ) ) ) * .7071, sr = min( 1.5, W * .02 ) / W, s = 0., n = 0., z, zl = c.z - .04 / D; mat2 Q = R * sr;
	${TAPS(HB.slice(0, 6), o => `o = ${o.replace('R', 'Q')}; z = textureLod( uShZ, c.xy + o, 0. ).r - dot( o, pl ); if ( z < zl ) { s += z; n += 1.; }`)} // 여섯 곳이 모두 같으면 거기서 끝
	hjWide = smoothstep( 1.4, 3.4, sr * W / pm ); if ( n < .5 ) return texture( directionalShadowMap[ 0 ], c );
	if ( n > 5.5 ) return 0.;
	${TAPS(HB.slice(6, 11), o => `o = ${o.replace('R', 'Q')}; z = textureLod( uShZ, c.xy + o, 0. ).r - dot( o, pl ); if ( z < zl ) { s += z; n += 1.; }`)}
	float rr = clamp( ( c.z - s / n ) * D * uShK.w, tx * 1.2, sr * W ); hjWide = smoothstep( 1.4, 3.4, rr / pm ); R *= rr / W;
	${TAPS(HP, o => `o = ${o}; v += texture( directionalShadowMap[ 0 ], vec3( c.xy + o, c.z + dot( o, pl ) ) );`)}
	return v / ${HP.length}.;
}
float hjFar( vec4 co, float ph ) {
	vec3 c = co.xyz / co.w; vec2 pl = hjPlane( c, 4. * 2960. / 5000. ), o; c.z -= .25 / 5000.; float v = 0.; mat2 R = hjRot( ph ) * ( 1.4 * uShK.x );
	if ( uShN > 1.5 ) { ${TAPS([[.5, .1], [-.5, -.1]], o => `o = ${o}; v += texture( directionalShadowMap[ 1 ], vec3( c.xy + o, c.z + dot( o, pl ) ) );`)} return v * .5; } // 전체를 볼 때는 한 칸이 화면 점보다 작아 두 번으로 충분
	${TAPS(HF, o => `o = ${o}; v += texture( directionalShadowMap[ 1 ], vec3( c.xy + o, c.z + dot( o, pl ) ) );`)}
	return v / ${HF.length}.;
}
#endif
`;
{
  const k = 'lights_fragment_begin', src = THREE.ShaderChunk[k], a = src.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = src.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  THREE.ShaderChunk[k] = src.slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight = directionalLights[ 0 ];
	getDirectionalLightInfo( directionalLight, directLight );
	#ifdef HJ
	hjSun = hjSelf;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
	float hjS = 1.;
	if ( receiveShadow && hjSun > 0. && ( hjLeaf > 0. || dot( geometryNormal, directLight.direction ) > 0. ) ) {
		vec3 nc = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 pq = mod( floor( gl_FragCoord.xy ), 2. ); float ph = ( interleavedGradientNoise( floor( gl_FragCoord.xy * .5 ) ) + ( pq.x + 2. * pq.y ) * .25 ) * PI2;
		float rim = max( min( uShN, 1. ), smoothstep( .8, .97, max( abs( nc.x - .5 ), abs( nc.y - .5 ) ) * 2. ) ), s0 = 1., s1 = 1.;
		if ( rim < 1. ) s0 = hjLeaf > 0. ? hjLeafSh( vec3( nc.xy, nc.z - ( .02 + uShK.y * uShK.x ) / uShK.z ), ph ) : hjNear( vDirectionalShadowCoord[ 0 ], ph );
		if ( rim > 0. ) s1 = hjFar( vDirectionalShadowCoord[ 1 ], ph );
		hjS = mix( s0, s1, rim ); hjWide *= 1. - rim;
	}
	hjSun *= hjQuad( hjS, hjWide );
	#endif
	if ( hjSun > .001 && uCloud > .001 ) hjSun *= 1. - uCloud * cloudAt( vWP.xz ); directLight.color *= hjSun;
	#elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	if ( receiveShadow ) directLight.color *= getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
	#endif
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + src.slice(b).replace( '#ifdef USE_LIGHT_PROBES_GRID', `#ifdef HJ
	{ float a = dot( wN.xz, normalize( uSunDir.xz + 1e-4 ) ), h = 1. - wN.y * wN.y; irradiance *= mix( vec3( .93, .985, 1.07 ), vec3( 1.09, 1.03, .95 ), .5 + .5 * a * h ); } // 해 쪽 하늘은 따뜻하고 반대쪽은 푸름
	#endif
	#ifdef USE_LIGHT_PROBES_GRID` );
}
// 햇빛: 고르게 퍼지는 빛 + 잎을 뚫고 나오는 빛(hjLeaf) + 매끈한 면의 반짝임(hjGloss, hjRough)
THREE.ShaderChunk.lights_lambert_pars_fragment = THREE.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	#ifdef HJ
	if ( hjLeaf > 0. ) { float k = saturate( .5 - .5 * dot( geometryNormal, directLight.direction ) ), f = pow( saturate( dot( geometryViewDir, - directLight.direction ) ), 4. ); reflectedLight.directDiffuse += directLight.color * hjLeaf * ( k * .55 + f * .5 ) * BRDF_Lambert( material.diffuseColor * vec3( 1.12, 1.1, .62 ) ); }
	if ( hjGloss > 0. && dotNL > 0. ) { vec3 h = normalize( directLight.direction + geometryViewDir ); float nh = saturate( dot( geometryNormal, h ) ), vh = saturate( dot( geometryViewDir, h ) ), a = hjRough * hjRough, a2 = a * a, d = nh * nh * ( a2 - 1. ) + 1., F = .04 + .96 * pow( 1. - vh, 5. ); reflectedLight.directSpecular += irradiance * hjGloss * F * a2 / ( 3.14159 * d * d * max( .1, vh * vh ) * ( 4. * a + 2. ) ); }
	#endif`);
// 그림자를 그릴 때 해에서 잰 깊이도 색으로 남김(가장자리 흐림을 셈할 때 읽음)
THREE.ShaderLib.depth.fragmentShader = THREE.ShaderLib.depth.fragmentShader.replace('vec4( vec3( 1.0 - fragCoordZ ), opacity )', 'vec4( vec3( fragCoordZ ), opacity )');

// ───────── 밝기 곡선: 고른 색을 그대로 살리고 밝은 곳만 부드럽게 누름. hjGlow는 빛이 번질 만큼 밝은 정도 ─────────
THREE.ShaderChunk.colorspace_pars_fragment += `
float hjGlow = 0.;
vec3 hjTone( vec3 c ) {
	c = max( c, vec3( 0. ) ); const float S = .68, Ds = .16; float p = max( c.r, max( c.g, c.b ) ); hjGlow = max( hjGlow, clamp( ( p - 1.15 ) * .3, 0., 1. ) );
	if ( p > S ) { float d = 1. - S, np = 1. - d * d / ( p + d - S ); c *= np / p; float g = 1. - 1. / ( Ds * ( p - np ) + 1. ); c = mix( c, vec3( np ), g ); }
	float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( l ), c, 1.08 ); // 채도
	c = mix( c, c * c * ( 3. - 2. * c ), .2 ); // 밝고 어두운 차이
	return clamp( c, 0., 1. );
}
vec3 hjEnc( vec3 c ) { c = mix( pow( c, vec3( .41666 ) ) * 1.055 - .055, c * 12.92, vec3( lessThanEqual( c, vec3( .0031308 ) ) ) ); return c + ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.; }
`;
THREE.ShaderChunk.tonemapping_fragment = 'gl_FragColor.rgb = hjTone( gl_FragColor.rgb );';
THREE.ShaderChunk.colorspace_fragment = 'gl_FragColor.rgb = hjEnc( gl_FragColor.rgb );\n#ifdef OPAQUE\n\tgl_FragColor.a = 1. - hjGlow;\n#endif'; // 불투명한 것은 a에 빛나는 정도를 남김(1 = 안 빛남)

// ───────── 공용 셰이더 조각 ─────────
const ERA = `float oldK( vec2 p ) { if ( uEra.z < 1. ) return 1. - uEra.w; if ( uEra.z > 2900. ) return uEra.w; float i = 1. - smoothstep( uEra.z - 170., uEra.z, distance( p, uEra.xy ) ); return mix( 1. - i, i, uEra.w ); } // 0 지금, 1 1796년
`;
// 건물이 땅에서 솟거나 가라앉음(k: 다 솟은 정도)
const rise = k => `
#ifdef USE_INSTANCING
	{ vec4 o = instanceMatrix * vec4( 0., 0., 0., 1. ); vec2 e = o.xz; float k = ${k}; if ( k < .999 ) { vec2 g = ( instanceMatrix * vec4( transformed.x, 0., transformed.z, 1. ) ).xz; float b = texture2D( uDem, ( ( g + 1000. ) / 5. + .5 ) / 401. ).r - 1.2; transformed.y = mix( ( b - o.y ) / length( instanceMatrix[ 1 ].xyz ), transformed.y, k ); } }
#else
	{ vec2 e = transformed.xz; float k = ${k}; if ( k < .999 ) { float b = texture2D( uDem, ( ( e + 1000. ) / 5. + .5 ) / 401. ).r - 1.2; transformed.y = mix( b, transformed.y, k ); } }
#endif`;
export const RISE = { now: rise('( 1. - oldK( e ) )'), old: rise('oldK( e )') };
export const GLSL_V = `
varying vec3 vWP; varying vec4 vPrev; uniform mat4 uPrevVP;
uniform float uTime, uSnow, uNight, uLamp; uniform vec4 uSeason, uEra; uniform vec3 uWind; uniform sampler2D uNoise, uDem;
` + ERA;
export const GLSL_F = `
varying vec3 vWP; varying vec4 vPrev; uniform sampler2D uAO; uniform float uAoK;
float hjGloss = 0., hjRough = .5, hjLeaf = 0., hjSun = 1., hjSelf = 1., hjAO = 1.; // 재질이 정하는 값: 반짝임 · 거칠기 · 잎 비침 · 그림자 뒤 남은 햇빛 · 자기 그늘 · 구석 그늘
// 구석 그늘을 바로 앞 장면에서 같은 자리를 찾아 읽음(거리가 다른 점은 빼고 섞음)
float aoAt() { vec2 u = vPrev.xy / vPrev.w; if ( vPrev.w <= 0. || max( abs( u.x ), abs( u.y ) ) > 1. ) return 1.; vec2 e = textureLod( uAO, u * .5 + .5, 0. ).rg; if ( abs( e.g - vPrev.w ) < vPrev.w * .008 + .03 ) return e.r; /* 대부분은 한 번에 끝남 */ ivec2 S = textureSize( uAO, 0 ) - 1; vec2 t = ( u * .5 + .5 ) * vec2( S + 1 ) - .5, f = fract( t ); ivec2 i = ivec2( floor( t ) ), o = ivec2( 0 );
	vec2 a = texelFetch( uAO, clamp( i, o, S ), 0 ).rg, b = texelFetch( uAO, clamp( i + ivec2( 1, 0 ), o, S ), 0 ).rg, c = texelFetch( uAO, clamp( i + ivec2( 0, 1 ), o, S ), 0 ).rg, d = texelFetch( uAO, clamp( i + 1, o, S ), 0 ).rg;
	vec4 w = ( vec4( ( 1. - f.x ) * ( 1. - f.y ), f.x * ( 1. - f.y ), ( 1. - f.x ) * f.y, f.x * f.y ) + .02 ) * max( vec4( 0. ), 1. - abs( vec4( a.g, b.g, c.g, d.g ) - vPrev.w ) / ( vPrev.w * .02 + .12 ) ); float s = dot( w, vec4( 1. ) ); return s < .01 ? 1. : dot( w, vec4( a.r, b.r, c.r, d.r ) ) / s; }
uniform float uTime, uSnow, uNight, uLamp, uCloud, uVivid; uniform vec4 uSeason, uHaze, uEra; uniform vec3 uWind, uSunDir, uSunCol, uSkyCol, uFloodCol, uLampCol, uGlowCol, uBounce, uLawnA, uLawnB; uniform sampler2D uNoise, uLampMap, uDem;
// 풀밭 색: 땅과 성벽 비탈이 같은 색을 씀
float oldK( vec2 p );
// 같은 무늬가 줄지어 보이지 않게: 크기와 방향이 다른 두 겹을 겹치고 자리를 완만하게 밀어 둠. 멀리서는 더 큰 얼룩
vec2 nzw( vec2 p ) { return vec2( sin( p.y * .0173 + 1.9 * sin( p.x * .0091 ) ), sin( p.x * .0151 + 2.3 * sin( p.y * .0113 ) ) ) * .55; }
float nz2( vec2 p, vec2 w, float f ) { vec2 q = mat2( .8, .6, -.6, .8 ) * p; float a = texture2D( uNoise, p / 19. + w ).r + texture2D( uNoise, q / 43. ).r - 1.; return .5 + mix( a * .8, texture2D( uNoise, q / 127. - w * .3 ).r - .5, smoothstep( .2, 1.1, f ) * .85 ); }
vec3 lawn0( vec2 p, vec2 w, float f ) { float a = .5 + ( texture2D( uNoise, p / 170. ).r + texture2D( uNoise, mat2( .8, .6, -.6, .8 ) * p / 411. ).r - 1. ) * .7, b = .5 + ( texture2D( uNoise, p / 23. + w ).r + texture2D( uNoise, mat2( .6, -.8, .8, .6 ) * p / 57. ).r - 1. ) * .8 * ( 1. - smoothstep( .3, 1.3, f ) ), k = 1. - smoothstep( .05, .5, f ); vec3 c = mix( uLawnB, uLawnA, smoothstep( .3, .7, a * .6 + b * .4 ) );
	float n = texture2D( uNoise, p / 7.3 + w * 2. ).b, m = texture2D( uNoise, mat2( .8, .6, -.6, .8 ) * p * vec2( .43, .27 ) ).b; c *= .9 + .2 * n; return c * mix( 1., .78 + .44 * m, k ); }
vec3 lawnOld( vec3 c, float n2 ) { vec3 g = mix( vec3( dot( c, vec3( .3, .59, .11 ) ) ), c, .82 ) * vec3( 1., .955, 1. ); // 1796년 들판 색
	return mix( g, ( uSeason.x * vec3( .319, .387, .163 ) + uSeason.y * vec3( .223, .301, .13 ) + uSeason.z * vec3( .319, .337, .196 ) + uSeason.w * vec3( .448, .367, .214 ) ) * ( .86 + .28 * n2 ), .3 + .55 * uSeason.z ); }
vec3 lawnCol( vec2 p, float f ) { vec2 w = nzw( p ); vec3 c = lawn0( p, w, f ); float ek = oldK( p ); return ek > .002 ? mix( c, lawnOld( c, nz2( p, w, f ) ), ek ) : c; }
${ERA}float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
vec3 lin( vec3 c ) { return c * ( c * ( c * .305306011 + .682171111 ) + .012522878 ); }
float cloudAt( vec2 p ) { vec2 q = ( p + uWind.xy * uTime * 9. ) / 1700.; return smoothstep( .47, .66, texture2D( uNoise, q ).r * .8 + texture2D( uNoise, q * 3.1 ).b * .2 ); }
float demAt( vec2 p ) { return texture2D( uDem, ( ( p + 1000. ) / 5. + .5 ) / 401. ).r; }
vec3 lampAt( vec3 p, float up ) { vec4 t = texture2D( uLampMap, ( p.xz + 1000. ) / 2000. ); if ( t.r + t.g + t.b + t.a < .004 ) return vec3( 0. ); float h = p.y - demAt( p.xz ); if ( h < -3. ) return vec3( 0. ); h = max( 0., h ); float o = 1. - oldK( p.xz ); return ( ( uLampCol * t.r * o + vec3( 2.1, 1.05, .4 ) * t.a * ( 1. - o ) ) + uFloodCol * mix( vec3( 1., .42, .11 ), vec3( 1., .68, .34 ), smoothstep( .1, .6, t.g ) ) * t.g * ( .16 + .84 * o ) + vec3( .9, .95, 1. ) * t.b * o ) * exp( - h * h / 60. ) * ( 1. - .8 * smoothstep( .5, .8, up ) * smoothstep( 1.5, 2.5, h ) ); }
`;
// 어떤 재질이든 눈 · 밤 불빛 · 구름 그림자 · 멀리 옅어짐이 같이 붙게 함
export function patch(mat, o = {}) {
  mat.defines = { ...(mat.defines || {}), HJ: 1, ...(o.defines || {}) };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared(), o.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_V + (o.vHead || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vMove || ''))
      .replace(/}\s*$/, `
	vec4 hjWP = vec4( transformed, 1. );
	#ifdef USE_INSTANCING
	hjWP = instanceMatrix * hjWP;
	#endif
	vWP = ( modelMatrix * hjWP ).xyz; vPrev = uPrevVP * vec4( vWP, 1. );
	${o.vTail || ''}
}`);
    if (o.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_F + (o.fHead || ''))
      .replace('#include <color_fragment>', o.fBase || '#include <color_fragment>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	vec3 wN = normalize( ( vec4( normal, 0. ) * viewMatrix ).xyz );
	float snowAmt = uSnow, floodAmt = 0., glowAmt = 0.; hjAO = pow( aoAt(), uAoK );
	${o.fColor || ''}
	#ifndef NO_SNOW
	if ( uSnow > .001 ) { float s = snowAmt * smoothstep( .28, .72, wN.y + ( texture2D( uNoise, vWP.xz / 23. ).r - .5 ) * .7 ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( .86, .9, .96 ), vec3( .84, .7, .5 ), uNight ), s * .93 ); }
	#endif
	if ( uLamp > .001 ) totalEmissiveRadiance += diffuseColor.rgb * ( lampAt( vWP, wN.y ) + mix( vec3( 1., .39, .092 ), vec3( 1., .745, .434 ), smoothstep( .15, .95, floodAmt ) ) * 2.3 * floodAmt * ( 1. - .62 * oldK( vWP.xz ) ) ) * uLamp * ( .3 + .7 * hjAO );
	totalEmissiveRadiance += diffuseColor.rgb * uGlowCol * glowAmt;
	{ float bk = dot( wN, normalize( vec3( - uSunDir.x, - .12, - uSunDir.z ) ) ); if ( bk > 0. ) totalEmissiveRadiance += diffuseColor.rgb * uBounce * bk * ( .35 + .65 * exp( - max( 0., vWP.y - demAt( vWP.xz ) ) / 14. ) ) * hjAO; } // 햇볕 받은 땅에서 되비치는 빛
	${o.fEmit || ''}
	`)
      .replace('#include <aomap_fragment>', `{ vec3 a = min( diffuseColor.rgb, vec3( .9 ) ); reflectedLight.indirectDiffuse *= max( vec3( hjAO ), ( ( hjAO * ( 2.0404 * a - .3324 ) + ( .6417 - 4.7951 * a ) ) * hjAO + ( 2.7552 * a + .6903 ) ) * hjAO ); reflectedLight.directDiffuse *= mix( 1., hjAO, .3 ); } // 그늘진 구석도 둘레 색이 되비쳐 탁해지지 않음`)
      .replace('reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance', 'reflectedLight.directDiffuse + reflectedLight.directSpecular + reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular + totalEmissiveRadiance')
      .replace('#include <opaque_fragment>', `${o.fOut || ''}
	if ( uVivid > 0. ) { float lm = dot( outgoingLight, vec3( .3, .59, .11 ) ); outgoingLight = max( vec3( 0. ), mix( vec3( lm ), outgoingLight, 1. + uVivid ) ); } // 멀리서는 색이 섞여 흐려지므로 되살림
	{ float hz = 1. - exp( - max( 0., vViewPosition.z - 700. ) * uHaze.w ); outgoingLight = mix( outgoingLight, uHaze.rgb, hz ); }
	#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'hj' + (o.key || '');
  return mat;
}

// ───────── 건축용 공용 재질: 점마다 색 · 무늬 번호 · 빛남 · 조명 받음 ─────────
export const SURF = `
vec3 hjT = vec3( 1., 0., 0. ), hjB = vec3( 0., 1., 0. );
void frame( vec2 uv ) { vec3 dx = dFdx( vWP ), dy = dFdy( vWP ); vec2 a = dFdx( uv ), b = dFdy( uv ); float d = a.x * b.y - a.y * b.x, s = d < 0. ? - 1. : 1.; hjT = normalize( ( dx * b.y - dy * a.y ) * s + 1e-7 ); hjB = normalize( ( dy * a.x - dx * b.x ) * s + 1e-7 ); } // 무늬의 가로 · 세로가 향하는 쪽
vec3 tilt( vec3 N, vec2 g ) { return normalize( N - hjT * g.x - hjB * g.y ); } // g = 가로 · 세로로 1m 갈 때 높아지는 정도
vec2 edgeG( vec2 q, vec2 s, float r ) { vec2 a = q * s, b = ( 1. - q ) * s; return exp( - a / r ) - exp( - b / r ); } // 돌 모서리가 둥글게 꺾이는 정도
`;
const SOLID_HEAD = 'varying vec4 vFx; varying vec2 vUv2;' + SURF;
const SOLID_COLOR = `
	int m = int( vFx.x + .5 );
	vec2 uv = vUv2, fw = fwidth( uv ); float f = max( fw.x, fw.y );
	vec3 c = diffuseColor.rgb; vec4 n0 = texture2D( uNoise, vWP.xz / 31. + vWP.y / 47. );
	glowAmt = vFx.y / 255. * uLamp; floodAmt = vFx.z / 255.; vec2 tl = vec2( 0. ); float hy = vWP.y - demAt( vWP.xz ); // tl = 요철, hy = 땅에서 높이
	if ( m == 1 ) { // 성돌: 줄마다 크기가 다른 돌
		float k = 1. - smoothstep( .1, .42, f ), y = uv.y / .58, r = floor( y ), w = .7 + .55 * h21( vec2( r, 3. ) ), x = uv.x / w + h21( vec2( r, 7. ) ) * 9., id = floor( x );
		vec2 q = vec2( fract( x ), fract( y ) ), sz = vec2( w, .58 ); float t = h21( vec2( id, r ) ), t2 = h21( vec2( r, id ) + 5. ), t3 = h21( vec2( id + 3., r * 1.7 ) );
		float j = min( min( q.x, 1. - q.x ) * w, min( q.y, 1. - q.y ) * .58 ), kb = 1. - smoothstep( .03, .2, f );
		c *= mix( 1., .8 + .36 * t, k ); c = mix( c, c * vec3( 1.05, .965, .86 ), k * step( .74, t2 ) * .7 ); c = mix( c, c * vec3( .9, .955, 1.03 ), k * step( t2, .2 ) * .8 ); c = mix( c, c * vec3( 1.08, 1.06, 1.02 ), k * step( .86, t3 ) );
		vec3 g3 = texture2D( uNoise, uv / 1.7 + t * 5. ).rgb; float g4 = texture2D( uNoise, uv * 2.3 + t3 * 3. ).b;
		c *= 1. + ( ( g3.b - .5 ) * .34 + ( g4 - .5 ) * .16 ) * k; // 돌 결
		c *= 1. - .46 * k * ( 1. - smoothstep( .004, .028 + f * .7, j ) ); c *= .88 + .24 * n0.r;
		tl = ( edgeG( q, sz, .035 ) * 1.05 + ( vec2( t, t2 ) - .5 ) * .34 + ( vec2( g3.b, g4 ) - .5 ) * .42 ) * kb;
		float st = texture2D( uNoise, vec2( uv.x / 2.9, uv.y / 23. + .3 ) ).b; c *= 1. - .2 * smoothstep( .52, .72, st ) * smoothstep( 7., 1., abs( hy - 3. ) ); // 빗물 자국
		c = mix( c, c * vec3( .74, .82, .62 ), smoothstep( 1.5, .1, hy + ( g3.b - .5 ) * 1.6 ) * .55 * ( 1. - uSeason.w * .6 ) ); // 아랫단 이끼
	} else if ( m == 2 ) { // 전돌
		float k = 1. - smoothstep( .035, .14, f ), y = uv.y / .115, r = floor( y ), x = uv.x / .36 + .5 * mod( r, 2. ), id = floor( x ); vec2 q = vec2( fract( x ), fract( y ) ); float t = h21( vec2( id, r ) ), t2 = h21( vec2( r, id + 9. ) );
		c *= mix( 1., .78 + .4 * t, k ); c = mix( c, c * vec3( 1.1, .98, .9 ), k * step( .8, t2 ) * .8 ); float j = min( min( q.x, 1. - q.x ) * .36, min( q.y, 1. - q.y ) * .115 );
		c = mix( c, c * 1.3 + .04, k * .7 * ( 1. - smoothstep( .004, .014 + f * .7, j ) ) ); c *= .9 + .2 * n0.r;
		tl = ( edgeG( q, vec2( .36, .115 ), .012 ) * .7 + ( vec2( t, t2 ) - .5 ) * .16 ) * ( 1. - smoothstep( .012, .05, f ) );
		float st = texture2D( uNoise, vec2( uv.x / 2.3, uv.y / 19. ) ).b; c *= 1. - .16 * smoothstep( .5, .7, st ); c = mix( c, c * vec3( 1.18, 1.17, 1.14 ) + .015, smoothstep( .6, .75, texture2D( uNoise, uv / 5.3 + .4 ).b ) * .3 ); // 흰 백화
	} else if ( m == 3 ) { // 기와: 수키와 골과 막새
		float k = 1. - smoothstep( .07, .24, fw.x ), a = uv.x / .38 * 6.2831853, rib = cos( a ), id = floor( uv.x / .38 + .5 ), rw = floor( uv.y / .36 ), t = h21( vec2( id, rw ) );
		float k2 = 1. - smoothstep( .05, .2, fw.y ), v = fract( uv.y / .36 ); tl = vec2( sin( a ) * .95 * k, ( .16 - 1.1 * exp( - v / .09 ) ) * k2 * k );
		c = c * 1.3 + vec3( .004, .005, .007 ); c *= mix( .86, .6 + .5 * smoothstep( -.8, .5, rib ), k ); c *= 1. - .3 * k2 * smoothstep( .8, .98, v ); c *= mix( 1., .84 + .32 * t, k * k2 );
		if ( uv.y < .24 ) c = mix( c, c * 1.5 + .03, k * smoothstep( .1, .5, rib ) );
		float wz = texture2D( uNoise, uv / vec2( 2.6, 9. ) ).b, lz = texture2D( uNoise, vWP.xz / 13. ).r; c *= .82 + .36 * wz; c = mix( c, c * vec3( 1.16, 1.1, .98 ), smoothstep( .45, .7, lz ) * .5 ); snowAmt *= mix( 1., .72 + .28 * smoothstep( -.6, .4, rib ), k ); hjGloss = .75; hjRough = .5;
	} else if ( m == 4 ) { float a = texture2D( uNoise, uv / 3.1 ).b; c *= .93 + .09 * n0.r + .05 * ( a - .5 ); c *= 1. - .16 * ( 1. - smoothstep( 0., .6, uv.y + ( a - .5 ) * .4 ) ); tl = ( vec2( a, texture2D( uNoise, uv / 2.7 + .5 ).b ) - .5 ) * .12; }
	else if ( m == 5 ) { // 창호: 띠살문 한 짝이 u 1칸
		float k = 1. - smoothstep( .05, .16, f ); vec2 q = vec2( fract( uv.x ), uv.y ); vec3 frame = c, paper = lin( vec3( .94, .895, .79 ) ) * ( .9 + .16 * h21( vec2( floor( uv.x ), 3. ) ) );
		float e = min( min( q.x, 1. - q.x ) * 1.1, min( q.y, 1. - q.y ) * 2.4 ), body = smoothstep( .075, .085 + f, e ); float low = step( q.y, .27 );
		float vb = abs( fract( q.x * 6. ) - .5 ), band = max( max( step( abs( q.y - .88 ), .065 ), step( abs( q.y - .62 ), .09 ) ), step( abs( q.y - .36 ), .065 ) ), hb = abs( fract( q.y * 26. ) - .5 );
		float lat = max( smoothstep( .4, .44, vb ), band * smoothstep( .28, .36, hb ) );
		vec3 up = mix( paper * ( 1. - .2 * k * smoothstep( .3, .44, vb ) ), frame, lat * .85 * k + .22 * ( 1. - k ) ), dn = frame * ( 1.12 - .3 * step( .11, e ) * step( e, .13 ) );
		c = mix( frame, mix( up, dn, low ), body ); glowAmt *= body * ( 1. - low ) * ( 1. - lat * .8 * k );
	} else if ( m == 6 ) { // 단청 띠: u 한 칸이 공포 하나, v 0~1
		float k = 1. - smoothstep( .05, .3, f ); vec2 q = vec2( fract( uv.x ), clamp( uv.y, 0., 1. ) ); float a = abs( q.x - .5 );
		vec3 G = lin( vec3( .29, .53, .455 ) ), G2 = lin( vec3( .49, .68, .56 ) ), B = lin( vec3( .27, .41, .6 ) ), R = lin( vec3( .7, .29, .2 ) ), Y = lin( vec3( .87, .68, .33 ) ), W = lin( vec3( .95, .92, .84 ) ), K = lin( vec3( .2, .26, .25 ) );
		vec3 p;
		if ( q.y < .3 ) { float t = q.y / .3; p = G; if ( a > .33 ) { float s = ( a - .33 ) / .17; p = s < .2 ? W : s < .42 ? R : s < .55 ? Y : s < .82 ? B : G2; } if ( t < .1 || t > .9 ) p = K; else if ( t < .18 || t > .82 ) p = W; }
		else if ( q.y < .39 ) { p = R; if ( abs( q.y - .345 ) < .012 ) p = Y; }
		else if ( q.y < .92 ) { float t = ( q.y - .39 ) / .53, s = floor( t * 4. ), w = .13 + .085 * s, l = fract( t * 4. ); p = mix( lin( vec3( .8, .42, .3 ) ), lin( vec3( .93, .83, .66 ) ), step( .4, abs( a - .46 ) * 9. ) ); if ( a < w ) { p = mod( s, 2. ) < 1. ? G : B; if ( l > .8 ) p = W; if ( a > w - .035 ) p = Y; if ( a < .05 ) p = R; } }
		else p = G2;
		c = mix( lin( vec3( .43, .5, .42 ) ) , p, k ) * ( .7 + .3 * dot( c, vec3( 1. ) ) );
	} else if ( m == 7 ) { // 처마 밑 서까래
		float k = 1. - smoothstep( .08, .3, fw.x ), a = abs( fract( uv.x / .46 ) - .5 ); vec3 R = lin( vec3( .62, .33, .25 ) ), G = lin( vec3( .33, .56, .47 ) ), bg = lin( vec3( .85, .74, .6 ) );
		vec3 p = mix( uv.y < .22 ? G : R, bg, smoothstep( .27, .31, a ) ); if ( uv.y < .05 ) p = lin( vec3( .92, .86, .7 ) ); c = mix( mix( R, bg, .4 ), p, k ); c *= .8 + .2 * smoothstep( 1., 0., uv.y );
	} else if ( m == 8 ) { snowAmt = 0.; float g = texture2D( uNoise, uv * vec2( 1.9, .16 ) ).b, g2 = texture2D( uNoise, uv * vec2( 5.3, .4 ) ).b, k = 1. - smoothstep( .01, .06, f ); c *= .84 + .32 * g; c *= 1. - .22 * k * smoothstep( .58, .7, g2 ); tl.x = ( g2 - .5 ) * .5 * k; }
	else if ( m == 9 ) { // 박석
		float k = 1. - smoothstep( .1, .45, f ), y = uv.y / .92, r = floor( y ), w = 1. + .9 * h21( vec2( r, 2. ) ), x = uv.x / w + h21( vec2( r, 9. ) ) * 5., id = floor( x ); vec2 q = vec2( fract( x ), fract( y ) ); float t = h21( vec2( id, r ) ), t2 = h21( vec2( r, id + 4. ) );
		c *= mix( 1., .84 + .3 * t, k ); c *= 1. - .36 * k * ( 1. - smoothstep( .01, .05 + f, min( min( q.x, 1. - q.x ) * w, min( q.y, 1. - q.y ) * .92 ) ) ); c *= .9 + .2 * n0.r; float g = texture2D( uNoise, uv / 1.9 + t ).b; c *= 1. + ( g - .5 ) * .22 * k;
		tl = ( edgeG( q, vec2( w, .92 ), .03 ) * .6 + ( vec2( t, t2 ) - .5 ) * .1 + ( g - .5 ) * .3 ) * ( 1. - smoothstep( .03, .2, f ) );
	} else if ( m == 10 ) { // 초가 이엉
		float s = texture2D( uNoise, uv * vec2( 1.7, .13 ) ).b, t = texture2D( uNoise, uv * vec2( .5, .05 ) ).r, k = 1. - smoothstep( .05, .25, f ), v = fract( uv.y / .62 ); c *= .62 + .46 * s + .3 * t; c *= 1. - .3 * k * smoothstep( .84, .97, v ); tl = vec2( ( s - .5 ) * 1.1, ( .14 - .7 * exp( - v / .1 ) ) ) * k;
	} else if ( m == 11 ) { vec3 V = normalize( cameraPosition - vWP ), R2 = reflect( - V, wN ); float fr = .25 + .6 * pow( 1. - max( 0., dot( V, wN ) ), 3. ); c = mix( c, uSkyCol * ( .55 + .45 * R2.y ), fr * .75 ); hjGloss = 6.; hjRough = .16; }
	else if ( m == 12 ) { hjGloss = 1.6; hjRough = .34; }
	else if ( m == 13 ) { glowAmt = 1.; }
	else if ( m == 15 ) { // 방수 칠한 옥상: 물 고인 자리 · 바랜 자리 · 덧칠 이음
		float g = max( fwidth( vWP.x ), fwidth( vWP.z ) ), k = 1. - smoothstep( .08, .7, g ), a = texture2D( uNoise, vWP.xz / 43. + vWP.y * .13 ).r, b = texture2D( uNoise, vWP.xz / 9.7 + vWP.y * .31 ).b, d = texture2D( uNoise, vWP.xz / 3.1 + vWP.y * .7 ).b;
		c *= .84 + .32 * a; c = mix( c, c * vec3( .8, .8, .78 ), smoothstep( .4, .72, b + ( d - .5 ) * .3 ) * .5 * k ); c = mix( c, mix( vec3( dot( c, vec3( .33 ) ) ), c, .5 ) * 1.1, smoothstep( .5, .8, a + ( d - .5 ) * .24 ) * .55 * k );
		vec2 s = abs( fract( vUv2 / 3.1 ) - .5 ); c *= 1. - .16 * k * smoothstep( .484, .497, max( s.x, s.y ) ); c *= 1. + .16 * k * ( texture2D( uNoise, vWP.xz * 1.3 ).a - .5 );
		float e = texture2D( uNoise, vWP.xz / 17. + vWP.y * .53 ).b, hv = max( c.r, max( c.g, c.b ) ) - min( c.r, min( c.g, c.b ) ); c = mix( c, lin( vec3( .7, .685, .645 ) ) * ( .85 + .3 * d ), smoothstep( .6, .74, e + ( d - .5 ) * .22 ) * min( .6, hv * 7. ) * mix( .4, 1., k ) ); // 칠이 벗겨진 자리
		vec2 pc = vUv2 / vec2( 5.3, 4.1 ) + vWP.y * .7; float ph = h21( floor( pc ) ); vec2 pf = abs( fract( pc ) - .5 ); c *= mix( 1., ph > .5 ? .88 : 1.09, step( .8, abs( ph * 2. - 1. ) ) * step( max( pf.x, pf.y ), .36 ) * k ); // 덧칠한 조각
	} else if ( m == 16 ) { float a = texture2D( uNoise, vec2( uv.x / 1.1, uv.y / 7. ) ).b; c *= .9 + .2 * a; hjGloss = 1.5; hjRough = .38; } // 칠한 철판
	else if ( m == 17 ) { float a = texture2D( uNoise, uv / 3.7 ).r, st = texture2D( uNoise, vec2( uv.x / 1.3, uv.y / 11. ) ).b, d = texture2D( uNoise, uv * 1.1 ).b; c *= .84 + .26 * a + .1 * ( d - .5 ); c *= 1. - .22 * smoothstep( .5, .72, st ); tl = vec2( d - .5, a - .5 ) * .2 * ( 1. - smoothstep( .02, .1, f ) ); } // 콘크리트
	else if ( m == 18 ) { float a = texture2D( uNoise, uv * vec2( .9, .16 ) ).b, b = texture2D( uNoise, uv * vec2( 2.1, .5 ) ).b; c *= .62 + .55 * a + .2 * ( b - .5 ); tl.x = ( a - .5 ) * 1.6 + ( b - .5 ) * .6; } // 나무껍질
	else if ( m == 19 ) { float g = texture2D( uNoise, uv * vec2( 2.3, .2 ) ).b; c *= .93 + .14 * g; hjGloss = .7; hjRough = .42; } // 단청 칠한 기둥
	if ( tl != vec2( 0. ) ) { frame( uv ); wN = tilt( wN, tl ); normal = normalize( ( viewMatrix * vec4( wN, 0. ) ).xyz ); }
	if ( uVivid > 0. && ( m == 1 || m == 2 ) ) c = mix( c, lin( vec3( .95, .885, .77 ) ), min( .62, uVivid * 2.8 ) * ( 1. - uNight ) ); // 멀리서도 성벽 선이 보이게
	if ( vFx.w > .5 && floodAmt > .15 ) { float q = ( 1. / floodAmt - 1. ) / 3.6, x = abs( fract( vUv2.x * 10. / vFx.w + .5 ) - .5 ) * .92, I = 1.15 / ( 1. + 3.6 * length( vec2( q, x ) ) ); floodAmt = mix( I, floodAmt, smoothstep( .6, 2., fw.x ) ); } // 등에서 떨어진 거리로 다시 셈. 멀리서는 고른 값
	if ( m == 3 ) floodAmt *= .5; else if ( uVivid > 0. && ( m == 1 || m == 2 ) ) floodAmt = min( 1.5, floodAmt * ( 1. + 4.5 * uVivid ) ); // 전체 보기에서 성곽 선이 밝게 보임
	diffuseColor.rgb = c;
`;
export const MAT = {};
const solid = (key, vMove, fEnd = '', fTop = '', un) => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
  key, vMove,
  vHead: 'attribute vec4 fx; varying vec4 vFx; varying vec2 vUv2;', vTail: 'vFx = fx; vUv2 = uv;',
  fHead: SOLID_HEAD + (un ? 'uniform vec4 uMl;' : ''), uniforms: un, fBase: 'diffuseColor.rgb *= lin( vColor.rgb );', fColor: fTop + SOLID_COLOR, defines: { USE_UV: '' },
  fOut: fEnd
});
MAT.solid = solid('solid', '');
const FAR_NOW = '{ float k = uVivid * ( 1. - uNight ) * 2.; outgoingLight = mix( outgoingLight, outgoingLight * .6 + uSunCol * vec3( .3, .275, .24 ), k ); }';
MAT.now = solid('solidN', RISE.now, FAR_NOW); // 지금 도시 건물: 1796년으로 갈 때 가라앉음
// 거리마다 점점이 바뀌는 재질: 카메라에서 a~b m 사이에 나타나고 c~d m 사이에 사라짐(b = 0이면 처음부터, c = 0이면 끝까지). 가까운 모양과 먼 모양에 같은 거리를 주면 겹치지도 비지도 않게 넘어감
const MELT = new Map();
export const melt = (a, b, c, d, era = 'now', side) => { const k = ['melt', a, b, c, d, era, side || 0].join('_'); if (!MELT.has(k)) { const m = solid('melt' + era, era ? RISE[era] : '', era === 'now' ? FAR_NOW : '', '{ float md = distance( cameraPosition, vWP ), mr = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); if ( smoothstep( uMl.x, uMl.y, md ) <= mr || smoothstep( uMl.z, uMl.w, md ) > mr ) discard; }\n', { uMl: { value: new THREE.Vector4(b ? a : -2, b || -1, c || 1e8, c ? d : 2e8) } }); if (side) m.side = side; MELT.set(k, m); } return MELT.get(k); }; // 거리는 값으로 넘겨 셰이더 하나를 같이 씀(처음 여는 시간을 줄임)
MAT.old = solid('solidO', RISE.old); // 1796년 집: 솟아남
MAT.solid2 = MAT.solid.clone(); // 양면이 다 보여야 하는 얇은 것(깃발 · 난간)용
MAT.solid2.side = THREE.DoubleSide;
patchLike(MAT.solid2, MAT.solid);
// 그림자도 같이 가라앉거나 솟게 함
export const riseDepth = k => { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = s => { Object.assign(s.uniforms, shared()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_V).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + RISE[k]); }; m.customProgramCacheKey = () => 'rise' + k; return m; };
function patchLike(a, b) { a.onBeforeCompile = b.onBeforeCompile; a.customProgramCacheKey = b.customProgramCacheKey; a.defines = { ...b.defines }; }

// ───────── 도형 쌓기 ─────────
const hex = new Map(); let hexC = '', hexV = null; // 같은 색이 이어질 때가 많아 바로 앞 색을 기억해 둠
const rgb = c => {
  if (c === hexC) return hexV; if (typeof c !== 'string') return c;
  let q = hex.get(c); if (!q) { const v = parseInt(c.slice(1), 16); hex.set(c, q = [v >> 16 & 255, v >> 8 & 255, v & 255]); }
  hexC = c; return hexV = q;
};
export const mixHex = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, '0')).join(''); };
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.f = []; this.i = []; this.st = []; this.m = [1, 0, 0, 0]; } // m = cos, sin, 옮김은 t
  get tris() { return this.i.length / 3; }
  push(x = 0, y = 0, z = 0, ry = 0) {
    this.st.push([this.m, this.t]);
    const [c, s] = this.m, t = this.t || [0, 0, 0], a = Math.cos(ry), b = Math.sin(ry);
    this.t = [t[0] + c * x + s * z, t[1] + y, t[2] - s * x + c * z];
    this.m = [c * a - s * b, s * a + c * b];
    return this;
  }
  pop() { [this.m, this.t] = this.st.pop(); return this; }
  pt(a) { const m = this.m, c = m[0], s = m[1], t = this.t, x = a[0], z = a[2]; return t ? [c * x + s * z + t[0], a[1] + t[1], -s * x + c * z + t[2]] : [c * x + s * z + 0, a[1] + 0, -s * x + c * z + 0]; }
  // 점 하나 추가(이미 옮긴 좌표), 번호 돌려줌
  v(p, n, u, o, top) {
    const c = rgb(o.c || '#cccccc'), fl = top && o.flood2 !== undefined ? o.flood2 : o.flood || 0;
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(c[0], c[1], c[2]);
    this.u.push(u[0], u[1]);
    this.f.push(o.m || 0, Math.round((o.glow || 0) * 255), Math.round(fl * 255), 0);
    return this.p.length / 3 - 1;
  }
  // 여러 점의 면(볼록, 겉에서 반시계). uv를 안 주면 m 단위로 자동
  face(P, o, uv, N) {
    if (this.v === Geo.prototype.v) return this.face1(P, o, uv, N);
    const Q = P.map(a => this.pt(a));
    let n = N && this.dir(N);
    if (!n) { n = [0, 0, 0]; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); } const l = Math.hypot(...n) || 1; n = n.map(v => v / l); }
    if (!uv) {
      if (Math.abs(n[1]) > .8) uv = Q.map(p => [p[0], p[2]]);
      else { let ux = -n[2], uz = n[0]; const l = Math.hypot(ux, uz) || 1; ux = -ux / l; uz = -uz / l; const y0 = o.y0 !== undefined ? o.y0 + (this.t ? this.t[1] : 0) : Math.min(...Q.map(p => p[1])); uv = Q.map(p => [p[0] * ux + p[2] * uz, p[1] - y0]); }
    }
    const ym = (Math.min(...Q.map(p => p[1])) + Math.max(...Q.map(p => p[1]))) / 2, k = Q.map((p, i) => this.v(p, n, uv[i], o, p[1] > ym));
    for (let i = 1; i < k.length - 1; i++) this.i.push(k[0], k[i], k[i + 1]);
    return this;
  }
  // 위와 같은 계산을 임시 배열 없이 함(여는 시간의 많은 부분이 여기라서). 값은 똑같음
  face1(P, o, uv, N) {
    const L = P.length, m = this.m, c = m[0], s = m[1], t = this.t, tx = t ? t[0] : 0, ty = t ? t[1] : 0, tz = t ? t[2] : 0, p = this.p, j0 = p.length, k0 = j0 / 3;
    let lo = Infinity, hi = -Infinity, nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < L; i++) { const a = P[i], x = a[0], z = a[2], y = a[1] + ty; p.push(c * x + s * z + tx, y, -s * x + c * z + tz); if (y < lo) lo = y; if (y > hi) hi = y; }
    if (N) { nx = c * N[0] + s * N[2]; ny = N[1]; nz = -s * N[0] + c * N[2]; }
    else {
      for (let i = 0, a = j0; i < L; i++, a += 3) { const q = i + 1 === L ? j0 : a + 3, x = p[a], y = p[a + 1], z = p[a + 2], X = p[q], Y = p[q + 1], Z = p[q + 2]; nx += (y - Y) * (z + Z); ny += (z - Z) * (x + X); nz += (x - X) * (y + Y); }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    }
    const w = rgb(o.c || '#cccccc'), r = w[0], g = w[1], b = w[2], M = o.m || 0, G = Math.round((o.glow || 0) * 255), f0 = Math.round((o.flood || 0) * 255), f1 = o.flood2 !== undefined ? Math.round(o.flood2 * 255) : f0, ym = (lo + hi) / 2, C = this.c, U = this.u, F = this.f, I = this.i, NN = this.n;
    let flat = true, ux = 0, uz = 0, y0 = 0; if (!uv && !(Math.abs(ny) > .8)) { flat = false; ux = -nz; uz = nx; const l = Math.hypot(ux, uz) || 1; ux = -ux / l; uz = -uz / l; y0 = o.y0 !== undefined ? o.y0 + ty : lo; }
    for (let i = 0, a = j0; i < L; i++, a += 3) {
      NN.push(nx, ny, nz); C.push(r, g, b); F.push(M, G, p[a + 1] > ym ? f1 : f0, 0);
      if (uv) { const q = uv[i]; U.push(q[0], q[1]); } else if (flat) U.push(p[a], p[a + 2]); else U.push(p[a] * ux + p[a + 2] * uz, p[a + 1] - y0);
    }
    for (let i = 1; i < L - 1; i++) I.push(k0, k0 + i, k0 + i + 1);
    return this;
  }
  dir(n) { const m = this.m, c = m[0], s = m[1]; return [c * n[0] + s * n[2], n[1], -s * n[0] + c * n[2]]; }
  quad(a, b, c, d, o, uv) { return this.face([a, b, c, d], o, uv || o.uv); }
  tri(a, b, c, o, uv) { return this.face([a, b, c], o, uv || o.uv); }
  // 바둑판 모양의 휜 면. f(s,t) → [x,y,z], uvf(s,t) → [u,v]. 부드러운 음영
  grid(f, ns, nt, o, uvf, flip) {
    const P = [], K = [];
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) P.push(this.pt(f(i / ns, j / nt)));
    const at = (i, j) => P[Math.max(0, Math.min(nt, j)) * (ns + 1) + Math.max(0, Math.min(ns, i))];
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const df = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = df(at(i, j - 1), at(i, j + 1)); let x = df(at(i - 1, j), at(i + 1, j));
      if (nt > 0 && (j === 0 || j === nt)) { const k = j ? j - 1 : 1, u = df(at(i - 1, k), at(i + 1, k)); if (Math.hypot(x[0], x[1], x[2]) < .2 * Math.hypot(u[0], u[1], u[2])) x = u; } // 한 점으로 모이는 줄(지붕 꼭대기)은 옆 줄의 방향
      const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      const l = (Math.hypot(n[0], n[1], n[2]) || 1) * (flip ? 1 : -1);
      n[0] /= l; n[1] /= l; n[2] /= l;
      K.push(this.v(at(i, j), n, uvf ? uvf(i / ns, j / nt) : [i / ns, j / nt], o));
    }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = K[j * (ns + 1) + i], b = a + 1, c = a + ns + 1, d = c + 1; if (flip) this.i.push(a, b, d, a, d, c); else this.i.push(a, d, b, a, c, d); }
    return this;
  }
  box(w, h, d, o) {
    const x = w / 2, z = d / 2;
    this.face([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], o);
    this.face([[x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]], o);
    this.face([[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]], o);
    this.face([[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]], o);
    if (o.top !== false) this.face([[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]], o.topO || o);
    if (o.bottom) this.face([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], o);
    return this;
  }
  cyl(r0, r1, h, seg = 10, o, sx = 1, sz = 1) {
    const A = [];
    for (let i = 0; i <= seg; i++) A.push(i / seg * Math.PI * 2);
    const base = this.p.length / 3, len = Math.PI * (r0 + r1);
    for (const a of A) { const s = Math.sin(a), c = Math.cos(a), n = this.dir([s, 0, c]); this.v(this.pt([s * r0 * sx, 0, c * r0 * sz]), n, [a / 6.2832 * len, 0], o); this.v(this.pt([s * r1 * sx, h, c * r1 * sz]), n, [a / 6.2832 * len, h], o, true); }
    for (let i = 0; i < seg; i++) { const a = base + i * 2; this.i.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    if (o.top !== false && r1 > .001) this.face(A.slice(0, -1).map(a => [Math.sin(a) * r1 * sx, h, Math.cos(a) * r1 * sz]), o.topO || o);
    return this;
  }
  // 바닥 모양 [[x,z],…]을 세움. 도는 방향은 알아서 맞춤
  prism(P, y0, y1, o) {
    let A = 0;
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; });
    const Q = A > 0 ? P.slice().reverse() : P; // 위에서 볼 때 반시계
    if (o.side !== false) Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; this.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], o); });
    if (o.top !== false) {
      const T = THREE.ShapeUtils.triangulateShape(Q.map(p => new THREE.Vector2(p[0], -p[1])), []), k = Q.map(p => { const w = this.pt([p[0], y1, p[1]]); return this.v(w, [0, 1, 0], [w[0], w[2]], o.topO || o, true); });
      for (const t of T) this.i.push(k[t[0]], k[t[1]], k[t[2]]);
    }
    return this;
  }
  // 두께 t인 벽에 아치문을 뚫음. holes: [{ x: 가운데 자리, w: 너비, h: 꼭대기 높이, flat: true면 네모 }]
  wall(w, h, t, holes = [], o, oi) {
    const hs = holes.slice().sort((a, b) => a.x - b.x), z = t / 2, X = [];
    let x0 = -w / 2;
    const strip = (a, b, ya, yb) => { this.face([[a, ya, z], [b, yb, z], [b, h, z], [a, h, z]], { ...o, y0: 0 }); this.face([[b, yb, -z], [a, ya, -z], [a, h, -z], [b, h, -z]], { ...o, y0: 0 }); };
    for (const q of hs) {
      const a = q.x - q.w / 2, b = q.x + q.w / 2, r = q.w / 2, spring = q.flat ? q.h : Math.max(0, q.h - r), rise = q.h - spring, n = q.flat ? 1 : 12, I = oi || o;
      if (a > x0) strip(x0, a, 0, 0);
      const C = [];
      for (let i = 0; i <= n; i++) { const th = Math.PI * (1 - i / n), cx = q.flat ? (i ? b : a) : q.x + Math.cos(th) * r, cy = q.flat ? q.h : spring + Math.sin(th) * rise; C.push([cx, cy]); }
      for (let i = 0; i < n; i++) { strip(C[i][0], C[i + 1][0], C[i][1], C[i + 1][1]); this.face([[C[i][0], C[i][1], z], [C[i][0], C[i][1], -z], [C[i + 1][0], C[i + 1][1], -z], [C[i + 1][0], C[i + 1][1], z]], I); }
      if (spring > 0) { this.face([[a, 0, -z], [a, 0, z], [a, spring, z], [a, spring, -z]].reverse(), I); this.face([[b, 0, z], [b, 0, -z], [b, spring, -z], [b, spring, z]].reverse(), I); }
      x0 = b;
    }
    if (x0 < w / 2) strip(x0, w / 2, 0, 0);
    this.face([[-w / 2, h, z], [w / 2, h, z], [w / 2, h, -z], [-w / 2, h, -z]], o);
    this.face([[w / 2, 0, z], [w / 2, 0, -z], [w / 2, h, -z], [w / 2, h, z]], o);
    this.face([[-w / 2, 0, -z], [-w / 2, 0, z], [-w / 2, h, z], [-w / 2, h, -z]], o);
    return this;
  }
  // 두 점을 잇는 각진 막대(마루 · 난간)
  bar(a, b, w, h, o) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l * w / 2, sz = dx / l * w / 2, P = (p, s, y) => [p[0] + sx * s, p[1] + y, p[2] + sz * s];
    this.face([P(a, 1, 0), P(b, 1, 0), P(b, 1, h), P(a, 1, h)], o);
    this.face([P(b, -1, 0), P(a, -1, 0), P(a, -1, h), P(b, -1, h)], o);
    this.face([P(a, 1, h), P(b, 1, h), P(b, -1, h), P(a, -1, h)], o.topO || o);
    if (!o.open) { this.face([P(a, -1, 0), P(a, 1, 0), P(a, 1, h), P(a, -1, h)], o); this.face([P(b, 1, 0), P(b, -1, 0), P(b, -1, h), P(b, 1, h)], o); }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, A = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm));
    A('position', new Float32Array(this.p), 3);
    const nn = new Int8Array(n * 4);
    const N = this.n, C = this.c; for (let i = 0, a = 0, b = 0; i < n; i++, a += 4, b += 3) for (let k = 0; k < 3; k++) { const v = N[b + k]; nn[a + k] = Math.round((v > 1 ? 1 : v < -1 ? -1 : v) * 127); }
    A('normal', nn, 4, true);
    const cc = new Uint8Array(n * 4);
    for (let a = 0, b = 0; b < n * 3; a += 4, b += 3) { cc[a] = C[b]; cc[a + 1] = C[b + 1]; cc[a + 2] = C[b + 2]; cc[a + 3] = 255; }
    A('color', cc, 4, true);
    A('uv', new Float32Array(this.u), 2);
    A('fx', new Uint8Array(this.f), 4, false);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ───────── 한옥은 hanok.js ─────────
export { hanok, roofOf } from './hanok.js';

// 끝에서 지울 것까지 한 번에: 덩어리 → 그림자 있는 메시
export const mesh = (g, mat = MAT.solid, cast = true, recv = true) => { const m = new THREE.Mesh(g instanceof Geo ? g.build() : g, mat); if (g instanceof Geo) { const n = g.i.length; for (const k of ['p', 'n', 'c', 'u', 'f']) g[k] = []; g.i = { length: n }; } m.castShadow = cast; m.receiveShadow = recv; return m; };
