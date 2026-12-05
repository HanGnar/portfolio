import{SPD_N,SPD_MAX,DEFAULT_V,flowSpeed,speedSpec,speedEdited,speedSet,speedClear,speedReplace,speedAll}from"./흐름.js?v=1102n";const css=`
#spd{position:fixed;top:10px;right:10px;z-index:2147483000;font:12px/1.45 -apple-system,"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#e9edf5;-webkit-user-select:none;user-select:none}
body.present #spd,html.web #spd,html:not(.spd-on) #spd{display:none}   
#spd .chip{display:block;margin-left:auto;padding:7px 12px;border:0;border-radius:999px;background:rgba(18,22,32,.88);color:#fff;font:inherit;font-weight:600;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.25);backdrop-filter:blur(8px)}
#spd .chip i{font-style:normal;color:#7fb0ff;margin-left:6px}
#spd .box{display:none;width:340px;margin-top:8px;padding:12px 12px 10px;border-radius:14px;background:rgba(18,22,32,.94);box-shadow:0 8px 30px rgba(0,0,0,.35);backdrop-filter:blur(10px)}
#spd.open .box{display:block}
#spd .hd{display:flex;align-items:baseline;gap:6px;margin-bottom:2px}
#spd .hd b{font-size:13px}
#spd .hd span{color:#8d97ab;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#spd .hd em{margin-left:auto;font-style:normal;color:#ffc46b;font-size:11px;white-space:nowrap}
#spd svg{display:block;width:100%;height:132px;margin:6px 0 2px;border-radius:8px;background:rgba(255,255,255,.05);touch-action:none}
#spd .ax{display:flex;justify-content:space-between;color:#7d879b;font-size:10.5px;margin-bottom:8px}
#spd .row{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}
#spd button{padding:5px 9px;border:0;border-radius:7px;background:rgba(255,255,255,.12);color:#fff;font:inherit;cursor:pointer}
#spd button:hover{background:rgba(255,255,255,.22)}
#spd button.pri{background:#3b7bff}
#spd button.pri:hover{background:#5a91ff}
#spd input[type=number]{width:62px;padding:4px 6px;border:1px solid rgba(255,255,255,.2);border-radius:7px;background:rgba(0,0,0,.3);color:#fff;font:inherit;-webkit-user-select:text;user-select:text}
#spd label{display:flex;align-items:center;gap:4px;color:#aab3c5}
#spd .hint{color:#8d97ab;font-size:11px}
#spd .ft{margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12)}
#spd textarea{display:block;width:100%;height:96px;margin-top:6px;padding:6px;border:1px solid rgba(255,255,255,.2);border-radius:7px;background:rgba(0,0,0,.35);color:#cfe0ff;font:10.5px/1.4 ui-monospace,Consolas,monospace;resize:vertical;-webkit-user-select:text;user-select:text;box-sizing:border-box}
#spd .toast{color:#8fe3a8;font-size:11px}
`;if(new URLSearchParams(location.search).get("spd")==="1")document.documentElement.classList.add("spd-on");const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);const root=document.createElement("div");root.id="spd";root.innerHTML=`
<button class="chip" tabindex="-1" type="button">속도<i></i></button>
<div class="box">
  <div class="hd"><b data-r="title">구간</b><span data-r="label"></span><em data-r="mark"></em></div>
  <svg viewBox="0 0 300 120" data-r="svg"></svg>
  <div class="ax"><span>0초</span><span data-r="axT"></span></div>
  <div class="row">
    <button type="button" tabindex="-1" data-a="prev">◀ 이전 구간</button>
    <button type="button" tabindex="-1" data-a="play" class="pri">▶ 이 구간 재생</button>
    <button type="button" tabindex="-1" data-a="next">다음 구간 ▶</button>
  </div>
  <div class="row">
    <span>걸리는 시간</span><input type="number" data-r="T" min="0.3" max="30" step="0.1"><span>초</span>
    <button type="button" tabindex="-1" data-a="faster">빠르게 −10%</button>
    <button type="button" tabindex="-1" data-a="slower">느리게 +10%</button>
  </div>
  <div class="row"><span class="hint" data-r="defT"></span></div>
  <div class="row">
    <button type="button" tabindex="-1" data-a="flat">일정한 속도</button>
    <button type="button" tabindex="-1" data-a="dflt">기본 곡선</button>
    <button type="button" tabindex="-1" data-a="reset">이 구간 초기화</button>
    <label><input type="checkbox" data-r="follow" checked>위치 따라가기</label>
  </div>
  <div class="ft">
    <div class="row" style="margin-top:0">
      <span data-r="count">편집한 구간 0개</span>
      <button type="button" tabindex="-1" data-a="copy" class="pri">전달용 복사</button>
      <button type="button" tabindex="-1" data-a="json">값 보기 · 붙여넣기</button>
      <button type="button" tabindex="-1" data-a="clear">모두 지우기</button>
    </div>
    <div class="row"><span class="toast" data-r="toast"></span></div>
    <div data-r="jbox" hidden><textarea data-r="ta" spellcheck="false"></textarea><div class="row"><button type="button" tabindex="-1" data-a="load">이 값으로 불러오기</button></div></div>
  </div>
</div>`;document.body.appendChild(root);const $r=n=>root.querySelector(`[data-r="${n}"]`);const R={title:$r("title"),label:$r("label"),mark:$r("mark"),svg:$r("svg"),axT:$r("axT"),T:$r("T"),defT:$r("defT"),follow:$r("follow"),count:$r("count"),toast:$r("toast"),jbox:$r("jbox"),ta:$r("ta")};const active=()=>{const p=window.__spdPlan;return p&&p.ok()?p:window.__spdShow};let sel=null,follow=true,quiet=0,toastT=0;const key=()=>sel&&sel.L.key(sel.i);const stopsOf=()=>sel.L.stops();const defTOf=()=>{const s=stopsOf();return sel.L.defT(s[sel.i-1],s[sel.i])};const curV=()=>{const sp=speedSpec(key());return sp&&sp.v?sp.v.slice():DEFAULT_V.slice()};const curT=()=>{const sp=speedSpec(key());return sp&&sp.T!=null?sp.T:defTOf()};const fmt=x=>(Math.round(x*100)/100).toString();function labelAt(L,y){try{const d=L.doc(),w=L.win(),H=L.H(),sy=w.scrollY||0;let best="",bd=1e9;for(const el of d.querySelectorAll(".kick,h1,h2,.h,.one")){const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;const t=(el.textContent||"").replace(/\s+/g," ").trim();if(t.length<2)continue;const a=r.top+sy,dist=Math.abs(a-(y+H*.3));if(a>y-H*.2&&a<y+H*.9&&dist<bd){bd=dist;best=t}}return best.slice(0,28)}catch(e){return""}}function toast(m){R.toast.textContent=m;clearTimeout(toastT);toastT=setTimeout(()=>{R.toast.textContent=""},2600)}function draw(){if(!sel)return;const s=stopsOf(),n=s.length-1,v=curV(),T=curT(),k=key(),edited=speedEdited(k);R.title.textContent=`${sel.L.name} 구간 ${sel.i}/${n}`;R.label.textContent=sel.label?`→ ${sel.label}`:"";R.mark.textContent=edited?"고침":"";R.axT.textContent=`${fmt(T)}초`;if(document.activeElement!==R.T)R.T.value=fmt(T);R.defT.textContent=`기본 ${fmt(defTOf())}초 · 점을 위아래로 끌어 속도를 바꿉니다(점선 = 평균, 회색 = 기본 곡선)`;R.count.textContent=`편집한 구간 ${Object.keys(speedAll()).length}개`;const X=i=>10+i*(280/(SPD_N-1)),Y=x=>112-Math.min(SPD_MAX,Math.max(0,x))/SPD_MAX*104;const gp=Array.from({length:49},(_,i)=>`${(10+i/48*280).toFixed(1)},${Y(flowSpeed(i/48)).toFixed(1)}`).join(" ");const pts=v.map((x,i)=>`${X(i).toFixed(1)},${Y(x).toFixed(1)}`);R.svg.innerHTML=`<line x1="10" x2="290" y1="${Y(1)}" y2="${Y(1)}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="3 4"/><line x1="10" x2="290" y1="112" y2="112" stroke="#fff" stroke-opacity=".25"/><polyline points="${gp}" fill="none" stroke="#8d97ab" stroke-opacity=".7" stroke-width="1.5"/><polygon points="10,112 ${pts.join(" ")} 290,112" fill="#3b7bff" fill-opacity=".22"/><polyline points="${pts.join(" ")}" fill="none" stroke="#6ea4ff" stroke-width="2.2" stroke-linejoin="round"/>`+v.map((x,i)=>`<circle data-p="${i}" cx="${X(i).toFixed(1)}" cy="${Y(x).toFixed(1)}" r="6.5" fill="#fff" stroke="#3b7bff" stroke-width="2.5" style="cursor:ns-resize"/>`).join("")+`<text x="22" y="13" fill="#7d879b" font-size="9">빠름</text><text x="22" y="108" fill="#7d879b" font-size="9">느림</text>`}function select(L,i){const s=L.stops();i=Math.max(1,Math.min(s.length-1,i));if(!(s.length>1))return;sel={L,i,label:labelAt(L,s[i])};draw()}function curIndex(L){const s=L.stops(),pos=L.pos();let j=-1;s.forEach((v,q)=>{if(v<=pos+6)j=q});return Math.max(1,Math.min(s.length-1,j+1))}function poll(){if(!root.classList.contains("open")||!follow||performance.now()<quiet)return;const L=active();if(!L)return;const i=curIndex(L);if(!sel||sel.L!==L||sel.i!==i)select(L,i)}setInterval(poll,300);function edit(patch){if(!sel)return;const k=key(),old=speedSpec(k)||{};speedSet(k,{...old,...patch,n:sel.label||old.n||""});pin();draw()}function pin(){follow=false;R.follow.checked=false}let drag=-1;R.svg.addEventListener("pointerdown",e=>{const p=e.target.getAttribute&&e.target.getAttribute("data-p");if(p==null)return;drag=+p;R.svg.setPointerCapture(e.pointerId);e.preventDefault()});R.svg.addEventListener("pointermove",e=>{if(drag<0||!sel)return;const r=R.svg.getBoundingClientRect(),y=(e.clientY-r.top)/r.height*120,v=curV();v[drag]=Math.round(Math.min(SPD_MAX,Math.max(0,(112-y)/104*SPD_MAX))*100)/100;edit({v})});const endDrag=()=>{drag=-1};R.svg.addEventListener("pointerup",endDrag);R.svg.addEventListener("pointercancel",endDrag);R.T.addEventListener("change",()=>{const t=parseFloat(R.T.value);if(t>0)edit({T:Math.round(t*100)/100})});R.T.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key==="Escape")R.T.blur()});R.follow.addEventListener("change",()=>{follow=R.follow.checked;if(follow)poll()});function go(d){if(!sel)return;const L=sel.L,s=L.stops(),ni=Math.max(1,Math.min(s.length-1,sel.i+d));L.jump(s[ni-1]);pin();select(L,ni)}function play(){if(!sel)return;const L=sel.L;quiet=performance.now()+(curT()+2)*1e3;pin();L.play(sel.i)}async function copy(){const all=speedAll(),txt=JSON.stringify(all,null,1);R.ta.value=txt;try{await navigator.clipboard.writeText(txt);toast(`복사됨 — ${Object.keys(all).length}개 구간. 그대로 붙여 넣어 전달하세요`)}catch(e){R.jbox.hidden=false;R.ta.select();toast("복사 막힘 — 아래 상자 값을 직접 복사하세요")}}root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.classList.contains("chip")){root.classList.toggle("open");if(root.classList.contains("open")){follow=true;R.follow.checked=true;sel=null;poll()}b.blur();return}const a=b.getAttribute("data-a");b.blur();if(!a)return;if(a==="prev")go(-1);else if(a==="next")go(1);else if(a==="play")play();else if(a==="faster"||a==="slower")edit({T:Math.round(curT()*(a==="slower"?1.1:.9)*100)/100});else if(a==="flat")edit({v:Array(SPD_N).fill(1)});else if(a==="dflt")edit({v:DEFAULT_V.slice()});else if(a==="reset"){if(sel){speedSet(key(),null);pin();draw();toast("이 구간을 기본으로 되돌렸습니다")}}else if(a==="copy")copy();else if(a==="json"){R.jbox.hidden=!R.jbox.hidden;if(!R.jbox.hidden)R.ta.value=JSON.stringify(speedAll(),null,1)}else if(a==="load"){try{const o=JSON.parse(R.ta.value||"{}");speedReplace(o);draw();toast("불러왔습니다")}catch(er){toast("값이 올바른 JSON 이 아닙니다")}}else if(a==="clear"){if(confirm("편집한 속도를 모두 지울까요?")){speedClear();draw();toast("모두 지웠습니다")}}});root.addEventListener("keydown",e=>e.stopPropagation());const chipMark=root.querySelector(".chip i");setInterval(()=>{const n=Object.keys(speedAll()).length;chipMark.textContent=n?`${n}`:""},800);
