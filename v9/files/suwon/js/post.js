// 그리는 순서: 장면(겹쳐 그려 매끈하게) → 깊이 → 구석 그늘 → 작은 그림(물 비침 · 빛 번짐에 씀) → 색 보정과 또렷함
// 구석 그늘과 작은 그림은 다음 장면에서 자리를 맞춰 다시 읽으므로 장면을 한 번만 그림
import { THREE, U } from './core.js';
const HEAD = 'precision highp float; precision highp sampler2D; precision highp int;\n', VS = 'in vec3 position; void main() { gl_Position = vec4( position.xy, 0., 1. ); }';
const pass = (fs, un, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + VS, fragmentShader: HEAD + fs, uniforms: un, depthTest: false, depthWrite: false, ...o });

// 화면 깊이를 절반 크기의 거리(m)로
const Z_FS = `uniform sampler2D tD; uniform vec2 uNF; out vec4 o;
void main() { ivec2 p = ivec2( gl_FragCoord.xy ) * 2, m = textureSize( tD, 0 ) - 1; float a = texelFetch( tD, min( p, m ), 0 ).r, b = texelFetch( tD, min( p + ivec2( 1, 1 ), m ), 0 ).r, d = min( a, b );
	o = vec4( d >= 1. ? 60000. : uNF.x * uNF.y / ( uNF.y - d * ( uNF.y - uNF.x ) ) ); }`;

// 구석 그늘(지평선 방식): 눈에 보이는 면마다 둘레가 얼마나 막혔는지 두 방향으로 훑음
const AO_FS = `uniform sampler2D tZ; uniform vec4 uP; uniform vec3 uR; uniform vec2 uS; uniform float uF; out vec4 o;
const float PI = 3.14159265;
vec3 P( vec2 uv, float z ) { vec2 n = uv * 2. - 1.; return vec3( ( n.x + uP.z ) * uP.x * z, ( n.y + uP.w ) * uP.y * z, - z ); }
float Z( vec2 uv ) { return textureLod( tZ, uv, 0. ).r; }
void main() {
	vec2 px = 1. / uS, uv = gl_FragCoord.xy * px; float z = texelFetch( tZ, ivec2( gl_FragCoord.xy ), 0 ).r; if ( z > 20000. ) { o = vec4( 1. ); return; }
	vec3 p = P( uv, z ), v = normalize( - p ); vec2 ex = vec2( px.x, 0. ), ey = vec2( 0., px.y );
	float zl = Z( uv - ex ), zr = Z( uv + ex ), zb = Z( uv - ey ), zt = Z( uv + ey );
	vec3 dx = abs( zl - z ) < abs( zr - z ) ? p - P( uv - ex, zl ) : P( uv + ex, zr ) - p, dy = abs( zb - z ) < abs( zt - z ) ? p - P( uv - ey, zb ) : P( uv + ey, zt ) - p, n = normalize( cross( dx, dy ) );
	p += n * z * .0006;
	float R = clamp( z * uR.x, uR.y, uR.z ), rp = min( R / ( z * uP.y ) * .5 * uS.y, 110. );
	float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), n1 = fract( g + uF * .61803399 ), n2 = fract( g * 7.31 + uF * .75487767 ), vis = 0.;
	float fm = - 1. / ( .7 * R ), fa = .3 / .7 + 1.;
	for ( int s = 0; s < 2; s ++ ) {
		float ph = ( float( s ) + n1 ) * PI * .5; vec2 d = vec2( cos( ph ), sin( ph ) ); vec3 D = vec3( d, 0. ), oD = D - dot( D, v ) * v, ax = normalize( cross( oD, v ) ), pn = n - ax * dot( n, ax );
		float ln = length( pn ), cn = clamp( dot( pn, v ) / max( ln, 1e-4 ), 0., 1. ), N = sign( dot( oD, pn ) ) * acos( cn ), l0 = cos( N + PI * .5 ), l1 = cos( N - PI * .5 ), h0 = l0, h1 = l1;
		for ( int i = 0; i < 4; i ++ ) {
			float t = ( float( i ) + n2 ) / 4.; vec2 q = d * ( t * t * rp + 1.3 ) * px, ua = uv + q, ub = uv - q;
			vec3 a = P( ua, Z( ua ) ) - p, b = P( ub, Z( ub ) ) - p; float la = length( a ), lb = length( b );
			h0 = max( h0, mix( l0, dot( a, v ) / la, clamp( la * fm + fa, 0., 1. ) ) ); h1 = max( h1, mix( l1, dot( b, v ) / lb, clamp( lb * fm + fa, 0., 1. ) ) );
		}
		float a0 = - acos( clamp( h1, - 1., 1. ) ), a1 = acos( clamp( h0, - 1., 1. ) ), sn = sin( N ); ln = mix( ln, 1., .05 );
		vis += ln * ( ( cn + 2. * a0 * sn - cos( 2. * a0 - N ) ) + ( cn + 2. * a1 * sn - cos( 2. * a1 - N ) ) ) * .25;
	}
	o = vec4( clamp( vis * .5, 0., 1. ) );
}`;

