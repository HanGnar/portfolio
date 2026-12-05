// 발표쇼잉 34 — 세로 웹쇼잉 공통 런타임(web/*.html)
// 먼저 vendor/gsap.min.js · ScrollTrigger.min.js · lenis.min.js 를 불러 둔다.
//
//   Web.init()                         부드러운 스크롤(Lenis) + ScrollTrigger 연결 + 발표 키
//   Web.stop(el | number | fn)         Space 로 멈출 자리 하나(요소면 그 윗변이 화면 위에 닿는 곳)
//   Web.pin(scrollTrigger, [0,.4,1])   고정(pin) 구간 안의 멈춤 — 그 구간 진행도로
//   Web.go(i) · Web.next() · Web.prev()
//
// 발표: Space · → · ↓ · PageDown = 다음 멈춤까지 부드럽게 굴러감, Shift+Space · ← · ↑ · PageUp = 이전.
// 휠 · 트랙패드는 그대로 자유롭게(되감기 포함).
// 점검: ?y=0.42(전체 길이 비율) · ?stop=3 · window.__stops() · window.__jump(y) — tools/찍기.mjs 가 쓴다.
// 넘김: Space · Enter · → · ↓ · PageDown = 다음 멈춤, Shift+Space · Shift+Enter · ← · ↑ · PageUp = 앞(W.to → glide)
(function () {
  const W = {};
  const stops = [];   // 함수들 — 매번 다시 잰다(새로고침 · 창 크기 바뀜에 맞게)
  let lenis = null;

  const maxY = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const absTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };

  W.stop = (x, off = 0) => {
    if (typeof x === 'function') stops.push(x);
    else if (typeof x === 'number') stops.push(() => x);
    else if (x) stops.push(() => {
      // 고정된 요소는 offsetTop 이 흔들리므로 pin-spacer 를 기준으로
      const host = x.parentElement && x.parentElement.classList.contains('pin-spacer') ? x.parentElement : x;
      return absTop(host) + off * innerHeight;
    });
    return W;
  };
  W.pin = (st, fr = [0]) => { fr.forEach(f => stops.push(() => st.start + f * (st.end - st.start))); return W; };

  W.stops = () => {
    const ys = stops.map(f => Math.round(Math.min(maxY(), Math.max(0, f())))).sort((a, b) => a - b);
    return ys.filter((y, i) => i === 0 || y - ys[i - 1] > 8);
  };

  const cur = () => (lenis ? lenis.animatedScroll : scrollY);
  let target = null;
  // 스페이스 · 엔터 · 화살표로 넘김 — 손으로 굴린 것처럼(10/31 김지욱 「더 부드럽고 스크롤하듯이」): 부드럽게 출발해 길게 감속하는 곡선(cubic-bezier .3 0 .16 1),
  // 시간은 거리의 제곱근(한 화면 1.75초, 멀면 최고 빠르기 2장/초 · 4.6초까지) · 연달아 누르면 지금 빠르기를 이어받아(멈췄다 다시 가지 않음) 새 자리로 ·
  // 장이 늦게 그려져도 한 번에 건너뛰지 않게 장마다 시간을 1/30초까지만 넘김 · 휠 · 터치 · 누르기가 들어오면 바로 손을 뗌
  const bez = (x1, y1, x2, y2) => {
    const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, C = a => 3 * a;
    const f = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t, df = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
    return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x;
      for (let i = 0; i < 8; i++) { const e = f(t, x1, x2) - x, d = df(t, x1, x2); if (Math.abs(e) < 1e-7 || !d) break; t -= e / d; }
      return f(Math.min(1, Math.max(0, t)), y1, y2); };
  };
  // 10/31 (오전) 「너무 빠르다, 출발이 더 느려도 된다」 → bez(.42, 0, .28, 1) 이었다가, (오후) 「눌렀을 때 뜸을 들이고 내려간다 — 최대한 빨리 반응, 대신 PPT 넘기듯 말고 웹쇼잉 내리듯」 →
  // 누르는 순간 바로 움직이고(처음 빠르기 = 평균의 약 2배) 길게 감속하며 섬 — 휠을 한 번 굴렸을 때처럼. 걸리는 시간(T)은 그대로
  const GE = bez(.2, .45, .24, 1);
  // 움직이는 중에 또 누르면 — 5차 에르미트(지금 자리 · 지금 빠르기에서 출발해 새 자리에 빠르기 · 가속 0 으로 섬). 처음 빠르기 비 s0 ≤ 2.8 이면 지나치지 않는다
  const GK = (() => { let m = 0; for (let i = 1; i < 2000; i++) { const u = i / 2000; m = Math.max(m, (GE(u + 2e-4) - GE(u - 2e-4)) / 4e-4); } return m; })();   // 곡선 최고 기울기
  const H1 = u => u - 6 * u ** 3 + 8 * u ** 4 - 3 * u ** 5, H5 = u => 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
  // 멈춤에 시간(f.T 초)을 준 긴 구간 — 짧게 출발 · 길게 같은 빠르기 · 짧게 섬(사다리꼴 빠르기). 그 사이 것들(말풍선 등)이 고르게 하나씩 지나가게(10/31)
  const TRAP = (a, b) => { const v = 1 / (1 - a / 2 - b / 2); return u => u <= 0 ? 0 : u >= 1 ? 1 : u < a ? v * u * u / (2 * a) : u > 1 - b ? 1 - v * (1 - u) ** 2 / (2 * b) : v * (a / 2 + u - a); };
  const GT = TRAP(.03, .2);   // 출발은 거의 바로(10/31 「뜸 들이지 말고」), 끝만 길게 섬
  let gl = null, glLast = 0;
  const glAt = u => gl.p0 + (gl.p1 - gl.p0) * (gl.s0 == null ? (gl.ease || GE)(u) : gl.s0 * H1(u) + H5(u));
  const glVel = () => { if (!gl) return 0; const u = gl.e / gl.T, a = Math.max(0, u - .004), b = Math.min(1, u + .004); return b > a ? (glAt(b) - glAt(a)) / ((b - a) * gl.T) : 0; };
  // 한 걸음은 장마다 그림 계산(gsap 티커)보다 먼저 — 따로 rAF 로 돌면 그림이 한 장 늦은 자리를 봐서 굴리는 동안 글 · 그림이 최대 30px 씩 뒤처져 뚝뚝 끊겨 보였다(10/31 잼).
  // 시각은 그 장의 시각(document.timeline) — 장 간격이 고르게 잡힘
  const glNow = () => document.timeline?.currentTime ?? performance.now();
  const glTick = () => {
    if (!gl) return;
    const now = glNow();
    gl.e = Math.min(gl.T, gl.e + Math.min(1 / 30, Math.max(0, (now - glLast) / 1000))); glLast = now;
    lenis.scrollTo(glAt(gl.e / gl.T), { immediate: true, force: true });
    if (gl.e >= gl.T) { gl = null; target = null; }
  };
  const glide = (y, Tfix, ease) => {
    const p0 = cur(), D = y - p0, d = Math.abs(D) / innerHeight, running = !!gl;
    const v0 = glVel(); let T = Math.min(4.6, Math.max(1.1, .95 + .8 * Math.sqrt(d), d * GK / 2)) * W.pace, s0 = null;   // 최고 빠르기 화면 2장/초 안팎(한 화면 넘김 1.75초) · W.pace = 전체 빠르기 배율(시간에 곱함)
    if (running && Math.abs(v0) > innerHeight * .05 && Math.abs(D) > 1) {
      if (v0 * D > 0) T = Math.min(T, Math.max(.6, 1.6 * Math.abs(D) / Math.abs(v0)));   // 같은 쪽 — 지금 빠르기에서 이어 감속
      s0 = Math.min(2.8, v0 * T / D);
    }
    if (Tfix) { T = Tfix * W.pace; s0 = null; }   // 시간을 준 멈춤 — 정한 시간에 사다리꼴로(또는 멈춤이 준 곡선 ease: 시간 비율 → 거리 비율)
    gl = { p0, p1: y, s0, T, e: 0, ease: Tfix ? ease || GT : null }; target = y;
    if (!running) glLast = glNow();
  };
  const glStop = () => { if (gl) { gl = null; target = null; } };
  ['wheel', 'touchstart', 'pointerdown'].forEach(t => addEventListener(t, glStop, { passive: true }));
  W.gliding = () => !!gl;
  W.to = (y, instant, T, ease) => {
    y = Math.min(maxY(), Math.max(0, y));
    if (instant || !lenis) { glStop(); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); window.ScrollTrigger && ScrollTrigger.update(); return y; }
    glide(y, T, ease);
    return y;
  };
  // 다음 멈춤 — 멈춤 함수에 .T(초)가 있으면 그 멈춤까지는 그 시간에 걸쳐 감(앞으로 갈 때만), .ease 가 있으면 그 곡선으로(사람이 굴리듯 강약)
  W.next = () => { const from = target ?? cur();
    const s = stops.map(f => ({ y: Math.round(Math.min(maxY(), Math.max(0, f()))), T: f.T, ease: f.ease })).sort((a, b) => a.y - b.y).find(o => o.y > from + 6);
    if (s) W.to(s.y, false, s.T, s.ease); };
  W.prev = () => { const from = target ?? cur(); const s = W.stops().reverse().find(y => y < from - 6); W.to(s ?? 0); };
  W.go = i => { const s = W.stops(); if (s.length) W.to(s[Math.max(0, Math.min(s.length - 1, i))]); };

  W.pace = 1;
  W.init = (opt = {}) => {
    W.pace = opt.pace ?? 1;   // 넘김 시간 배율 — .9 면 모든 넘김(멈춤이 준 .T 포함)이 10% 빨라짐
    if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && opt.smooth !== false) {
      lenis = new Lenis({ lerp: opt.lerp ?? .09, wheelMultiplier: opt.wheel ?? .9, smoothWheel: true });
      W.lenis = lenis;
      if (window.ScrollTrigger) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.add(glTick, false, true);   // 맨 앞(넘김 걸음 → Lenis → 그림)
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = t => { glTick(); lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
      }
    }
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const a = document.activeElement; if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(a?.tagName || '') || a?.isContentEditable) return;
      const k = e.key, go = k === ' ' || k === 'Enter';
      if ((go && !e.shiftKey) || k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown') { e.preventDefault(); W.next(); }
      else if ((go && e.shiftKey) || k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); W.prev(); }
      else if (k === 'Home') { e.preventDefault(); W.to(0); }
      else if (k === 'End') { e.preventDefault(); W.to(maxY()); }
    });
    // 글꼴 · 그림이 다 들어온 뒤 한 번 더 잰다
    const refresh = () => window.ScrollTrigger && ScrollTrigger.refresh();
    Promise.all([document.fonts.ready, ...[...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; }))])
      .then(() => { refresh(); const q = new URLSearchParams(location.search);
        if (q.has('y')) W.to(+q.get('y') * maxY(), true);
        else if (q.has('stop')) { const s = W.stops(); W.to(s[Math.min(s.length - 1, +q.get('stop'))] || 0, true); }
        document.documentElement.classList.add('ready'); });
    return W;
  };

  window.__stops = () => W.stops();
  window.__jump = v => W.to(v <= 1 ? v * maxY() : v, true);
  window.__maxY = maxY;
  window.Web = W;
})();
