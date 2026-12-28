// 시작 · 합치기 · 매 프레임
import { THREE, U, H, loadBase } from './core.js';
import * as core from './core.js';
import { buildLight } from './light.js';
import { buildGround, buildMarks, buildLampMap, loadOld, groundSeason } from './ground.js';
import { Cam } from './cam.js';
import { buildUI } from './ui.js';
import { Post } from './post.js';
// 자료를 받다가 잠깐 끊기면 0.5초 뒤 한 번 더 받음
{ const f = window.fetch.bind(window); window.fetch = async (u, o) => { try { const r = await f(u, o); if (r.ok || r.status < 500 && r.status !== 429 && r.status !== 408) return r; } catch (e) { void e; } await new Promise(r => setTimeout(r, 500)); return f(u, o); }; }
const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d, opt = async (p, f) => { try { return await p(); } catch (e) { console.warn(f, String(e).slice(0, 200)); return null; } };
const film = window.HSFILM, shot = Q.has('shot'), veil = document.getElementById('veil'), prog = p => { app.tl.push([p, Math.round(performance.now())]); veil?.style.setProperty('--p', p); film?.prog(p); }, rest = () => new Promise(r => setTimeout(r));
const fail = t => { film?.fail(t); const e = document.getElementById('err'); if (e) { e.hidden = false; e.textContent = t; document.getElementById('pg').hidden = true; } };
export const app = { cam: null, core, parts: {}, w: [1, 0, 0, 0], season: 0, hour: 15.6, ticks: [], count: {}, tl: [] };
window.app = app;
let renderer, scene, cam, post;
const phone = app.phone = core.LOW;
function start() {
  renderer = app.renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: shot }); renderer.info.autoReset = false; renderer.debug.checkShaderErrors = shot; post = app.post = new Post(renderer); post.dbg = Q.get('dbg');
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
  const c = renderer.domElement; c.setAttribute('aria-label', '수원화성 디오라마'); document.body.prepend(c);
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); c.addEventListener('webglcontextrestored', () => location.reload());
  scene = app.scene = new THREE.Scene(); cam = app.cam = new Cam(c);
}
// 셰이더 준비: 첫 화면에 보이는 것은 묶음이 만들어지는 대로 뒤에서, 나머지는 첫 화면이 뜬 뒤 조금씩
const DM = {}, SIDE = [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide], jobs = [], later = [], done = new Set();
const ready = L => {
  const G = {}; for (const o of L) { const s = o.dSide ?? -1, k = o.material.uuid + (o.isInstancedMesh ? 'i' : '') + s; if (!done.has(k)) { done.add(k); (G[s] ??= []).push(o); } }
  const t = renderer.getRenderTarget(); renderer.setRenderTarget(post.rt);
  const P = Object.entries(G).map(([s, l]) => { if (s >= 0) for (const o of l) o.material.side = +s; return renderer.compileAsync({ traverse: f => l.forEach(f), traverseVisible() {} }, cam.cam, scene).catch(e => console.warn('compile', String(e).slice(0, 200))); });
  renderer.setRenderTarget(t); return Promise.all(P);
};
const meshes = (g, all) => { const L = []; (all ? g.traverse : g.traverseVisible).call(g, o => { if (!(o.isMesh || o.isLine || o.isPoints) || !o.material || Array.isArray(o.material)) return; L.push(o); if (o.castShadow) { const s = o.material.shadowSide ?? SIDE[o.material.side]; L.push(Object.create(o, { material: { value: o.customDepthMaterial || (DM[s] ??= new THREE.MeshDepthMaterial()) }, dSide: { value: s } })); } }); return L; }; // 그림자를 드리우는 것은 그림자용 재질도 같이
// 묶음 하나를 불러와 장면에 더함
const use = async (name, fn, p, ...a) => { if (Q.has('no') && Q.get('no').split(',').includes(name)) return null; const o = await opt(async () => { const m = await import('./' + name + '.js'); return m[fn](...a); }, name); if (o) { app.parts[name] = o; if (o.group) { scene.add(o.group); lean(name, o.group); if (jobs.length && !name.startsWith('old')) { opt(() => o.tick?.(0, 0, cam), 'tick0'); jobs.push(ready(meshes(o.group))); later.push(ready(meshes(o.group, true))); } } if (o.tick) app.ticks.push(o.tick); } if (p) prog(p); await rest(); return o; };
async function boot() {
  for (const name of ['fort', 'palace', 'city', 'wall', 'street', 'green', 'sim', 'life']) import('./' + name + '.js').catch(() => 0); // 뒤에 쓸 코드도 처음부터 읽어 둠(느린 기기에서 다시 받지 않게)
  start(); await loadBase('data/'); prog(.16);
  const light = app.light = buildLight(scene, phone ? 2048 : 4096), json = n => opt(() => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw r.status; return r.json(); }), n); renderer.initRenderTarget(light.near.shadow.map); renderer.initRenderTarget(light.far.shadow.map);
  const stj = json('street'), [ground, roads, city] = await Promise.all([buildGround('data/'), json('roads'), json('city')]); prog(.42);
  size(); jobs.push(ready([...Object.values(post.m).map(m => Object.create(post.tri, { material: { value: m } })), light.sky])); { const h = cam.home(); cam.goal = { ...cam.goal, ...h }; cam.now = { ...cam.goal }; cam.update(1 / 60); cam.cam.updateMatrixWorld(); } scene.add(ground.group); jobs.push(ground.wait, ready(meshes(ground.group))); app.parts.ground = ground; app.ticks.push(ground.tick); app.city = city; app.roads = roads;
  if (roads) scene.add(app.parts.marks = buildMarks(roads));
  const fort = await use('fort', 'buildFort', .52, core), pal = await use('palace', 'buildPalace', .58, core, city), keep = [...(fort?.keep || []), ...(pal?.keep || []), ...(roads?.sit || []).map(s => [s[0], s[1], 1.3]), ...[[-224, -728], [-640, -372], [4, 530], [744, -606]].flatMap(([x, z]) => { const o = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) < 2.5) o.push([x + i * 13, z + j * 13, 9]); return o; })]; if (fort && pal?.flags) fort.flags = [...(fort.flags || []), ...pal.flags];
  await use('city', 'buildCity', .7, core, city, fort);
  const wallP = app.parts.city; if (wallP) await use('wall', 'buildWall', .72, core, wallP); { const st = await stj; if (st) await use('street', 'buildStreet', .74, core, st, roads, city); } // 건물 바깥 물건 · 길가 물건
  app.lamps = () => { app.lamps = () => 0; opt(() => { app.lampTex = buildLampMap(city, fort, app.parts.street?.lamps, pal?.lamps); }, 'lampmap'); }; // 바닥 불빛 그림은 첫 화면이 뜬 뒤나 해가 질 때
  await use('green', 'buildGreen', .8, core, city, { ...fort, keep });
  if (roads && !(Q.get('no') || '').split(',').includes('sim')) { const S = await opt(() => import('./sim.js'), 'sim'); if (S) app.sim = new S.Life(roads, H, { cars: num('cars', 420), peds: num('peds', 1500), seed: 7 }); }
  await use('life', 'buildLife', .9, { ...core, city, palace: pal }, app.sim, fort);
  const L = app.parts.green?.list || []; G0 = { top: roofGrid(city, 5, 1.5), base: roofGrid(city, -1.5, -1), leaf: leafGrid(L.filter(t => t[4] < 2)) }; G1 = G0;
  cam.grids = old => Object.assign(cam, old ? G1 : G0); cam.grids(false); // 지붕 · 나무 높이는 시대마다 다름
  app.count = { bld: city?.b?.length, tree: app.parts.green?.count, car: app.sim?.cars?.n, ped: app.sim?.peds?.n }; app.hasOld = !Q.get('no')?.includes('old');
  app.old = false; app.hour = num('h', 15.6); setSeason(num('s', 0)); setHour(app.hour); app.freeze = num('wave', 0); if (Q.has('viv')) light.viv = num('viv'); if (Q.has('old')) await setEra(true, true);
  const h = cam.home(); for (const [k, d] of [['x', h.x], ['z', h.z], ['az', h.az], ['el', h.el], ['d', h.d]]) cam.goal[k] = num(k, d); cam.goal.y = num('y', 0); cam.now = { ...cam.goal };
  addEventListener('resize', () => { size(); if (app.ui && app.home?.()) cam.goal = { ...cam.goal, d: cam.home().d }; });
  for (let i = 0; i < num('warm', 0); i++) frame(1 / 30, true);
  frame(1 / 60, true); jobs.push(ready(meshes(scene))); prog(.95);
  if (!Q.has('noui')) { app.st = buildUI(app); app.home = () => !app.st.place && !app.st.follow && !app.st.tour && cam.goal.d > cam.max() * .9; }
  await Promise.all(jobs); prog(1); app.tl.push(['준비', Math.round(performance.now())]); for (let i = 0; i < 3; i++) { frame(1 / 60); app.tl.push(['그림' + i, Math.round(performance.now())]); } // 가려진 동안 첫 그림을 그려 둠
  // 앞에 영상이 있는 판: 영상이 나오는 동안 나머지까지 다 만들어 두고 기다렸다가, 영상의 마지막 장면과 똑같은 자리에서 넘겨받음
  if (film) {
    veil?.remove(); await warm(); await film.ready(app);
    const a = innerWidth / innerHeight, h = cam.home(), d = 5152; cam.lead = { t: -.6, T: 1.8, fov: 2 * Math.atan(Math.tan(13 * Math.PI / 180) * Math.min(1, 16 / 9 / a)) * 180 / Math.PI, oy: .075 * Math.max(innerHeight, innerWidth * 9 / 16) }; cam.now = { ...h, d }; cam.goal = { ...cam.now }; // 영상은 16:9 · 화각 26도 · 위로 7.5% 올려 찍음. 화면에 맞춰 잘린 만큼 화각을 좁힘
    for (let i = 0; i < 3; i++) frame(1 / 60); last = performance.now(); requestAnimationFrame(loop); film.open(() => { if (Math.abs(h.d - d) > 1 && !cam.pt.size) cam.to(h, 1.9); setTimeout(() => document.body.classList.remove('wait'), 500); }); return;
  }
  if (!shot) { const g = { ...cam.goal }; Object.assign(cam.now, { d: g.d * 1.22, el: 58, az: g.az - 62 }); cam.goal = { ...cam.now }; setTimeout(() => { veil?.classList.add('off'); cam.to(g, 4.2); setTimeout(() => document.body.classList.remove('wait'), 1700); }, 250); }
  else { veil?.remove(); document.body.classList.remove('wait'); }
  last = performance.now(); requestAnimationFrame(loop); if (!shot) await new Promise(r => setTimeout(r, 300)); await warm();
}
async function warm() {
  { const L = meshes(scene, true), by = new Map(); for (const o of L) { const k = o.material.uuid + (o.isInstancedMesh ? 'i' : ''); if (!by.has(k)) by.set(k, o); } later.push(ready([...by.values()])); await Promise.all(later); app.lamps(); app.warm = true; }
}
// 1796년 고을: 처음에는 만들지 않고, 버튼을 누를 때 만듦(파일은 첫 화면이 뜬 뒤 미리 받아 둠)
let G0, G1, era = null;
const loadEra = () => era ??= (async () => {
  const [d] = await Promise.all([fetch('data/old.json').then(r => { if (!r.ok) throw r.status; return r.json(); }), loadOld('data/')]); app.oldData = d; await rest();
  const o = await use('old', 'buildOld', 0, core, app.city, d); if (o?.group) o.group.visible = false; await rest();
  if (app.sim && o?.paths) { const S = await import('./sim.js'); if (S.OldLife) app.simOld = await opt(() => new S.OldLife(o.paths, H, { peds: 500, carts: 14, seed: 5, people: o.people }), 'oldlife'); }
  app.lamps(); opt(() => app.lampTex?.stampOld([...(o?.lamps || []), ...(app.parts.palace?.lamps || []).filter(q => !q[4])]), 'lampold'); await rest();
  const f = await opt(async () => (await import('./fort.js')).buildFort1796?.(core), 'fort1796'); if (f?.group) { app.parts.fortOld = f; f.group.visible = false; scene.add(f.group); lean('fort', f.group); if (f.tick) app.ticks.push(f.tick); } await rest();
  const L = app.parts.green?.list || [], R = o?.roofs, oc = R && { b: R.map(([x, z]) => [0, 0, 5, 0, 0, [x - 5, z - 5, x + 5, z + 5]]) }; if (oc) G1 = { top: roofGrid(oc, 3, 1), base: roofGrid(oc, -1, -.5), leaf: leafGrid(L.filter(t => t[4] !== 1)) };
  app.count.old = { bld: d.count?.houses ?? d.houses?.length ?? d.b?.length, tree: app.parts.green?.countOld, car: app.simOld?.cars?.n, ped: app.simOld?.peds?.n };
  for (const g of [o?.group, f?.group]) if (g) { g.visible = true; renderer.setRenderTarget(post.rt); const p = renderer.compileAsync(g, cam.cam, scene); renderer.setRenderTarget(null); g.visible = false; await opt(() => p, 'compile1796'); }
  app.oldReady = true; app.onOld?.(); return true;
})().catch(e => { console.error(e); era = null; return false; });
// 움직이지 않는 도형은 그래픽 메모리로 넘긴 뒤 자바스크립트 쪽 배열을 버림
function lean(name, g) { if (!/^(fort|palace|city|old)$/.test(name)) return; g.traverse(o => { const q = o.isMesh && !o.isInstancedMesh && o.geometry; if (!q) return; if (!q.boundingSphere) q.computeBoundingSphere(); for (const a of [...Object.values(q.attributes), q.index]) if (a && a.isBufferAttribute) a.onUpload(function () { this.array = new this.array.constructor(0); }); }); }
// 카메라가 건물 속으로 들어가지 않게 지붕 높이를 4m 칸으로
function roofGrid(city, pad, add) {
  const N = 500, a = new Float32Array(N * N).fill(-99); if (!city?.b) return null;
  for (const [kind, fl, ht, , , P] of city.b) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } const t = H((x0 + x1) / 2, (z0 + z1) / 2) + Math.max(fl * 3.3, ht) + add + (kind === 8 && pad > 0 ? 8 : 0), c = v => Math.min(N - 1, Math.max(0, Math.floor((v + 1000) / 4))); for (let j = c(z0 - pad); j <= c(z1 + pad); j++) for (let i = c(x0 - pad); i <= c(x1 + pad); i++) if (t > a[j * N + i]) a[j * N + i] = t; }
  return (x, z) => { const u = (x + 1000) / 4 - .5, v = (z + 1000) / 4 - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return -99; return Math.max(a[j * N + i], a[j * N + i + 1], a[(j + 1) * N + i], a[(j + 1) * N + i + 1]); };
}
// 따라갈 때 나무에 가리지 않게 나무 높이를 4m 칸으로
function leafGrid(list) {
  if (!list) return null; const N = 500, a = new Float32Array(N * N).fill(-99); for (const t of list) { const r = t[3] * .3, y = H(t[0], t[1]) + t[3] * .92, c = v => Math.min(N - 1, Math.max(0, Math.floor((v + 1000) / 4))); for (let j = c(t[1] - r); j <= c(t[1] + r); j++) for (let i = c(t[0] - r); i <= c(t[0] + r); i++) if (y > a[j * N + i]) a[j * N + i] = y; }
  return (x, z) => a[Math.min(N - 1, Math.max(0, Math.floor((z + 1000) / 4))) * N + Math.min(N - 1, Math.max(0, Math.floor((x + 1000) / 4)))];
}
// ── 지금 ↔ 1796년: 여민각 네거리에서 물결처럼 퍼지며 바뀜
let wave = null; const NOW = ['city', 'marks', 'wall', 'street']; // 지금만 있는 묶음
export async function setEra(old, fast) {
  app.want = old; if (old) { const ok = await app.loadEra(); if (!ok || app.want !== old) return ok; }
  if (app.old === old && !wave) return; app.old = old; const E = U.era.value; E.w = old ? 1 : 0; E.z = 1; wave = { old, t: fast ? 9 : 0, half: false }; for (const k of ['old', 'fortOld', ...NOW]) { const p = app.parts[k]; if (p) (p.group || p).visible = true; }
}
app.setEra = setEra; app.loadEra = async () => { if (app.oldReady) return true; const c = document.body.classList; c.add('busy'); const ok = await loadEra(); c.remove('busy'); return ok; };
function runWave(dt) {
  const E = U.era.value, w = wave; w.t += dt; const p = Math.min(1, w.t / 3.4); E.z = 1 + 2950 * p * p * (1.6 - .6 * p); if (app.freeze) { E.z = app.freeze; app.light.dirty(); if (!w.half) { w.half = true; app.parts.life?.setEra?.(w.old, w.old ? app.simOld : app.sim); } return; }
  if (!w.half && p > .16) { w.half = true; app.parts.life?.setEra?.(w.old, w.old ? app.simOld : app.sim); app.onEra?.(); cam.grids(w.old); }
  if (n % 3 === 0) app.light.dirty();
  if (p >= 1) { wave = null; if (w.old) { E.z = 3000; E.w = 1; } else { E.z = 0; E.w = 1; } for (const k of NOW) { const q = app.parts[k]; if (q) (q.group || q).visible = !w.old; } for (const k of ['old', 'fortOld']) if (app.parts[k]?.group) app.parts[k].group.visible = w.old; app.light.dirty(); }
}
// ── 계절과 시각
let fade = null;
export function setSeason(i) { app.season = i; app.w = [0, 1, 2, 3].map(k => +(k === i)); season(app.w); }
export function toSeason(i) { if (i === app.season && !fade) return; app.season = i; fade = { a: [...app.w], b: [0, 1, 2, 3].map(k => +(k === i)), t: 0 }; }
function season(w) { groundSeason(w); U.season.value.set(...w); U.snow.value = w[3] * .92; app.parts.green?.season?.(w); app.light?.set(w, app.hour); app.light?.dirty(); }
export function setHour(h) { app.hour = h; if (app.lamps && (h > 16.4 || h < 8)) app.lamps(); app.light?.set(app.w, h); app.parts.city?.hour(h); app.sim?.set?.({ hour: h, night: U.night.value, season: app.season }); }
Object.assign(app, { setSeason, setHour, toSeason, mix: w => { app.w = w; season(w); } });
// ── 선명도: 그리는 점 수에 한도를 두고 시작해서, 느리면 한 단계 낮추고 여유가 이어지면 되돌림. 화면 자체의 크기는 그대로라 껌뻑이지 않음
const STEP = [1, .86, .74, .64, .54]; let lv = phone ? 0 : 1, lost = false, avg = 1 / 60, wait = 2, calm = 0, need = 6, was = null;
const ratio = () => Math.min(devicePixelRatio || 1, 2), most = () => Math.min(1, Math.sqrt((phone ? 1.25e6 : 2.6e6) / Math.max(1, innerWidth * innerHeight * ratio() ** 2)));
function fit() { post.smp = num('ms', 4); post.scale = Q.has('pr') ? num('pr') / ratio() : shot ? 1 : most() * STEP[lv]; post.size(renderer.domElement.width, renderer.domElement.height); }
function size() { renderer.setPixelRatio(ratio()); renderer.setSize(innerWidth, innerHeight); fit(); }
let miss = 0; // 늦은 장면의 비율. 한 번 튄 것으로는 낮추지 않고, 반 초쯤 여섯 장에 한 장꼴로 늦을 때만 낮춤
function tune(raw, js) {
  if (shot || Q.has('pr') || document.hidden || raw > .25) return; avg += (Math.min(raw, .05) - avg) * .06; miss += ((raw > .0195 ? 1 : 0) - miss) * (js < 10 ? .04 : .014); if ((wait -= raw) > 0) return; // js 자바스크립트가 쓴 시간(ms): 그쪽이 오래 걸린 장면은 점 수를 줄여도 빨라지지 않음
  if (was) { const w = was; was = null; if (miss > .1 && miss > w.miss * .8 && avg > w.avg * .95) { lv = w.lv; fit(); wait = 40; calm = 0; return; } } // 낮춰도 빨라지지 않으면 점 수 탓이 아니므로 되돌리고 한동안 그대로 둠
  if (miss > .12 && lv < STEP.length - 1) { if (up) need = Math.min(120, need * 2.5); up = false; was = { lv, avg, miss }; lv = Math.min(STEP.length - 1, lv + (avg > 1 / 32 ? 2 : 1)); fit(); wait = 1.4; calm = 0; }
  else if (miss < .03) { calm += raw; if (calm > need && lv > 0) { lv--; fit(); wait = 1; calm = 0; up = true; } } else calm = 0;
}
let up = false, seen = 0; for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart']) addEventListener(e, () => { seen = performance.now(); }, { passive: true, capture: true });
app.lv = () => [lv, +post.scale.toFixed(2), Math.round(1 / avg)];
let last = 0, n = 0, shown = 0, jsT = 0; const fps = app.fps = { v: 60 };
function frame(dt, dry) {
  U.time.value += dt; n++;
  if (fade) { fade.t += dt / 1.5; const p = Math.min(1, fade.t), e = p * p * (3 - 2 * p); app.w = fade.a.map((v, i) => v + (fade.b[i] - v) * e); season(app.w); if (p >= 1) fade = null; }
  if (wave) runWave(dt);
  const sm = app.old && !wave && app.simOld ? app.simOld : app.sim; if (sm) sm.step(dt); if (wave && app.simOld) app.simOld.step(dt);
  cam.update(dt); app.light.aim(cam.target, cam.now.d, n, cam.moving);
  for (const t of [...app.ticks]) try { t(dt, U.time.value, cam); } catch (e) { console.error(e); if (t.bad = (t.bad || 0) + 1, t.bad > 3) app.ticks.splice(app.ticks.indexOf(t), 1); }
  if (!dry && !lost) app.draw();
}
// 유리 버튼 자리를 읽어 그 뒤를 흐리게 그리게 함(브라우저의 흐림 효과 대신)
let glassy = null;
function panes() {
  if (shot && Q.has('noui') || !app.st || Q.get('glass') === '0') return null;
  if (!glassy) { const L = [...document.querySelectorAll('.glass')].map(e => { const p = e.parentNode.closest('.hd, .dock'); return { e, s: getComputedStyle(e), p: p && getComputedStyle(p) }; }); glassy = L; document.documentElement.classList.add('glg'); }
  const k = renderer.domElement.width / innerWidth, O = []; for (const g of glassy) { const o = +g.s.opacity * (g.p ? +g.p.opacity : 1); if (!(o > .01)) continue; const r = g.e.getBoundingClientRect(); if (r.width < 2) continue; const w = r.width / 2, h = r.height / 2; O.push([(r.left + r.right) / 2 * k, (innerHeight - (r.top + r.bottom) / 2) * k, w * k, h * k, Math.min(w, h, parseFloat(g.s.borderTopLeftRadius) || 0) * k, o]); }
  return O;
}
app.draw = () => { renderer.info.reset(); post.panes = panes(); post.render(scene, cam.cam, cam.now.d); };
app.step = dt => { frame(dt); if (app.ui) app.ui(dt); };
function loop(t) {
  requestAnimationFrame(loop); if (t - last < 12.4 && !shot) return; // 1초에 120번 바뀌는 화면에서도 60장만 고르게 그림
  const rest = !shot && !wave && !fade && !app.uiState?.play && cam.now.d > 1500 && !cam.moving && t - seen > 60000; if (rest && t - last < 30) return; // 전체 모습에서 1분 넘게 아무도 만지지 않을 때만 1초에 30장으로 낮춰 기기를 쉬게 함. 만지면 바로 60장
  const raw = (t - last) / 1000; last = t; const dt = Math.min(.1, Math.max(0, raw));
  if (raw > 0) { fps.v += (1 / Math.max(raw, .001) - fps.v) * .04; if (!rest) tune(raw, jsT); }
  const t0 = performance.now(); frame(dt); if (app.ui) app.ui(dt); jsT = performance.now() - t0;
  if (++shown === num('n', 15)) window.done = { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, fps: Math.round(fps.v) };
}
boot().catch(e => { console.error(e); fail(/WebGL|context/i.test(String(e)) ? '이 브라우저에서는 3D 화면을 열 수 없습니다' : '화면을 불러오지 못했습니다. 새로 고쳐 주세요'); window.done = { err: String(e.stack || e).slice(0, 900) }; });