// 지난 장면의 그늘과 섞어 잡티를 없앰. r 그늘, g 거리
const MIX_FS = `uniform sampler2D tZ, tA, tH; uniform vec4 uP; uniform mat4 uW, uPV; uniform vec2 uS; uniform float uK; out vec4 o;
void main() {
	ivec2 i = ivec2( gl_FragCoord.xy ), m = ivec2( uS ) - 1; float z = texelFetch( tZ, i, 0 ).r; if ( z > 20000. ) { o = vec4( 1., 60000., 0., 0. ); return; }
	float s = 0., w = 0., s2 = 0.;
	for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) { ivec2 j = clamp( i + ivec2( x, y ), ivec2( 0 ), m ); float a = texelFetch( tA, j, 0 ).r, k = exp( - abs( texelFetch( tZ, j, 0 ).r - z ) / ( z * .012 + .02 ) ); s += a * k; s2 += a * a * k; w += k; }
	s /= w; float sd = sqrt( max( 0., s2 / w - s * s ) );
	vec2 n = gl_FragCoord.xy / uS * 2. - 1.; vec4 c = uPV * ( uW * vec4( ( n.x + uP.z ) * uP.x * z, ( n.y + uP.w ) * uP.y * z, - z, 1. ) ); vec2 u = c.xy / c.w * .5 + .5; float k = 1.;
	if ( uK > .5 && c.w > 0. && all( greaterThan( u, vec2( 0. ) ) ) && all( lessThan( u, vec2( 1. ) ) ) ) { vec2 h = texelFetch( tH, ivec2( u * vec2( textureSize( tH, 0 ) ) ), 0 ).rg; if ( abs( h.g - c.w ) < c.w * .015 + .06 ) { k = .1; h.r = clamp( h.r, s - sd * 1.6 - .06, s + sd * 1.6 + .06 ); s = mix( h.r, s, k ); } }
	o = vec4( s, z, 0., 0. );
}`;

// 절반 크기 그림(r g b 색, a 빛나는 정도)
const HALF_FS = `uniform sampler2D tC; uniform vec2 uS; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / uS; o = textureLod( tC, u, 0. ); }`;
// 빛 번짐: 빛나는 곳만 골라 점점 작게 줄였다가 되돌리며 더함
const PICK_FS = `uniform sampler2D tC; uniform vec2 uS; uniform float uT; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uS, e = .5 / uS; vec4 s = vec4( 0. ); for ( int i = 0; i < 4; i ++ ) { vec4 c = textureLod( tC, u + e * vec2( i & 1, i >> 1 ) * 2. - e, 0. ); float g = 1. - c.a; vec3 l = c.rgb * c.rgb * ( g * 3.4 + smoothstep( uT, 1.02, max( c.r, max( c.g, c.b ) ) ) * .22 ); s += vec4( l / ( 1. + max( l.r, max( l.g, l.b ) ) * .25 ), 1. ); } o = s / 4.; }`;
const DOWN_FS = `uniform sampler2D tC; uniform vec2 uS; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uS, e = .5 / uS; vec4 c = textureLod( tC, u, 0. ) * 4.; for ( int i = 0; i < 4; i ++ ) c += textureLod( tC, u + e * ( vec2( i & 1, i >> 1 ) * 2. - 1. ) * 1.5, 0. ); o = c / 8.; }`;
const UP_FS = `uniform sampler2D tC, tB; uniform vec2 uS; uniform float uA; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uS, e = 1. / uS; vec4 c = vec4( 0. ); for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) c += textureLod( tC, u + e * vec2( x, y ), 0. ) * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ); o = textureLod( tB, u, 0. ) + c / 16. * uA; }`;

