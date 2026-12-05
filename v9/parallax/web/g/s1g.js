// 01 그래프 — web/g14/gr4.html 을 g.html #s1 로 옮김(10/31). 글(머리 · 머리글 · 알약)은 g.html 에 그대로 있어 편집 도구로 고칠 수 있고, 여기선 그림과 움직임만.
// 굴곡 없이 점점 가팔라지는 곡선 하나가 도입 넷(알약)을 꿰고, 2025 부터 키 컬러 선이 2027–2031 AR 글래스로. 곡선 아래엔 선에 붙어 아래로 번지는 빛(인트로 색).
// 진행도 p = 붙은 뒤 0–260vh 의 비율(그 뒤 60vh 는 불이 꺼지며 02 로). 굴리는 내내 끊기지 않게 — 선은 길이 비례로 한 번에(처음 · 끝만 느리게), 빛은 한 번만 그려 두고 덮개를 transform 으로만 비킴.
// 연도 근거: 경찰청 보도자료 2024.11.1 붙임4 「112의 역사」 · 2025.7.23 보디캠 도입 / AR 글래스 = 과학치안진흥센터 「과학치안기술별 기술개발 로드맵('25~'34)」 193쪽(2027~2031 계획)
const root = document.getElementById('gr4');
if (root) {
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
  const out = t => 1 - Math.pow(1 - t, 3), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, ease = t => (1 - Math.cos(Math.PI * t)) / 2;
  // 점들을 지나는 매끈한 곡선(Catmull-Rom → 3차 베지어)
  const smooth = Q => Q.slice(0, -1).reduce((d, p, i) => { const a = Q[i - 1] || p, b = Q[i + 1], c = Q[i + 2] || b;
    return d + `C${p[0] + (b[0] - a[0]) / 6},${p[1] + (b[1] - a[1]) / 6} ${b[0] - (c[0] - p[0]) / 6},${b[1] - (c[1] - p[1]) / 6} ${b[0]},${b[1]}`; }, `M${Q[0]}`);
  const lenAtX = (path, x) => { let a = 0, b = path.getTotalLength(); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (path.getPointAtLength(m).x < x) a = m; else b = m; } return a; };

  // 곡선(vw → vh) — 왼쪽 아래에서 점점 가팔라지며 오른쪽 위로, 알약은 g.html 의 data-x(vw) 자리 곡선 위에
  const CY = x => 86 - 72 * Math.pow((x + 4) / 108, 2.3);
  const pls = $$('.gr4-pl'), PX = pls.map(el => +el.dataset.x), X25 = PX[3];
  pls.forEach((el, i) => { el.style.left = PX[i] + 'vw'; el.style.top = CY(PX[i]) + 'vh'; });
  const SAMP = (a, b) => Array.from({ length: Math.ceil(b - a) + 1 }, (_, i) => { const x = Math.min(b, a + i); return [x, CY(x)]; });
  const WAVE = SAMP(-4, X25), FUTW = SAMP(X25, 104);

  const past = $('#gr4past'), fut = $('#gr4fut'), cv = $('#gr4cv'), cx = cv.getContext('2d'), cover = $('#gr4cover');
  const k = $('.kick'), T1 = $$('#gr4t1 .gm > span'), T2 = $$('#gr4t2 .gm > span'), H2 = $$('#gr4h2 .gm > span');
  let LP = 1, LF = 1, AT = [];
  const LA = .03, LB = .58;   // 선이 그어지는 진행도 구간 — 붙은 자리(0, 첫 문장 멈춤)에선 아직 안 그어짐
  // 곡선 아래 빛 — 세로줄마다 곡선 높이에서 시작해 아래로 옅어지는 그라디언트(인트로 색 #1f4bdf · #5d83ed · #98b1f4 · #d2dbf5). t = 왼쪽 0 → 오른쪽 1
  const C = { pale: [152, 177, 244], deep: [31, 75, 223], mid: [93, 131, 237], mist: [210, 219, 245] };
  const mix = (a, b, q) => a.map((v, i) => Math.round(v + (b[i] - v) * q)).join(',');
  function paint() {
    const W = innerWidth / 100, H = innerHeight / 100;   // 흐린 빛이라 1배로 충분(윗변은 선이 덮음)
    cv.width = innerWidth; cv.height = innerHeight;
    for (let X = 0; X < cv.width; X += 2) {
      const x = X / W, t = clamp((x + 4) / 108), y = CY(x) * H, a = .04 + .52 * t * t, D = (14 + 44 * t) * H, top = mix(C.pale, C.deep, Math.pow(t, 1.3));
      const g = cx.createLinearGradient(0, y, 0, y + D);
      g.addColorStop(0, `rgba(${top},${a})`); g.addColorStop(.28, `rgba(${mix(C.mid, C.pale, .3)},${a * .55})`);
      g.addColorStop(.6, `rgba(${C.pale},${a * .22})`); g.addColorStop(.85, `rgba(${C.mist},${a * .06})`); g.addColorStop(1, `rgba(${C.mist},0)`);
      cx.fillStyle = g; cx.fillRect(X, y, 2, D);
    }
  }
  function build() {
    const W = innerWidth / 100, H = innerHeight / 100, px = q => [q[0] * W, q[1] * H];
    past.setAttribute('d', smooth(WAVE.map(px))); fut.setAttribute('d', smooth(FUTW.map(px))); fut.setAttribute('stroke-width', .24 * W);
    paint();
    LP = past.getTotalLength(); LF = fut.getTotalLength();
    AT = [...PX.slice(0, 4).map(x => lenAtX(past, x * W)), LP + lenAtX(fut, PX[4] * W)];   // 알약이 닿는 길이
    for (const [el, L] of [[past, LP], [fut, LF]]) el.style.strokeDasharray = `${L} ${L}`;
  }
  build(); addEventListener('resize', build);

  // 마스크 줄 하나 — kin 만큼 올라오고 kout 만큼 위로 빠짐
  const lineIO = (el, kin, kout) => { el.style.transform = `translate3d(0,${(1 - out(kin)) * 110 - io(kout) * 110}%,0)`; };
  const st = $('.gr4-st'), inn = $('.gr4-in'), DAY = [245, 247, 251], NIGHT = [7, 11, 20];
  gsap.ticker.add(() => {
    const r = root.getBoundingClientRect(), h = innerHeight;
    if (r.bottom < -h * .3 || r.top > h * 1.3) return;
    // s = 종이가 화면에 붙은 뒤 굴린 거리(vh) — 그래프는 0–260, 그 뒤 60 은 불이 꺼지듯 02 로
    const s = -r.top / h * 100, pr = s / 260, p = clamp(pr);
    // 끝 — 그래프가 옅어지고(262–286) 종이가 제자리에서 어두워진 뒤(266–300) 종이째 사라지며 아래 02 장면(조명 아래 인물)이 켜짐(300–318).
    // (종이가 위로 걷히며 어둠이 드러나면 안개 가장자리가 탁한 띠가 돼 어색했다, 10/31)
    const dim = io(seg(s, 266, 300));
    inn.style.opacity = 1 - seg(s, 262, 286);
    st.style.backgroundColor = `rgb(${mix(DAY, NIGHT, dim)})`;
    st.style.opacity = 1 - seg(s, 300, 318);
    // 종이가 올라오는 동안(pr < 0) 머리와 첫 문장이 먼저 뜸. 선은 붙은 뒤(첫 문장 멈춤 = 0)에서 누르면 그때부터(10/31 「그래프 나오기 전에 첫 문장, 누르면 둘째 문장으로 바뀌며 그래프」)
    k.style.opacity = seg(pr, -.2, -.08);
    const L = LP + LF, len = ease(seg(pr, LA, LB)) * L, a = clamp(len / LP), b = clamp((len - LP) / LF);
    past.style.strokeDashoffset = LP * (1 - a); fut.style.strokeDashoffset = LF * (1 - b);
    // 빛 — 덮개의 왼쪽 끝(투명) = 선 끝 22vw 뒤, 24vw 앞부터 배경색, 선 방향으로 돌려 놓음
    const vw = innerWidth / 100, pt = l => l <= LP ? past.getPointAtLength(Math.max(0, l)) : fut.getPointAtLength(Math.min(LF, l - LP));
    const f = pt(len), g = pt(len - 2 * vw), dl = Math.hypot(f.x - g.x, f.y - g.y), ux = dl ? (f.x - g.x) / dl : 1, uy = dl ? (f.y - g.y) / dl : 0;
    cover.style.transform = len >= L ? 'translate3d(300vw,0,0)'
      : `translate3d(${(f.x - 22 * vw * ux).toFixed(1)}px,${(f.y - 22 * vw * uy).toFixed(1)}px,0) rotate(${Math.atan2(uy, ux).toFixed(4)}rad) translateY(-50%)`;
    // 알약 — 선이 닿기 조금 전에 먼저 불투명해짐(반투명일 때 선이 비쳐 보이지 않게), 크기는 그 뒤로 스르륵
    pls.forEach((el, i) => { const t = out(clamp((len - AT[i] + .09 * L) / (.07 * L)));
      el.style.opacity = clamp(t * 2.4); el.style.transform = `translate(-50%,-50%) scale(${.86 + .14 * t})`; });
    // 머리글 — 단계가 바뀌면 시간으로 부드럽게(아래 toStage). 0 = 첫 문장(종이가 거의 다 올라왔을 때부터), 1 = 선이 그어지기 시작하면 둘째 문장, 3 = 선이 끝까지 이어지면 맺음말
    // 맺음말을 편집 도구로 숨겼으면(10/31 김지욱) 선이 다 이어져도 둘째 문장을 그대로 두고 — 종이가 어두워질 때 함께 사라짐
    toStage(len >= L * .999 && !noH2() ? 3 : pr >= LA ? 1 : pr >= -.15 ? 0 : -1);
    T1.forEach((s, i) => lineIO(s, clamp((tw.a - i * .1) / .8), clamp((tw.a - 1 - i * .06) / .8)));
    T2.forEach((s, i) => lineIO(s, clamp((tw.c - i * .1) / .8), clamp((tw.c - 1 - i * .06) / .8)));
    H2.forEach((s, i) => lineIO(s, clamp((tw.b - i * .14) / .86), 0));
  });

  // 머리글은 굴린 자리에 묶지 않고 단계가 바뀔 때 시간으로 올라옴(10/31 「급하게 나옴」) — Space · Enter 로 훅 넘어가도 천천히.
  // tw.a: 첫 문장 0 = 아래 · 1 = 보임 · 2 = 위로 빠짐, tw.c: 둘째 문장(같은 값), tw.b: 맺음말 0 → 1
  const tw = { a: 0, b: 0, c: 0 }; let stage = -1;
  const h2 = $('#gr4h2'), noH2 = () => !h2 || getComputedStyle(h2).display === 'none';
  // 글이 바뀔 땐 앞 글이 다 빠진 뒤에 다음 글이 올라옴 — 같은 자리라 겹치면 지저분(10/31 「글이 바뀔 때 살짝 겹친다」). 거꾸로 굴릴 때도 같은 차례
  function toStage(s) {
    if (s === stage) return; stage = s;
    const T = { a: s < 0 ? 0 : s === 0 ? 1 : 2, c: s < 1 ? 0 : s === 1 ? 1 : 2, b: s === 3 ? 1 : 0 };
    const busy = Object.keys(T).some(q => T[q] !== 1 && tw[q] > .001 && tw[q] < 1.999);   // 빠지는 글이 아직 화면에 걸려 있음
    for (const q in T) gsap.to(tw, { [q]: T[q], duration: T[q] === 1 ? 1.3 : .7, delay: T[q] === 1 && busy ? .55 : 0, ease: 'none', overwrite: 'auto' });
  }

  // Space · Enter 멈춤 — ① 첫 문장(종이가 붙은 자리, 선은 아직) ② 선이 끝까지 이어진 둘째 문장(맺음말을 숨겼을 때) ③ 맺음말(선 길이에서 굴림 자리를 거꾸로 셈)
  const absTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  const sAt = f => (LA + (LB - LA) * Math.acos(1 - 2 * clamp(f)) / Math.PI) * 2.6 * innerHeight;   // 선 길이 비율 f 가 되는 굴림(px, 종이가 붙은 뒤)
  Web.stop(() => absTop(root));
  // 맺음말을 숨겼으면 둘째 멈춤은 선 끝(「그래프 완성되면 바로 다음 페이지로」 10/31) — 셋째 멈춤과 같은 자리라 겹쳐 사라짐
  Web.stop(() => absTop(root) + (noH2() ? .6 * 2.6 * innerHeight : sAt(.85)));
  Web.stop(() => absTop(root) + .6 * 2.6 * innerHeight);
}
