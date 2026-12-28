// 화면: 아래 한 줄에 성곽 한 바퀴와 장소 · 시간 · 계절 · 시대, 왼쪽 위에 제목과 정보
import { THREE, U, H } from './core.js';
import { sunAt } from './light.js';
import { PLACES, FACTS, FACTS_OLD } from './places.js';
const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const SEASON = ['봄', '여름', '가을', '겨울'], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const clock = h => { const m = Math.round((h % 24) * 60) % 1440, H0 = m / 60 | 0; return (H0 < 12 ? '오전 ' : '오후 ') + (H0 % 12 || 12) + ':' + String(m % 60).padStart(2, '0'); };

export function buildUI(app) {
  const { cam } = app, root = document.documentElement, S = app.uiState = { season: app.season, hour: app.hour, play: false, names: true, old: !!app.old, tour: null, place: null, hold: 0 };
  // 알약 줄: 고른 것 뒤로 흰 알약이 미끄러짐
  const slide = (mark, b, quiet) => { if (!b) { mark.style.opacity = 0; return; } if (quiet) mark.style.transition = 'none'; mark.style.width = b.offsetWidth + 'px'; mark.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`; mark.style.opacity = 1; if (quiet) { mark.offsetWidth; mark.style.transition = ''; } };
  const again = [], relay = () => { for (const f of again) f(); }; addEventListener('resize', relay); document.fonts?.ready.then(relay);
  const seg = (box, items, pick) => {
    const mark = box.querySelector('i'), bs = items.map((t, i) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.onclick = () => pick(i); box.append(b); return b; });
    let cur = -1; const set = (i, quiet) => { const from = cur; cur = i; bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); slide(mark, bs[i], quiet || from < 0); }; again.push(() => slide(mark, bs[cur], true)); return { set, bs };
  };
  // ── 아래 한 줄: 누른 것 하나만 위에 열림
  const body = document.body, bar = $('bar'), pane = $('pane'), tabs = [...bar.querySelectorAll('.tab')], tmark = $('tabs').querySelector('i'), val = {}, pgs = {}; let tab = null;
  for (const t of tabs) { val[t.dataset.k] = t.querySelector('b'); t.onclick = () => openTab(tab === t.dataset.k ? null : t.dataset.k); } for (const p of pane.children) { pgs[p.dataset.k] = p; p.inert = true; }
  const tell = (k, v) => { if (val[k].textContent !== v) val[k].textContent = v; };
  const fitPane = () => { if (!tab) return; const W = bar.offsetWidth, p = pgs[tab], b = tabs.find(t => t.dataset.k === tab), w = innerWidth <= 660 ? W : p.offsetWidth, c = b.offsetLeft + b.parentNode.offsetLeft + b.offsetWidth / 2; pane.style.width = w + 'px'; pane.style.height = p.offsetHeight + 'px'; pane.style.left = (w > W ? (W - w) / 2 : clamp(c - w / 2, 0, W - w)) + 'px'; pane.style.transformOrigin = `${(c - (w > W ? (W - w) / 2 : clamp(c - w / 2, 0, W - w))).toFixed(0)}px 100%`; };
  const openTab = k => {
    if (k === tab) return; const was = tab; tab = S.tab = k; if (k) openInfo(false); body.classList.toggle('open', !!k);
    for (const t of tabs) t.setAttribute('aria-expanded', String(t.dataset.k === k)); for (const p in pgs) { pgs[p].classList.toggle('on', p === (k || was)); pgs[p].inert = p !== k; }
    if (k) { if (!was) pane.classList.add('snap'); fitPane(); if (!was) { relay(); pane.offsetWidth; pane.classList.remove('snap'); } } pane.classList.toggle('on', !!k); slide(tmark, k && tabs.find(t => t.dataset.k === k), !was);
  };
  again.push(() => { if (!tab) return; pane.classList.add('snap'); fitPane(); slide(tmark, tabs.find(t => t.dataset.k === tab), true); pane.offsetWidth; pane.classList.remove('snap'); });
  // ── 명소
  const list = [{ name: '전체' }, ...PLACES], pl = seg($('places'), list.map(p => p.name), i => { go(i); shut(); }), shut = () => setTimeout(() => { if (tab === 'place') openTab(null); }, 160);
  const go = i => {
    const p = list[i]; stopTour(); follow(null); S.place = i ? p : null; pl.set(i); S.hold = 1;
    if (!i) cam.to(cam.home()); else cam.to({ x: p.x, z: p.z, y: p.y || 0, az: p.az, el: p.el, d: p.d * Math.max(1, 1.25 / (innerWidth / innerHeight)) });
  };
  $('whole').onclick = () => go(0); // 가까이 갔을 때 왼쪽 위에 나타나는 버튼
  // ── 계절
  const se = seg($('seasons'), SEASON, i => { S.season = i; se.set(i); app.toSeason(i); track(); tell('season', SEASON[i]); });
  // ── 시각
  const hr = $('hr'), kn = $('kn'), ln = $('ln');
  let goal = app.hour, shown = '';
  const stops = (() => { const C = s => new THREE.Color(s); return [[-90, C('#131b38')], [-14, C('#1a2447')], [-7, C('#3d4a80')], [-2, C('#a77f9d')], [1.5, C('#f0a477')], [7, C('#ffd49a')], [16, C('#cfe3ee')], [34, C('#a9d3ee')], [90, C('#a9d3ee')]]; })();
  const track = () => { const a = []; for (let i = 0; i <= 48; i++) { const e = sunAt(S.season, i / 2).el * 180 / Math.PI; let k = 0; while (k < stops.length - 2 && e > stops[k + 1][0]) k++; const c = stops[k][1].clone().lerp(stops[k + 1][1], clamp((e - stops[k][0]) / (stops[k + 1][0] - stops[k][0]), 0, 1)); a.push('#' + c.getHexString() + ' ' + (i / 48 * 100).toFixed(1) + '%'); } ln.style.background = `linear-gradient(90deg, ${a.join(',')})`; };
  const paint = h => { const x = clamp(h, 0, 24) / 24; kn.style.left = `calc(13px + ${x.toFixed(5)} * (100% - 26px))`; const t = clock(h); if (t !== shown) { shown = t; tell('time', t); hr.setAttribute('aria-valuetext', t); } };
  hr.addEventListener('input', () => { goal = +hr.value; sweep = null; setPlay(false); });
  const PLAY = 'M4.2 2.3c0-.8.9-1.3 1.6-.9l8 5.1c.7.4.7 1.4 0 1.8l-8 5.1c-.7.4-1.6-.1-1.6-.9z', STOP = 'M3.4 2.6c0-.6.5-1.1 1.1-1.1h1c.6 0 1.1.5 1.1 1.1v10.8c0 .6-.5 1.1-1.1 1.1h-1c-.6 0-1.1-.5-1.1-1.1zM9.4 2.6c0-.6.5-1.1 1.1-1.1h1c.6 0 1.1.5 1.1 1.1v10.8c0 .6-.5 1.1-1.1 1.1h-1c-.6 0-1.1-.5-1.1-1.1z';
  const setPlay = v => { if (S.play === v) return; S.play = v; $('play').setAttribute('aria-pressed', String(v)); $('play').querySelector('path').setAttribute('d', v ? STOP : PLAY); };
  $('play').onclick = () => { sweep = null; setPlay(!S.play); };
  // 야경 버튼: 해가 지는 모습을 거쳐 저녁 8시 12분으로(여름은 해가 늦게 져서 9시 6분), 다시 누르면 낮으로. 가는 도중에 누르면 되돌아감
  let sweep = null; const nite = $('nite');
  nite.onclick = () => { const to = (sweep ? sweep.b > 17 : tone === 'night') ? 15.6 : S.season === 1 ? 21.1 : 20.2; setPlay(false); sweep = cam.still ? null : { a: app.hour, b: to, t: 0, T: 2.8 }; if (!sweep) goal = hr.value = to; };
  // ── 이름
  $('names-b').onclick = () => { S.names = !S.names; $('names-b').setAttribute('aria-checked', String(S.names)); };
  // ── 따라가기
  const fm = $('fol-m'), openInfo = v => { $('inf').setAttribute('aria-expanded', String(v)); $('info').classList.toggle('on', v); };
  const src = () => app.parts.life?.follow || {}, FOL = [['trolley', '화성어차', { d: 62, el: 17, turn: 22 }], ['balloon', '열기구', { d: 150, el: 12, turn: 0 }], ['bus', '버스', { d: 74, el: 21, turn: 11 }], ['taxi', '택시', { d: 52, el: 20, turn: 10 }], ['walker', '걷는 사람', { d: 34, el: 16, turn: 20 }]], FOL_OLD = [['cart', '소달구지', { d: 38, el: 19, turn: 16 }], ['guard', '군사', { d: 30, el: 15, turn: 154 }], ['walker', '걷는 사람', { d: 34, el: 16, turn: 20 }]];
  let fbs = [];
  const menu = () => { fm.replaceChildren(); fbs = (S.old ? FOL_OLD : FOL).filter(f => src()[f[0]]).map(([k, t, o]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { follow(S.follow === k ? null : k, o); shut(); }; fm.append(b); return [k, b, t]; }); $('fol-l').hidden = !fbs.length; if (tab === 'place') fitPane(); };
  menu();
  const follow = (k, o) => {
    if (S.follow === k) return; S.follow = k; fbs.forEach(([n, b]) => b.setAttribute('aria-pressed', String(n === k))); 
    if (!k) { cam.follow = null; return; }
    stopTour(); S.place = null; pl.set(-1); cam.chase(src()[k], o);
  };
  // ── 성곽 한 바퀴
  const tb = $('tour'), tour = v => { S.tour = v; tb.setAttribute('aria-pressed', String(!!v)); tb.querySelector('span').textContent = v ? '멈추기' : '성곽 한 바퀴'; tb.querySelector('path').setAttribute('d', v ? STOP : PLAY); }, stopTour = () => { if (!S.tour) return; tour(null); cam.path = null; };
  if (!app.parts.fort?.path?.length) tb.hidden = true;
  tb.onclick = () => { openTab(null); if (S.tour) { stopTour(); return; } follow(null); S.place = null; pl.set(-1); tour(true); cam.along(app.parts.fort.path, 21); };
  // ── 지금 ↔ 1796년
  const er = seg($('era'), ['지금', '1796년'], i => era(!!i));
  const era = async v => { if ((S.want ?? S.old) === v) return; S.want = v; er.set(+v); tell('era', v ? '1796년' : '지금'); if (v && !app.oldReady && app.loadEra) { const ok = await app.loadEra(); if (S.want !== v) return; if (!ok) { S.want = S.old; er.set(+S.old); tell('era', S.old ? '1796년' : '지금'); return; } } if (S.old === v) return; S.old = v; if (S.follow) follow(null); for (const f of fbs) f[1].disabled = true; app.setEra(v); words(); paint(app.hour); };
  app.onEra = () => { if (S.follow) follow(null); menu(); fill(); }; // 물결이 시내를 덮고 사람이 바뀐 뒤
  const words = () => { for (const m of marks) if (m.place && FACTS_OLD[m.name]) m.d.querySelector('.card').innerHTML = card(m.name); };
  // ── 정보
  const b = app.count || {}, info = $('info'), n = v => Math.round(v).toLocaleString('ko-KR');
  const GUIDE = { touch: [['옮기기', '한 손가락 끌기'], ['확대', '두 손가락 벌리기'], ['돌리기', '두 손가락 비틀기'], ['기울이기', '두 손가락 위아래로 밀기'], ['전체 모습 돌리기', '한 손가락 끌기']], pad: [['돌리기', '끌기'], ['옮기기', '두 손가락 밀기'], ['확대', '두 손가락 벌리기']], mouse: [['돌리기', '끌기'], ['옮기기', '오른쪽 끌기'], ['확대', '휠']], '': [['돌리기', '끌기'], ['옮기기', '두 손가락 밀기 · 오른쪽 끌기'], ['확대', '두 손가락 벌리기 · 휠']] }; for (const k in GUIDE) GUIDE[k].push(['가까이 이동', '두 번 누르기']); // 쓰는 기기에 맞는 것만 보임
  const fill = () => { const c = S.old ? b.old || {} : b; info.innerHTML = `<h2>수원화성 디오라마</h2><dl>${[['넓이', '2km × 2km'], ['성벽', '5.5km'], [S.old ? '집' : '건물', c.bld ? n(c.bld) + '채' : ''], ['나무', c.tree ? n(c.tree) + '그루' : ''], [S.old ? '소달구지' : '차', c.car ? n(c.car) + '대' : ''], ['사람', c.ped ? n(c.ped) + '명' : '']].filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl><hr><dl>${GUIDE[cam.dev].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl><small>지도 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a><br>땅 높이 Terrain Tiles (Tilezen, SRTM)${app.oldData ? '<br>1796년 마을의 집과 길은 상상으로 그림' : ''}</small>`; }; fill(); cam.onDev = fill;
  $('inf').onclick = () => { openTab(null); openInfo(!$('info').classList.contains('on')); };
  addEventListener('pointerdown', e => { if (!e.target.closest('.info, #inf')) openInfo(false); });
  cam.el.addEventListener('click', () => { if (!cam.dragged) openTab(null); }); // 모형을 가볍게 누르면 닫힘. 끌어서 돌리는 동안에는 열린 채로
  // ── 모형 위 이름
  const box = $('names'), big = new Set(PLACES.map(p => p.name)), marks = [];
  const card = name => `<h2>${name}</h2>${(S.old && FACTS_OLD[name] || FACTS[name] || []).map(t => `<p>${t}</p>`).join('')}`;
  const add = (name, x, y, z, place, era = 0) => { const d = el('div', 'nm' + (place ? ' big' : '')), s = el('span', '', name); d.append(s); if (place) { d.append(el('div', 'card', card(name))); s.onclick = () => go(list.indexOf(place)); } box.append(d); marks.push({ d, s, x, y, z, place, era, w: 0, on: false, sel: false, name }); };
  for (const p of PLACES) add(p.name, p.lx ?? p.x, H(p.lx ?? p.x, p.lz ?? p.z) + p.h, p.lz ?? p.z, p);
  const seen = new Set([...PLACES.flatMap(p => [p.name, ...(p.also || [])]), '남쪽 마을']); // 남쪽 마을은 기록에 없는 이름이라 뺌
  const spots = L => { for (const [o, e] of L) for (const s of o?.spots || []) if (s.name && !seen.has(s.name + (s.kind || '')) && !seen.has(s.name)) { seen.add(s.kind ? s.name + s.kind : s.name); add(s.name, s.x, Math.max(s.y || 0, H(clamp(s.x, -999, 999), clamp(s.z, -999, 999)) + 4), s.z, null, s.now || s.name === '행궁광장' ? 1 : e); } };
  spots([[app.parts.fort, 0], [app.parts.palace, 0]]); app.onOld = () => { spots([[app.parts.fortOld, 2], [app.parts.old, 2]]); order.length = 0; order.push(...marks); }; // 1796년 이름은 그 고을을 만든 뒤에
  add('무예24기', -188.5, H(-188.5, 43.4) + 6, 43.4, null, 2); // 1796년에는 신풍루 앞마당
  const v = new THREE.Vector3(), order = marks.slice(); if (app.oldReady) app.onOld(); let tick = 0;
  let walls = []; const solid = ['.hd', '#hint.on', '#tour', '#bar', '.info.on', '.pane.on'].map(s => () => document.querySelector(s)); // 이름표가 피할 화면 단추 자리
  const fence = () => { walls = document.body.classList.contains('clean') ? [] : solid.map(f => f()).filter(e => e && !e.hidden).map(e => [e.getBoundingClientRect(), e.matches('.info, .pane')]).filter(a => a[0].width).map(([r, pane]) => [r.left - 6, r.top - 6, r.right + 6, r.bottom + 10, pane]); };
  const drawNames = () => {
    if (tick % 10 === 0) fence();
    if (++tick % 15 === 0) for (const m of marks) if (!m.w) m.w = m.s.offsetWidth;
    const W = innerWidth, Hh = innerHeight, D = cam.now.d, taken = [], o = cam.cam.position;
    for (const m of order) { v.set(m.x, m.y, m.z); m.dist = v.distanceTo(o); v.project(cam.cam); m.sx = (v.x + 1) / 2 * W; m.sy = (1 - v.y) / 2 * Hh; m.ok = v.z < 1 && m.sx > 30 && m.sx < W - 30 && m.sy > 44 && m.sy < Hh - 20; m.pr = (S.place === m.place && m.place ? 0 : m.place ? 1e4 : 2e4) + m.dist; }
    order.sort((a, c) => a.pr - c.pr);
    for (const m of order) {
      const sel = !!m.place && S.place === m.place && !cam.fly && D < Math.max(700, m.place.d * Math.max(1, 1.25 / (W / Hh)) * 1.15), side = Hh < 500 && !!m.place && (sel || m.pin > 0); if (side) { m.pin = sel ? 20 : m.pin - 1; const c = m.d.querySelector('.card'); m.sx = 20 + c.offsetWidth / 2; m.sy = 80 + c.offsetHeight; if (!sel) m.ok = false; } else if (m.place && (sel || m.push > .5)) { let q = 0; if (sel) { const c = m.d.querySelector('.card'), cw = c.offsetWidth / 2, top = m.sy - 14 - c.offsetHeight; for (const t of walls) if (t[3] < Hh / 3 && m.sx - cw < t[2] && m.sx + cw > t[0]) q = Math.max(q, t[3] + 4 - top); } m.push = sel && !m.sel ? q : (m.push || 0) + (q - (m.push || 0)) * .15; m.sy += m.push; } let on = S.names && m.ok && (!m.era || (m.era === 2) === S.old) && (m.place ? D > 420 || m.dist < 1500 : D < 1000 && m.dist < 780) && !document.body.classList.contains('clean');
      if (S.follow && D < 90 && !m.place) on = on && m.dist < 260;
      const w = (sel ? 250 : m.w || 70) / 2 + 3, h = sel ? 104 : 37; let up = 0; if (on) { on = false; const gx = tone === 'night' && !m.place ? 26 : 0, gy = gx && 16; for (const u of m.place && !sel ? [m.up || 0, 0, 34, 66] : [0]) { const r = [m.sx - w - gx, m.sy - h - u - gy, m.sx + w + gx, m.sy - u + gy]; /* 밤에는 작은 이름표를 드문드문 두어 불빛을 덜 가림 */ const hit = t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]; if (taken.some(hit) || (sel ? walls.some(t => t[4] && hit(t)) : r[1] < 11 || walls.some(hit))) continue; taken.push(r); on = true; up = u; break; } }
      if (on && m.up !== up) { m.up = up; m.d.style.setProperty('--up', up + 'px'); }
      if (m.on !== on) { m.on = on; m.d.classList.toggle('on', on); } if (m.sel !== (sel && on)) { m.sel = sel && on; m.d.classList.toggle('sel', m.sel); }
      if (on || m.hide > 0) m.d.style.transform = `translate3d(${m.sx.toFixed(1)}px, ${m.sy.toFixed(1)}px, 0)`; m.hide = on ? 24 : m.hide - 1; m.d.style.visibility = on || m.hide > 0 ? 'visible' : 'hidden'; m.d.style.zIndex = sel ? 3 : m.place ? 2 : 1;
    }
  };
  // ── 처음 안내: 도착하면 한 번 보이고, 한 번 움직이면 사라져 다시 나오지 않음
  const hint = $('hint'), KEY = 'hwaseong.hint', saved = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } }; let hs = saved() || /[?&]shot/.test(location.search) ? 2 : 0;
  const bye = () => { if (hs === 2) return; hs = 2; try { localStorage.setItem(KEY, '1'); } catch (_) { } hint.classList.remove('on'); setTimeout(() => { hint.hidden = true; }, 600); };
  const greet = () => { if (hs || cam.fly || document.body.classList.contains('wait')) return; hs = 1; hint.textContent = cam.dev === 'touch' ? '한 손가락으로 돌리고 두 손가락으로 확대' : '끌어서 돌리고 휠이나 두 손가락으로 확대'; hint.hidden = false; hint.offsetWidth; hint.classList.add('on'); };
  const hey = () => { if (S.tour || tab || hs === 2) return; tb.classList.remove('hey'); tb.offsetWidth; tb.classList.add('hey'); };
  document.querySelector('.ui').addEventListener('click', e => { if (e.target.closest('button')) bye(); }); let polite = 0, nod = 0; // 안내가 나온 뒤 0.9초, 그대로 두면 8초에 한 번 더 첫 버튼이 살짝 커졌다 돌아옴
  // ── 손을 대면 멈춤
  cam.onUser = kind => { bye(); if (tab === 'place') openTab(null); if (S.tour) stopTour(); if (S.place && (kind === 'pan' || cam.goal.d > 1600)) { S.place = null; pl.set(-1); } else if (!S.place && kind === 'pan') pl.set(-1); if (S.follow && kind === 'pan') follow(null); };
  // ── 자판
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (e.target.matches?.('input') && /Arrow|Home|End|Page/.test(k)) return;
    if (k >= '0' && k <= '8' && list[+k]) go(+k); else if (k === ' ') { if (!e.target.closest?.('button')) e.preventDefault(); if (!e.repeat) { cam.space = true; cam.used = false; cam.el.style.cursor = 'move'; } } else if (k === 'Escape') { if (tab) { tabs.find(t => t.dataset.k === tab).focus(); openTab(null); return; } if (info.classList.contains('on')) { openInfo(false); return; } stopTour(); follow(null); document.body.classList.remove('clean'); }
    else if (k === 'F' && e.shiftKey) { let f = $('fps'); if (f) f.remove(); else { f = el('div'); f.id = 'fps'; f.style.cssText = 'position:fixed;left:12px;bottom:12px;font:600 12px HS;background:#000a;color:#fff;padding:6px 10px;border-radius:8px;z-index:9;white-space:pre'; document.body.append(f); } }
    else if (k === 'h' || k === 'H' || k === 'ㅗ') document.body.classList.toggle('clean');
    else { const q = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k], z = { '+': -1, '=': -1, '-': 1, _: 1 }[k]; if (q) { e.preventDefault(); if (e.repeat) return; cam.user(e.shiftKey ? 'turn' : 'pan'); cam.press(e.code, e.shiftKey ? [0, 0, -q[0] * 75, q[1] * 45, 0] : [q[0] * 620, q[1] * 620, 0, 0, 0]); } else if (z && !e.repeat) { cam.user('zoom'); cam.press(e.code, [0, 0, 0, 0, z * 1.6]); } } // 누르고 있는 동안 이어서 움직임, shift를 같이 누르면 돌리기
  });
  addEventListener('keyup', e => { cam.press(e.code, null); if (e.key === 'Meta') cam.key = {}; if (e.key !== ' ' || !cam.space) return; cam.space = false; cam.el.style.cursor = ''; if (cam.used) e.preventDefault(); else if (!e.target.closest?.('button')) setPlay(!S.play); }); // 스페이스를 누른 채 끌면 옮기기, 그냥 누르면 재생
  bar.querySelector('[data-k=era]').hidden = !app.hasOld; tell('season', SEASON[S.season]); tell('era', S.old ? '1796년' : '지금'); er.set(+S.old, true); pl.set(0, true); se.set(S.season, true); track(); paint(goal);
  let tone = '', last = -1;
  app.ui = dt => {
    if (sweep) { sweep.t += dt; const p = Math.min(1, sweep.t / sweep.T); goal = sweep.a + (sweep.b - sweep.a) * p * p * (3 - 2 * p); hr.value = goal; if (p >= 1) sweep = null; }
    if (S.play) { goal += dt / 2.6; if (goal >= 24) { goal -= 24; app.hour -= 24; } }
    let h = app.hour; const gap = goal - h; if (Math.abs(gap) > .0005) { h = S.play ? goal : Math.abs(gap) < .004 ? goal : h + gap * (1 - Math.exp(-dt * 7)); app.setHour(h); }
    if (h !== last) { last = h; paint(S.play || Math.abs(gap) < .02 ? Math.max(0, h) : goal); if (S.play) hr.value = h; }
    const near = cam.now.d < cam.max() * .62; if (near !== S.near) { S.near = near; body.classList.toggle('near', near); $('whole').tabIndex = near ? 0 : -1; }
    tell('place', S.follow ? fbs.find(f => f[0] === S.follow)?.[2] || '' : S.tour ? '성곽길' : S.place ? S.place.name : near ? '고르기' : '전체');
    const t = U.night.value > .45 ? 'night' : 'day'; if (t !== tone) { tone = t; root.dataset.tone = t; nite.textContent = t === 'night' ? '낮' : '야경'; }
    greet(); if (hs === 1) { polite += dt; if (polite > [.9, 8, 1e9][nod]) { nod++; hey(); } } drawNames(); const f = $('fps'); if (f && tick % 20 === 0) { const r = app.renderer.info.render; f.textContent = `${app.fps.v.toFixed(0)}fps  ${app.renderer.getPixelRatio().toFixed(2)}x  ${(r.triangles / 1e6).toFixed(2)}M  ${r.calls}`; }
  };
  S.go = go; S.setPlay = setPlay; S.setHour = h => { sweep = null; goal = h; hr.value = h; }; S.follow = null; S.followTo = follow; S.era = era; S.openTab = openTab;
  return S;
}