// 색 맞춤: 번짐을 더하고, 어두운 곳은 차게 · 밝은 곳은 따뜻하게
const GRADE = `vec3 grade( vec3 c, vec2 u ) {
	vec3 bl = textureLod( tB, u, 0. ).rgb * uG.x; c = 1. - ( 1. - c ) * exp( - bl );
	float l = dot( c, vec3( .299, .587, .114 ) );
	c += uLo.rgb * ( 1. - l ) * ( 1. - l ) + uHi.rgb * l * l; c = mix( c, c * c * ( 3. - 2. * c ), uG.y );
	float sat = max( c.r, max( c.g, c.b ) ) - min( c.r, min( c.g, c.b ) ); l = dot( c, vec3( .299, .587, .114 ) ); c = mix( vec3( l ), c, 1. + uG.z * ( 1. - smoothstep( .15, .6, sat ) ) - uLo.a * smoothstep( .38, .8, sat ) ); if ( uHi.a > 0. ) c = mix( c, l * vec3( .68, .9, 1.4 ), uHi.a * ( 1. - smoothstep( .1, .36, l ) ) ); // 옅은 색은 살리고 튀는 색은 누름. 밤에는 어두운 곳의 색이 푸르게 가라앉음
	vec2 q = u - .5; return c * ( 1. - uG.w * smoothstep( .28, .95, dot( q, q ) * 2. ) );
}
`;
// 화면 위 유리 버튼의 뒤: 브라우저가 매 장면 흐리게 만들면 한 장에 5ms가 들어서, 여기서 줄여 둔 그림으로 대신 그림
const SOFT_FS = `uniform sampler2D tC; uniform vec2 uS; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / uS, e = 1. / vec2( textureSize( tC, 0 ) ); vec4 c = vec4( 0. ); for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) c += textureLod( tC, u + e * vec2( x, y ), 0. ) * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ); o = c / 16.; }`;
const GLASS_FS = `uniform sampler2D tC, tB; uniform vec2 uS, uK; uniform vec4 uR, uG, uLo, uHi; out vec4 o; // uR 가운데와 반 너비 · 반 높이(화면 점), uK 모서리 둥글기 · 보이는 정도
${GRADE}void main() { vec2 p = abs( gl_FragCoord.xy - uR.xy ) - uR.zw + uK.x; float a = clamp( uK.x - min( max( p.x, p.y ), 0. ) - length( max( p, 0. ) ), 0., 1. ) * uK.y; if ( a <= 0. ) discard;
	vec2 u = gl_FragCoord.xy / uS, e = 1. / vec2( textureSize( tC, 0 ) ); vec3 c = vec3( 0. ); for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) c += textureLod( tC, u + e * vec2( x, y ), 0. ).rgb * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) );
	c = grade( c / 16., u ); o = vec4( clamp( mix( vec3( dot( c, vec3( .213, .715, .072 ) ) ), c, 1.7 ), 0., 1. ), a ); }`;

// 마지막: 또렷하게 다듬고 색을 맞춤
const OUT_FS = `uniform sampler2D tC, tB, tZ, tH; uniform vec2 uS, uT, uFoc; uniform vec4 uG, uLo, uHi; uniform float uSharp, uTime; out vec4 o;
${GRADE}void main() {
	vec2 u = gl_FragCoord.xy / uS, e = 1. / uT; vec3 c = texture( tC, u ).rgb, a = texture( tC, u + vec2( e.x, 0. ) ).rgb, b = texture( tC, u - vec2( e.x, 0. ) ).rgb, d = texture( tC, u + vec2( 0., e.y ) ).rgb, f = texture( tC, u - vec2( 0., e.y ) ).rgb;
	vec3 mn = min( c, min( min( a, b ), min( d, f ) ) ), mx = max( c, max( max( a, b ), max( d, f ) ) ), w = sqrt( clamp( min( mn, 1. - mx ) / max( mx, 1e-3 ), 0., 1. ) ) * - uSharp; c = clamp( ( c + ( a + b + d + f ) * w ) / ( 1. + 4. * w ), 0., 1. );
	if ( uFoc.y > 0. ) { float z = textureLod( tZ, u, 0. ).r, k = clamp( ( z / uFoc.x - 1. ) * uFoc.y, 0., 1. ); if ( k > .01 && z < 20000. ) { vec3 s = vec3( 0. ); float t = 0.; for ( int i = 0; i < 12; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / 12. ), h = float( i ) * 2.39996 + 1.7; vec2 q = u + vec2( cos( h ), sin( h ) ) * r * k * 5. / uS.yy * vec2( uS.y / uS.x, 1. ) * ( uS.y / 900. ); float zz = textureLod( tZ, q, 0. ).r, g = zz < z * .9 ? .03 : 1.; s += textureLod( tH, q, 0. ).rgb * g; t += g; } c = mix( c, s / t, smoothstep( 0., .4, k ) ); } }
	c = grade( c, u );
	float n = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5; o = vec4( clamp( c + n / 255., 0., 1. ), 1. );
}`;

