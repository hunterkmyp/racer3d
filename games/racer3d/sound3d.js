// 3D 레이서 소리 장치 (v76): 엔진음 · 효과음 · 주변 소리 · 배경음악 — 소리 파일 없이 모두 계산으로 만듦 (Web Audio)
//   곡은 모두 새로 지은 것. window.R3D_SOUND(ENG) 가 소리 장치를 돌려줌. 소리 끄기는 Chip.isMuted() (게임 공용 설정) 을 따름
window.R3D_SOUND = (ENG) => {
    "use strict";
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rngOf = (s) => { let a = (s | 0) + 0x6d2b79f5; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const TAU = Math.PI * 2, mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let ac = null, out, mus, fxg, eng, amb, nbuf, rev, tun, refl, vols = { m: 1, s: 1 };
    const muted = () => !!(window.Chip && Chip.isMuted && Chip.isMuted());
    // ---------------------------------------------------------------- 계산용 거르개 (배열에 바로 씀)
    function bq(d, type, f, q, sr) {
        const w = TAU * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * (q || 0.707)), a0 = 1 + al; let b0, b1, b2;
        if (type === "lp") { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === "hp") { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; } else { b0 = al; b1 = 0; b2 = -al; }
        const a1 = -2 * c / a0, a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } return d;
    }
    const norm = (d, p) => { let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= p / m; return d; };
    const mkBuf = (chs) => { const b = ac.createBuffer(chs.length, chs[0].length, ac.sampleRate); chs.forEach((c, i) => b.getChannelData(i).set(c)); return b; };
    function loopFade(d, n) { const L = d.length - n, o = d.slice(0, L); for (let i = 0; i < n; i++) { const k = i / n; o[i] = d[i] * Math.sqrt(k) + d[L + i] * Math.sqrt(1 - k); } return o; }   // 끝과 처음을 겹쳐 이음매 없애기
    const cache = {}, smp = (k) => cache[k] || (cache[k] = mkBuf(REC[k](ac.sampleRate)));
    const nz = (n, R) => { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = R() * 2 - 1; return d; };
    function pluck(sr, f, dur, seed, bright, damp) {   // 줄 튕기는 소리 (줄 진동 계산)
        const R = rngOf(seed), n = Math.floor(sr * dur), N = sr / f - 0.47, S = Math.floor(N), fr = N - S, b = new Float32Array(S), o = new Float32Array(n); let lp = 0, z = 0, pv = 0, p = 0;
        for (let i = 0; i < S; i++) { lp += ((R() * 2 - 1) - lp) * bright; b[i] = lp; } const pk = Math.floor(S * 0.17), b0 = b.slice(); let mn = 0; for (let i = 0; i < S; i++) { b[i] = b0[i] - b0[(i + pk) % S] * 0.7; mn += b[i]; } for (let i = 0; i < S; i++) b[i] -= mn / S;
        for (let i = 0; i < n; i++) { const v = b[p]; o[i] = v; const x = v * (1 - fr) + pv * fr; pv = v; z = z * 0.32 + x * 0.68; b[p] = z * damp; p = (p + 1) % S; } return o;
    }
    function gtr(sr, notes, dur, mute, seed, drive) {   // 디스토션 기타: 줄 여러 개 → 앰프 → 스피커통
        const n = Math.floor(sr * dur), d = new Float32Array(n); notes.forEach((f, k) => { const s = pluck(sr, f, dur, seed + k * 17, mute ? 0.45 : 0.75, mute ? 0.955 : 0.9985); for (let i = 0; i < n; i++) d[i] += s[i] * (k ? 0.8 : 1); });
        bq(d, "hp", 110, 0.7, sr); norm(d, 1); for (let i = 0; i < n; i++) { const e = mute ? Math.exp(-i / sr * 11) : 1; d[i] = Math.tanh(d[i] * drive * e + 0.12) - Math.tanh(0.12); }
        bq(d, "hp", 85, 0.7, sr); bq(d, "lp", 4300, 0.9, sr); bq(d, "lp", 5200, 0.7, sr); const m = bq(d.slice(), "bp", 2300, 0.9, sr), l = bq(d.slice(), "bp", 160, 1, sr); for (let i = 0; i < n; i++) d[i] = (d[i] + m[i] * 0.5 + l[i] * (mute ? 0.7 : 0.25)) * Math.min(1, i / 40) * Math.min(1, (n - i) / (sr * 0.06)); return norm(d, 0.8);
    }
    function metal(sr, dur, R, base, dec, hp) { const n = Math.floor(sr * dur), d = new Float32Array(n), F = [1, 1.342, 1.523, 1.957, 2.441, 2.832].map((k) => k * base * (0.98 + R() * 0.04)), ph = F.map(() => R()); for (let i = 0; i < n; i++) { let v = 0; for (let k = 0; k < 6; k++) { ph[k] += F[k] / sr; v += ph[k] % 1 < 0.5 ? 1 : -1; } d[i] = (v / 6 * 0.55 + (R() * 2 - 1) * 0.6) * Math.exp(-i / sr * dec); } bq(d, "hp", hp, 0.8, sr); return bq(d, "hp", hp * 0.7, 0.7, sr); }
    // ---------------------------------------------------------------- 미리 만들어 두는 소리
    const REC = {
        kick(sr) { const n = sr * 0.34 | 0, d = new Float32Array(n), R = rngOf(1); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += (47 + 190 * Math.exp(-t * 46) + 420 * Math.exp(-t * 260)) / sr; d[i] = Math.tanh(Math.sin(TAU * p) * 1.9 * Math.exp(-t * 8.5)) + (R() * 2 - 1) * 0.35 * Math.exp(-t * 420); d[i] *= Math.min(1, (n - i) / 600); } return [norm(d, 0.95)]; },
        kickR(sr) { const n = sr * 0.3 | 0, d = new Float32Array(n), R = rngOf(2), c = nz(n, R); bq(c, "bp", 3400, 1.1, sr); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += (56 + 95 * Math.exp(-t * 60)) / sr; d[i] = Math.tanh(Math.sin(TAU * p) * 1.7 * Math.exp(-t * 13)) + c[i] * 1.5 * Math.exp(-t * 150); d[i] *= Math.min(1, (n - i) / 600); } return [norm(d, 0.95)]; },
        snare(sr) { return [3, 4].map((sd) => { const n = sr * 0.55 | 0, R = rngOf(sd), a = nz(n, R), b = nz(n, R), d = new Float32Array(n); bq(a, "hp", 900, 0.7, sr); bq(b, "bp", 1500, 0.5, sr); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = a[i] * 0.6 * Math.exp(-t * 21) + b[i] * 0.5 * Math.exp(-t * 7.5) * Math.min(1, t * 90) + (Math.sin(TAU * (188 * t + 2.2 * (1 - Math.exp(-t * 45)))) * 0.75 + Math.sin(TAU * 332 * t) * 0.35) * Math.exp(-t * 24); d[i] = Math.tanh(d[i] * 1.5) * Math.min(1, (n - i) / 900); } return norm(d, 0.9); }); },
        gate(sr) { return [5, 6].map((sd) => { const n = sr * 0.42 | 0, R = rngOf(sd), a = nz(n, R), d = new Float32Array(n); bq(a, "bp", 1300, 0.35, sr); for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.tanh((a[i] * 1.5 * (t < 0.24 ? 1 - t * 1.6 : 0.62 * Math.exp(-(t - 0.24) * 60)) + Math.sin(TAU * (165 * t + 1.8 * (1 - Math.exp(-t * 40)))) * 0.9 * Math.exp(-t * 17)) * 1.4); } return norm(d, 0.85); }); },
        clap(sr) { return [7, 8].map((sd) => { const n = sr * 0.32 | 0, R = rngOf(sd), a = nz(n, R); bq(a, "bp", 1250, 0.9, sr); for (let i = 0; i < n; i++) { const t = i / sr; let e = 0.32 * Math.exp(-t * 13); for (const o of [0, 0.011, 0.021, 0.03]) if (t >= o) e = Math.max(e, Math.exp(-(t - o) * (o === 0.03 ? 32 : 210))); a[i] *= e; } return norm(a, 0.8); }); },
        hat(sr) { return [norm(metal(sr, 0.09, rngOf(9), 540, 70, 7000), 0.6)]; }, ohat(sr) { return [norm(metal(sr, 0.42, rngOf(10), 540, 11, 6500), 0.6)]; }, ride(sr) { return [norm(metal(sr, 0.7, rngOf(11), 430, 6, 5200), 0.5)]; },
        crash(sr) { return [12, 13].map((s) => norm(metal(sr, 2.6, rngOf(s), 330 + s, 2.1, 3300), 0.7)); },
        shk(sr) { const n = sr * 0.1 | 0, a = nz(n, rngOf(14)); bq(a, "bp", 6800, 0.9, sr); for (let i = 0; i < n; i++) { const t = i / sr; a[i] *= Math.min(1, t * 60) * Math.exp(-t * 45); } return [norm(a, 0.6)]; },
        tamb(sr) { const n = sr * 0.2 | 0, d = metal(sr, 0.2, rngOf(15), 910, 22, 6000), R = rngOf(16); for (let i = 0; i < n; i++) d[i] *= 0.6 + 0.4 * Math.sin(i / sr * TAU * 31 + R() * 0.3); return [norm(d, 0.6)]; },
        tom(sr) { const n = sr * 0.42 | 0, d = new Float32Array(n), R = rngOf(17); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += (110 + 70 * Math.exp(-t * 28)) / sr; d[i] = Math.tanh(Math.sin(TAU * p) * 1.4 * Math.exp(-t * 9)) + (R() * 2 - 1) * 0.18 * Math.exp(-t * 90); d[i] *= Math.min(1, (n - i) / 900); } return [norm(d, 0.9)]; },
        gmute(sr) { return [21, 91].map((s) => gtr(sr, [82.41, 123.6, 164.8], 0.34, true, s, 9)); }, gopen(sr) { return [31, 131].map((s) => gtr(sr, [82.41 * (s > 99 ? 1.003 : 0.998), 123.6, 164.8], 2.4, false, s, 14)); },
        glead(sr) { return [gtr(sr, [440], 2.6, false, 41, 22)]; },
        squeal(sr) { const n = sr * 3.4 | 0, R = rngOf(51), P = [[790, 1], [1185, 0.62], [1610, 0.5], [2370, 0.24], [3190, 0.1]], d = new Float32Array(n), w = P.map(() => 0), ph = P.map(() => R()), rz = nz(n, R); bq(rz, "lp", 55, 0.7, sr); norm(rz, 1); const hs = nz(n, R); bq(hs, "bp", 1900, 1.2, sr); norm(hs, 1);   // 타이어 끽: 떨리는 울림 여러 개 + 거친 마찰
            for (let i = 0; i < n; i++) { let v = 0; const rough = 0.55 + 0.45 * rz[i]; for (let k = 0; k < P.length; k++) { if (i % 64 === 0) w[k] = w[k] * 0.985 + (R() - 0.5) * 0.02; ph[k] += P[k][0] * (1 + w[k] + rz[i] * 0.012) / sr; v += P[k][1] * Math.sin(TAU * ph[k]); } d[i] = Math.tanh(v * 0.9 * rough) * 0.8 + hs[i] * 0.3 * rough; } return [norm(loopFade(d, sr * 0.4 | 0), 0.8)]; },
        scrub(sr) { const n = sr * 2.4 | 0, R = rngOf(52), a = nz(n, R), m = nz(n, R); bq(a, "bp", 420, 1.1, sr); bq(m, "lp", 28, 0.7, sr); norm(m, 1); for (let i = 0; i < n; i++) a[i] *= 0.6 + 0.6 * Math.abs(m[i]); return [norm(loopFade(a, sr * 0.4 | 0), 0.8)]; },
        rain(sr) { return [61, 62].map((s) => { const n = sr * 5 | 0, R = rngOf(s), a = nz(n, R), b = nz(n, R); bq(a, "bp", 5200, 0.4, sr); bq(b, "lp", 700, 0.6, sr); for (let i = 0; i < n; i++) a[i] = a[i] * 0.4 + b[i] * 0.35; for (let k = 0; k < 420; k++) { const p = R() * (n - 3000) | 0, f = 900 + R() * 2600, am = R() * R() * 0.8; for (let i = 0; i < 1400; i++) a[p + i] += am * Math.sin(TAU * f * i / sr) * Math.exp(-i / sr * 190); } return norm(loopFade(a, sr * 0.5 | 0), 0.7); }); },   // 비: 차체에 떨어지는 방울까지
        bugs(sr) { return [63, 64].map((s) => { const n = sr * 7 | 0, R = rngOf(s), d = new Float32Array(n); for (let v = 0; v < 5; v++) { const f = 3900 + R() * 1500, rt = 1.1 + R() * 1.3, am = 0.2 + R() * 0.5, of = R(), pl = 3 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const t = i / sr, c = ((t / rt + of) % 1) * rt, q = Math.floor(c / 0.045); if (q < pl) { const e = Math.sin(Math.PI * Math.min(1, (c % 0.045) / 0.032)); if (e > 0) d[i] += am * e * e * Math.sin(TAU * f * t); } } } return norm(loopFade(d, sr * 0.6 | 0), 0.5); }); },   // 밤 풀벌레
        birds(sr) { return [65, 66].map((s) => { const n = sr * 11 | 0, R = rngOf(s), d = new Float32Array(n); for (let k = 0; k < 15; k++) { let p = R() * (n - sr) | 0; const f = 2300 + R() * 2400, am = 0.2 + R() * 0.7, m = 1 + (R() * 4 | 0), up = R() < 0.5 ? 1 : -1; for (let q = 0; q < m; q++) { const L = sr * (0.05 + R() * 0.09) | 0; let ph = 0; for (let i = 0; i < L && p + i < n; i++) { const t = i / L; ph += f * (1 + up * 0.28 * Math.sin(t * 3) + 0.05 * Math.sin(t * 40)) / sr; d[p + i] += am * Math.sin(Math.PI * t) * Math.sin(TAU * ph); } p += L + sr * 0.05 | 0; } } return norm(loopFade(d, sr * 0.6 | 0), 0.5); }); },
        crowd(sr) { return [67, 68].map((s) => { const n = sr * 5 | 0, R = rngOf(s), d = new Float32Array(n); for (const [f, q, a] of [[520, 1.4, 1], [1050, 2, 0.8], [2300, 2, 0.35]]) { const b = nz(n, R), m = nz(n, R); bq(b, "bp", f, q, sr); bq(m, "lp", 5, 0.7, sr); norm(m, 1); for (let i = 0; i < n; i++) d[i] += b[i] * a * (0.7 + 0.5 * m[i]); } for (let k = 0; k < 9; k++) { const p = R() * (n - sr) | 0, f = 1500 + R() * 900, L = sr * (0.25 + R() * 0.4) | 0; let ph = 0; for (let i = 0; i < L; i++) { const t = i / L; ph += f * (1 + 0.5 * Math.sin(t * 2.6)) / sr; d[p + i] += 0.05 * Math.sin(Math.PI * t) * Math.sin(TAU * ph); } } return norm(loopFade(d, sr * 0.6 | 0), 0.6); }); },   // 관중 함성 + 휘파람
        glass(sr) { return [71, 72].map((s) => { const n = sr * 0.9 | 0, R = rngOf(s), d = new Float32Array(n); for (let k = 0; k < 46; k++) { const p = (R() * R() * 0.45 * sr) | 0, f = 2300 + R() * 6500, am = R() * 0.6, dc = 18 + R() * 45; for (let i = 0; i < n - p; i++) { const t = i / sr; if (t * dc > 7) break; d[p + i] += am * Math.exp(-t * dc) * Math.sin(TAU * f * t); } } return norm(d, 0.7); }); },
        crunch(sr) { return [73, 74].map((s) => { const n = sr * 0.6 | 0, R = rngOf(s), a = nz(n, R), g = nz(n, R); bq(a, "lp", 2400, 0.6, sr); bq(g, "lp", 85, 0.7, sr); norm(g, 1); for (let i = 0; i < n; i++) { const t = i / sr; a[i] = Math.tanh(a[i] * 3 * (0.25 + Math.abs(g[i]) * 1.4)) * Math.exp(-t * 9) + Math.sin(TAU * (118 * t + 1.1 * (1 - Math.exp(-t * 20)) - 60 * t * t)) * Math.exp(-t * 15) * 1.1; for (const [f, q] of [[417, 12], [693, 15], [1130, 20], [1871, 26]]) a[i] += 0.16 * Math.sin(TAU * f * t * (1 - t * 0.05)) * Math.exp(-t * q); } return norm(a, 0.95); }); },
    };
    function ir(sec, pw, lpf, pre) { const sr = ac.sampleRate, n = Math.floor(sr * sec), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = nz(n, rngOf(80 + c)); for (let i = 0; i < n; i++) d[i] *= Math.pow(1 - i / n, pw) * (pre && i < sr * pre ? 0.15 : 1); bq(d, "lp", lpf, 0.6, sr); bq(d, "hp", 140, 0.7, sr); b.getChannelData(c).set(d); } return b; }
    function ctx() {
        if (!ac) { try { ac = window.__R3D_AC ? window.__R3D_AC() : new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
            out = G(1); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.09; lim.connect(out); out.connect(ac.destination);
            const comp = ac.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 10; comp.ratio.value = 2.6; comp.attack.value = 0.008; comp.release.value = 0.2; const mk = G(1.12); comp.connect(mk); mk.connect(lim);   // 음악만 따로 눌러 단단하게
            mus = G(0.33); mus.connect(comp); fxg = G(0.62); fxg.connect(lim); eng = G(0.4); eng.connect(lim); amb = G(0.5); amb.connect(lim); setVol();
            nbuf = mkBuf([nz(ac.sampleRate * 2, rngOf(99))]);
            rev = ac.createConvolver(); rev.buffer = ir(1.9, 3, 6500); const rg = G(0.55); rev.connect(rg); rg.connect(comp);
            tun = ac.createConvolver(); tun.buffer = ir(2.6, 2.2, 2600, 0.02); tun.g = G(0); eng.connect(tun.g); fxg.connect(tun.g); tun.g.connect(tun); const tg = G(0.9); tun.connect(tg); tg.connect(lim);   // 터널 울림
            refl = G(0); eng.connect(refl); for (const [d, p, a] of [[0.031, -0.8, 0.5], [0.047, 0.7, 0.38], [0.083, -0.3, 0.22]]) { const dl = ac.createDelay(0.2), g = G(a), pn = pan(p), f = filt("lowpass", 1900); dl.delayTime.value = d; refl.connect(dl); dl.connect(f); f.connect(g); g.connect(pn); pn.connect(lim); }   // 옹벽에 튕겨 오는 배기음
        }
        if (ac.state !== "running" && ac.state !== "closed" && ac.resume) { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }   /* 아이폰: 전화 · 시리 뒤에는 interrupted */ out.gain.value = muted() ? 0 : 1; return ac;
    }
    function setVol(m, s) { if (m != null) vols.m = m; if (s != null) vols.s = s; if (!ac) return; const t = ac.currentTime; mus.gain.setTargetAtTime(0.33 * vols.m, t, 0.03); fxg.gain.setTargetAtTime(0.62 * vols.s, t, 0.03); eng.gain.setTargetAtTime(0.4 * vols.s, t, 0.03); amb.gain.setTargetAtTime(0.5 * vols.s, t, 0.03); }
    const G = (v) => { const g = ac.createGain(); g.gain.value = v; return g; }, pan = (p) => { if (!ac.createStereoPanner) return G(1); const n = ac.createStereoPanner(); n.pan.value = p; return n; };
    const noiseSrc = (t, dur) => { const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; s.start(t, Math.random()); if (dur) s.stop(t + dur + 0.05); return s; };
    const filt = (type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
    const env = (g, t, a, peak, d, sus, rel) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(sus, t + a, d); if (rel) g.gain.setTargetAtTime(0.0001, t + rel, 0.03); };
    const shaper = (k) => { const s = ac.createWaveShaper(), n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } s.curve = c; return s; };
    const osc = (type, f, t, stop, det) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); if (stop) o.stop(stop); return o; };
    const hitS = (to, k, t, v, rate, dur) => { const s = ac.createBufferSource(), g = G(v); s.buffer = smp(k); if (rate) s.playbackRate.value = rate; s.connect(g); g.connect(to); s.start(t); if (dur) { g.gain.setValueAtTime(v, t + dur); g.gain.setTargetAtTime(0.0001, t + dur, 0.025); s.stop(t + dur + 0.2); } return { s, g }; };
    const loopS = (to, k, v) => { const s = ac.createBufferSource(), g = G(v || 0); s.buffer = smp(k); s.loop = true; s.connect(g); g.connect(to); s.start(ac.currentTime, Math.random() * s.buffer.duration); return { s, g }; };

    // ================================================================ 엔진: 실린더가 터지는 소리를 하나하나 배기관 울림과 함께 쌓아 회전수 7단계의 반복 소리를 만들고, 회전수에 맞춰 섞음
    const loopCache = {};
    function engLoops(kind) {
        if (loopCache[kind]) return loopCache[kind]; const P = ENG[kind] || ENG.na4, sr = ac.sampleRate, R = rngOf(kind.length * 131 + P.cyl * 17 + P.red), T = P.tone, L = [], cA = [], cO = [];
        for (let c = 0; c < P.cyl; c++) { cA.push(1 - P.rough * 0.34 * R() - (P.burble && c % 2 ? 0.38 : 0)); cO.push((P.burble && c % 2 ? 0.085 : 0) + (kind === "v6" && c % 2 ? 0.022 : 0) + (R() - 0.5) * 0.016 * P.rough); }
        for (const f of [0.06, 0.2, 0.36, 0.52, 0.68, 0.84, 0.98]) {
            const rpm0 = P.idle + (P.red - P.idle) * f, cyc = Math.max(6, Math.round(1.05 * rpm0 / 120)), N = Math.round(cyc * sr * 120 / rpm0), cl = N / cyc, d = new Float32Array(N), br = (0.4 + f * 1.05) * (kind === "vtec" && f > 0.6 ? 1.75 : 1);
            const RES = [[62 * T, 20, 0.3], [104 * T, 27, 1], [208 * T, 38, 0.9], [415 * T, 58, 0.62 * (P.buzz ? 1.5 : 1)], [870 * T, 90, 0.4 * br * (P.buzz ? 1.6 : 1)], [1720 * T, 145, 0.24 * br], [3050, 220, 0.12 * br * (P.diesel ? 2 : 1)]];
            const PL = Math.min(N, Math.round(sr * 0.12)), nzA = (0.17 + P.rough * 0.34 + (P.diesel ? 0.5 : 0)) * (0.55 + f), VAR = 4, pus = [];   // 터질 때마다 조금씩 다른 4가지를 돌려 씀 (기계 같은 반복 줄이기)
            for (let q = 0; q < VAR; q++) { const pu = new Float32Array(PL); let lpn = 0; const dt = 1 + (R() - 0.5) * 0.02; for (let i = 0; i < PL; i++) { const t = i / sr; let v = 0; for (const [fq, dc, a] of RES) v += a * Math.exp(-t * dc * (1.25 + f * 1.4)) * Math.sin(TAU * fq * dt * t + 0.5); lpn += ((R() * 2 - 1) - lpn) * (P.diesel ? 0.5 : 0.3); v += nzA * lpn * Math.exp(-t * (P.diesel ? 420 : 240)); pu[i] = v * Math.min(1, i / 6); } pus.push(pu); }
            for (let k = 0; k < cyc; k++) for (let c = 0; c < P.cyl; c++) { const p0 = Math.round((k + c / P.cyl + cO[c] + (R() - 0.5) * 0.02 * (0.4 + P.rough)) * cl), pu = pus[R() * VAR | 0], a = cA[c] * (P.buzz && f < 0.35 && c % 2 ? 0.6 : 1) * (1 + (R() - 0.5) * 0.36 * (0.4 + P.rough)); for (let i = 0; i < PL; i++) d[((p0 + i) % N + N) % N] += pu[i] * a; }
            let mean = 0; for (const v of d) mean += v; mean /= N; for (let i = 0; i < N; i++) d[i] -= mean; norm(d, 1); let sq = 0; const dr = 1.3 + P.rough * 1.2; for (let i = 0; i < N; i++) { d[i] = Math.tanh(d[i] * dr); sq += d[i] * d[i]; } const k = 0.3 / Math.sqrt(sq / N); for (let i = 0; i < N; i++) d[i] = clamp(d[i] * k, -1, 1);   // 단계마다 크기를 같게
            L.push({ buf: mkBuf([d]), rpm: cyc * sr * 120 / N });
        }
        return (loopCache[kind] = L);
    }
    function engine(kind, other) {
        if (!ctx()) return { kind: "", gear: () => 1, rpm: () => 0, red: 1, update() {}, off() {} };
        const P = ENG[kind] || ENG.na4, t0 = ac.currentTime, LP = engLoops(kind), g = G(0), pre = G(0.7), sh = shaper(2.2), lp = filt("lowpass", 1800, 0.7), pn = pan(0);
        const srcs = LP.map((l) => { const s = ac.createBufferSource(); s.buffer = l.buf; s.loop = true; const gg = G(0); s.connect(gg); gg.connect(pre); s.start(t0, Math.random() * l.buf.duration); return { s, gg, rpm: l.rpm }; });
        pre.connect(sh); sh.connect(lp); lp.connect(g); g.connect(pn); pn.connect(eng);
        const ns = noiseSrc(t0), nf = filt("bandpass", 900, 0.9), ng = G(0); ns.connect(nf); nf.connect(ng); ng.connect(g);   // 흡기
        let to = null, tg = null, tn = null; if (P.turbo) { to = osc("sine", 2000, t0); tg = G(0); to.connect(tg); tn = filt("bandpass", 5000, 6); ns.connect(tn); const tq = G(0.5); tn.connect(tq); tq.connect(tg); tg.connect(g); }
        const wo = osc("triangle", 300, t0), wg = G(0), wf = filt("bandpass", 900, 2); wo.connect(wf); wf.connect(wg); wg.connect(g);
        const S = { gear: 0, rpm: P.idle, boost: 0, thr: 0, shiftT: 0, lim: 0, ph: 0 }, GT = [0.3, 0.47, 0.63, 0.79, 0.92, 1.04];
        function pop(t, k) { const s = noiseSrc(t, 0.09), f = filt("bandpass", 420 + Math.random() * 800, 0.8), gg = G(0); env(gg, t, 0.001, 1.15 * k, 0.02, 0.0001, 0.06); s.connect(f); f.connect(gg); gg.connect(g); const o = osc("sine", 130, t, t + 0.14); o.frequency.exponentialRampToValueAtTime(45, t + 0.08); const og = G(0); env(og, t, 0.002, 0.8 * k, 0.022, 0.0001, 0.08); o.connect(og); og.connect(g); }
        function blowoff(t, k) { const s = noiseSrc(t, 0.55), f = filt("bandpass", 3200, 2.4), gg = G(0); f.frequency.setValueAtTime(3900, t); f.frequency.exponentialRampToValueAtTime(1000, t + 0.42); gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(0.32 * k, t + 0.008); for (let i = 1; i < 9; i++) gg.gain.linearRampToValueAtTime(0.32 * k * Math.exp(-i * 0.33) * (i % 2 ? 0.55 : 1), t + 0.008 + i * 0.045); gg.gain.linearRampToValueAtTime(0.0001, t + 0.5); s.connect(f); f.connect(gg); gg.connect(g); }   // 푸슈슉
        return {
            kind: P.name, gear: () => S.gear + 1, rpm: () => S.rpm, red: P.red,
            update(v, vmax, thr, vol, dt, pv, dop) {   // pv: 좌우 자리 · dop: 다가오고 멀어질 때 소리 높이
                if (!ac) return; const t = ac.currentTime; out.gain.value = muted() ? 0 : 1; const top = (i) => vmax * GT[i];
                if (S.gear < 5 && v > top(S.gear) * 0.97) { S.gear++; S.shiftT = 0.14; if (thr > 0.5 && P.turbo && S.boost > 0.5) blowoff(t, 0.5 * vol); else if (P.pops && thr > 0.5 && Math.random() < P.pops * 0.7) pop(t + 0.05, 0.55 * vol); }
                else if (S.gear > 0 && v < top(S.gear - 1) * 0.7) { S.gear--; S.blip = 0.12; }
                const lo = S.gear ? top(S.gear - 1) * 0.6 : 0, frac = clamp((v - lo) / (top(S.gear) - lo), 0, 1); S.ph += dt; S.blip = Math.max(0, (S.blip || 0) - dt);
                let target = P.idle + frac * (P.red - P.idle) * (S.gear === 0 && v < 3 ? 0.5 + thr * 0.5 : 1); if (v < 2) target = P.idle * (1 + 0.03 * Math.sin(S.ph * 9) + 0.02 * Math.sin(S.ph * 23)) + thr * (P.red - P.idle) * 0.45; if (S.blip > 0) target = Math.min(P.red, target * 1.18);   // 저단으로 내릴 때 회전 맞추기
                S.rpm += (target - S.rpm) * Math.min(1, dt * (S.shiftT > 0 ? 16 : 9)); S.shiftT -= dt;
                if (S.thr > 0.5 && thr < 0.5) { if (P.turbo && S.boost > 0.45) blowoff(t, S.boost * vol); if (P.pops && S.rpm > P.red * 0.5) { const n = 1 + Math.floor(Math.random() * 5 * P.pops); for (let i = 0; i < n; i++) pop(t + 0.06 + Math.random() * 0.5, (0.4 + Math.random() * 0.6) * vol); } } S.thr = thr;
                S.boost += ((P.turbo ? thr * clamp((S.rpm / P.red - 0.35) * 2, 0, 1) : 0) - S.boost) * Math.min(1, dt * (thr ? 1.6 : 6)); const lim = thr > 0.5 && S.rpm > P.red * 0.985; S.lim += dt * 24;
                let a = 0; while (a < srcs.length - 2 && S.rpm > srcs[a + 1].rpm) a++; const x = clamp((S.rpm - srcs[a].rpm) / (srcs[a + 1].rpm - srcs[a].rpm), 0, 1), D = dop || 1;
                srcs.forEach((q, i) => { q.s.playbackRate.setTargetAtTime(clamp(S.rpm / q.rpm * D, 0.4, 2.5), t, 0.025); q.gg.gain.setTargetAtTime(i === a ? Math.cos(x * 1.5708) : i === a + 1 ? Math.sin(x * 1.5708) : 0, t, 0.03); });
                const rr = S.rpm / P.red, ld = S.shiftT > 0 ? 0 : thr; pre.gain.setTargetAtTime(0.75 + ld * 0.9 + rr * 0.3, t, 0.05); lp.frequency.setTargetAtTime((750 + ld * 4600 + rr * 3600) * (other ? 0.6 : 1), t, 0.06);   // 밟을수록 거칠고 밝게
                nf.frequency.setTargetAtTime(P.diesel ? 2200 : 450 + rr * 1500, t, 0.05); ng.gain.setTargetAtTime((P.diesel ? 0.1 : 0.075) * (0.12 + ld) * (0.3 + rr) * vol, t, 0.05);
                if (to) { to.frequency.setTargetAtTime((2400 + S.boost * 5200) * D, t, 0.1); tn.frequency.setTargetAtTime(3500 + S.boost * 5000, t, 0.1); tg.gain.setTargetAtTime(S.boost * S.boost * 0.05 * P.turbo * vol, t, 0.06); }
                wo.frequency.setTargetAtTime((180 + v * 26) * D, t, 0.05); wf.frequency.setTargetAtTime(400 + v * 40, t, 0.05); wg.gain.setTargetAtTime(Math.min(1, v / 30) * (0.012 + ld * 0.018) * vol, t, 0.08);
                g.gain.setTargetAtTime((0.24 + ld * 0.44 + rr * 0.24) * (S.shiftT > 0 ? 0.42 : 1) * (lim && Math.sin(S.lim * Math.PI) < 0 ? 0.25 : 1) * vol, t, 0.025); if (pn.pan) pn.pan.setTargetAtTime(clamp(pv || 0, -1, 1), t, 0.05);
            },
            off() { try { g.gain.setTargetAtTime(0, ac.currentTime, 0.05); const end = ac.currentTime + 0.3; srcs.forEach((q) => q.s.stop(end)); [ns, to, wo].forEach((o) => o && o.stop(end)); setTimeout(() => { try { pn.disconnect(); } catch { /* 무시 */ } }, 600); } catch { /* 무시 */ } },
        };
    }

    // ================================================================ 계속 나는 소리: 바람 · 노면 · 타이어 · 벽 긁힘 · 흙길 · 브레이크 + 주변(비 · 풀벌레 · 새 · 관중)
    let loops = null;
    function loopsOn(E) {   // E: { rain, wet, snow, night, day, wall, crowd, city } 코스 분위기
        if (!ctx() || loops) return; E = E || {}; for (const k of ["crunch", "glass", "crowd", "crash", "snare", "tamb", "hat", "scrub", "squeal"]) smp(k);   // 달리는 도중 처음 쓸 때 멈칫하지 않게 미리 만듦
        const t = ac.currentTime, mk = (type, f, q, to) => { const s = noiseSrc(t), b = filt(type, f, q), g = G(0); s.connect(b); b.connect(g); g.connect(to || fxg); return { s, b, g }; };
        const sc = { g: G(0), s: noiseSrc(t) }; for (const [f, q, a] of [[180, 1, 1.2], [950, 5, 0.6], [2300, 7, 0.5], [4200, 6, 0.3]]) { const b = filt("bandpass", f, q), bg = G(a); sc.s.connect(b); b.connect(bg); bg.connect(sc.g); } sc.g.connect(fxg);
        loops = { E, wind: mk("bandpass", 600, 0.4), gust: mk("bandpass", 1700, 0.7), roll: mk("lowpass", 150, 0.8), hum: mk("bandpass", 320, 1.6), gravel: mk("lowpass", 300, 1), stones: mk("bandpass", 2600, 1.4), wet: mk("bandpass", 5200, 0.6), brake: mk("bandpass", 2900, 9), squeal: loopS(fxg, "squeal"), scrub: loopS(fxg, "scrub"), scrape: sc, amb: [], ph: 0 };
        const A = (k, v, sp) => { const l = loopS(amb, k); l.g.gain.setTargetAtTime(v, t, 0.8); l.v = v; l.sp = sp; l.k = k; loops.amb.push(l); };   // sp: 빨리 달리면 묻히는 정도
        if (E.rain) A("rain", 0.42, 0); if (E.night && !E.rain && !E.snow && !E.city) A("bugs", 0.16, 0.85); if (E.day && !E.rain && !E.snow && !E.city) A("birds", 0.2, 0.8); if (E.crowd) A("crowd", 0.5, 0);
        refl.gain.setTargetAtTime(E.wall ? 0.32 : 0, t, 0.2);
    }
    function loopsSet(v, slip, scrape, off, gravelSurf, X) {   // X: { brk, tunnel 0~1, crowd 0~1 }
        if (!loops) return; X = X || {}; const t = ac.currentTime, L = loops, E = L.E, set = (p, x, k) => p.setTargetAtTime(x, t, k || 0.08); out.gain.value = muted() ? 0 : 1; L.ph += 0.016;
        const w = Math.pow(v / 40, 2), gu = 0.75 + 0.25 * Math.sin(L.ph * 1.7) * Math.sin(L.ph * 0.61); set(L.wind.g.gain, w * 0.17 * gu, 0.1); set(L.wind.b.frequency, 320 + v * 15); set(L.gust.g.gain, w * w * 0.05 * (1.6 - gu), 0.1);
        set(L.roll.g.gain, gravelSurf ? 0 : Math.min(1, v / 30) * 0.32); set(L.hum.g.gain, gravelSurf ? 0 : Math.min(1, v / 34) * 0.05); set(L.hum.b.frequency, 180 + v * 9);
        const sl = clamp((slip - 0.07) * 3, 0, 1) * Math.min(1, v / 14), dry = gravelSurf || E.snow ? 0 : E.wet ? 0.25 : 1;
        set(L.squeal.g.gain, sl * 0.24 * dry, 0.05); set(L.squeal.s.playbackRate, 0.84 + sl * 0.2 + v * 0.004 + Math.sin(L.ph * 5) * 0.02, 0.05); set(L.scrub.g.gain, sl * 0.4 * (gravelSurf ? 0.6 : 1), 0.05); set(L.scrub.s.playbackRate, 0.7 + v * 0.018);
        set(L.wet.g.gain, (E.wet ? Math.min(1, v / 26) * 0.13 + sl * 0.22 : E.snow ? sl * 0.16 + Math.min(1, v / 30) * 0.05 : 0)); set(L.wet.b.frequency, E.snow ? 2600 : 4600 + v * 30);
        set(L.brake.g.gain, X.brk && v > 4 && !gravelSurf ? 0.05 * Math.min(1, v / 20) : 0, 0.06); set(L.brake.b.frequency, 2500 + v * 22);
        set(L.scrape.g.gain, scrape ? Math.min(1, v / 15) * 0.42 : 0, 0.03);
        set(L.gravel.g.gain, (off || gravelSurf ? 1 : 0) * Math.min(1, v / 12) * (off ? 0.55 : 0.24) + (gravelSurf ? clamp((slip - 0.1) * 2, 0, 1) * 0.38 : 0));
        const st = off || gravelSurf ? Math.min(1, v / 18) * (0.02 + (Math.random() < 0.16 ? 0.16 * Math.random() : 0)) : 0; L.stones.g.gain.setTargetAtTime(st, t, 0.008);   // 차 바닥에 튀는 돌
        const tu = clamp(X.tunnel || 0, 0, 1); set(tun.g.gain, tu * 0.75, 0.15); for (const a of L.amb) set(a.g.gain, a.k === "crowd" ? (X.crowd || 0) * a.v : a.v * (1 - a.sp * Math.min(1, v / 24)) * (1 - tu), 0.3);
    }
    function loopsOff() { if (!loops) return; const t = ac.currentTime, e = t + 0.25; for (const [k, l] of Object.entries(loops)) { const Q = k === "amb" ? l : l && l.g ? [l] : []; for (const q of Q) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, 0.05); q.s.stop(e); } } tun.g.gain.setTargetAtTime(0, t, 0.1); refl.gain.setTargetAtTime(0, t, 0.1); loops = null; }

    // ================================================================ 한 번 나는 소리
    const note = (to, type, m, t, dur, v, det) => { const o = osc(type, mtof(m), t, t + dur + 0.4, det), g = G(0); env(g, t, 0.004, v, dur * 0.5, v * 0.3, dur); o.connect(g); g.connect(to); };
    const bell = (m, t, v, to) => { const c = osc("sine", mtof(m), t, t + 1.3), md = osc("sine", mtof(m) * 3.01, t, t + 1.3), mg = G(0), g = G(0); env(mg, t, 0.001, mtof(m) * 1.6, 0.09, 1, 0.5); md.connect(mg); mg.connect(c.frequency); env(g, t, 0.002, v, 0.22, 0.0001, 0.9); c.connect(g); g.connect(to || fxg); const r = G(0.3); g.connect(r); r.connect(rev); };
    const fx = {
        hit(k, pv) { if (!ctx()) return; const t = ac.currentTime, p = pan(pv || 0); p.connect(fxg); hitS(p, "crunch", t, 0.95 * k, 0.88 + Math.random() * 0.24); if (k > 0.55) hitS(p, "glass", t + 0.03, 0.4 * k, 0.9 + Math.random() * 0.3); const o = osc("sine", 95, t, t + 0.4); o.frequency.exponentialRampToValueAtTime(34, t + 0.25); const og = G(0); env(og, t, 0.003, 0.85 * k, 0.09, 0.0001, 0.3); o.connect(og); og.connect(fxg); },
        beep(go) { if (!ctx()) return; const t = ac.currentTime, d = go ? 0.75 : 0.16, m = go ? 88 : 76; for (const [ty, o, v] of [["sine", 0, 0.28], ["triangle", 12, 0.08], ["square", 0, 0.025]]) note(fxg, ty, m + o, t, d, v); if (go) { note(fxg, "sine", m + 7, t, d, 0.1); hitS(fxg, "crash", t, 0.12, 1.1); } },
        gate() { if (!ctx()) return; const t = ac.currentTime; bell(84, t, 0.16); bell(91, t + 0.08, 0.16); },
        good(n) { if (!ctx()) return; const t = ac.currentTime, b = 79 + Math.min(5, n || 0) * 2; bell(b, t, 0.14); bell(b + 7, t + 0.06, 0.14); },
        bad() { if (!ctx()) return; const t = ac.currentTime; note(fxg, "triangle", 62, t, 0.14, 0.2); note(fxg, "triangle", 57, t + 0.13, 0.26, 0.2); },
        coin() { if (!ctx()) return; const t = ac.currentTime; [76, 79, 83, 88].forEach((m, i) => bell(m, t + i * 0.075, 0.15)); bell(95, t + 0.36, 0.12); hitS(fxg, "tamb", t + 0.02, 0.3); hitS(fxg, "tamb", t + 0.17, 0.22); },   // 배달 완료
        ui(k) { if (!ctx()) return; const t = ac.currentTime; if (k) { note(fxg, "triangle", 81, t, 0.05, 0.13); note(fxg, "triangle", 88, t + 0.05, 0.09, 0.13); } else { note(fxg, "triangle", 76, t, 0.03, 0.09); hitS(fxg, "hat", t, 0.05); } },
        whoosh(v, pv) { if (!ctx()) return; const t = ac.currentTime, s = noiseSrc(t, 0.55), f = filt("bandpass", 700, 0.8), g = G(0), p = pan(-(pv || 0) * 0.2); f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + 0.16); f.frequency.exponentialRampToValueAtTime(260, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.65 * v, t + 0.16); g.gain.setTargetAtTime(0.0001, t + 0.18, 0.09); if (p.pan) p.pan.linearRampToValueAtTime(clamp(pv || 0, -1, 1), t + 0.2); s.connect(f); f.connect(g); g.connect(p); p.connect(fxg); },   // 옆을 스쳐 지나감
        horn(pv) { if (!ctx()) return; const t = ac.currentTime, p = pan(pv || 0), g = G(0), f = filt("bandpass", 1100, 0.7); env(g, t, 0.012, 0.34, 0.2, 0.3, 0.55); for (const q of [392, 494]) for (const d of [-6, 6]) { const o = osc("sawtooth", q * 1.05, t, t + 0.9, d); o.frequency.setValueAtTime(q * 1.05, t + 0.2); o.frequency.linearRampToValueAtTime(q * 0.93, t + 0.6); o.connect(f); } f.connect(g); g.connect(p); p.connect(fxg); },   // 경적 (지나가며 낮아짐)
        bump(k) { if (!ctx()) return; const t = ac.currentTime, o = osc("sine", 82, t, t + 0.25); o.frequency.exponentialRampToValueAtTime(40, t + 0.14); const g = G(0); env(g, t, 0.004, 0.6 * k, 0.05, 0.0001, 0.18); o.connect(g); g.connect(fxg); hitS(fxg, "scrub", t, 0.22 * k, 1.3, 0.08); },
        cheer() { if (!ctx()) return; const t = ac.currentTime, h = hitS(fxg, "crowd", t, 0.0001); h.g.gain.setValueAtTime(0.0001, t); h.g.gain.linearRampToValueAtTime(0.5, t + 0.5); h.g.gain.setTargetAtTime(0.0001, t + 2.6, 0.6); },
        jingle(rank) { if (!ctx()) return; const t = ac.currentTime + 0.05, win = rank === 1, B = G(0.9), r = G(0.35); B.connect(fxg); B.connect(r); r.connect(rev);
            const seq = win ? [[72, 0, 0.13], [72, 0.15, 0.08], [72, 0.25, 0.08], [77, 0.36, 0.3], [76, 0.7, 0.12], [77, 0.85, 0.12], [79, 1.0, 0.14], [84, 1.2, 1.1]] : rank <= 3 ? [[72, 0, 0.14], [76, 0.17, 0.14], [79, 0.34, 0.2], [77, 0.6, 0.14], [79, 0.78, 0.7]] : [[67, 0, 0.2], [65, 0.24, 0.2], [63, 0.48, 0.2], [60, 0.76, 0.8]];
            for (const [m, a, d] of seq) for (const [o, dt, v] of [[0, -8, 0.085], [0, 8, 0.085], [-12, 0, 0.06], ...(win ? [[4, 5, 0.05], [7, -5, 0.05]] : rank > 3 ? [[-9, 0, 0.04]] : [[4, 0, 0.045]])]) { const f = filt("lowpass", 900, 0.8), q = osc("sawtooth", mtof(m + o), t + a, t + a + d + 0.4, dt), g = G(0); f.frequency.setValueAtTime(700, t + a); f.frequency.linearRampToValueAtTime(3800, t + a + 0.05); f.frequency.setTargetAtTime(1700, t + a + 0.06, 0.15); env(g, t + a, 0.012, v, 0.2, v * 0.75, d); q.connect(f); f.connect(g); g.connect(B); }   // 금관 느낌
            if (win) { for (const [a, v] of [[0, 0.5], [0.36, 0.6], [1.0, 0.5], [1.2, 0.9]]) hitS(B, "snare", t + a, v * 0.4); hitS(B, "crash", t + 1.2, 0.5); for (let i = 0; i < 6; i++) hitS(B, "snare", t + 1.02 + i * 0.03, 0.1 + i * 0.03); for (const m of [88, 91, 96]) bell(m, t + 1.25 + (m - 88) * 0.03, 0.1); fx.cheer(); } else if (rank <= 3) hitS(B, "crash", t + 0.78, 0.35); },
        shift(dn) { if (!ctx()) return; const t = ac.currentTime, s = noiseSrc(t, 0.05), f = filt("bandpass", dn ? 1700 : 2600, 2.5), g = G(0); env(g, t, 0.001, 0.2, 0.01, 0.0001, 0.035); s.connect(f); f.connect(g); g.connect(fxg); const o = osc("sine", 170, t + 0.015, t + 0.13); o.frequency.exponentialRampToValueAtTime(66, t + 0.08); const og = G(0); env(og, t + 0.015, 0.002, 0.3, 0.022, 0.0001, 0.07); o.connect(og); og.connect(fxg); },
    };

    // ================================================================ 배경음악: 고갯길 = 유로비트 · 랠리 = 기타 록 · 밤 드라이브 = 느긋한 신스웨이브 · 메뉴 (16분 음표 단위로 미리 예약)
    //   pv · pc = 1절 · 후렴 화음 진행 (단조 음계의 몇 번째 음이 밑음인지) · 선율은 36진수 한 글자 = 음계의 몇 번째 음, "." 쉼, "-" 앞 음을 이어 감
    const SONGS = {
        euro: [
            { name: "Midnight Apex", bpm: 156, key: 0, riff: 0, vs: 0, ch: 0, so: 0, pv: [0, 0, 5, 6], pc: [5, 6, 0, 0] }, { name: "Guardrail Fire", bpm: 158, key: 5, riff: 2, vs: 1, ch: 1, so: 1, pv: [0, 6, 5, 6], pc: [5, 6, 4, 0] },
            { name: "Redline Heart", bpm: 160, key: 2, riff: 1, vs: 2, ch: 3, so: 0, pv: [0, 5, 3, 4], pc: [0, 5, 6, 4] }, { name: "Downhill Emotion", bpm: 154, key: 7, riff: 3, vs: 0, ch: 2, so: 1, pv: [0, 0, 6, 5], pc: [5, 6, 0, 0] },
            { name: "Neon Hairpin", bpm: 157, key: 9, riff: 2, vs: 2, ch: 0, so: 0, pv: [0, 6, 5, 4], pc: [5, 6, 4, 0] }, { name: "Turbo Tonight", bpm: 159, key: 4, riff: 0, vs: 1, ch: 3, so: 1, pv: [0, 5, 6, 0], pc: [0, 5, 6, 4] },
            { name: "Dawn Chaser", bpm: 152, key: 10, riff: 3, vs: 2, ch: 1, so: 0, pv: [0, 0, 5, 6], pc: [5, 6, 4, 0] }, { name: "Last Corner Fever", bpm: 160, key: 3, riff: 1, vs: 0, ch: 2, so: 1, pv: [0, 6, 5, 6], pc: [5, 6, 0, 0] } ],
        rock: [
            { name: "Gravel Storm", bpm: 148, key: 0, riff: 0, vs: 0, ch: 0, so: 0, pv: [0, 0, 5, 6], pc: [5, 6, 0, 0] }, { name: "Flat Over Crest", bpm: 156, key: 2, riff: 1, vs: 1, ch: 1, so: 1, pv: [0, 0, 3, 6], pc: [0, 5, 6, 4] },
            { name: "Mud and Thunder", bpm: 138, key: 10, riff: 2, vs: 0, ch: 1, so: 0, pv: [0, 0, 5, 5], pc: [5, 6, 0, 2] }, { name: "Handbrake Hero", bpm: 152, key: 4, riff: 1, vs: 1, ch: 0, so: 1, pv: [0, 5, 0, 6], pc: [5, 6, 4, 0] } ],
        wave: [
            { name: "Night Bridge", bpm: 96, key: 2, vs: 0, ch: 0, so: 0, pv: [0, 5, 2, 6], pc: [5, 6, 0, 2] }, { name: "Neon Rain", bpm: 88, key: 7, vs: 1, ch: 1, so: 1, pv: [0, 0, 5, 6], pc: [3, 6, 2, 5] },
            { name: "After Hours", bpm: 104, key: 9, vs: 0, ch: 1, so: 0, pv: [5, 6, 0, 0], pc: [5, 4, 0, 0] }, { name: "Rooftop Signal", bpm: 92, key: 4, vs: 1, ch: 0, so: 1, pv: [0, 2, 5, 6], pc: [5, 6, 2, 0] } ],
        menu: [{ name: "Garage Lights", bpm: 84, key: 5, vs: 1, ch: 0, so: 0, pv: [5, 6, 0, 2], pc: [5, 6, 0, 0], soft: 1 }],
    };
    const HOOK = {
        riff: ["7.7.4.7.9.7.4.2.4.4.2.4.7.4.2.0.", "0.47.4.7b.9.7.4.7.9b.9.7.4.2.4.7", "77.77.7.99.99.9.bb.bb.b.9.7.4.2.", "4.7.b.9.7.9.7.4.2.4.7.4.2.0.2.4."],
        ch: ["4-4-5-4-2---..244-4-5-7-6---..467-7-6-4-5---..454-2-0-2-0-----..", "7---6-4-5---4-2-4-4-5-4-2-----..7---6-4-5---7-9-8-7-6-4-7-----..", "0-2-4--4-5-4-2--6-5-4--2-4-2-0--0-2-4--7-6-4-6--5-4-2--1-0------", "4-.44-5-7---6---5-.55-6-8---7---9-.99-8-7---5---6-5-4-2-4-----.."],
        vs: ["..4-4-2-4---..0-..2-2-0-2---......4-4-2-4-5-4---2-2-0-.10---....", "0-0-2-4-....4-2-0-0-2-4-....5-4-2-2-4-5-....7-5-4-2-0-2-0-......", ".4-4-4-54-2-.....2-2-2-42-0-.....4-4-4-57-5-.....5-4-2-00---...."],
        br: "2---4---5---4---4---5---7-------",
        so: ["7-9-b---9-7-5-7-9-8-9-b-d---b-9-e---d-b-9-b-9-7-4-5-7-9-b-------7b9b7b9b5a8a5a8a6b9b6b9b8bcb8bcbe-d-b-9-b-9-7-5-4-7-9-b-e-------", "4---5-7-9---7-5-6-8-9-b-9---8-6-7-9-b-7-9-b-7-9-b---9---7-------c-b-9-7-9-7-5-4-d-b-9-8-b-9-8-6-b-e-b-9-7-9-b-e-e-----d-b-------"],
        rriff: ["0-xx0-xx3-xx2-x-0-xx0-xx0-x-xxxx", "0--x--x-0--x0-xx0--x--x-2---1---", "xxxxxx0-xxxx0-3-xxxxxx0-2---0---"],
        rch: ["7---6-7-9---7---6---5-6-7-------7---9-b-c---b-9-8---9---b-------", "4-4-5-7-9-7-5-4-6-6-8-9-8-----..7-7-9-b-c-b-9-7-8-9-8-6-7-----.."], rvs: ["..0-2-4-4---2-0-..0-2-4-5---4-----0-2-4-7---5-4-..4-5-4-2---....", "0-0-0-2-4-2-0---0-0-0-2-....2-4-5-5-4-2-4-2-0---2-2-4-2-0-----.."],
        wch: ["9-----7-5---4---7-----------4-5-7-----5-4---2---4---------------", "4-5-7---9---7-5-6-----------6-8-9---b-9-7---5---4-------........"], wvs: ["....4-5-4---2---0-------............4-5-7---5---6-------........", "0-2-4---2-----0-2-----------0-2-4-5-4---2-----4-0-------........"],
    };
    // 구성: [부분, 마디 수, 조 올림] — 마지막 후렴은 온음 올림. 도착이 가까우면 final() 이 이 자리로 건너뜀
    const FORM = {
        euro: [["intro", 8], ["verse", 8], ["bridge", 4], ["chorus", 8], ["riff", 4], ["verse", 8, 0, 1], ["bridge", 4], ["chorus", 8], ["solo", 8], ["break", 4], ["bridge", 4], ["chorus", 8, 2], ["chorus", 8, 2, 1], ["riff", 8, 2]],
        rock: [["intro", 4], ["riff", 4], ["verse", 8], ["bridge", 4], ["chorus", 8], ["riff", 4], ["verse", 8, 0, 1], ["bridge", 4], ["chorus", 8], ["solo", 8], ["break", 4], ["bridge", 4], ["chorus", 8, 2], ["chorus", 8, 2, 1], ["riff", 4, 2]],
        wave: [["intro", 4], ["verse", 8], ["chorus", 8], ["riff", 4], ["verse", 8, 0, 1], ["chorus", 8], ["solo", 8], ["break", 4], ["chorus", 8, 2], ["chorus", 8, 2, 1], ["riff", 4]],
    };
    const BARS = {}; for (const [k, F] of Object.entries(FORM)) { const L = []; for (const [sec, n, up, v] of F) for (let i = 0; i < n; i++) L.push([sec, i, up || 0, v || 0, n]); BARS[k] = { L, loop: L.findIndex((b) => b[0] === "verse"), fin: L.findIndex((b) => b[0] === "chorus" && b[2]) }; }
    let M = null;
    const SC = [0, 2, 3, 5, 7, 8, 10], deg = (d) => SC[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), tok = (c) => (c === "." || c === undefined ? null : c === "-" ? -1 : parseInt(c, 36));
    function buses(S, sty) {
        const spb = 60 / S.bpm / 4, B = { master: G(1), pump: G(1), drum: G(sty === "wave" ? 0.8 : 1), nodes: [] }; B.master.connect(mus); B.pump.connect(B.master); B.drum.connect(B.master); const wide = (to, w) => { const l = pan(-w), r = pan(w), c = G(1); l.connect(to); r.connect(to); c.connect(to); return { l, r, c }; };
        B.leadF = filt("lowpass", 8200, 0.7); B.leadF.connect(B.pump); B.lead = wide(B.leadF, 0.75); B.padF = filt("lowpass", sty === "wave" ? 1700 : 2600, 0.5); B.padF.connect(B.pump); B.pad = wide(B.padF, 0.9); B.gtr = G(sty === "rock" ? 1.05 : 0.42); B.gtr.connect(B.pump); B.bass = G(1); B.bass.connect(B.pump); B.key = G(1); B.key.connect(B.pump); B.solo = G(1.35); B.solo.connect(B.pump);
        B.vox = G(1); B.vox.connect(B.pump); B.voxIn = G(1); for (const [f, q, a] of [[720, 2.6, 1], [1230, 3.6, 0.75], [2750, 4.5, 0.34]]) { const b = filt("bandpass", f, q), bg = G(a); B.voxIn.connect(b); b.connect(bg); bg.connect(B.vox); } { const dry = filt("lowpass", 2300), dgn = G(0.32); B.voxIn.connect(dry); dry.connect(dgn); dgn.connect(B.vox); }
        const dl = ac.createDelay(2), dr = ac.createDelay(2), fb = G(sty === "wave" ? 0.42 : 0.3), dg = G(sty === "wave" ? 0.34 : 0.22), pl = pan(-0.8), pr = pan(0.8), hp = filt("highpass", 350); dl.delayTime.value = dr.delayTime.value = spb * 3; B.echo = G(1); B.echo.connect(hp); hp.connect(dl); dl.connect(pl); dl.connect(dr); dr.connect(pr); dr.connect(fb); fb.connect(dl); pl.connect(dg); pr.connect(dg); dg.connect(B.master);   // 좌우로 오가는 메아리
        B.rs = G(1); B.rs.connect(rev); for (const [n, e, r] of [[B.leadF, 0.8, 0.14], [B.vox, 0.9, 0.3], [B.key, 0.6, 0.25], [B.solo, 0.9, 0.26], [B.padF, 0, 0.18], [B.gtr, 0, 0.08]]) { if (e) { const g = G(e); n.connect(g); g.connect(B.echo); } const g = G(r * (sty === "wave" ? 1.6 : 1)); n.connect(g); g.connect(B.rs); }
        B.lfo = osc("sine", 5.6, ac.currentTime); B.vib = G(9); B.lfo.connect(B.vib); B.hot = G(0); B.hot.connect(B.master);   // hot: 접전일 때 커지는 겹
        return B;
    }
    const LITE = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);   // 휴대폰: 겹치는 소리 수를 줄임
    const N = {
        sup(bus, m, t, dur, vol, det, type) { const g = [G(0), G(0)]; g.forEach((x, i) => { env(x, t, 0.005, vol, dur * 0.6, vol * 0.7, dur); x.connect(i ? bus.r : bus.l); }); for (const [d, i] of (LITE ? [[-det * 0.7, 0], [det * 0.7, 1]] : [[-det, 0], [det * 0.45, 0], [-det * 0.4, 1], [det, 1]])) osc(type || "sawtooth", mtof(m), t, t + dur + 0.2, d).connect(g[i]); },   // 좌우로 넓게 벌린 톱니파
        one(to, type, m, t, dur, vol, det) { const g = G(0); env(g, t, 0.004, vol, dur * 0.6, vol * 0.6, dur); osc(type, mtof(m), t, t + dur + 0.2, det).connect(g); g.connect(to); },
        vox(B, m, t, dur, vol, soft) { const g = G(0); env(g, t, soft ? 0.05 : 0.02, vol, dur * 0.7, vol * 0.78, dur); const o1 = osc(soft ? "triangle" : "sawtooth", mtof(m), t, t + dur + 0.25), o2 = osc(soft ? "sawtooth" : "square", mtof(soft ? m : m - 12), t, t + dur + 0.25, 5), o2g = G(soft ? 0.35 : 0.3); if (!soft) { o1.detune.setValueAtTime(-45, t); o1.detune.linearRampToValueAtTime(0, t + 0.05); } B.vib.connect(o1.detune); B.vib.connect(o2.detune); o1.connect(g); o2.connect(o2g); o2g.connect(g); g.connect(B.voxIn); },
        bass(B, m, t, dur, v) { const g = G(0), f = filt("lowpass", 1700, 3); env(g, t, 0.003, 0.24 * v, dur * 0.5, 0.16 * v, dur); f.frequency.setValueAtTime(2300, t); f.frequency.exponentialRampToValueAtTime(230, t + dur); osc("sawtooth", mtof(m), t, t + dur + 0.1).connect(f); const sq = osc("square", mtof(m), t, t + dur + 0.1, -6), sg = G(0.45); sq.connect(sg); sg.connect(f); f.connect(g); const su = osc("sine", mtof(m < 36 ? m : m - 12), t, t + dur + 0.1), sug = G(0.15); su.connect(sug); sug.connect(g); g.connect(B.bass); },
        ep(B, m, t, dur, v) { const c = osc("sine", mtof(m), t, t + dur + 0.6), md = osc("sine", mtof(m) * 2, t, t + dur + 0.6), mg = G(0), g = G(0), tn = osc("sine", mtof(m) * 14, t, t + 0.2), tg = G(0); env(mg, t, 0.001, mtof(m) * 1.5, 0.25, mtof(m) * 0.25, dur); md.connect(mg); mg.connect(c.frequency); env(tg, t, 0.001, v * 0.12, 0.02, 0.0001, 0.08); tn.connect(tg); tg.connect(g); env(g, t, 0.003, v, 0.5, v * 0.25, dur); c.connect(g); g.connect(B.key); },   // 전기 피아노
        g(B, k, m, t, dur, v) { hitS(B.gtr, k, t, v, mtof(m) / 82.41, dur); },
        gl(B, m, t, dur, v) { const h = hitS(B.solo, "glead", t, v, mtof(m) / 440, dur); if (h.s.detune) { h.s.detune.setValueAtTime(-60, t); h.s.detune.linearRampToValueAtTime(0, t + 0.045); if (dur > 0.25) B.vib2(h.s.detune, t + 0.14); } },   // 솔로 기타 (밀어 올리고 떨기)
        riser(B, t, dur) { const s = noiseSrc(t, dur), f = filt("bandpass", 500, 2.2), g = G(0); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.26, t + dur); g.gain.setTargetAtTime(0.0001, t + dur, 0.02); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7500, t + dur); s.connect(f); f.connect(g); g.connect(B.drum); },
    };
    function step(Q, B, n, t, bi) {
        const F = Q.F, [sec, sb, up, vr, len] = F.L[bi], s = n % 16, sp = Q.spb, S = Q.S, sty = Q.sty, base = Q.base + up, D = B.drum, R = Math.random, last = sb === len - 1, sw = sty === "wave" && s % 2 ? sp * 0.12 : 0; t += sw;
        const hot = sec === "chorus" || sec === "riff" || sec === "solo" || sec === "intro", prog = hot ? S.pc : sec === "bridge" ? [5, 6, 4, 4] : S.pv, cr = prog[sb % 4], root = base + deg(cr), ch = [cr, cr + 2, cr + 4].map((d) => base + deg(d)), hu = () => 0.88 + R() * 0.24;
        const P = (k, v, r) => hitS(D, k, t, v * hu(), r), pump = (d) => { B.pump.gain.setValueAtTime(d, t); B.pump.gain.linearRampToValueAtTime(1, t + sp * 3.2); };
        // ---- 선율 (공통)
        const H = HOOK, ml = sty === "euro" ? (sec === "verse" ? H.vs[S.vs] : sec === "chorus" ? H.ch[S.ch] : sec === "bridge" ? H.br : null) : sty === "rock" ? (sec === "verse" ? H.rvs[S.vs] : sec === "chorus" ? H.rch[S.ch] : sec === "bridge" ? H.br : null) : sec === "verse" ? H.wvs[S.vs] : sec === "chorus" ? H.wch[S.ch] : null;
        const fix = (d) => ([0, 2, 4].includes((((d - cr) % 7) + 7) % 7) ? d : d + ([1, 3, 5].includes((((d - cr) % 7) + 7) % 7) ? -1 : 1));   // 마디 첫 음은 화음에 맞춤
        if (ml && s % 2 === 0) { const i0 = (sb % (sec === "bridge" ? 4 : 8)) * 8 + s / 2; let d = tok(ml[i0]); if (d != null && d >= 0) { let l = 1; while (i0 + l < ml.length && tok(ml[i0 + l]) === -1) l++; if (s === 0) d = fix(d); const du = sp * 2 * l * 0.94, cx = sec === "chorus";
            if (sty === "euro") { const m = base + 24 + deg(d) - (cx ? 0 : 12); N.vox(B, m, t, du, cx ? 0.8 : 0.72); if (cx) { N.sup(B.lead, m + 12, t, du, 0.05, 15); N.sup(B.lead, base + 24 + deg(d + 2), t, du, 0.03, 9); if (vr) N.sup(B.lead, m, t, du, 0.05, 12); } else if (vr) N.one(B.key, "triangle", m + deg(d + 2) - deg(d), t, du, 0.1); }
            else if (sty === "rock") { const m = base + 24 + deg(d) - (cx ? 0 : 12); if (cx) { N.gl(B, m, t, du, 0.5); N.vox(B, m, t, du, 0.5); if (vr) N.gl(B, base + 24 + deg(d + 2), t, du, 0.26); } else N.vox(B, m, t, du, 0.72); }
            else { const m = base + 24 + deg(d) - (cx ? 0 : 12); N.vox(B, m, t, du, cx ? 0.3 : 0.34, true); if (cx) N.sup(B.lead, m, t, du, 0.032, 10); if (vr) N.ep(B, m + 12, t, du, 0.06); } } }
        if (sec === "solo") { const L = H.so[S.so], step2 = sty === "wave" ? 1 : 1, i0 = (sb % 8) * 16 + s * step2; let d = tok(L[i0]); if (d != null && d >= 0) { let l = 1; while (i0 + l < L.length && l < 12 && tok(L[i0 + l]) === -1) l++; if (s === 0) d = fix(d); const m = base + 12 + deg(d), du = sp * l * 0.96; if (sty === "wave") { N.sup(B.lead, m, t, du, 0.045, 8, "square"); } else { N.gl(B, m, t, du, 0.62); if (sty === "euro") N.sup(B.lead, m + 12, t, du, 0.035, 12); } } }
        if (sty === "euro") {
            const build = sec === "bridge" && last, quiet = sec === "intro" && sb < 4, brk = sec === "break";
            if (s % 4 === 0 && !(build && s >= 8) && !(brk && sb < 2)) { P("kick", 0.72); pump(0.38); } if ((s === 4 || s === 12) && !quiet && !build && !brk) { P("snare", 0.62); P("clap", 0.42); }
            if (build) P("snare", 0.18 + s * 0.032, 0.95 + s * 0.012); else if (sec === "bridge" && sb === len - 2 && s % 2 === 0) P("snare", 0.16 + s * 0.012);
            if (!brk) { if (s % 4 === 2) P("ohat", 0.36); else if (!quiet || sb >= 2) P("hat", s % 2 ? 0.2 : 0.32); if (sec === "chorus" && s % 2) P("shk", 0.22); if ((sec === "chorus" || sec === "riff") && s % 4 === 2) P("tamb", 0.2); if ((sec === "verse" || sec === "solo") && (s === 7 || s === 15) && R() < 0.6) P("snare", 0.13); }
            if (s === 0 && sb === 0 && sec !== "verse" && sec !== "intro") P("crash", 0.5); if (s === 0 && sb === 4 && (sec === "intro" || sec === "chorus")) P("crash", 0.36); if (sb % 4 === 3 && s >= 12 && sec !== "bridge" && !quiet && !brk) { P("tom", 0.6, 1.6 - (s - 12) * 0.22); if (sb % 8 === 7) P("snare", 0.2 + (s - 12) * 0.08); }
            if ((sec === "bridge" && sb === len - 2 && s === 0) || (brk && sb === 2 && s === 0)) N.riser(B, t, sp * 32);
            if (!(build && s >= 8) && !(quiet && sb < 2) && !(brk && sb < 2)) { if (s % 4 === 0 || s % 4 === 3) N.bass(B, root - 12, t, sp * 0.95, 1); else if (s % 4 === 2) N.bass(B, root, t, sp * 0.95, 1); }
            if (sec === "intro" || sec === "riff") { const rf = H.riff[S.riff], k = (sb % 2) * 16 + s, c = tok(rf[k]); if (c != null && c >= 0) { N.sup(B.lead, base + 12 + deg(cr + c), t, sp * 0.95, 0.36, 18); N.one(B.lead.c, "square", base + 24 + deg(cr + c), t, sp * 0.8, 0.13); } if (s === 0 && sb === 0 && sec === "intro") { B.leadF.frequency.cancelScheduledValues(t); B.leadF.frequency.setValueAtTime(450, t); B.leadF.frequency.exponentialRampToValueAtTime(8200, t + sp * 60); } if ([0, 6, 12].includes(s) && !quiet) for (const m of ch) N.sup(B.pad, m + 12, t, sp * 1.6, 0.045, 8); }
            if (hot && !quiet && sec !== "intro") { if (s === 0) N.g(B, "gopen", root - (root > 52 ? 12 : 0), t, sp * 5.6, 0.7); else if (s === 6 || s === 12) N.g(B, "gopen", root - (root > 52 ? 12 : 0), t, sp * (s === 6 ? 5.6 : 3.6), 0.62); else if (s % 2 === 0) N.g(B, "gmute", root - (root > 52 ? 12 : 0), t, sp * 1.4, 0.5); }   // 뒤에서 받치는 기타
            if (sec === "verse") { N.one(s % 2 ? B.lead.l : B.lead.r, "square", ch[[0, 1, 2, 1][s % 4]] + 12 + (s % 8 >= 4 ? 12 : 0), t, sp * 0.7, 0.06); if (vr && [0, 3, 6].includes(s % 8)) for (const m of ch) N.sup(B.pad, m + 12, t, sp * 1.2, 0.035, 7); }
            if ((sec === "bridge" || sec === "chorus" || sec === "solo") && s === 0) for (const m of ch) N.sup(B.pad, m + 12, t, sp * 15.5, 0.045, 10); if (sec === "chorus" && [3, 6, 10, 14].includes(s)) for (const m of ch) N.sup(B.lead, m + 24, t, sp * 0.8, 0.026, 8);
            if (brk) { if (s === 0) for (const m of [...ch, ch[0] + 12]) N.sup(B.pad, m + 12, t, sp * 15.5, 0.06, 12); if (s % 4 === 0) N.ep(B, ch[(s / 4) % 3] + 24, t, sp * 3, 0.16); }
            if (M.hot > 0.05) hitS(B.hot, s % 2 ? "shk" : "tamb", t, s % 4 === 2 ? 0.5 : 0.28); if (M.hot > 0.05 && (s % 8 === 3 || s % 8 === 6)) hitS(B.hot, "tom", t, 0.35, 1.9);
        } else if (sty === "rock") {
            const brk = sec === "break", K = sec === "chorus" ? "x...x.x.x...x.x." : sec === "verse" ? "x.....x.x.x....." : "x..x..x.x..x..x.", build = sec === "bridge" && last, cnt = sec === "intro" && sb < 2;
            if (!brk || sb >= 2) { if (!cnt && K[s] === "x" && !build) P("kickR", 0.72); if ((s === 4 || s === 12) && !build && !cnt) { P("snare", 0.78); if (sec === "chorus") P("clap", 0.2); } if (sec !== "chorus" && !build && !cnt && (s === 7 || s === 9 || s === 15) && R() < 0.5) P("snare", 0.12); }
            if (build) { P("snare", 0.25 + s * 0.035); if (s % 4 === 0) P("kickR", 0.8); } if (cnt && s % 4 === 0) P("hat", 0.5); if (!cnt && !build && s % 2 === 0) { if (sec === "chorus") P(s % 4 === 0 ? "ohat" : "ride", 0.36); else if (sec === "solo" || sec === "riff") P("ride", s % 4 ? 0.3 : 0.42); else P("hat", s % 4 ? 0.24 : 0.4); }
            if (s === 0 && ((sb === 0 && sec !== "verse") || (sec === "chorus" && sb % 4 === 0))) P("crash", 0.55); if (sb % 4 === 3 && s >= 10 && sec !== "bridge" && !cnt && !brk) P(s % 2 ? "snare" : "tom", 0.5, s % 2 ? 1 : 1.8 - (s - 10) * 0.17); if (sec === "bridge" && sb === len - 2 && s === 0) N.riser(B, t, sp * 32);
            const lo = (m) => (m > 50 ? m - 12 : m); if (sec === "chorus" || sec === "bridge" || sec === "solo") { if (s === 0 || s === 8) N.g(B, "gopen", lo(root), t, sp * 7.6, 0.85); else if (sec !== "chorus" && s % 2 === 0) N.g(B, "gmute", lo(root), t, sp * 1.5, 0.5); if (sec === "chorus" && (s === 6 || s === 14)) N.g(B, "gopen", lo(root), t, sp * 1.8, 0.6); }
            else if (!brk) { const rf = H.rriff[S.riff], k = (sb % 2) * 16 + s, c = rf[k]; if (c === "x") N.g(B, "gmute", lo(root), t, sp * 0.95, sec === "verse" ? 0.62 : 0.8); else if (tok(c) >= 0 && tok(c) != null) { let l = 1; while (rf[k + l] === "-") l++; N.g(B, sec === "verse" && c === "0" ? "gmute" : "gopen", lo(base + deg(cr + tok(c))), t, sp * l * 0.95, 0.85); } }
            else if (s % 2 === 0) N.g(B, "gmute", lo(root), t, sp * 1.4, 0.35 + sb * 0.08); if (!cnt && s % 2 === 0) N.bass(B, lo(root) - 12, t, sp * 1.85, 0.9);
            if (s === 0 && (sec === "chorus" || sec === "solo" || brk)) for (const m of ch) N.sup(B.pad, m + 12, t, sp * 15.5, 0.032, 10); if (sec === "chorus" && s % 4 === 2) for (const m of ch) N.one(B.key, "square", m + 24, t, sp * 0.8, 0.02);
            if (M.hot > 0.05) hitS(B.hot, "tamb", t, s % 4 === 2 ? 0.55 : 0.22); if (M.hot > 0.05 && s % 4 === 0) hitS(B.hot, "tom", t, 0.4, 0.9);
        } else {
            const soft = S.soft, brk = sec === "break" || sec === "intro", c7 = [...ch, base + deg(cr + 6)];
            if (!soft && !brk) { if (s === 0 || s === 8 || (s === 10 && sb % 2)) { P("kick", 0.72); pump(0.62); } if (s === 4 || s === 12) { P("gate", 0.5); if (sec === "chorus") P("clap", 0.22); } if (s % 2 === 0) P(s % 8 === 6 ? "ohat" : "hat", s % 4 === 2 ? 0.26 : 0.17); else if (sec !== "verse") P("shk", 0.13); if (sb % 4 === 3 && s >= 13) P("tom", 0.42, 1.7 - (s - 13) * 0.3); if (s === 0 && sb === 0 && sec !== "verse") P("crash", 0.28); }
            if (!(sec === "intro" && sb < 2)) { if (sec === "chorus" || sec === "solo") { if (s % 2 === 0) N.bass(B, root - 12 + (s % 4 === 2 ? 12 : 0), t, sp * 1.7, soft ? 0.5 : 0.8); } else if (s === 0 || s === 6 || s === 10) N.bass(B, root - 12, t, sp * (s ? 3.4 : 5.4), soft ? 0.5 : 0.8); }
            if (s === 0) for (const m of c7) N.sup(B.pad, m + 12, t, sp * 15.6, soft ? 0.03 : 0.036, 11); if (s === 0 || s === 7 || (s === 11 && sb % 2)) for (const m of c7) N.ep(B, m + 12, t + R() * 0.012, sp * (s ? 3 : 5), 0.085);
            if (sec !== "verse" || vr) { const ar = [0, 1, 2, 3, 2, 1, 3, 2], m = c7[ar[s % 8]] + 24; N.one(s % 2 ? B.lead.l : B.lead.r, "square", m, t, sp * 0.8, soft ? 0.018 : 0.028); }
            if (M.hot > 0.05) hitS(B.hot, "shk", t, s % 4 === 2 ? 0.5 : 0.26);
        }
    }
    const list = (k) => SONGS[k] || SONGS.euro;
    const music = {
        idx: 0, sty: "euro", count: (k) => list(k).length, name: () => (M ? M.Q.S.name : list(music.sty)[music.idx % list(music.sty).length].name),
        play(i, sty, all) { if (!ctx()) return; music.stop(); const k = SONGS[sty] ? sty : "euro", L = SONGS[k], n = L.length; music.sty = k; music.idx = ((i % n) + n) % n; const S = L[music.idx], f = k === "menu" ? "wave" : k, B = buses(S, f); for (const q of ["kick", "kickR", "snare", "gate", "clap", "hat", "ohat", "ride", "crash", "shk", "tamb", "tom", "gmute", "gopen", "glead"]) if (!(f === "wave" && /^g(mute|open|lead)$/.test(q))) smp(q);   // 미리 만들어 두기 (연주 도중 멈칫하지 않게)
            const v2 = G(22); B.lfo.connect(v2); const gate = G(0); void gate; B.vib2 = (p, at) => { const g = G(0); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.2); v2.connect(g); g.connect(p); setTimeout(() => { try { v2.disconnect(g); } catch { /* 무시 */ } }, 5000); };
            const base = 45 + S.key + (S.key > 6 ? -12 : 0); M = { Q: { S, sty: f, F: BARS[f], base, spb: 60 / S.bpm / 4 }, B, n: 0, bi: 0, t: ac.currentTime + 0.15 }; if (k === "menu") B.master.gain.value = 0.7; if (!all) M.timer = setInterval(music.pump, 40); },   // all = 시험용 (밖에서 pump 를 부름)
        hold(h) { if (!M || !ac) return; if (h) M.held = true; else if (M.held) { M.held = false; M.t = ac.currentTime + 0.12; } },
        pump() { if (!M || M.held) return; out.gain.value = muted() ? 0 : 1; if (M.t < ac.currentTime - 0.05) M.t = ac.currentTime + 0.05;
            while (M.t < ac.currentTime + 0.25) {
                if (M.cut) { if (M.n % 16 === 0) N.riser(M.B, M.t, M.Q.spb * 12); }   // 터뜨리기 직전 한 마디: 치솟는 소리만 나다가 뚝 끊김
                else step(M.Q, M.B, M.n, M.t, M.bi);
                M.n++; M.t += M.Q.spb; if (M.n % 16 === 0) { if (M.cut) { M.cut = false; hitS(M.B.drum, "crash", M.t, 0.7); } else { M.bi++; if (M.fin) { M.fin = false; const c = M.Q.F.L[M.bi]; if (!(c && c[0] === "chorus" && c[2])) { M.bi = M.Q.F.fin; M.cut = true; } } if (M.bi >= M.Q.F.L.length) M.bi = M.Q.F.loop; } } } },
        final() { if (M) M.fin = true; },   // 도착이 가까움: 다음 마디부터 온음 올린 마지막 후렴
        heat(x) { if (M) M.hot = x; if (M && ac) M.B.hot.gain.setTargetAtTime(clamp(x, 0, 1) * 0.55, ac.currentTime, 0.5); },   // 접전: 타악기 겹이 커짐
        stop() { if (M) { clearInterval(M.timer); const b = M.B; M = null; try { b.master.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => { try { b.master.disconnect(); b.rs.disconnect(); b.lfo.stop(); } catch { /* 무시 */ } }, 500); } catch { /* 무시 */ } } },
        on: () => !!M,
    };
    return { engine, loopsOn, loopsSet, loopsOff, fx, music, setVol, close() { music.stop(); loopsOff(); if (ac) { try { ac.close(); } catch { /* 무시 */ } ac = null; } } };
};
