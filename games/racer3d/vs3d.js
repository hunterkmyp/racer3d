// 3D 레이서 온라인 대전 — 상대 찾기(Firestore REST) · 직접 연결(WebRTC) · 기록 대전
//   vt/{10분 칸}/r/{방}/o = 방을 만든 쪽의 연결 정보, .../a = 들어온 쪽의 답 (v92: 칸이 지나면 서버가 아무에게도 안 보여 줌 — 연결 정보에 인터넷 주소가 들어 있어서), gh/{코스}/s = 다른 사람이 달린 주행
//   방 r0000 의 o = 열린 방 목록 게시판 (방장이 20초마다 "방 열림"을 올림, 닫으면 z:1). 게임 방 번호는 1000~9999 라 겹치지 않음
//   방 = "r" + 숫자 4자리 (친구) 또는 "q" + 모드 (빠른 대전 — 코스는 먼저 기다린 사람의 것)
(function () {
    const STUN = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }];
    const fresh = (room) => (room[0] === "r" ? 180000 : room === "qrally" ? 60000 : 40000);   // 이보다 오래된 방 정보는 버림 (ms) — 방 만든 쪽이 기다리는 시간에 맞춤
    window.R3D_VS = function (G) {   // G = { base, el, load, save, nick(v), meta(), course(), start(session) }
        let panel = null, job = 0, sess = null;
        const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
        async function call(url, body) {
            const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
            try { const r = await fetch(url, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, G.head ? await G.head() : null), body: JSON.stringify(body), signal: ac.signal }); if (!r.ok) throw new Error(r.status === 403 ? "rules" : "net" + r.status); return await r.json(); }
            finally { clearTimeout(tm); }
        }
        const S = (v) => ({ stringValue: String(v) }), I = (v) => ({ integerValue: String(Math.round(v)) });
        const val = (f) => (f ? (f.stringValue != null ? f.stringValue : Number(f.integerValue)) : "");
        let skew = 0;   // 서버 시계 - 이 기기 시계 (ms): 기기 시계가 틀려도 방 목록이 맞게 보이게
        const srv = () => Date.now() + skew, sync = (t) => { const v = Date.parse(t); if (v) skew = v - Date.now(); };
        // 연결 정보 자리: 서버 시각을 10분씩 자른 칸 안에만 씀. 규칙이 지금 칸과 바로 앞 칸만 읽게 하므로 늦어도 20분 뒤에는 아무도 못 읽음
        const SLOT = 600000, slot = () => Math.floor(srv() / SLOT), at0 = (room, k) => "vt/" + k + "/r/" + room;
        let old = null, chk = 0;   // old: 새 규칙이 아직 게시되지 않은 서버면 true → 예전 자리(vs)를 씀
        const here = (room) => (old ? "vs/" + room : at0(room, slot()));
        async function ready() {   // 서버 시계를 맞추고 새 자리가 열려 있는지 봄 (5분에 한 번)
            if (old !== null && Date.now() - chk < 300000) return; const one = { structuredQuery: { from: [{ collectionId: "s" }], orderBy: [{ field: { fieldPath: "t" }, direction: "ASCENDING" }], limit: 1 } };
            const j = await call(G.base + "/rk/kr0:runQuery", one), rt = (Array.isArray(j) ? j : []).find((x) => x.readTime); if (rt) sync(rt.readTime);
            try { await call(G.base + "/" + at0("r0000", slot()) + ":runQuery", { structuredQuery: { from: [{ collectionId: "o" }], orderBy: [{ field: { fieldPath: "at" }, direction: "DESCENDING" }], limit: 1 } }); old = false; } catch (e) { if (e.message !== "rules") throw e; old = true; }
            chk = Date.now();
        }
        const add = async (path, fields) => { const j = await call(G.base + "/" + path, { fields }); sync(j.createTime); return j; };
        // 더는 받지 않는 연결 정보를 닫음 (창을 닫는 중에도 전해지게 keepalive). 안 닫으면 들어오는 사람이 없는 방에 붙으려고 기다림
        function retire(room, id) { try { fetch(G.base + "/" + here(room) + "/a", { method: "POST", keepalive: true, headers: Object.assign({ "Content-Type": "application/json" }, G.headNow && G.headNow()), body: JSON.stringify({ fields: { s: S("x"), m: S("x"), o: S(id), at: I(srv()) } }) }).catch(() => {}); } catch { /* 무시 */ } }
        // ---- 열린 방 목록
        const LOBBY = "r0000", BEAT = 20000, ALIVE = 36000;
        async function rooms() {
            await ready(); const ask0 = (p) => call(G.base + "/" + p + ":runQuery", { structuredQuery: { from: [{ collectionId: "o" }], where: { compositeFilter: { op: "AND", filters: [["GREATER_THAN", srv() - ALIVE], ["LESS_THAN", srv() + 15000]].map(([op, v]) => ({ fieldFilter: { field: { fieldPath: "at" }, op, value: I(v) } })) } }, orderBy: [{ field: { fieldPath: "at" }, direction: "DESCENDING" }], limit: 20 } });
            const ask = async () => { const p = [here(LOBBY)]; if (!old && srv() % SLOT < ALIVE + 15000) p.push(at0(LOBBY, slot() - 1)); return [].concat(...(await Promise.all(p.map(ask0)))); };   // 칸이 막 바뀌었으면 앞 칸도 봄
            const k0 = skew; let j = await ask(); const rt = (Array.isArray(j) ? j : []).find((x) => x.readTime); if (rt) sync(rt.readTime); if (Math.abs(skew - k0) > 5000) j = await ask();
            const seen = new Set(), out = [];
            for (const x of Array.isArray(j) ? j : []) {
                if (!x.document) continue; const m = parse(val(x.document.fields.m)), r = String(m.r || ""); if (!/^[1-9]\d{3}$/.test(r) || seen.has(r)) continue; seen.add(r);   // 방마다 가장 새 소식만
                const name = G.courseOf(m), max = m.gm === "rally" ? 6 : 2, c = Math.max(1, m.c | 0); if (m.z || !name || c >= max) continue;
                out.push({ r, gm: m.gm, nick: G.nick(m.nick) || "방장", name, c, max });
            }
            return out;
        }
        // 내 방을 목록에 올려 둠. set(인원) · close()
        function announce(r, my, mine) {
            let c = 0, sent = 0, at = 0, tm = 0, done = false;
            const doc = (z) => { at = Math.max(at + 1, Math.round(srv())); return { s: S("L"), m: S(JSON.stringify({ r, nick: my.nick, gm: my.gm, i: my.i, up: my.up, wx: my.wx, rn: my.rn, c, z: z ? 1 : 0 })), at: I(at) }; };
            const post = () => { sent = Date.now(); add(here(LOBBY) + "/o", doc(false)).catch(() => {}); };
            const bye = () => { if (c) try { fetch(G.base + "/" + here(LOBBY) + "/o", { method: "POST", keepalive: true, headers: Object.assign({ "Content-Type": "application/json" }, G.headNow && G.headNow()), body: JSON.stringify({ fields: doc(true) }) }).catch(() => {}); } catch { /* 무시 */ } };
            const close = () => { if (done) return; done = true; clearInterval(tm); removeEventListener("pagehide", bye); bye(); };
            tm = setInterval(() => { if (mine !== job) return close(); if (c && Date.now() - sent > BEAT) post(); }, 500); addEventListener("pagehide", bye);
            return { set(n) { if (!done && n !== c) { c = n; post(); } }, close };
        }
        async function list(parent, col, limit) {   // 새 것부터. { id, age(ms), ...필드 }
            const j = await call(G.base + "/" + parent + ":runQuery", { structuredQuery: { from: [{ collectionId: col }], orderBy: [{ field: { fieldPath: "at" }, direction: "DESCENDING" }], limit } });
            return (Array.isArray(j) ? j : []).filter((x) => x.document).map((x) => { const d = x.document, o = { id: d.name.split("/").pop(), ct: Date.parse(d.createTime), age: Date.parse(x.readTime) - Date.parse(d.createTime) }; for (const k in d.fields) o[k] = val(d.fields[k]); return o; });
        }
        // 방의 연결 정보 읽기: 지금 칸 + (칸이 바뀐 지 200초 안이면) 앞 칸. 연결 정보는 180초까지만 쓰므로 이것으로 충분함
        async function look(room, col, limit) {
            if (old || srv() % SLOT >= 200000) return list(here(room), col, limit); const k = slot(), [a, b] = await Promise.all([list(at0(room, k), col, limit), list(at0(room, k - 1), col, limit)]);
            return a.concat(b).sort((x, y) => y.at - x.at).slice(0, limit);
        }
        const parse = (s) => { try { return JSON.parse(s) || {}; } catch { return {}; } };
        // 상대가 보내는 글: 너무 크거나(4천 자) 쉬지 않고 쏟아지면(초당 400개를 넘는 상태가 이어짐) 연결을 끊음. 창을 내렸다 돌아와 밀린 것은 받아 줌
        const gate = (kill) => { let n = 8000, t = performance.now(), dead = false; return (d) => { if (dead) return {}; const k = performance.now(); n = Math.min(8000, n + (k - t) * 0.4); t = k; if (typeof d !== "string" || d.length > 4000 || --n < 0) { dead = true; kill(); return {}; } return parse(d); }; };
        // 상대가 실제로 달렸는지: 시각과 거리가 맞는지 위치를 받을 때마다 봄 (가장 빠른 차 + 부스터가 초속 약 50m → 70m 를 넘게 건너뛴 거리만 더함)
        const track0 = () => ({ tt: null, ts: 0, jump: 0, gap: 0, tx: 0, fe: 0 });
        const track = (q, m) => { const k = performance.now(); if (q.tt == null) q.jump += Math.max(0, m.s - 70 * Math.max(0, m.t) - 120); else { q.jump += Math.max(0, m.s - q.ts - 70 * Math.max(0, m.t - q.tt) - 1); q.gap = Math.max(q.gap, k - q.tx); } q.tt = q.tt == null ? m.t : Math.max(q.tt, m.t); q.ts = m.s; q.tx = k; };
        // 재대결 때 지난 판의 위치 · 도착이 늦게 오면 버림: 지금 판에서 아직 오지 않은 시각
        const late = (s, m) => !s.goAt || !(m.t <= s.elapsed() - 3.5 + 3);
        const ran = (q, L) => q.jump <= 40 && q.ts >= L - 60 && q.fin >= (L - 100) / 52 && q.fin <= q.fe + 2 && (q.gap > 2000 || q.fin >= q.fe - 8);
        const real = (x) => { for (let i = 3; i < x.d.length; i += 3) if (x.d[i] - x.d[i - 3] > 15) return false; return Math.abs(x.d.length / 15 - x.t) < 3; };   // 저장된 주행: 0.2초마다 한 점 · 낼 수 없는 속도로 건너뛴 곳이 없어야 함
        const cleanOpp = (m) => ({ nick: G.nick(m.nick) || "상대", car: String(m.car || "").slice(0, 16), paint: m.paint | 0 });

        // ---- 직접 연결
        let ice = STUN;
        const peer = () => new RTCPeerConnection({ iceServers: ice });
        async function relay() {   // 중계 서버(TURN): online.js 에 주소가 있을 때만. 직접 연결이 막힌 통신망에서 대신 이어 줌
            const u = (window.R3D_ONLINE || {}).ice; if (!u || (ice !== STUN && Date.now() - ice.at < 3600000)) return;
            const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 5000);
            try { const r = await fetch(u, { method: "POST", signal: ac.signal }), j = r.ok && (await r.json()), L = j && [].concat(j.iceServers || []).filter((x) => x && x.urls); if (L && L.length) { ice = STUN.slice(0, 1).concat(L); ice.at = Date.now(); } } catch { /* 못 받으면 직접 연결만 */ } finally { clearTimeout(tm); }
        }
        function gathered(pc) { return new Promise((ok) => { if (pc.iceGatheringState === "complete") return ok(); const t = setTimeout(ok, 3000); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); }); }
        function liveSession(pc, ch, host, meta, opp) {
            const s = { kind: "live", meta, opp, host, goAt: 0, rx: 0, meAgain: false, peerAgain: false, newGame: false, peerReady: false, meReady: false, state: null, fin: 0, lost: false, rtt: 100, ...track0() };
            const tx = (o) => { if (ch.readyState === "open") try { ch.send(JSON.stringify(o)); } catch { /* 무시 */ } };
            const start = () => { if (!s.host || !s.meReady || !s.peerReady || s.goAt || s.pinged) return; s.pinged = true; tx({ k: "ping", a: performance.now() }); };
            // 한 판 더: 둘 다 원하면 처음 상태로 되돌리고 newGame 을 세움 (게임이 보고 새 판을 만듦)
            const rematch = () => { if (!s.meAgain || !s.peerAgain) return; Object.assign(s, { meAgain: false, peerAgain: false, goAt: 0, peerReady: false, meReady: false, pinged: false, state: null, fin: 0, rx: 0, newGame: true, ...track0() }); };
            const read = gate(() => { s.lost = true; try { pc.close(); } catch { /* 무시 */ } }); s.check = ran;
            ch.onmessage = (e) => {
                const m = read(e.data); s.rx = performance.now();
                if (m.k === "r") { s.peerReady = true; s.state = null; s.fin = 0; start(); }
                else if (m.k === "again") { s.peerAgain = true; rematch(); }
                else if (m.k === "ping") tx({ k: "pong", a: m.a });
                else if (m.k === "pong") { s.rtt = Math.min(1500, Math.max(0, performance.now() - m.a)); tx({ k: "go", d: 900 - s.rtt / 2 }); s.goAt = performance.now() + 900; }
                else if (m.k === "go") s.goAt = performance.now() + Math.max(0, Math.min(2000, +m.d || 0));
                else if (m.k === "p") { if ([m.t, m.s, m.l, m.y, m.p, m.v].every(Number.isFinite) && !late(s, m)) { s.state = m; track(s, m); } }
                else if (m.k === "f") { if (m.t > 0 && m.t < 3600 && !s.fin && !late(s, m)) { s.fin = m.t; s.fe = s.elapsed() - 3.5; } }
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

        // 자리 맡기: 두 사람이 같은 연결 정보에 동시에 붙으면 양쪽 다 깨지므로, 먼저 "c" 를 올리고 서버 시각으로 가장 앞선 사람만 연결함. 옛 방(cl 없음)은 그냥 붙음
        async function claim(room, offer, my) {
            if (!parse(offer.m).cl) return true;
            const id = (await add(here(room) + "/a", { s: S("c"), m: S(JSON.stringify({ nick: my.nick })), o: S(offer.id), at: I(srv()) })).name.split("/").pop();
            const c = (await look(room, "a", 20)).filter((x) => x.o === offer.id).sort((a, b) => a.ct - b.ct || (a.id < b.id ? -1 : 1))[0]; return !c || c.id === id;
        }
        const CLAIM = 15000;   // 자리만 맡고 이 시간 안에 연결 정보를 안 보내면 그 자리는 버림
        // 방 만들기: 연결 정보를 올리고 답을 기다림. better() 가 참이면 그만둠 (먼저 기다리던 방이 생김)
        async function host(room, my, wait, mine, better, posted) {
            const pc = peer(), ch = pc.createDataChannel("vs");
            let open_ = "";   // 아직 아무도 답하지 않은 내 연결 정보
            const gone = () => { if (open_) retire(room, open_); open_ = ""; };
            addEventListener("pagehide", gone);
            try {
                await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
                const made = await add(here(room) + "/o", { s: S(pc.localDescription.sdp), m: S(JSON.stringify(Object.assign({ cl: 1 }, my))), at: I(srv()) });
                const oid = open_ = made.name.split("/").pop(), until = Date.now() + wait; if (posted && mine === job) posted();
                while (Date.now() < until) {
                    await sleep(1800); if (mine !== job) break;
                    const as = (await look(room, "a", 20)).filter((x) => x.o === oid), a = as.find((x) => x.s.length > 9); if (!a && as.some((x) => x.age > CLAIM)) throw new Error("link");
                    if (a) {
                        open_ = "";
                        await pc.setRemoteDescription({ type: "answer", sdp: a.s }); await opened(ch, 15000);
                        return liveSession(pc, ch, true, my, cleanOpp(parse(a.m)));
                    }
                    if (better && (await better(oid))) break;
                }
            } catch (e) { pc.close(); throw e; }
            finally { removeEventListener("pagehide", gone); }
            gone(); pc.close(); return null;
        }
        // 방 들어가기: 올라온 연결 정보에 답함. 연결이 안 되면 null
        async function join(room, offer, my, mine) {
            if (!(await claim(room, offer, my))) return null; if (mine !== job) return null;
            const pc = peer();
            try {
                const chP = new Promise((ok) => { pc.ondatachannel = (e) => ok(e.channel); });
                await pc.setRemoteDescription({ type: "offer", sdp: offer.s });
                await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
                if (mine !== job) { pc.close(); return null; }
                await add(here(room) + "/a", { s: S(pc.localDescription.sdp), m: S(JSON.stringify(my)), o: S(offer.id), at: I(srv()) });
                const ch = await Promise.race([chP, sleep(15000).then(() => null)]); if (!ch) throw new Error("link");
                await opened(ch, 8000);
                const hm = parse(offer.m); return liveSession(pc, ch, false, hm, cleanOpp(hm));
            } catch (e) { pc.close(); if (e.message === "link") return null; throw e; }
        }
        const waiting = async (room) => { const [o, a] = await Promise.all([look(room, "o", 20), look(room, "a", 20)]); const used = new Set(a.map((x) => x.o)); return o.filter((x) => x.age < fresh(room) && !used.has(x.id)); };

        // ---- 기록 대전
        async function recSession(my) {
            const l = (await list("gh/" + my.key, "s", 10)).map((x) => ({ n: x.n, t: x.t / 1000, c: x.c, d: parse(x.d) })).filter((x) => Array.isArray(x.d) && x.d.length >= 6 && x.d.length % 3 === 0 && x.d.every(Number.isFinite) && x.t > 0 && real(x));
            const ot = l.filter((x) => x.n !== my.nick), P = ot.length ? ot : l, r = P.length ? P[Math.floor(Math.random() * P.length)] : null;   // 다른 사람 것부터, 없으면 내 것
            const s = { kind: "rec", meta: my, opp: r ? { nick: G.nick(r.n) || "상대", car: r.c, paint: 0 } : null, rec: r, ready() {}, started: () => true, quiet: () => false, send() {}, close() {}, lost: false };
            s.again = () => { if (s.meAgain) return; s.meAgain = true; recSession(my).then((n) => { s.rec = n.rec; s.opp = n.opp; }).catch(() => { /* 못 불러오면 같은 기록으로 */ }).then(() => { s.meAgain = false; s.newGame = true; }); };
            return s;
        }
        // 내 주행 올리기 (다른 사람이 겨룰 수 있게)
        async function upload(key, nick, t, car, d) {
            if (!(t >= 20 && t <= 900)) return false; const s = JSON.stringify(d); if (s.length > 100000) return false;
            try { await add("gh/" + key + "/s", { n: S(nick), t: I(t * 1000), c: S(String(car).slice(0, 16)), d: S(s), at: I(srv()) }); return true; } catch { return false; }
        }

        // ---- 랠리 단체전 (2~6명): 모두 방장에게만 연결하고, 방장이 위치를 나눠 줌. 자리(slot) 0 = 방장
        const MAX = 6;
        function groupSession(host, meta, my) {
            const s = { kind: "live", group: true, host, meta, opp: null, peers: [], slot: host ? 0 : -1, goAt: 0, meReady: false, meAgain: false, peerAgain: false, agN: 0, agM: 0, newGame: false, lost: false };
            const now = () => performance.now(), num = (v) => Number.isFinite(v), good = (m) => [m.t, m.s, m.l, m.y, m.p, m.v].every(num);
            const mkPeer = (slot, info) => { const q = { slot, opp: cleanOpp(info), state: null, fin: 0, lost: false, left: false, rx: 0, ...track0(), quiet: (ms = 4000) => !q.lost && s.goAt > 0 && q.rx > 0 && now() - Math.max(q.rx, s.goAt) > ms }; return q; };
            const tx = (ch, o) => { if (ch.readyState === "open") try { ch.send(JSON.stringify(o)); } catch { /* 무시 */ } };
            const fresh0 = () => Object.assign(s, { goAt: 0, meReady: false, meAgain: false, peerAgain: false, agN: 0, agM: 0 });
            s.started = () => s.goAt > 0 && now() >= s.goAt;
            s.elapsed = () => (now() - s.goAt) / 1000; s.check = ran;
            s.quiet = (ms = 4000) => !s.lost && s.peers.some((q) => !q.fin && q.quiet(ms));
            if (host) {
                const links = [], alive = () => links.filter((l) => !l.dead), all = (o, but) => { for (const l of alive()) if (l !== but) tx(l.ch, o); };
                const roster = () => [{ slot: 0, nick: my.nick, car: my.car, paint: my.paint }, ...alive().map((l) => ({ slot: l.slot, ...l.info }))];
                const maybeGo = () => {
                    if (s.goAt || !s.meReady) return; const a = alive(); if (!a.every((l) => l.ponged)) return;
                    if (!a.length) { s.lost = true; return; }
                    for (const l of a) tx(l.ch, { k: "go", d: 900 - l.rtt / 2 }); s.goAt = now() + 900;
                };
                // 한 판 더: 남은 사람이 모두 누르면 처음 상태로 되돌림
                const tally = () => {
                    const a = alive(); if (!a.length || !s.goAt) return;
                    s.agM = a.length + 1; s.agN = a.filter((l) => l.again).length + (s.meAgain ? 1 : 0); s.peerAgain = a.some((l) => l.again);
                    all({ k: "ag", n: s.agN, m: s.agM });
                    if (s.agN === s.agM) { fresh0(); a.forEach((l, i) => { l.slot = i + 1; l.again = l.ponged = false; l.peer = mkPeer(l.slot, l.info); }); s.peers = a.map((l) => l.peer); const list = roster(); for (const l of a) tx(l.ch, { k: "new", you: l.slot, list }); s.newGame = true; }
                };
                const drop = (l, left) => {
                    if (l.dead) return; l.dead = true; if (l.peer) { l.peer.lost = true; l.peer.left = left; all({ k: "x", i: l.slot, left }); }
                    if (s.peers.length && !alive().length) s.lost = true;
                    maybeGo(); tally(); if (s.lobby) s.lobby();
                };
                s.add = (pc, ch, info) => {
                    if (s.peers.length || alive().length >= MAX - 1) { pc.close(); return; }
                    const l = { pc, ch, info: cleanOpp(info), dead: false, rtt: 100, ponged: false, again: false, slot: 0, peer: null }; links.push(l);
                    const read = gate(() => { drop(l, false); try { pc.close(); } catch { /* 무시 */ } });
                    ch.onmessage = (e) => {
                        if (l.dead) return; const m = read(e.data), q = l.peer; if (q) q.rx = now();
                        if (m.k === "r") tx(ch, { k: "ping", a: now() });
                        else if (m.k === "pong") { l.rtt = Math.min(1500, Math.max(0, now() - m.a)) || 0; l.ponged = true; maybeGo(); }
                        else if (m.k === "p") { if (q && s.goAt && good(m) && !late(s, m)) { q.state = m; track(q, m); all({ k: "p", i: l.slot, t: m.t, s: m.s, l: m.l, y: m.y, p: m.p, v: m.v, b: m.b }, l); } }
                        else if (m.k === "f") { if (q && s.goAt && !q.fin && m.t > 0 && m.t < 3600 && !late(s, m)) { q.fin = m.t; q.fe = s.elapsed() - 3.5; all({ k: "f", i: l.slot, t: m.t }, l); } }
                        else if (m.k === "again") { l.again = true; tally(); }
                        else if (m.k === "bye") drop(l, true);
                    };
                    ch.onclose = () => drop(l, false);
                    pc.addEventListener("connectionstatechange", () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") drop(l, false); });
                    if (s.lobby) s.lobby();
                };
                s.count = () => alive().length + 1;
                s.names = () => roster().map((x) => x.nick);
                s.tell = (o) => all(o);
                s.begin = () => {   // 출발: 자리를 정하고 모두에게 코스와 참가자를 알림
                    const a = alive(); a.forEach((l, i) => { l.slot = i + 1; l.peer = mkPeer(l.slot, l.info); }); s.peers = a.map((l) => l.peer);
                    const list = roster(); for (const l of a) tx(l.ch, { k: "start", you: l.slot, list, meta });
                };
                s.ready = () => { s.meReady = true; maybeGo(); const g = s.peers; setTimeout(() => { if (s.peers !== g || s.goAt) return; for (const l of alive()) if (!l.ponged) { tx(l.ch, { k: "bye" }); drop(l, false); setTimeout(() => { try { l.pc.close(); } catch { /* 무시 */ } }, 200); } }, 25000); };   // 25초 안에 준비 못 한 사람은 빼고 출발
                s.send = (o) => all({ ...o, i: 0 });
                s.again = () => { if (s.lost || s.meAgain) return; s.meAgain = true; tally(); };
                const bye = () => all({ k: "bye" }); addEventListener("pagehide", bye);
                s.close = () => { removeEventListener("pagehide", bye); bye(); setTimeout(() => { for (const l of links) try { l.pc.close(); } catch { /* 무시 */ } }, 200); };
            } else {
                let pc = null, ch = null;
                const by = (i) => s.peers.find((q) => q.slot === i), allLost = (left) => { if (s.lost) return; s.lost = true; for (const q of s.peers) if (!q.lost) { q.lost = true; q.left = left && q.slot === 0; } };
                const seat = (m) => { s.slot = m.you; s.peers = (Array.isArray(m.list) ? m.list : []).filter((x) => x.slot !== m.you).slice(0, MAX - 1).map((x) => mkPeer(x.slot | 0, x)); };
                s.bind = (p, c) => {
                    pc = p; ch = c;
                    const read = gate(() => { allLost(false); try { pc.close(); } catch { /* 무시 */ } });
                    ch.onmessage = (e) => {
                        const m = read(e.data), q = m.i != null ? by(m.i) : null; if (q) q.rx = now();
                        if (m.k === "ping") tx(ch, { k: "pong", a: m.a });
                        else if (m.k === "lobby") { if (s.lobby) s.lobby(m.n, m.names); }
                        else if (m.k === "start") { seat(m); s.meta = m.meta || meta; if (s.go) s.go(); }
                        else if (m.k === "go") { s.goAt = now() + Math.max(0, Math.min(2000, +m.d || 0)); for (const x of s.peers) x.rx = s.goAt; }
                        else if (m.k === "p") { if (q && s.goAt && good(m) && !late(s, m)) { q.state = m; track(q, m); } }
                        else if (m.k === "f") { if (q && s.goAt && !q.fin && m.t > 0 && m.t < 3600 && !late(s, m)) { q.fin = m.t; q.fe = s.elapsed() - 3.5; } }
                        else if (m.k === "x") { if (q) { q.lost = true; q.left = !!m.left; if (s.peers.every((x) => x.lost)) s.lost = true; } }
                        else if (m.k === "ag") { s.agN = m.n | 0; s.agM = m.m | 0; s.peerAgain = s.agN - (s.meAgain ? 1 : 0) > 0; }
                        else if (m.k === "new") { fresh0(); seat(m); s.newGame = true; }
                        else if (m.k === "bye") allLost(true);
                    };
                    ch.onclose = () => allLost(false);
                    pc.addEventListener("connectionstatechange", () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") allLost(false); });
                };
                s.ready = () => { s.meReady = true; tx(ch, { k: "r" }); };
                s.send = (o) => tx(ch, o);
                s.again = () => { if (s.lost || s.meAgain) return; s.meAgain = true; tx(ch, { k: "again" }); };
                const bye = () => { if (ch) tx(ch, { k: "bye" }); }; addEventListener("pagehide", bye);
                s.close = () => { removeEventListener("pagehide", bye); bye(); setTimeout(() => { try { pc.close(); } catch { /* 무시 */ } }, 200); };
            }
            return s;
        }
        // 방장: 빈자리 5개의 연결 정보를 올리고, 들어오는 사람을 받다가 출발. o = { wait, auto, better, lobby(n, names), go() 눌렀는지 }
        async function hostGroup(room, my, mine, o) {
            const meta = Object.assign({ g: 1, cl: 1 }, my), s = groupSession(true, meta, my), seats = [];
            const unused = () => { for (const x of seats) if (!x.used && x.id) { x.used = true; retire(room, x.id); } };   // 남은 빈자리는 닫음
            addEventListener("pagehide", unused);
            const quit = () => { removeEventListener("pagehide", unused); unused(); for (const x of seats) if (!x.taken) x.pc.close(); };
            // 자리 하나를 만들어 올림. 겹쳐 들어오거나 대기실에서 나가 자리가 줄면 다시 만듦
            const newSeats = async (k) => {
                const made0 = await Promise.all(Array.from({ length: k }, async () => {
                    const x = { pc: peer(), ch: null, id: "", used: false, taken: false, failed: false }; seats.push(x);
                    x.ch = x.pc.createDataChannel("vs"); await x.pc.setLocalDescription(await x.pc.createOffer()); await gathered(x.pc); return x;
                }));
                for (const x of made0) { if (mine !== job) break; const made = await add(here(room) + "/o", { s: S(x.pc.localDescription.sdp), m: S(JSON.stringify(meta)), at: I(srv()) }); x.id = made.name.split("/").pop(); }
            };
            try {
                await newSeats(MAX - 1);
                const t0 = Date.now(); let first = 0, told = "";
                const show = () => { const n = s.count(), names = s.names(); if (n > 1 && !first) first = Date.now(); if (mine === job) { o.lobby(n, names); s.tell({ k: "lobby", n, names }); told = names.join(); } };
                s.lobby = show; if (mine === job) show();
                while (mine === job) {
                    await sleep(1200); if (mine !== job) break;
                    const n = s.count(); if (n >= MAX || (n > 1 && o.go())) break;
                    const lack = MAX - n - seats.filter((x) => !x.used || (!x.taken && !x.failed)).length;   // 남은 자리보다 열린 자리가 적으면 채움
                    if (lack > 0 && seats.length < 30) { try { await newSeats(lack); } catch { /* 다음 차례에 다시 */ } }
                    if (o.auto) { if (n > 1 && Date.now() - first > o.auto) break; if (n === 1 && Date.now() - t0 > o.wait) { quit(); s.close(); return null; } }
                    else if (Date.now() - t0 > o.wait) { if (n > 1) break; quit(); s.close(); return null; }
                    let as; try { as = await look(room, "a", 20); } catch { continue; }
                    for (const a of as) {
                        const x = seats.find((y) => y.id === a.o); if (!x || x.used || a.s === "x") continue; if (a.s === "c") { if (a.age > CLAIM && !as.some((y) => y.o === a.o && y.s.length > 9)) { x.used = x.failed = true; x.pc.close(); } continue; } x.used = true;
                        (async () => { try { await x.pc.setRemoteDescription({ type: "answer", sdp: a.s }); await opened(x.ch, 12000); x.taken = true; if (mine === job && s.lobby) s.add(x.pc, x.ch, parse(a.m)); else x.pc.close(); } catch { x.failed = true; x.pc.close(); } })();
                    }
                    if (s.count() === 1 && o.better && (await o.better(seats.map((x) => x.id)))) { quit(); s.close(); return null; }
                    if (s.names().join() !== told) show();
                }
                s.lobby = null;
                if (mine !== job) { quit(); s.close(); return null; }
                if (s.count() < 2) { quit(); s.close(); return null; }
                s.begin(); quit(); return s;
            } catch (e) { s.lobby = null; quit(); s.close(); throw e; }
        }
        // 들어가기: 빈자리에 답하고, 방장이 출발할 때까지 기다림. 빈자리가 없으면 null
        async function joinGroup(room, my, mine, lobby, quick) {
            const tried = new Set(); let none = 0;
            for (let k = 0; k < (quick ? 2 : 5) && mine === job; k++) {
                const free = (await waiting(room)).filter((x) => parse(x.m).g && !tried.has(x.id)); if (!free.length) { if (quick || ++none > 4) return null; await sleep(1500); k--; continue; }   // 방장이 자리를 다시 만드는 중일 수 있음
                const offer = free[Math.floor(Math.random() * Math.min(5, free.length))]; tried.add(offer.id);
                if (!(await claim(room, offer, my))) { k--; continue; }   // 다른 사람이 먼저 맡음 → 다른 자리로
                const hm = parse(offer.m), s = groupSession(false, hm, my), pc = peer();
                try {
                    const chP = new Promise((ok) => { pc.ondatachannel = (e) => ok(e.channel); });
                    await pc.setRemoteDescription({ type: "offer", sdp: offer.s });
                    await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
                    if (mine !== job) { pc.close(); return null; }
                    await add(here(room) + "/a", { s: S(pc.localDescription.sdp), m: S(JSON.stringify(my)), o: S(offer.id), at: I(srv()) });
                    const ch = await Promise.race([chP, sleep(10000).then(() => null)]); if (!ch) throw new Error("link");
                    let started = false; s.go = () => { started = true; }; s.lobby = lobby; s.bind(pc, ch);
                    await opened(ch, 6000); lobby(0, []);
                    while (!started && !s.lost && mine === job) await sleep(200);
                    s.lobby = null; if (mine !== job) { s.close(); return null; }
                    if (!started) throw new Error("gone");
                    return s;
                } catch (e) { pc.close(); if (quick && (e.message === "gone" || e.message === "link")) continue; if (e.message !== "link") throw e; }
            }
            if (mine !== job || quick) return null;
            throw new Error("link");
        }
        // 기록 대전 (랠리): 다른 사람 주행 최대 5개와 함께 달림
        async function recGroup(my) {
            const l = (await list("gh/" + my.key, "s", 15)).map((x) => ({ n: x.n, t: x.t / 1000, c: x.c, d: parse(x.d) })).filter((x) => Array.isArray(x.d) && x.d.length >= 6 && x.d.length % 3 === 0 && x.d.every(Number.isFinite) && x.t > 0 && real(x));
            const ot = l.filter((x) => x.n !== my.nick), P = (ot.length ? ot : l).map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
            const seen = new Set(), pick = []; for (const x of P) if (pick.length < MAX - 1 && !seen.has(x.n)) { seen.add(x.n); pick.push(x); }
            const s = { kind: "rec", group: true, meta: my, opp: null, slot: 0, peers: pick.map((r, i) => ({ slot: i + 1, opp: { nick: G.nick(r.n) || "상대", car: r.c, paint: 0 }, rec: r, fin: 0, lost: false, left: false, quiet: () => false })), ready() {}, started: () => true, quiet: () => false, send() {}, close() {}, lost: false };
            s.again = () => { if (s.meAgain) return; s.meAgain = true; recGroup(my).then((n) => { s.peers = n.peers; }).catch(() => { /* 못 불러오면 같은 기록으로 */ }).then(() => { s.meAgain = false; s.newGame = true; }); };
            return s;
        }

        // ---- 화면
        let place = () => {};
        function close() { job++; if (panel) { panel.remove(); panel = null; } }
        function open(browse) {   // browse = 처음 화면에서 방 목록만 봄
            close(); const d = document.createElement("div"); panel = d;
            place = () => {   // 창 크기나 방향이 바뀌어도 다시 맞춤
            const cv = G.el.querySelector("canvas"), cr = cv.getBoundingClientRect(), er = G.el.getBoundingClientRect(), pt = cr.height > cr.width, fz = Math.max(13, Math.round(Math.min(cr.height / 34, cr.width / 26)));
            d.style.cssText = `position:absolute;left:${Math.round(cr.left - er.left + cr.width * (pt ? 0.03 : 0.2))}px;top:${Math.round(cr.top - er.top + cr.height * (cr.height < 420 ? 0.01 : 0.08))}px;width:${Math.round(cr.width * (pt ? 0.94 : 0.6))}px;max-height:${Math.round(cr.height * (cr.height < 420 ? 0.97 : 0.84))}px;overflow:auto;box-sizing:border-box;z-index:41;background:rgba(10,12,24,.95);color:#fff;border-radius:12px;padding:12px 16px;font:${fz}px/1.45 system-ui,sans-serif`;
            }; place();
            const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css || ""; if (text != null) e.textContent = text; return e; };
            const BT = "padding:8px 10px;border-radius:8px;border:none;background:#ffd479;color:#1a1d2a;font:inherit;font-weight:700;cursor:pointer";
            const IN = "padding:7px 9px;border-radius:8px;border:none;font:inherit;min-width:0";
            const top = el("div", "display:flex;align-items:center;gap:8px;position:sticky;top:0"); top.appendChild(el("div", "flex:1;min-width:0;font-weight:800;color:#ffd479;font-size:1.15em", browse ? "온라인 대전 · 열린 방" : "온라인 대전 · " + G.course())); d.appendChild(top);
            const nick = el("input", IN + ";width:100%;box-sizing:border-box;margin-top:8px"); nick.maxLength = 12; nick.placeholder = "닉네임 (1~12자)"; nick.value = G.load("nick", "");
            const code = el("input", IN + ";width:6.5em"); code.maxLength = 4; code.inputMode = "numeric"; code.placeholder = "방 번호";
            const quick = el("button", BT + ";width:100%;margin-top:8px", "빠른 대전 (코스는 먼저 기다린 사람의 것)"), make = el("button", BT + ";width:100%;margin-top:8px;background:#7ee0a0", "방 만들기"), enter = el("button", BT, "방 들어가기"), ghost = el("button", BT + ";width:100%;margin-top:8px", "다른 사람 기록과 겨루기"), shut = el("button", BT + ";background:#3a4060;color:#fff;min-height:40px;white-space:nowrap", "닫기");
            const row = el("div", "display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"); row.append(code, enter);
            const msg = el("div", "margin-top:8px;color:#9fd");
            const box = el("div", "margin-top:8px;background:#1a1f34;border-radius:10px;padding:8px 10px"), head = el("div", "display:flex;justify-content:space-between;font-weight:700", "열린 방"), rl = el("div", "margin-top:4px"), pick = el("div"); box.append(head, rl);
            const pub = el("label", "display:flex;align-items:center;gap:8px;min-height:36px;cursor:pointer"), pubC = el("input", "width:20px;height:20px"); pubC.type = "checkbox"; pubC.checked = G.load("vsPub", 1) !== 0; pubC.onchange = () => G.save("vsPub", pubC.checked ? 1 : 0); pub.append(pubC, el("span", "", "내 방을 목록에 보이기 (끄면 방 번호로만 들어옴)"));
            if (browse) pick.append(box, row, el("div", "margin-top:8px;opacity:.75;font-size:.9em", "방을 만들려면 고갯길이나 랠리 코스를 고른 뒤 [대전]을 누르세요")); else pick.append(box, make, pub, quick, row, ghost);
            top.appendChild(shut); d.append(nick, msg, pick, el("div", "margin-top:8px;padding:8px 10px;border-radius:8px;background:#2b2a1c;color:#ffe2a0;font-size:.9em", "대전은 상대 기기와 바로 연결합니다. 그래서 내 인터넷 주소(IP)가 상대에게 전달될 수 있습니다."), el("div", "margin-top:6px;opacity:.75;font-size:.85em", "방을 목록에 보이면 닉네임 · 코스가 공개됩니다. 대전에서 완주하면 닉네임 · 기록 · 주행 경로가 공개 저장됩니다 (다른 사람이 겨룰 수 있게)."));
            // 방 목록: 창이 열려 있고 고르는 중일 때만 4초마다 새로 읽음
            let busy = false, sig = null;
            const draw = (L, t) => {
                const k = L ? JSON.stringify(L) : t; if (k === sig) return; sig = k; rl.textContent = ""; head.textContent = "열린 방" + (L && L.length ? " " + L.length + "개" : "");
                if (!L || !L.length) { rl.appendChild(el("div", "opacity:.75", L ? "지금 열린 방이 없습니다 · 방이 생기면 여기에 바로 나타납니다" : t)); return; }
                for (const r of L) { const b = el("button", "display:flex;align-items:center;gap:8px;width:100%;min-height:48px;margin-top:6px;padding:6px 10px;border:none;border-radius:8px;background:#2b3250;color:#fff;font:inherit;text-align:left;cursor:pointer"), t1 = el("span", "flex:1;min-width:0"); b.dataset.room = r.r; t1.append(el("b", "display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", r.nick + "님의 방"), el("span", "display:block;font-size:.86em;color:#aab0c8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", r.name)); b.append(t1, el("span", "white-space:nowrap", r.c + "/" + r.max + "명"), el("span", "white-space:nowrap;color:#ffd479;font-weight:700", "들어가기")); b.onclick = () => enterRoom(r.r, r.gm); rl.appendChild(b); }
            };
            (async () => {
                draw(null, "방을 찾는 중…");
                while (panel === d) {
                    if (!busy && !document.hidden) {
                        if (!navigator.onLine) draw(null, "인터넷 연결이 없습니다");
                        else try { const L = await rooms(); if (panel === d && !busy) draw(L); } catch (e) { draw(null, e.message === "rules" ? "서버가 방 목록 읽기를 막았습니다" : "방 목록을 불러오지 못했습니다 · 다시 시도하는 중"); }
                    }
                    for (let k = 0; k < 8 && panel === d; k++) await sleep(500);
                }
            })();
            for (const i of [nick, code]) for (const t of ["keydown", "keyup"]) i.addEventListener(t, (e) => e.stopPropagation());
            const startB = el("button", BT + ";width:100%;margin-top:8px;display:none;background:#7ee0a0", "출발"); let pressed = false; startB.onclick = () => { pressed = true; startB.style.display = "none"; }; msg.after(startB);
            const rec = (my) => (my.gm === "rally" ? recGroup(my) : recSession(my));
            const hostLobby = (head, say) => (n, names) => { if (n < 2) pressed = false; say(head + " · " + n + "/6명" + (names.length ? " (" + names.join(", ") + ")" : "")); if (mine0 === job) startB.style.display = n > 1 && !pressed ? "" : "none"; };
            const guestLobby = (say) => (n, names) => say(n ? "방장이 출발하기를 기다리는 중 · " + n + "/6명 (" + (names || []).join(", ") + ")" : "들어갔습니다 · 방장이 출발하기를 기다리는 중…");
            let mine0 = 0;
            const run = async (fn, gm) => {
                const n = G.nick(nick.value); if (!n) { msg.textContent = "닉네임을 1~12자로 적어 주세요"; return; }
                if (!navigator.onLine) { msg.textContent = "인터넷 연결이 없습니다"; return; }
                G.save("nick", n); const mine = ++job; mine0 = mine; pressed = false; busy = true; pick.style.display = "none"; nick.style.display = "none"; shut.textContent = "그만두기"; d.scrollTop = 0;
                const say = (t) => { if (mine === job) msg.textContent = t; };
                try {
                    await Promise.all([ready(), relay()]); if (mine !== job) return;
                    const s = await fn(Object.assign(G.meta(gm), { nick: n }), mine, say);
                    if (mine !== job) { if (s) s.close(); return; }
                    if (s) { s.nick = n; close(); sess = s; G.start(s); return; }
                } catch (e) {
                    say(e.message === "rules" ? "서버에 대전 저장 위치가 아직 열려 있지 않습니다" : e.message === "gone" ? "방장이 방을 닫았습니다" : e.message === "link" ? "상대와 직접 연결하지 못했습니다 (통신망이 막았을 수 있음)" : "연결하지 못했습니다 · 잠시 뒤 다시 해 보세요");
                    if (e.message !== "rules" && e.message !== "link" && e.message !== "gone") console.warn("vs", e.message);
                }
                if (mine === job) { startB.style.display = "none"; busy = false; pick.style.display = ""; nick.style.display = ""; shut.textContent = "닫기"; }
            };
            quick.onclick = () => run(async (my, mine, say) => {
                const room = "q" + my.gm; say("기다리는 사람을 찾는 중…");
                if (my.gm === "rally") {   // 랠리: 여럿이 모임. 첫 사람이 온 뒤 12초 더 기다렸다가 출발
                    let j = await joinGroup(room, my, mine, guestLobby(say), true); if (j || mine !== job) return j;
                    let older = false;
                    const h = await hostGroup(room, my, mine, { wait: 30000, auto: 12000, go: () => pressed, lobby: hostLobby("기다리는 중 (30초 동안 없으면 다른 사람 기록과)", say),
                        // 둘이 동시에 방장이 되면: 올린 시각(같으면 이름)이 뒤인 쪽이 물러나 상대에게 들어감 — 양쪽이 같은 순서를 보므로 한쪽만 물러남
                        better: async (ids) => { const key = (x) => String(x.at).padStart(16, "0") + x.id, w = (await waiting(room)).filter((x) => parse(x.m).g); const own = w.filter((x) => ids.includes(x.id)).map(key).sort()[0]; older = !!own && w.some((x) => !ids.includes(x.id) && key(x) < own); return older; } });
                    if (h || mine !== job) return h;
                    if (older) { j = await joinGroup(room, my, mine, guestLobby(say), true); if (j || mine !== job) return j; }
                    say("상대가 없어 기록을 불러오는 중…"); return recGroup(my);
                }
                for (const o of (await waiting(room)).slice(0, 3)) { say("상대를 찾았습니다 · 연결 중…"); const s = await join(room, o, my, mine); if (s || mine !== job) return s; }
                say("기다리는 중… (30초 동안 없으면 다른 사람 기록과 겨룹니다)");
                let older = null, myAge = 0;
                const s = await host(room, my, 30000, mine, async (oid) => { const w = await waiting(room), me = w.find((x) => x.id === oid); if (me) myAge = me.age; older = w.find((x) => x.id !== oid && x.age > myAge); return !!older; });   // 둘이 동시에 만들면 늦게 만든 쪽이 들어감
                if (s || mine !== job) return s;
                if (older) { say("상대를 찾았습니다 · 연결 중…"); const j = await join(room, older, my, mine); if (j || mine !== job) return j; }
                say("상대가 없어 기록을 불러오는 중…"); return recSession(my);
            });
            make.onclick = () => run(async (my, mine, say) => {
                const n = String(1000 + Math.floor(Math.random() * 9000)), show = pubC.checked, ad = show ? announce(n, my, mine) : { set() {}, close() {} }; say("방을 만드는 중…");
                try {
                    for (let k = 0; k < 5 && mine === job; k++) {   // 연결 정보는 3분이 지나면 낡으므로 같은 번호로 새로 올림 (최대 15분)
                        let h;
                        if (my.gm === "rally") { const lb = hostLobby("방 번호 " + n + " · 다 모이면 [출발]", say); h = await hostGroup("r" + n, my, mine, { wait: 175000, auto: 0, go: () => pressed, lobby: (c, names) => { lb(c, names); ad.set(c); } }); }
                        else h = await host("r" + n, my, 175000, mine, null, () => { ad.set(1); say("방 번호 " + n + (show ? " · 방 목록에 올라갔습니다" : " · 친구에게 번호를 알려 주세요") + " · 들어올 사람을 기다리는 중…"); }).catch((e) => { if (e.message !== "link") throw e; say("들어오던 사람과 연결되지 않아 다시 기다립니다…"); return null; });   // 한 사람과 연결이 안 돼도 방은 닫지 않음
                        if (h || mine !== job) return h;
                    }
                    say("15분 동안 들어온 사람이 없어 방을 닫았습니다"); return null;
                } finally { ad.close(); }
            });
            const enterRoom = (n, gm) => run(async (my, mine, say) => {
                if (!/^[1-9]\d{3}$/.test(n)) { say("방 번호 4자리를 적어 주세요"); return null; }
                say("방을 찾는 중…"); let w = await waiting("r" + n); for (let k = 0; k < 2 && !w.length && mine === job; k++) { await sleep(1500); w = await waiting("r" + n); } if (!w.length) { say("들어갈 방이 없습니다 (이미 출발했거나 닫힌 방)"); return null; }
                const hm = parse(w[0].m); if (hm.gm && hm.gm !== my.gm) my = Object.assign(G.meta(hm.gm), { nick: my.nick });   // 내 차는 그 방의 모드에서 고른 차로
                say("연결 중…"); if (hm.g) { const g = await joinGroup("r" + n, my, mine, guestLobby(say)); if (!g) say("방에 빈자리가 없습니다"); return g; }
                const s = await join("r" + n, w[0], my, mine); if (!s && mine === job) { let two = false; try { two = new Set((await look("r" + n, "a", 20)).filter((x) => x.o === w[0].id).map((x) => parse(x.m).nick)).size > 1; } catch { /* 무시 */ } say(two ? "다른 사람이 먼저 들어갔습니다" : "상대와 직접 연결하지 못했습니다 (통신망이 막았을 수 있음)"); } return s;
            }, gm);
            enter.onclick = () => enterRoom(code.value.trim());
            ghost.onclick = () => run(async (my, mine, say) => { say("기록을 불러오는 중…"); return rec(my); });
            shut.onclick = () => { if (busy) open(browse); else close(); };   // 기다리는 중이면 대기만 그만두고 방 목록으로
            G.el.appendChild(d);
        }
        return { open, close, upload, place: () => { if (panel) place(); }, isOpen: () => !!panel, end() { if (sess) { sess.close(); sess = null; } } };
    };
})();