export class Post {
  constructor(R) {
    this.R = R; this.scale = 1; this.n = 0; this.w = this.h = 0; this.on = { ao: true, bloom: true, focus: true };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.tri); this.sc.matrixWorldAutoUpdate = false; this.cam = new THREE.Camera();
    const v = (x = 0) => ({ value: x }), V2 = () => v(new THREE.Vector2()), P = v(new THREE.Vector4()), G = { uG: v(new THREE.Vector4(1, .12, .16, .1)), uLo: v(new THREE.Vector4(-.004, 0, .008, .14)), uHi: v(new THREE.Vector4(.012, .004, -.008, 0)) }; // G 색 맞춤 값
    this.m = {
      z: pass(Z_FS, { tD: v(null), uNF: V2() }),
      ao: pass(AO_FS, { tZ: v(null), uP: P, uR: v(new THREE.Vector3(.055, .8, 42)), uS: V2(), uF: v(0) }),
      mix: pass(MIX_FS, { tZ: v(null), tA: v(null), tH: v(null), uP: P, uW: v(new THREE.Matrix4()), uPV: U.prevVP, uS: V2(), uK: v(0) }),
      half: pass(HALF_FS, { tC: v(null), uS: V2() }), pick: pass(PICK_FS, { tC: v(null), uS: V2(), uT: v(.93) }), down: pass(DOWN_FS, { tC: v(null), uS: V2() }), up: pass(UP_FS, { tC: v(null), tB: v(null), uS: V2(), uA: v(1) }),
      out: pass(OUT_FS, { tC: v(null), tB: v(null), tZ: v(null), tH: v(null), uS: V2(), uT: V2(), uFoc: V2(), ...G, uSharp: v(.12), uTime: U.time }),
      soft: pass(SOFT_FS, { tC: v(null), uS: V2() }), glass: pass(GLASS_FS, { tC: v(null), tB: v(null), uS: V2(), uK: V2(), uR: v(new THREE.Vector4()), ...G }, { transparent: true })
    };
    this.vp = new THREE.Matrix4();
  }
  size(w, h) { // 화면 점 크기
    this.W = w; this.H = h; const a = Math.max(2, Math.round(w * this.scale)), b = Math.max(2, Math.round(h * this.scale)); if (a === this.w && b === this.h) return; this.w = a; this.h = b; const past = this.ao && this.ok ? this.ao[this.k] : null; if (past) (this.junk ||= []).push(...this.all()); else this.free(); this.past = past;
    const T = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }), N = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, hw = a >> 1, hh = b >> 1;
    this.rt = T(a, b, { depthBuffer: true, samples: this.smp ?? 4 }); const d = this.rt.depthTexture = new THREE.DepthTexture(a, b, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    this.zt = T(hw, hh, { format: THREE.RedFormat, type: THREE.FloatType, ...N }); this.raw = T(hw, hh, { format: THREE.RedFormat, ...N });
    this.ao = [0, 1].map(() => T(hw, hh, { format: THREE.RGFormat, type: THREE.HalfFloatType })); this.half = T(hw, hh, {});
    this.bl = []; for (let i = 2; i < 7; i++) this.bl.push([0, 1].map(() => T(a >> i, b >> i, { type: THREE.HalfFloatType }))); this.gb = [2, 3, 4, 5, 4].map(i => T(a >> i, b >> i, {})); this.k = 0; this.m.out.uniforms.uSharp.value = .12 + .2 * (1 - this.scale);
  }
  all() { return [this.rt, this.zt, this.raw, this.half, ...(this.ao || []), ...(this.bl || []).flat(), ...(this.gb || [])].filter(Boolean); }
  free(L = this.all()) { for (const t of L) { t.depthTexture?.dispose(); t.dispose(); } }
  go(m, to, set) { const R = this.R; for (const k in set) { const u = m.uniforms[k]; if (u.value?.isVector2) u.value.set(...set[k]); else u.value = set[k]; } this.tri.material = m; R.setRenderTarget(to); R.render(this.sc, this.cam); }
  glass(L) { // 유리 버튼 자리 L: [가운데 x, 가운데 y, 반 너비, 반 높이, 둥글기, 보이는 정도](화면 점, 왼쪽 아래가 0)
    const R = this.R, m = this.m, sz = t => [t.width, t.height], Q = this.gb, r = R.getPixelRatio(); let a = this.half; for (let i = 0; i < 4; i++) { this.go(m.down, Q[i], { tC: a.texture, uS: sz(Q[i]) }); a = Q[i]; } this.go(m.soft, Q[4], { tC: a.texture, uS: sz(Q[4]) });
    for (const [x, y, w, h, c, o] of L) { m.glass.uniforms.uR.value.set(x, y, w, h); R.setViewport((x - w) / r - 1, (y - h) / r - 1, 2 * w / r + 2, 2 * h / r + 2); this.go(m.glass, null, { tC: Q[4].texture, tB: this.bl[0][1].texture, uS: [this.W, this.H], uK: [c, o] }); } R.setViewport(0, 0, this.W / r, this.H / r);
  }
  render(scene, camera, foc) {
    const R = this.R, m = this.m, sz = t => [t.width, t.height]; this.n++; const e = camera.projectionMatrix.elements;
    R.autoClear = true; R.setRenderTarget(this.rt); R.render(scene, camera); R.autoClear = false; const am = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; // 아래부터는 화면 크기 네모만 그림
    this.go(m.z, this.zt, { tD: this.rt.depthTexture, uNF: [camera.near, camera.far] });
    if (this.on.ao) {
      m.ao.uniforms.uP.value.set(1 / e[0], 1 / e[5], e[8], e[9]);
      this.go(m.ao, this.raw, { tZ: this.zt.texture, uS: sz(this.raw), uF: this.n % 64 });
      const a = this.ao[this.k ^= 1], b = this.ao[this.k ^ 1]; m.mix.uniforms.uW.value.copy(camera.matrixWorld);
      this.go(m.mix, a, { tZ: this.zt.texture, tA: this.raw.texture, tH: (this.past || b).texture, uS: sz(a), uK: this.ok ? 1 : 0 }); U.ao.value = a.texture;
    }
    U.prevVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.ok = true;
    this.go(m.half, this.half, { tC: this.rt.texture, uS: sz(this.half) }); U.prevCol.value = this.half.texture; U.prevZ.value = this.zt.texture; this.past = null; if (this.junk) { this.free(this.junk); this.junk = null; }
    const B = this.bl, L = B.length; if (this.on.bloom) { this.go(m.pick, B[0][0], { tC: this.half.texture, uS: sz(B[0][0]) }); for (let i = 1; i < L; i++) this.go(m.down, B[i][0], { tC: B[i - 1][0].texture, uS: sz(B[i][0]) }); for (let i = L - 2; i >= 0; i--) this.go(m.up, B[i][1], { tC: (i === L - 2 ? B[L - 1][0] : B[i + 1][1]).texture, tB: B[i][0].texture, uS: sz(B[i][1]) }); }
    m.out.uniforms.uFoc.value.set(foc || 1, this.on.focus && foc ? this.blur || 0 : 0);
    { const k = U.night.value, u = m.out.uniforms; u.uG.value.set(1 + .35 * k, .12 + .05 * k, .16 + .1 * k, .1 + .1 * k); u.uLo.value.set(-.004 - .003 * k, 0, .008 + .01 * k, .14 - .06 * k); u.uHi.value.set(.012 + .008 * k, .004 + .003 * k, -.008 - .006 * k, .34 * k); } // 밤에는 어두운 곳을 조금 더 푸르게, 불빛은 따뜻하게
    this.go(m.out, null, { tC: this.rt.texture, tB: B[0][1].texture, tZ: this.zt.texture, tH: this.half.texture, uS: [this.W, this.H], uT: [this.w, this.h] });
    if (this.panes?.length) this.glass(this.panes);
    if (this.dbg) this.go(this.m.dbg ??= pass(`uniform sampler2D tC; uniform vec2 uS; out vec4 o; void main() { vec4 t = textureLod( tC, gl_FragCoord.xy / uS, 0. ); o = vec4( ${this.dbg === 'glow' ? 'vec3( 1. - t.a )' : this.dbg === 'bloom' ? 't.rgb' : 'vec3( t.r )'}, 1. ); }`, { tC: { value: null }, uS: { value: new THREE.Vector2() } }), null, { tC: { ao: U.ao.value, raw: this.raw.texture, glow: this.half.texture, bloom: B[0][1].texture }[this.dbg], uS: [this.W, this.H] });
    R.shadowMap.autoUpdate = am;
  }
}
