// 3D 레이서 화면 UI: 모드 고르기 · 코스/차 고르기 · 설정 · 일시정지 · 결과 (가로 화면과 세로 화면이 각각 다른 배치)
// 게임 본체(racer3d.js)가 G 로 상태와 동작을 넘겨주고, 여기서는 그리기와 누르기만 맡음
(function () {
    const CSS = `
.r3u{position:absolute;inset:0;z-index:40;pointer-events:none;color:#f3f4fa;font-family:"Pretendard","Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif;line-height:1.35;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;overflow:hidden;text-align:left}
.r3u *{box-sizing:border-box}.r3u [hidden]{display:none!important}
.r3u button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;pointer-events:auto}
.r3u button:active{filter:brightness(1.25)}
.r3u .b{min-height:max(2.7em,40px);padding:0 .95em;border-radius:.7em;background:#262c42;font-weight:700;white-space:nowrap}
.r3u .b.main{background:#ffd479;color:#1a1d2a}.r3u .b.warn{background:#5a2a36}
.r3u .ar{flex:none;width:max(2.7em,42px);height:max(2.7em,42px);border-radius:.7em;background:#262c42;font-size:1em}
.r3u kbd{font:600 .72em/1.5 ui-monospace,Consolas,monospace;margin-left:.45em;padding:0 .4em;border-radius:.3em;background:#0005;color:inherit;opacity:.75}
.r3u .dim{color:#aab0c8}.r3u .sm{font-size:.86em}.r3u .gold{color:#ffd479}.r3u .ok{color:#7ee0a0}
.r3u .scroll{overflow-y:auto;overscroll-behavior:contain;pointer-events:auto;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#475 #0000}
.r3u .page{position:absolute;inset:0;display:flex;flex-direction:column}
.r3u .head{display:flex;align-items:center;gap:.6em;padding:.55em .7em;flex:none}
.r3u .head h1{font-size:1.15em;margin:0;font-weight:800;line-height:1.2}.r3u .head .t{flex:1;min-width:0}.r3u .head .t div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.r3u .home{background:rgba(8,10,22,.9)}
.r3u .cards{flex:1;display:flex;gap:.8em;padding:.3em 1em 1em;min-height:0;align-items:stretch;justify-content:center;width:100%;max-width:64em;margin:0 auto}
.r3u .card{flex:1;display:flex;flex-direction:column;justify-content:flex-end;text-align:left;padding:1em;border-radius:1em;background:linear-gradient(160deg,var(--c1),var(--c2));min-width:0;max-height:19em;position:relative;overflow:hidden}
.r3u .card svg{position:absolute;right:0;top:0;width:100%;height:62%;opacity:.9}
.r3u .card b{font-size:1.35em;position:relative}.r3u .card span{font-size:.9em;color:#e4e8f6;position:relative}
.r3u .card.sel{outline:3px solid #ffd479;outline-offset:2px}
.r3u .cont{display:flex;align-items:center;gap:.8em;margin:0 1em .7em;padding:.6em 1em;border-radius:.9em;background:#ffd479;color:#1a1d2a;text-align:left;min-height:48px;width:auto}
.r3u .cont b{white-space:nowrap}.r3u .cont span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.r3u.land .cont{align-self:center;min-width:26em;max-width:62em}
.r3u .foot{flex:none;padding:0 1em .7em;text-align:center}
.r3u .panel{background:rgba(14,17,32,.9);border-radius:1em;padding:.75em .8em}
.r3u .step{display:flex;align-items:center;gap:.5em}.r3u .step .m{flex:1;min-width:0;text-align:center;border-radius:.6em;padding:.15em .2em}
.r3u .step .m b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:1.05em}.r3u .step .m span{display:block;font-size:.84em;color:#aab0c8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.r3u .step button.m{background:#1d2236}
.r3u .map{display:block;width:100%;height:auto;margin:.3em 0}
.r3u .facts{display:flex;justify-content:space-between;gap:.6em;font-size:.88em}.r3u .facts>*{white-space:nowrap}
.r3u .line{font-size:.86em;color:#aab0c8}
.r3u .opt{display:flex;align-items:center;gap:.6em;margin-top:.55em}.r3u .opt>label{flex:none;width:4.7em;font-size:.88em;color:#aab0c8}
.r3u .seg{flex:1;display:flex;background:#1d2236;border-radius:.7em;padding:3px;min-width:0}
.r3u .seg button{flex:1;min-width:0;min-height:max(2.2em,36px);border-radius:.55em;font-size:.9em;font-weight:700;color:#aab0c8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 .2em}
.r3u .seg button.on{background:#ffd479;color:#1a1d2a}
.r3u .opt .step{flex:1;min-width:0;gap:.3em}.r3u .opt .ar{height:max(2.2em,40px)}
.r3u .bars{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:.25em .5em;align-items:center;font-size:.82em;color:#aab0c8;margin-top:.45em}
.r3u .bars i{display:block;height:.5em;border-radius:.3em;background:#2a3048;overflow:hidden}.r3u .bars i u{display:block;height:100%;background:#ffd479}
.r3u .cols{display:grid;grid-template-columns:repeat(10,1fr);gap:.2em;margin-top:.45em}
.r3u .cols button{height:max(2em,34px);display:flex;align-items:center;justify-content:center}.r3u .cols i{display:block;width:1.35em;height:1.35em;border-radius:50%;border:2px solid #0006}
.r3u .cols .on i{outline:2px solid #ffd479;outline-offset:2px}
.r3u .two{display:flex;gap:.5em}.r3u .two>*{flex:1}
.r3u .start{background:#36c275;color:#06180e;font-weight:800;font-size:1.3em;border-radius:.7em;min-height:max(2.4em,50px);width:100%;flex:none}
.r3u.land .cards{align-items:center}.r3u.land .card{height:min(100%,19em)}.r3u.land .card svg{-webkit-mask-image:linear-gradient(#000 60%,#0000);mask-image:linear-gradient(#000 60%,#0000)}
.r3u.low .drv{display:none}.r3u.low .opt{margin-top:.4em}.r3u.low .side .seg button{min-height:32px}.r3u.low .side .opt .ar{height:36px}.r3u.low .side .panel{padding:.6em .8em}.r3u.low .head{padding:.4em .7em}
.r3u.land .course{display:flex;flex:1;min-height:0;justify-content:space-between;padding:0 .7em .7em}
.r3u.land .side{width:min(23em,37%);display:flex;flex-direction:column;gap:.5em;min-height:0}.r3u.land .side .scroll{flex:0 1 auto;min-height:0}
.r3u.land .side.r .scroll{flex:1}.r3u.land .side.r .panel{min-height:100%}.r3u.land .side.r .scroll{border-radius:1em}
.r3u.port .course{display:flex;flex-direction:column;flex:1;min-height:0}
.r3u.port .show{flex:1 1 24%;min-height:7em}
.r3u.port .side{display:contents}
.r3u.port .sheet0{flex:0 1 auto;min-height:0;background:rgba(14,17,32,.95);border-radius:1.1em 1.1em 0 0;padding:.2em 0 .4em}
.r3u.port .sheet0 .panel{background:none;border-radius:0;padding:.6em .9em;border-bottom:1px solid #262c42}.r3u.port .sheet0 .panel:last-child{border:0}
.r3u .more{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-.4em);background:#3a4468;border-radius:2em;padding:.35em 1em;font-size:.84em;font-weight:700;white-space:nowrap}
.r3u.port .bar{position:relative;flex:none;background:#0e1120;padding:.5em .9em max(.7em,env(safe-area-inset-bottom));display:flex;gap:.5em}
.r3u.port .bar .b{flex:none}.r3u.port .bar .start{flex:1;width:auto}
.r3u.port .map{max-height:7em;object-fit:contain}
.r3u.port .cards{flex-direction:column;justify-content:flex-start;padding-top:.2em}.r3u.port .card{flex:1 1 9.5em;min-height:6.4em;max-height:13em}.r3u.port .card svg{height:100%;width:62%}.r3u.port .card span{max-width:62%}
.r3u.port .cont{margin-top:.2em}
.r3u .ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(16em,1fr));gap:.45em}.r3u .ach div{position:relative;overflow:hidden;display:grid;grid-template-columns:1fr auto;gap:0 .6em;padding:.55em .8em .7em;border-radius:.7em;background:#1c2340}.r3u .ach span{grid-row:2;color:#aab0c8}.r3u .ach i{grid-row:1/3;grid-column:2;align-self:center;font-style:normal;font-weight:700;color:#aab0c8}.r3u .ach u{position:absolute;left:0;bottom:0;height:4px;background:#ffd479}.r3u .ach .ok{background:#1f4a36}.r3u .ach .ok i{color:#7ee0a0}.r3u .ach .ok u{background:#7ee0a0}
.r3u .week{display:grid;grid-template-columns:repeat(7,1fr);gap:.3em;margin:.5em 0}.r3u .week span{display:flex;flex-direction:column;align-items:center;padding:.35em 0;border-radius:.5em;background:#232a48;min-width:0}.r3u .week i{font-style:normal;font-size:.75em;opacity:.75}.r3u .week b{font-size:.74em;white-space:nowrap}.r3u .week .ok{background:#1f4a36}.r3u .week .now{outline:2px solid #ffd479}
.r3u .day{display:flex;gap:.5em;margin:0 1em .7em}.r3u .day button{display:flex;align-items:center;gap:.7em;min-height:46px;padding:.5em .9em;border-radius:.9em;background:#232a48;color:#fff;text-align:left}.r3u .day button:first-child{flex:1;min-width:0}.r3u .day b{white-space:nowrap;color:#ffd479}.r3u .day span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.9em}.r3u .day .hot{background:#7ee0a0}.r3u .day .hot b{color:#14251b}
.r3u.land .day{align-self:center;min-width:26em;max-width:62em}.r3u.land.low .day{margin-bottom:.4em}
.r3u .veil{position:absolute;inset:0;background:rgba(6,8,18,.62);pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:.7em}
.r3u .box{width:min(32em,100%);max-height:100%;background:#12162a;border-radius:1.1em;display:flex;flex-direction:column;min-height:0;pointer-events:auto}
.r3u .box .head{border-bottom:1px solid #262c42}.r3u .box .scroll{padding:.5em 1em 1em;min-height:0}
.r3u.port .veil{align-items:flex-end;padding:0}.r3u.port .box{width:100%;max-height:88%;border-radius:1.1em 1.1em 0 0}.r3u.port .box .scroll{padding-bottom:max(1.2em,env(safe-area-inset-bottom))}
.r3u.land .grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 1.1em}.r3u.land .box{width:min(46em,100%)}
.r3u .li{display:flex;align-items:center;gap:.6em;width:100%;text-align:left;min-height:max(2.7em,44px);padding:.2em .7em;border-radius:.6em}
.r3u .li.on{background:#2b3250}.r3u .li b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.r3u .li i{font-style:normal;color:#aab0c8;width:1.7em;text-align:right}
.r3u .acts{display:grid;grid-template-columns:1fr 1fr;gap:.5em;margin:.5em 0 .2em}.r3u .acts .b{min-height:46px}.r3u .acts .wide{grid-column:1/-1}
.r3u .help h3{margin:.9em 0 .3em;font-size:1em;color:#ffd479}.r3u .help p{margin:.25em 0}
.r3u .help dl{display:grid;grid-template-columns:auto 1fr;gap:.25em .9em;margin:0}.r3u .help dt{font-weight:700;white-space:nowrap}.r3u .help dd{margin:0;color:#ccd1e4}
.r3u .pause{position:absolute;width:44px;height:44px;border-radius:12px;background:rgba(14,17,32,.78);display:flex;align-items:center;justify-content:center;gap:5px}.r3u .pause i{width:5px;height:17px;background:#fff;border-radius:2px}
.r3u .res{position:absolute;display:flex;gap:.6em;right:max(.8em,env(safe-area-inset-right));bottom:max(.8em,env(safe-area-inset-bottom))}
.r3u.land .res{flex-direction:column;width:13.5em}.r3u.port .res{left:.9em;right:.9em}.r3u.port .res .b{flex:1}
.r3u .res .b{min-height:52px;font-size:1.08em}
.r3u .sum{position:absolute;background:rgba(14,17,32,.88);border-radius:1em;padding:.7em 1em;text-align:center}
.r3u .sum b{display:block;font-size:1.5em;color:#ffd479}.r3u .sum span{display:block}
.r3u.land .sum{right:.8em;top:.8em;max-width:52%;min-width:18em}.r3u.port .sum{left:.9em;right:.9em;top:4em}
.r3u .toast{position:absolute;left:50%;bottom:34%;transform:translateX(-50%);background:#12162af2;border-radius:.8em;padding:.6em 1em;text-align:center;max-width:90%}
.r3u .errb{position:absolute;left:50%;bottom:20%;transform:translateX(-50%)}
@media (prefers-reduced-motion:no-preference){.r3u .box{animation:r3up .16s ease-out}@keyframes r3up{from{transform:translateY(14px);opacity:0}}}
`;
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    // 카드 그림 (코드로 그린 길)
    const ART = {
        touge: `<svg viewBox="0 0 200 110" preserveAspectRatio="xMaxYMid slice"><path d="M0 110 60 30 95 70 140 12 200 80V110Z" fill="#0003"/><path d="M96 112C190 92 60 78 120 62S150 44 134 30" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/></svg>`,
        rally: `<svg viewBox="0 0 200 110" preserveAspectRatio="xMaxYMid slice"><path d="M0 110C50 60 90 90 200 40V110Z" fill="#0003"/><path d="M70 112C120 80 150 84 196 34" fill="none" stroke="#fff" stroke-width="12" opacity=".35"/><path d="M60 112C112 78 144 80 190 30M84 112C130 84 160 88 200 42" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" opacity=".85"/></svg>`,
        city: `<svg viewBox="0 0 200 110" preserveAspectRatio="xMaxYMid slice"><path d="M60 110V58H82V110M88 110V34H112V110M118 110V66H138V110M144 110V22H166V110M172 110V50H196V110" fill="#0004"/><g fill="#ffe7a8"><path d="M66 66h4v5h-4zM74 78h4v5h-4zM94 44h4v5h-4zM102 58h4v5h-4zM94 72h4v5h-4zM124 76h4v5h-4zM150 34h4v5h-4zM156 50h4v5h-4zM150 68h4v5h-4zM178 60h4v5h-4zM186 76h4v5h-4z"/></g></svg>`,
        duel: `<svg viewBox="0 0 200 110" preserveAspectRatio="xMaxYMid slice"><path d="M100 110 140 10H160L200 110Z" fill="#0003"/><path d="M150 14V30M150 44V62M150 78V104" stroke="#fff" stroke-width="4" opacity=".7"/><rect x="120" y="66" width="22" height="26" rx="6" fill="#fff" opacity=".9"/><rect x="160" y="50" width="17" height="20" rx="5" fill="#ffd479"/></svg>`,
        time: `<svg viewBox="0 0 200 110" preserveAspectRatio="xMaxYMid slice"><circle cx="152" cy="60" r="34" fill="#0003" stroke="#fff" stroke-width="6" opacity=".85"/><path d="M152 60V38M152 60 166 68M144 16H160" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/></svg>`,
    };
    const HUE = [["#2f7d5b", "#17443a"], ["#a5602c", "#5c2f1c"], ["#4a46a8", "#241f5c"]];

    window.R3D_UI = function (G) {
        const st = G.st, root = document.createElement("div"); root.className = "r3u";
        const css = document.createElement("style"); css.textContent = CSS; const main = document.createElement("div"), over = document.createElement("div"); root.append(css, main, over); G.wrap.appendChild(root);
        const touch = G.touch, kb = (k) => (touch ? "" : `<kbd>${k}</kbd>`);
        let sheet = "", sig = "", shSig = "", port = false, toastT = 0, wantTop = false;
        const seg = (n, items, cur) => `<div class="seg">${items.map(([v, t]) => `<button tabindex="-1" data-set="${n}" data-v="${v}" class="${v === cur ? "on" : ""}">${esc(t)}</button>`).join("")}</div>`;
        const opt = (label, body) => `<div class="opt"><label>${label}</label>${body}</div>`;
        const B = (act, t, cls, k) => `<button tabindex="-1" class="b ${cls || ""}" data-act="${act}">${t}${k ? kb(k) : ""}</button>`;
        const stepper = (n, v, a, b) => `<div class="step"><button tabindex="-1" class="ar" data-inc="${n}" data-v="-1" aria-label="${a}">◀</button><div class="m"><b>${esc(v)}</b></div><button tabindex="-1" class="ar" data-inc="${n}" data-v="1" aria-label="${b}">▶</button></div>`;

        // ---- 처음 화면: 카드를 누르면 바로 다음으로
        function home() {
            const P = G.pick(), lv = st.pk.lv, md = lv ? st.pk.md : -1, cont = !lv && G.last();
            const art = (i) => (lv === 0 ? ["touge", "rally", "city"][i] : lv === 1 ? "touge" : i ? "time" : md === 2 ? "city" : "duel");
            const hue = (i) => (lv === 0 ? HUE[i] : lv === 1 ? [["#2f7d5b", "#17443a"], ["#a83e4e", "#571f2c"]][i] : i ? ["#3d4a78", "#1f2744"] : HUE[md]);
            return `<div class="page home"><div class="head">${lv ? B("back", "‹ 뒤로", "", "Q") : ""}<div class="t"><h1>${lv ? esc(P.t) : "3D 레이서"}</h1>${lv ? "" : `<div class="dim sm">어디를 달릴까요?</div>`}</div>${lv ? "" : B("ach", "도전 과제")}${!lv && G.canVs ? B("rooms", "열린 방") : ""}${B("settings", "설정")}</div>
${cont ? `<button tabindex="-1" class="cont" data-act="resume"><b>이어서 달리기</b><span>${esc(cont)}</span><b>›</b></button>` : ""}${lv ? "" : ((D) => `<div class="day"><button tabindex="-1" data-act="day"><b>오늘의 코스</b><span>${esc(D.name)} · ${esc(D.env)} · ${esc(D.car)} · ${esc(D.best)}</span><b>›</b></button><button tabindex="-1" data-act="tut" class="${G.tutNew ? "hot" : ""}"><b>${G.tutNew ? "처음이면 연습" : "연습 주행"}</b></button></div>`)(G.day())}
<div class="cards">${P.o.map(([n, d], i) => `<button tabindex="-1" class="card ${!touch && i === st.pk.i ? "sel" : ""}" style="--c1:${hue(i)[0]};--c2:${hue(i)[1]}" data-pick="${i}">${ART[art(i)]}<b>${esc(n)}</b><span>${esc(d)}</span></button>`).join("")}</div>
${touch ? "" : `<div class="foot dim sm">마우스로 누르거나 <kbd>← →</kbd> <kbd>Enter</kbd></div>`}</div>`;
        }
        // ---- 코스 · 차 고르기
        function course() {
            const c = G.course(), k = G.car();
            const cp = `<div class="panel"><div class="step"><button tabindex="-1" class="ar" data-key="ArrowLeft" aria-label="앞 코스">◀</button><button tabindex="-1" class="m" data-act="list"><b>${esc(c.name)} ▾</b><span>${c.i}/${c.n} · 눌러서 전체 보기</span></button><button tabindex="-1" class="ar" data-key="ArrowRight" aria-label="다음 코스">▶</button></div>
<div data-map></div><div class="facts"><span class="gold">${c.stars ? "난도 " + c.stars : ""}</span><span>${esc(c.best)}</span></div>${c.lines.map(([t, cl]) => `<div class="line ${cl || ""}">${esc(t)}</div>`).join("")}</div>`;
            const kp = `<div class="step"><button tabindex="-1" class="ar" data-inc="car" data-v="-1" aria-label="앞 차">◀</button><div class="m"><b>${esc(k.name)}</b><span>${k.i}/${k.n} · ${esc(k.kind)}</span></div><button tabindex="-1" class="ar" data-inc="car" data-v="1" aria-label="다음 차">▶</button></div>
<div class="bars">${k.bars.map(([n, f]) => `<span>${n}</span><i><u style="width:${Math.round(f * 100)}%"></u></i>`).join("")}</div><div class="line drv">${esc(k.drive)}</div>
<div class="cols">${k.paints.map((p, i) => `<button tabindex="-1" data-set="paint" data-v="${i}" class="${i === st.paint ? "on" : ""}" aria-label="${p[1]}"><i style="background:${p[0] == null ? "linear-gradient(135deg,#ddd 50%,#667 50%)" : "#" + p[0].toString(16).padStart(6, "0")}"></i></button>`).join("")}</div>`;
            const op = G.opts().map((o) => opt(o.label, o.items.length > 4 ? stepper(o.k, o.items[o.cur][1], "앞 " + o.label, "다음 " + o.label) : seg(o.k, o.items, o.cur))).join("");
            const net = `${c.rank ? B("rank", "온라인 순위", "", "L") : ""}${c.vs ? B("vs", "온라인 대전", "", "O") : ""}`;
            const head = `<div class="head">${B("back", "‹ 뒤로", "", "Q")}<div class="t"><h1>${esc(c.mode[0])}</h1><div class="dim sm">${esc(c.mode[1])}</div></div>${B("settings", "설정")}</div>`, go = `<button tabindex="-1" class="start" data-act="go">출발${kb("Enter")}</button>`;
            return port ? `<div class="page">${head}<div class="course"><div class="show"></div><div class="sheet0 scroll" data-sc="c">${cp}<div class="panel">${kp}</div><div class="panel">${op}</div></div><div class="bar"><button tabindex="-1" class="more" data-act="more">▾ 아래에 더 있음</button>${c.rank ? B("rank", "순위") : ""}${c.vs ? B("vs", "대전") : ""}${go}</div></div></div>`
                : `<div class="page">${head}<div class="course"><div class="side l"><div class="scroll" data-sc="l">${cp}</div>${net ? `<div class="two">${net}</div>` : ""}</div><div class="side r"><div class="scroll" data-sc="r"><div class="panel">${kp}${op}</div></div>${go}</div></div></div>`;
        }
        // ---- 달리는 중 · 결과
        function racing() { return `<button tabindex="-1" class="pause" data-act="pause" aria-label="일시정지" style="${G.pausePos()}"><i></i><i></i></button>`; }
        function result() {
            const r = G.result();
            return `${r.sum ? `<div class="sum"><b>${esc(r.sum[0])}</b>${r.sum.slice(1).map((t) => `<span class="sm">${esc(t)}</span>`).join("")}</div>` : ""}<div class="res">${r.again ? B("again", "한 판 더", "main", "O") : ""}${r.retry ? B("retry", "다시 달리기", "main", "R") : ""}${B("menu", r.vs ? "대전 끝내기" : "코스 고르기", "", "Enter")}</div>`;
        }
        // ---- 겹쳐 뜨는 창
        const volRow = (n, k) => opt(n, `<div class="step"><button tabindex="-1" class="ar" data-inc="${k}" data-v="-1" aria-label="${n} 줄이기">－</button><div class="m"><b>${st[k] * 10}%</b></div><button tabindex="-1" class="ar" data-inc="${k}" data-v="1" aria-label="${n} 키우기">＋</button></div>`);
        const setBody = () => `<div class="grid2">${opt("시점", seg("view", [[0, "멀리"], [1, "가까이"], [2, "운전석"]], st.view))}${opt("화질", seg("q", [[0, "픽셀"], [1, "가볍게"], [2, "선명"], [3, "최고"]], st.q))}${opt("속도 번짐", seg("mb", [[1, "켜기"], [0, "끄기"]], st.mb ? 1 : 0))}${opt("화면 흔들림", seg("still", [[0, "보통"], [1, "줄이기"]], st.still))}${opt("배경 소리", seg("snd", G.snds(), st.snd))}${volRow("음악 크기", "vm")}${volRow("효과음", "vs")}${touch || G.pad() ? opt("진동", seg("buzz", [[1, "켜기"], [0, "끄기"]], st.buzz)) : ""}${touch ? opt("핸들", seg("tilt", [[0, "단추"], [1, "기울이기"]], st.tilt ? 1 : 0)) + opt("가속", seg("auto", [[0, "단추"], [1, "자동"]], st.auto ? 1 : 0)) : opt("키 설명", seg("keyHelp", [[1, "보이기"], [0, "숨기기"]], st.keyHelp ? 1 : 0))}${G.canFull ? opt("화면", seg("full", [[1, "전체화면"], [0, "보통"]], document.fullscreenElement ? 1 : 0)) : ""}</div>`;
        const box = (t, body, close) => `<div class="veil" data-act="${close || "close"}"><div class="box" data-stop><div class="head"><div class="t"><h1>${t}</h1></div>${B(close || "close", "닫기")}</div><div class="scroll" data-sc="s">${body}</div></div></div>`;
        const helpBody = () => `<div class="help">${touch ? `<h3>달리기</h3><dl><dt>◀ ▶</dt><dd>핸들 (설정에서 기울이기로 바꿀 수 있음)</dd><dt>가속</dt><dd>누르고 있는 동안 빨라짐</dd><dt>브레이크</dt><dd>굽이 앞에서 미리</dd><dt>드리프트</dt><dd>핸들을 꺾은 채 톡 누름</dd><dt>Ⅱ</dt><dd>일시정지 · 길 가운데로 · 나가기</dd></dl>`
            : `<h3>달리기</h3><dl><dt>↑ ↓ · W S</dt><dd>가속 · 브레이크</dd><dt>← → · A D</dt><dd>핸들</dd><dt>Space</dt><dd>드리프트 (핸들을 꺾은 채 톡)</dd><dt>R</dt><dd>길 가운데로</dd><dt>C</dt><dd>시점 바꾸기</dd><dt>Z X</dt><dd>밤 드라이브 갈림길 고르기</dd><dt>B · N</dt><dd>소리 켬/끔 · 다음 곡</dd><dt>- = · 9 0</dt><dd>음악 · 효과음 크기</dd><dt>H</dt><dd>키 설명 보이기/숨기기</dd><dt>Q</dt><dd>메뉴로</dd></dl>`}
<h3>게임패드</h3><dl><dt>왼쪽 스틱 · 십자</dt><dd>핸들</dd><dt>RT · A</dt><dd>가속</dd><dt>LT · X</dt><dd>브레이크</dd><dt>B</dt><dd>드리프트 (핸들을 꺾은 채 톡)</dd><dt>LB · RB</dt><dd>밤 드라이브 갈림길 고르기</dd><dt>Y · Start</dt><dd>시점 · 일시정지</dd></dl>
<h3>화면 읽기</h3><p>위쪽 가운데 숫자는 앞 굽이의 급한 정도입니다. 1은 헤어핀, 6은 완만한 굽이입니다.</p><h3>방식</h3><p>겨루기: 고갯길은 1:1, 랠리는 10대, 밤 드라이브는 시간 안에 배달하기.</p><p>고스트 타임어택: 혼자 달리며 내 최고 기록이나 메달 기록과 겨룹니다.</p><p>온라인 대전: 고갯길 1:1, 랠리 최대 6명. 처음 화면의 [열린 방]이나 코스 화면의 [대전]에서 다른 사람이 만든 방을 눌러 들어갑니다.</p>
<p>오늘의 코스: 하루 동안 모두 같은 코스 · 날씨 · 차로 겨루는 순위입니다.</p><h3>인터넷</h3><p>온라인 순위 · 온라인 1등 주행 · 온라인 대전 · 라디오를 고를 때, 그리고 자유 드라이브의 서울 지도를 처음 받을 때 인터넷을 씁니다.</p><h3>출처</h3><p class="dim sm">도로 · 건물 © OpenStreetMap contributors (ODbL) · 표고 Open-Meteo · three.js (MIT) · 라디오 목록 Radio Browser · 전체 목록: games/racer3d/CREDITS.md</p></div>`;
        function sheetHtml() {
            if (sheet === "settings") return box("설정", setBody() + `<div class="acts">${B("help", "게임 방법")}${B("tut", "연습 주행")}${B("bkout", "기록 내보내기")}${B("bkin", "기록 가져오기")}</div><p class="dim sm">최고 기록 · 메달 · 배달 기록은 이 브라우저에만 저장됩니다. 기기를 바꾸기 전에 내보내 두세요.</p>`);
            if (sheet === "day") { const D = G.day(); return box("오늘의 코스", `<div class="help"><p><b>${esc(D.name)}</b></p><p>${esc(D.env)} · ${esc(D.car)} · 혼자 달리기</p><p class="dim sm">하루 동안 모두 같은 코스 · 날씨 · 차로 겨룹니다. 밤 12시(한국 시각)에 바뀌고, 몇 번이든 다시 달릴 수 있습니다.</p><p>${esc(D.best)}${D.run ? ` · <b>${D.run}일 연속</b>` : ""}</p><div class="week">${D.week.map(([a, t], i) => `<span class="${t ? "ok" : ""}${i === 6 ? " now" : ""}"><i>${a}</i><b>${t || "-"}</b></span>`).join("")}</div></div><div class="acts">${B("daygo", "출발", "main wide")}${B("daytop", "온라인 1등과 달리기", "wide")}${B("dayrank", "오늘 순위")}${B("weekrank", "이번 주 순위")}${D.done ? B("dayshare", "기록 공유", "wide") : ""}</div>`); }
            if (sheet === "ach") { const A = G.ach(); return box(`도전 과제 ${A.filter((a) => a.ok).length}/${A.length}`, `<div class="ach">${A.map((a) => `<div class="${a.ok ? "ok" : ""}"><b>${esc(a.n)}</b><span class="sm">${esc(a.d)}</span><i>${a.ok ? "달성" : a.v + "/" + a.goal}</i><u style="width:${Math.round(a.v / a.goal * 100)}%"></u></div>`).join("")}</div>`); }
            if (sheet === "help") return box("게임 방법", helpBody());
            if (sheet === "list") return box("코스 고르기", `<div class="grid2">${G.list().map((m, i) => `<button tabindex="-1" class="li ${m.on ? "on" : ""}" data-map-i="${i}"><i>${i + 1}</i><b>${esc(m.name)}</b><span class="sm ${m.done ? "ok" : "dim"}">${esc(m.note)}</span></button>`).join("")}</div>`);
            if (sheet === "pause") { const p = G.pauseInfo(); return box(p.live ? "메뉴 · 대전은 멈추지 않습니다" : "일시정지", `<div class="acts">${B("close", "계속 달리기", "main wide")}${B("center", "길 가운데로", "", "R")}${p.retry ? B("retry", "처음부터 다시") : ""}${p.next ? B("next", "다음 곡", "", "N") : ""}${B("menu", p.live ? "대전 그만두기" : "나가기", "warn", "Q")}</div>` + setBody()); }
            return "";
        }
        const setSheet = (s) => { sheet = s; wantTop = true; G.paused(s === "pause" || (st.mode === "race" && !!s)); sync(true); };

        // ---- 그리기: 상태가 바뀐 때만
        const keep = (el, html, then) => { const pos = {}; el.querySelectorAll("[data-sc]").forEach((e) => { pos[e.dataset.sc] = e.scrollTop; }); el.innerHTML = html; if (then) then(); if (!wantTop || el === main) el.querySelectorAll("[data-sc]").forEach((e) => { e.scrollTop = pos[e.dataset.sc] || 0; }); };
        function sync(force) {
            const s = G.screen(), cw = root.clientWidth, ch = root.clientHeight; port = ch > cw;
            if (sheet && ((sheet === "pause") !== (s === "race") && !(sheet === "help" && s === "race")) || (sheet === "list" && s !== "course") || s === "gen") { if (sheet) { sheet = ""; G.paused(false); } }
            const n = [s, cw, ch, G.rev(), s === "race" ? G.pausePos() : ""].join("|"), n2 = sheet + "|" + n + "|" + !!document.fullscreenElement;
            if (n !== sig || force) {
                sig = n; root.className = "r3u " + (port ? "port" : "land") + (!port && ch < 480 ? " low" : ""); root.style.fontSize = (port ? Math.max(13, Math.min(21, cw / 26)) : Math.max(12.5, Math.min(23, Math.min(8 + ch / 75, cw / 62)))) + "px";
                keep(main, s === "home" ? home() : s === "course" ? course() : s === "race" ? racing() : s === "done" ? result() : s === "error" ? `<div class="errb">${B("recover", "메뉴로", "main", "Enter")}</div>` : "", () => { const m = main.querySelector("[data-map]"); if (m) m.replaceWith(G.mapCanvas()); });   // 그림을 넣은 뒤에 스크롤 자리를 되돌림
                more();
            }
            if (n2 !== shSig || force) { shSig = n2; const h = sheetHtml(); if (h || over.firstChild) keep(over, h); wantTop = false; if (sheet === "list") { const on = over.querySelector(".li.on"); if (on && force) on.scrollIntoView({ block: "center" }); } }
        }
        // 세로 화면: 아래에 고를 것이 더 있으면 알려 줌
        const more = () => { const m = main.querySelector(".more"), c = main.querySelector(".sheet0"); if (m && c) m.hidden = c.scrollHeight - c.scrollTop - c.clientHeight < 24; };
        main.addEventListener("scroll", more, true);
        // 차를 보여 줄 빈 자리 (화면에서의 비율)
        function hole() {
            const r = root.getBoundingClientRect(), a = main.querySelector(".side.l"), b = main.querySelector(".side.r"), c = main.querySelector(".show");
            if (!r.width) return null;
            if (c) { const q = c.getBoundingClientRect(); return [0, (q.top - r.top) / r.height, 1, (q.bottom - r.top) / r.height]; }
            if (a && b) return [(a.getBoundingClientRect().right - r.left) / r.width, 0.12, (b.getBoundingClientRect().left - r.left) / r.width, 1];
            return [0, 0, 1, 1];
        }
        function toast(t) { let e = root.querySelector(".toast"); if (!e) { e = document.createElement("div"); e.className = "toast"; e.setAttribute("role", "status"); root.appendChild(e); } e.textContent = t; clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 2600); }

        // 단추가 키보드 초점을 가져가면 Enter 가 두 번 먹으므로 초점을 주지 않음
        root.addEventListener("mousedown", (e) => { if (!e.target.closest("input")) e.preventDefault(); });
        root.addEventListener("click", (e) => {
            const b = e.target.closest("button,[data-act],[data-stop]"); if (!b || !root.contains(b)) return; e.stopPropagation(); const d = b.dataset;
            if ("stop" in d) return;
            if (d.pick != null) { G.closeNet(); st.pk.i = +d.pick; G.key("Enter"); }
            else if (d.key) G.key(d.key);
            else if (d.set) { G.set(d.set, d.set === "snd" ? d.v : +d.v); G.beep(); }
            else if (d.inc) { G.inc(d.inc, +d.v); G.beep(); }
            else if (d.mapI != null) { G.goMap(+d.mapI); G.beep(); sheet = ""; }
            else if (d.act) act(d.act); else return;
            sync(true);
        });
        function act(a) {
            if (a === "settings" || a === "list" || a === "pause") { G.closeNet(); G.beep(); return setSheet(a); }
            if (a === "more") { const c = main.querySelector(".sheet0"); c.scrollTop = c.scrollHeight; return more(); }
            if (a === "help") return setSheet("help");
            if (a === "close") return setSheet("");
            if (a === "back") return G.key("q");
            if (a === "resume" || a === "day" || a === "ach" || a === "help" || a === "back") G.closeNet();
            if (a === "resume") return G.resume();
            if (a === "day") return setSheet("day");
            if (a === "daygo") { setSheet(""); return G.dayGo(); }
            if (a === "daytop") { setSheet(""); return G.dayGo(true); }
            if (a === "ach") { G.achCheck(); return setSheet("ach"); }
            if (a === "weekrank") { setSheet(""); return G.weekShow(); }
            if (a === "dayshare") return G.dayShare();
            if (a === "dayrank") { setSheet(""); return G.dayRank(); }
            if (a === "tut") { setSheet(""); return G.tutGo(); }
            if (a === "bkout") return G.bkOut();
            if (a === "bkin") return G.bkIn();
            if (a === "go") return G.key("Enter");
            if (a === "rooms") return G.rooms();
            if (a === "rank") return G.key("l");
            if (a === "vs") return G.key("o");
            if (a === "again") return G.key("o");
            if (a === "recover") return G.key("Enter");
            if (a === "center" || a === "next") { setSheet(""); return G.key(a === "next" ? "n" : "r"); }
            if (a === "menu") { setSheet(""); return G.key("q"); }
            if (a === "retry") { setSheet(""); return G.retry(); }
        }
        return { sync, hole, toast, root, sheet: () => sheet, open: setSheet, off() { clearTimeout(toastT); root.remove(); } };
    };
})();
