// 해 · 달 · 하늘빛 · 계절. 시각과 계절을 받아 함께 쓰는 값(U)과 조명을 바꿈
import { THREE, U } from './core.js';
const R = Math.PI / 180, C = s => new THREE.Color(s), LAT = 37.28 * R, DAY = [98, 196, 303, 12]; // 4/8 · 7/15 · 10/30 · 1/12
export function sunAt(season, hour) {
  const n = DAY[season], dec = 23.44 * R * Math.sin(2 * Math.PI * (284 + n) / 365), B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const ha = (hour + (127.017 - 135) / 15 + eot / 60 - 12) * 15 * R, el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(ha)), az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT)) + Math.PI;
  return { az, el };
}
// 해 높이(도)마다: 해 색 · 세기, 하늘빛 · 세기, 땅빛, 배경 위 · 지평선 · 아래
const K = [
  [-16, '#9db6ee', 1.05, '#4766a8', 1.42, '#2b3048', '#0a1430', '#2b3c6c', '#0a0f20'],
  [-7, '#98aae2', .8, '#5470b0', 1.42, '#33344a', '#1a2c5e', '#776d98', '#171f40'],
  [-1.5, '#e8a290', .75, '#8488b6', 1.4, '#544c5a', '#56669a', '#efb39c', '#7b6d84'],
  [3, '#ffb888', 2.5, '#adb2d2', 1.44, '#867060', '#93a3c6', '#ffd8b4', '#e0c4b2'],
  [10, '#ffd9ae', 3.7, '#c2cce0', 1.4, '#a48e74', '#aec4dc', '#fbe9d2', '#efdfcc'],
  [22, '#ffe7c6', 4.45, '#c6d3e6', 1.36, '#b1a288', '#93c3ea', '#eef0ec', '#efe9dd'],
  [50, '#fff0d9', 4.65, '#c8d6ea', 1.41, '#b5a990', '#8ec2ec', '#ebf1f1', '#f1ede4']
].map(k => ({ el: k[0], sun: C(k[1]), si: k[2], sky: C(k[3]), ki: k[4], gnd: C(k[5]), top: C(k[6]), hor: C(k[7]), bot: C(k[8]) }));
const TINT = [ // 계절마다 살짝 다른 공기
  { sun: C('#fffaf3'), sky: C('#f6f7ff'), si: 1 }, { sun: C('#fffbf2'), sky: C('#f1f9ff'), si: 1.04 }, { sun: C('#fff3e2'), sky: C('#fcf7f2'), si: 1.02 }, { sun: C('#f5f6ff'), sky: C('#eaf2ff'), si: .9 }
];
const lerpK = el => { let i = 0; while (i < K.length - 2 && el > K[i + 1].el) i++; const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (el - a.el) / (b.el - a.el))), o = { si: a.si + (b.si - a.si) * t, ki: a.ki + (b.ki - a.ki) * t }; for (const k of ['sun', 'sky', 'gnd', 'top', 'hor', 'bot']) o[k] = a[k].clone().lerp(b[k], t); return o; };
const BN = C('#ffd9a8');
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildLight(scene, SN = 4096) { // SN = 그림자 그림 한 변의 칸 수(휴대폰은 2048)
  const near = new THREE.DirectionalLight('#fff', 3), far = new THREE.DirectionalLight('#000', 1), hemi = new THREE.HemisphereLight('#fff', '#ccc', 1.5);
  const setup = (l, n, bias, nb) => { l.castShadow = true; l.shadow.mapSize.setScalar(n); l.shadow.bias = bias; l.shadow.normalBias = nb; l.shadow.radius = 1.6; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; scene.add(l, l.target); };
  setup(near, SN, 0, .05); setup(far, SN, 0, .55 * 4096 / SN); scene.add(hemi);
  // 그림자 그림을 직접 만듦: 비교용 깊이 + 해에서 잰 거리(가까운 것만)
  for (const [l, o] of [[near, { format: THREE.RedFormat, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }], [far, { format: THREE.RedFormat }]]) { const m = l.shadow.map = new THREE.WebGLRenderTarget(SN, SN, { generateMipmaps: false, ...o }), d = m.depthTexture = new THREE.DepthTexture(SN, SN, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; }
  near.shadow.needsUpdate = false; U.shZ.value = near.shadow.map.texture; U.shK.value.x = 1 / SN;
  far.color.setRGB(1e-6, 1e-6, 1e-6);
  Object.assign(far.shadow.camera, { left: -1480, right: 1480, top: 1480, bottom: -1480, near: 200, far: 5200 }); far.shadow.camera.updateProjectionMatrix();
  // 배경: 둥근 하늘
  const bg = { top: { value: C('#c4dbea') }, hor: { value: C('#eef0ec') }, bot: { value: C('#e7e3d9') }, sd: U.sunDir, sc: { value: C('#fff') }, night: U.night, nz: U.noise, tm: U.time, fw: { value: new THREE.Vector3(0, -1, 0) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: bg,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, hor, bot, sd, sc, fw; uniform float night, tm; uniform sampler2D nz;
      float h( vec3 p ) { p = fract( p * vec3( 443.9, 397.3, 491.2 ) ); p += dot( p, p.yxz + 19.2 ); return fract( ( p.x + p.y ) * p.z ); }
      void main(){ vec3 n = normalize( d ); float y = n.y; vec3 c = y > 0. ? mix( hor, top, pow( smoothstep( .01, .6, y ), .52 ) ) : mix( hor, bot, smoothstep( 0., .38, - y ) );
        float s = max( 0., dot( n, sd ) ); c += sc * ( pow( s, 6. ) * .16 + pow( s, 900. ) * 3. ) * step( - .12, y );
        if ( y > .015 ) { vec2 q = n.xz / ( y + .16 ) * .16 + tm * .00035; float a = texture2D( nz, q ).r * .6 + texture2D( nz, q * 2.7 + .3 ).b * .28 + texture2D( nz, q * 7.1 ).b * .12, k = smoothstep( .5, .74, a ) * smoothstep( .015, .16, y ) * ( 1. - .82 * night ); c = mix( c, mix( hor, vec3( 1. ), .55 ) * ( .93 + .1 * smoothstep( .56, .8, a ) ) + sc * pow( s, 5. ) * .12, k * .62 ); }
        c += night * vec3( .0105, .019, .043 ) * smoothstep( .9, 1., dot( n, fw ) ) * step( y, .1 ); // 모형 뒤가 은은하게 밝음
        if ( y > .02 ) { vec3 g = floor( n * 260. ); float st = step( .9982, h( g ) ); vec3 f = fract( n * 260. ) - .5; c += st * smoothstep( .32, 0., length( f ) ) * night * smoothstep( .02, .3, y ) * .8; }
        gl_FragColor = vec4( c, 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled = false; sky.renderOrder = 90; scene.add(sky);
  let lastDir = new THREE.Vector3(), farAge = 9, drawn = -9; const at = new THREE.Vector3(1e9, 0, 0); // drawn · at 가까운 그림자를 마지막으로 그린 장면과 그때 보던 곳
  const T = new THREE.Vector3(), dir = new THREE.Vector3();
  const api = {
    K, TINT, C, near, far, hemi, sky, state: { season: 0, hour: 15.5 },
    // 계절 비중 w(네 개 합 1)와 시각으로 색을 정함
    set(w, hour) {
      const S = [0, 1, 2, 3], main = S.reduce((a, i) => w[i] > w[a] ? i : a, 0), sun = { az: 0, el: 0 };
      let vx = 0, vy = 0, vz = 0;
      for (const i of S) if (w[i] > 0) { const s = sunAt(i, hour); vx += w[i] * Math.sin(s.az) * Math.cos(s.el); vy += w[i] * Math.sin(s.el); vz -= w[i] * Math.cos(s.az) * Math.cos(s.el); }
      const L = Math.hypot(vx, vy, vz); sun.el = Math.asin(vy / L) / R; dir.set(vx / L, vy / L, vz / L);
      const c = lerpK(sun.el), ti = TINT.reduce((a, t, i) => { a.sun.add(t.sun.clone().multiplyScalar(w[i])); a.sky.add(t.sky.clone().multiplyScalar(w[i])); a.si += t.si * w[i]; return a; }, { sun: C('#000'), sky: C('#000'), si: 0 });
      const night = 1 - sm(-7, 1.5, sun.el), day = sun.el > -3.2;
      // 해가 지면 달빛이 반대편에서
      if (!day) { dir.set(-dir.x * .8, Math.max(.55, -dir.y), -dir.z * .8).normalize(); }
      else if (dir.y < .1) { dir.y = .1; dir.normalize(); }
      const dip = 1 - .965 * Math.exp(-((sun.el + 3.2) ** 2) / 2.2); // 해와 달이 바뀌는 순간은 빛을 낮춰 티가 안 나게
      near.color.copy(c.sun).multiply(ti.sun); near.intensity = c.si * ti.si * dip * .93; hemi.color.copy(c.sky).multiply(ti.sky); hemi.groundColor.copy(c.gnd); hemi.intensity = c.ki * 1.18; U.bounce.value.copy(near.color).lerp(BN, .45).multiplyScalar(near.intensity * .12 * (day ? 1 : .3));
      U.sunDir.value.copy(dir); U.sunCol.value.copy(near.color).multiplyScalar(near.intensity / 3.4); U.skyCol.value.copy(c.hor).lerp(c.top, .5);
      U.night.value = night; U.lamp.value = 1 - sm(-3.5, 4, sun.el); U.season.value.set(...w); U.cloud.value = .3 * sm(4, 16, sun.el);
      bg.top.value.copy(c.top).multiply(ti.sky); bg.hor.value.copy(c.hor).multiply(ti.sun); bg.bot.value.copy(c.bot); bg.sc.value.copy(near.color).multiplyScalar(day ? near.intensity / 3 : .15);
      U.haze.value.set(c.hor.r, c.hor.g, c.hor.b, .000016);
      api.state = { hour, el: sun.el, main, night }; api.day = 1 - night;
      if (lastDir.distanceTo(dir) > .0015) { lastDir.copy(dir); farAge = 9; }
    },
    // 보는 곳에 맞춰 그림자 범위를 옮김
    aim(target, dist, frame, moving) {
      window.app?.cam?.cam.getWorldDirection(bg.fw.value);
      { const k = Math.min(1, Math.max(0, (dist - 900) / 3000)); U.vivid.value = (api.viv ?? .22) * k * k * (3 - 2 * k); }
      U.haze.value.w = .000016 * Math.min(1, innerWidth / innerHeight / 1.5); // 세로 화면은 멀리서 보므로 뿌옇지 않게
      const place = (l, x, y, z, D) => { l.target.position.set(x, y, z); l.position.set(x, y, z).addScaledVector(U.sunDir.value, D); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
      const mix = sm(640, 980, dist), wide = mix >= 1; U.shN.value = mix + sm(1900, 1901, dist); // 멀어지면 전체 그림자로 서서히 넘어감. 해의 방향은 늘 같음
      near.position.copy(near.target.position).addScaledVector(U.sunDir.value, 1800); near.updateMatrixWorld(); // 그림자를 새로 그리지 않는 장면에서도 햇빛의 방향은 늘 지금 해를 따름
      const need = Math.min(1150, Math.max(46, dist * .56)), calm = dist > 400 && farAge <= 0 && api.r && need <= api.r && need >= api.r / 1.42 && at.distanceTo(target) < api.r * .06; if (dist <= 400) at.set(1e9, 0, 0);
      if (!wide && (calm ? frame - drawn > 5 : dist < 130 || frame % 2 === 0) || !api.r) { // 조금 멀리서는 두 장에 한 번, 더 멀리서는 움직이는 것이 그림자를 만들지 않으므로 보는 곳이 옮겨 가지 않는 동안 여섯 장에 한 번만 다시 그림(자리 · 폭 · 그림을 늘 같이 바꾸므로 어긋나지 않음)
        drawn = frame; at.copy(target); if (!api.r || need > api.r || need < api.r / 1.42) api.r = need * 1.19; const r = api.r, q = 2 * r / SN * 4; // 확대하는 동안 그림자 칸이 계속 바뀌면 가장자리가 떨리므로 2할씩 띄엄띄엄 바꿈
        // 그림자 격자가 떨리지 않게 빛 방향 기준으로 칸 맞춤
        const up = Math.abs(U.sunDir.value.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), X = up.clone().cross(U.sunDir.value).normalize(), Y = U.sunDir.value.clone().cross(X);
        T.copy(target); const a = T.dot(X), b = T.dot(Y); T.addScaledVector(X, Math.round(a / q) * q - a).addScaledVector(Y, Math.round(b / q) * q - b); place(near, T.x, T.y, T.z, 1800);
        const cam = near.shadow.camera; if (cam.right !== r) { Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 3600 }); cam.updateProjectionMatrix(); near.shadow.normalBias = 2 * r / SN * 1.1; near.shadow.bias = 0; U.shK.value.set(1 / SN, 2 * r, 3599, api.soft ?? .03); }
        if (!wide) near.shadow.needsUpdate = true;
      }
      if (farAge > 0) { place(far, 0, 30, 0, 2600); if (frame % 2 === 0 || farAge === 1) { far.shadow.needsUpdate = true; farAge = Math.min(farAge, 2) - 1; } }
    },
    dirty() { farAge = 9; }
  };
  return api;
}
