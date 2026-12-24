// 3D 레이서 온라인 대전 — 상대 찾기(Firestore REST) · 직접 연결(WebRTC) · 기록 대전
//   vs/{방}/o = 방을 만든 쪽의 연결 정보, vs/{방}/a = 들어온 쪽의 답, gh/{코스}/s = 다른 사람이 달린 주행
//   방 = "r" + 숫자 4자리 (친구) 또는 "q" + 모드 (빠른 대전 — 코스는 먼저 기다린 사람의 것)
(function () {
    const STUN = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }];
    const fresh = (room) => (room[0] === "r" ? 180000 : 40000);   // 이보다 오래된 방 정보는 버림 (ms) — 방 만든 쪽이 기다리는 시간에 맞춤
    window.R3D_VS = function (G) {   // G = { base, el, load, save, nick(v), meta(), course(), start(session) }
        let panel = null, job = 0, sess = null;
        const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
        async function call(url, body) {
            const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
            try { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ac.signal }); if (!r.ok) throw new Error(r.status === 403 ? "rules" : "net" + r.status); return await r.json(); }
            finally { clearTimeout(tm); }
        }
        const S = (v) => ({ stringValue: String(v) }), I = (v) => ({ integerValue: String(Math.round(v)) });
        const val = (f) => (f ? (f.stringValue != null ? f.stringValue : Number(f.integerValue)) : "");
        const add = (path, fields) => call(G.base + "/" + path, { fields });
        async function list(parent, col, limit) {   // 새 것부터. { id, age(ms), ...필드 }
            const j = await call(G.base + "/" + parent + ":runQuery", { structuredQuery: { from: [{ collectionId: col }], orderBy: [{ field: { fieldPath: "at" }, direction: "DESCENDING" }], limit } });
            return (Array.isArray(j) ? j : []).filter((x) => x.document).map((x) => { const d = x.document, o = { id: d.name.split("/").pop(), age: Date.parse(x.readTime) - Date.parse(d.createTime) }; for (const k in d.fields) o[k] = val(d.fields[k]); return o; });
        }
        const parse = (s) => { try { return JSON.parse(s) || {}; } catch { return {}; } };
        const cleanOpp = (m) => ({ nick: G.nick(m.nick) || "상대", car: String(m.car || "").slice(0, 16), paint: m.paint | 0 });

        // ---- 직접 연결
        function peer() { return new RTCPeerConnection({ iceServers: STUN }); }
        function gathered(pc) { return new Promise((ok) => { if (pc.iceGatheringState === "complete") return ok(); const t = setTimeout(ok, 3000); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); }); }
        function liveSession(pc, ch, host, meta, opp) {
            const s = { kind: "live", meta, opp, host, goAt: 0, rx: 0, meAgain: false, peerAgain: false, newGame: false, peerReady: false, meReady: false, state: null, fin: 0, lost: false, rtt: 100 };
            const tx = (o) => { if (ch.readyState === "open") try { ch.send(JSON.stringify(o)); } catch { /* 무시 */ } };
            const start = () => { if (!s.host || !s.meReady || !s.peerReady || s.goAt || s.pinged) return; s.pinged = true; tx({ k: "ping", a: performance.now() }); };
            // 한 판 더: 둘 다 원하면 처음 상태로 되돌리고 newGame 을 세움 (게임이 보고 새 판을 만듦)
            const rematch = () => { if (!s.meAgain || !s.peerAgain) return; Object.assign(s, { meAgain: false, peerAgain: false, goAt: 0, peerReady: false, meReady: false, pinged: false, state: null, fin: 0, rx: 0, newGame: true }); };
            ch.onmessage = (e) => {
                const m = parse(e.data); s.rx = performance.now();
                if (m.k === "r") { s.peerReady = true; s.state = null; s.fin = 0; start(); }
                else if (m.k === "again") { s.peerAgain = true; rematch(); }
                else if (m.k === "ping") tx({ k: "pong", a: m.a });
                else if (m.k === "pong") { s.rtt = Math.min(1500, Math.max(0, performance.now() - m.a)); tx({ k: "go", d: 900 - s.rtt / 2 }); s.goAt = performance.now() + 900; }
                else if (m.k === "go") s.goAt = performance.now() + Math.max(0, Math.min(2000, +m.d || 0));
                else if (m.k === "p") { if ([m.t, m.s, m.l, m.y, m.p, m.v].every(Number.isFinite)) s.state = m; }
                else if (m.k === "f") { if (m.t > 0 && m.t < 3600) s.fin = m.t; }
                else if (m.k === "bye") s.lost = s.left = true;
            };
            ch.onclose = () => { s.lost = true; };
            pc.addEventListener("connectionstatechange", () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") s.lost = true; });
            s.ready = () => { s.meReady = true; tx({ k: "r" }); start(); };
            s.started = () => s.goAt > 0 && performance.now() >= s.goAt;
            s.elapsed = () => (performance.now() - s.goAt) / 1000;   // 출발 신호 뒤 실제로 흐른 시간 (초)
            s.quiet = (ms = 4000) => !s.lost && s.goAt > 0 && s.rx > 0 && performance.now() - Math.max(s.rx, s.goAt) > ms;   // 상대 소식이 4초 넘게 없음 (창을 내렸거나 통신이 나쁨)
            s.again = () => { if (s.lost || s.meAgain) return; s.meAgain = true; tx({ k: "again" }); rematch(); };
            s.send = (o) => tx(o);
            const bye = () => tx({ k: "bye" }); addEventListener("pagehide", bye);   // 창을 닫거나 새로고침하면 상대에게 알림
            s.close = () => { removeEventListener("pagehide", bye); tx({ k: "bye" }); setTimeout(() => { try { pc.close(); } catch { /* 무시 */ } }, 200); };
            return s;
        }
        const opened = (ch, ms) => new Promise((ok, bad) => { if (ch.readyState === "open") return ok(); const t = setTimeout(() => bad(new Error("link")), ms); ch.addEventListener("open", () => { clearTimeout(t); ok(); }); });

        // 방 만들기: 연결 정보를 올리고 답을 기다림. better() 가 참이면 그만둠 (먼저 기다리던 방이 생김)
        async function host(room, my, wait, mine, better, posted) {
            const pc = peer(), ch = pc.createDataChannel("vs");
            try {
                await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
                const made = await add("vs/" + room + "/o", { s: S(pc.localDescription.sdp), m: S(JSON.stringify(my)), at: I(Date.now()) });
                const oid = made.name.split("/").pop(), until = Date.now() + wait; if (posted && mine === job) posted();
                while (Date.now() < until) {
                    await sleep(1800); if (mine !== job) break;
                    const a = (await list("vs/" + room, "a", 10)).find((x) => x.o === oid);
                    if (a) {
                        await pc.setRemoteDescription({ type: "answer", sdp: a.s }); await opened(ch, 15000);
                        return liveSession(pc, ch, true, my, cleanOpp(parse(a.m)));
                    }
                    if (better && (await better(oid))) break;
                }
            } catch (e) { pc.close(); throw e; }
            pc.close(); return null;
        }
        // 방 들어가기: 올라온 연결 정보에 답함. 연결이 안 되면 null
        async function join(room, offer, my, mine) {
            const pc = peer();
            try {
                const chP = new Promise((ok) => { pc.ondatachannel = (e) => ok(e.channel); });
                await pc.setRemoteDescription({ type: "offer", sdp: offer.s });
                await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
                if (mine !== job) { pc.close(); return null; }
                await add("vs/" + room + "/a", { s: S(pc.localDescription.sdp), m: S(JSON.stringify(my)), o: S(offer.id), at: I(Date.now()) });
                const ch = await Promise.race([chP, sleep(15000).then(() => null)]); if (!ch) throw new Error("link");
                await opened(ch, 8000);
                const hm = parse(offer.m); return liveSession(pc, ch, false, hm, cleanOpp(hm));
            } catch (e) { pc.close(); if (e.message === "link") return null; throw e; }
        }
        const waiting = async (room) => { const [o, a] = await Promise.all([list("vs/" + room, "o", 10), list("vs/" + room, "a", 20)]); const used = new Set(a.map((x) => x.o)); return o.filter((x) => x.age < fresh(room) && !used.has(x.id)); };

        // ---- 기록 대전
        async function recSession(my) {
            const l = (await list("gh/" + my.key, "s", 10)).map((x) => ({ n: x.n, t: x.t / 1000, c: x.c, d: parse(x.d) })).filter((x) => Array.isArray(x.d) && x.d.length >= 6 && x.d.length % 3 === 0 && x.d.every(Number.isFinite) && x.t > 0);
            const ot = l.filter((x) => x.n !== my.nick), P = ot.length ? ot : l, r = P.length ? P[Math.floor(Math.random() * P.length)] : null;   // 다른 사람 것부터, 없으면 내 것
            const s = { kind: "rec", meta: my, opp: r ? { nick: G.nick(r.n) || "상대", car: r.c, paint: 0 } : null, rec: r, ready() {}, started: () => true, quiet: () => false, send() {}, close() {}, lost: false };
            s.again = () => { if (s.meAgain) return; s.meAgain = true; recSession(my).then((n) => { s.rec = n.rec; s.opp = n.opp; }).catch(() => { /* 못 불러오면 같은 기록으로 */ }).then(() => { s.meAgain = false; s.newGame = true; }); };
            return s;
        }
        // 내 주행 올리기 (다른 사람이 겨룰 수 있게)
        async function upload(key, nick, t, car, d) {
            if (!(t >= 20 && t <= 900)) return false; const s = JSON.stringify(d); if (s.length > 100000) return false;
            try { await add("gh/" + key + "/s", { n: S(nick), t: I(t * 1000), c: S(String(car).slice(0, 16)), d: S(s), at: I(Date.now()) }); return true; } catch { return false; }
        }

        // ---- 화면
        function close() { job++; if (panel) { panel.remove(); panel = null; } }
        function open() {
            close(); const d = document.createElement("div"); panel = d;
            const cv = G.el.querySelector("canvas"), cr = cv.getBoundingClientRect(), er = G.el.getBoundingClientRect(), fz = Math.max(13, Math.round(cr.height / 34));
            d.style.cssText = `position:absolute;left:${Math.round(cr.left - er.left + cr.width * 0.2)}px;top:${Math.round(cr.top - er.top + cr.height * 0.08)}px;width:${Math.round(cr.width * 0.6)}px;max-height:${Math.round(cr.height * 0.84)}px;overflow:auto;box-sizing:border-box;z-index:41;background:rgba(10,12,24,.95);color:#fff;border-radius:12px;padding:12px 16px;font:${fz}px/1.45 system-ui,sans-serif`;
            const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css || ""; if (text != null) e.textContent = text; return e; };
            const BT = "padding:8px 10px;border-radius:8px;border:none;background:#ffd479;color:#1a1d2a;font:inherit;font-weight:700;cursor:pointer";
            const IN = "padding:7px 9px;border-radius:8px;border:none;font:inherit;min-width:0";
            d.appendChild(el("div", "font-weight:800;color:#ffd479;font-size:1.15em", "온라인 대전 · " + G.course()));
            const nick = el("input", IN + ";width:100%;box-sizing:border-box;margin-top:8px"); nick.maxLength = 12; nick.placeholder = "닉네임 (1~12자)"; nick.value = G.load("nick", "");
            const code = el("input", IN + ";width:6.5em"); code.maxLength = 4; code.inputMode = "numeric"; code.placeholder = "방 번호";
            const quick = el("button", BT + ";width:100%;margin-top:8px", "빠른 대전 (코스는 먼저 기다린 사람의 것)"), make = el("button", BT, "방 만들기"), enter = el("button", BT, "방 들어가기"), ghost = el("button", BT + ";width:100%;margin-top:8px", "다른 사람 기록과 겨루기"), shut = el("button", BT + ";background:#3a4060;color:#fff;margin-top:8px", "닫기");
            const row = el("div", "display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"); row.append(make, code, enter);
            const msg = el("div", "margin-top:8px;color:#9fd;min-height:2.9em");
            d.append(nick, quick, row, ghost, msg, shut, el("div", "margin-top:6px;opacity:.6;font-size:.8em", "대전에서 완주하면 닉네임 · 기록 · 주행 경로가 공개 저장됩니다 (다른 사람이 겨룰 수 있게). 연결할 때 상대에게 내 인터넷 주소(IP)가 전달될 수 있습니다."));
            for (const i of [nick, code]) for (const t of ["keydown", "keyup"]) i.addEventListener(t, (e) => e.stopPropagation());
            const btns = [quick, make, enter, ghost];
            const run = async (fn) => {
                const n = G.nick(nick.value); if (!n) { msg.textContent = "닉네임을 1~12자로 적어 주세요"; return; }
                if (!navigator.onLine) { msg.textContent = "인터넷 연결이 없습니다"; return; }
                G.save("nick", n); const mine = ++job; btns.forEach((b) => { b.disabled = true; b.style.opacity = 0.5; });
                const say = (t) => { if (mine === job) msg.textContent = t; };
                try {
                    const s = await fn(Object.assign(G.meta(), { nick: n }), mine, say);
                    if (mine !== job) { if (s) s.close(); return; }
                    if (s) { s.nick = n; close(); sess = s; G.start(s); return; }
                } catch (e) {
                    say(e.message === "rules" ? "서버에 대전 저장 위치가 아직 열려 있지 않습니다" : e.message === "link" ? "상대와 직접 연결하지 못했습니다 (통신망이 막았을 수 있음)" : "연결하지 못했습니다 · 잠시 뒤 다시 해 보세요");
                    if (e.message !== "rules" && e.message !== "link") console.warn("vs", e.message);
                }
                if (mine === job) btns.forEach((b) => { b.disabled = false; b.style.opacity = 1; });
            };
            quick.onclick = () => run(async (my, mine, say) => {
                const room = "q" + my.gm; say("기다리는 사람을 찾는 중…");
                for (const o of (await waiting(room)).slice(0, 3)) { say("상대를 찾았습니다 · 연결 중…"); const s = await join(room, o, my, mine); if (s || mine !== job) return s; }
                say("기다리는 중… (30초 동안 없으면 다른 사람 기록과 겨룹니다)");
                let older = null, myAge = 0;
                const s = await host(room, my, 30000, mine, async (oid) => { const w = await waiting(room), me = w.find((x) => x.id === oid); if (me) myAge = me.age; older = w.find((x) => x.id !== oid && x.age > myAge); return !!older; });   // 둘이 동시에 만들면 늦게 만든 쪽이 들어감
                if (s || mine !== job) return s;
                if (older) { say("상대를 찾았습니다 · 연결 중…"); const j = await join(room, older, my, mine); if (j || mine !== job) return j; }
                say("상대가 없어 기록을 불러오는 중…"); return recSession(my);
            });
            make.onclick = () => run(async (my, mine, say) => {
                const n = String(1000 + Math.floor(Math.random() * 9000)); say("방을 만드는 중…");
                const s = await host("r" + n, my, 180000, mine, null, () => say("방 번호 " + n + " · 친구에게 알려 주세요 (3분 동안 기다림, [닫기]로 취소)")); if (!s) say("들어온 사람이 없습니다"); return s;
            });
            enter.onclick = () => run(async (my, mine, say) => {
                const n = code.value.trim(); if (!/^\d{4}$/.test(n)) { say("방 번호 4자리를 적어 주세요"); return null; }
                say("방을 찾는 중…"); const w = await waiting("r" + n); if (!w.length) { say("그 번호의 방이 없습니다 (방을 만든 지 3분이 지났으면 새로 만들어 달라고 하세요)"); return null; }
                say("연결 중…"); const s = await join("r" + n, w[0], my, mine); if (!s) say("상대와 직접 연결하지 못했습니다"); return s;
            });
            ghost.onclick = () => run(async (my, mine, say) => { say("기록을 불러오는 중…"); return recSession(my); });
            shut.onclick = close;
            G.el.appendChild(d);
        }
        return { open, close, upload, isOpen: () => !!panel, end() { if (sess) { sess.close(); sess = null; } } };
    };
})();
