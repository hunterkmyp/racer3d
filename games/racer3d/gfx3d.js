// games/racer3d/gfx3d.js — 3D 레이서 그래픽 (v90): 후처리(계단 현상 제거 · 빛 번짐 · 틈 그늘 · 속도 번짐 · 젖은 길 반사 · 색 보정), 빛줄기 · 비 · 눈 · 물보라 · 바퀴 자국, 하늘, 길·땅·벽·창문·나뭇잎 셰이더
//   모두 코드로 만든 것 (받아 온 그림 · 글꼴 없음). three.js 0.170 기준
"use strict";
window.R3D_GFX = function (T, renderer) {
    const U = { uN: { value: null }, uT: { value: 0 } }, V3 = (c) => { const k = new T.Color(c); return new T.Vector3(k.r, k.g, k.b); };
    // ---------------------------------------------------- 무늬 재료: 이어 붙는 잡음 그림 (R 큰 얼룩 · G 고운 알갱이 · B 가는 금)
    {
        const S = 256, d = new Uint8Array(S * S * 4); let s = 1234567; const R = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
        const lat = (n) => { const a = new Float32Array(n * n).map(R); return (x, y) => { const fx = x * n / S, fy = y * n / S, ix = Math.floor(fx), iy = Math.floor(fy); let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (i, j) => a[(j % n) * n + (i % n)]; return (q(ix, iy) * (1 - u) + q(ix + 1, iy) * u) * (1 - v) + (q(ix, iy + 1) * (1 - u) + q(ix + 1, iy + 1) * u) * v; }; };
        const L = [4, 8, 16, 32, 64].map(lat), M = [6, 12, 24, 48].map(lat), F = lat(128);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            let a = 0, w = 0; L.forEach((f, i) => { const k = Math.pow(0.55, i); a += f(x, y) * k; w += k; }); a = (a / w - 0.5) * 1.9 + 0.5;
            let r = 0; M.forEach((f, i) => { r += Math.abs(f(x, y) - 0.5) * 2 * Math.pow(0.5, i); }); r = 1 - r / 1.875;   // 산등성이 무늬 → 1 에 가까운 곳이 금
            const k = (y * S + x) * 4; d[k] = Math.max(0, Math.min(255, a * 255)); d[k + 1] = (R() * 0.6 + F(x, y) * 0.4) * 255; d[k + 2] = Math.max(0, r * 255); d[k + 3] = 255;
        }
        const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; U.uN.value = t;
    }
    // 안개: 거리에 따라 부드럽게 짙어짐 (앞은 맑고 뒤는 하늘색에 녹음)
    T.ShaderChunk.fog_fragment = T.ShaderChunk.fog_fragment.replace("float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );", "float fgd = clamp( ( vFogDepth - fogNear * 0.4 ) / ( fogFar - fogNear * 0.4 ), 0.0, 1.0 ); float fogFactor = ( 1.0 - exp( - fgd * fgd * 4.2 ) ) / 0.985;");
    // ---------------------------------------------------- 재질에 무늬 끼워 넣기 (세계 좌표 기준이라 그림을 늘려 붙인 티가 나지 않음)
    const HEAD = "varying vec3 vWP; varying vec3 vWN; uniform sampler2D uN; uniform float uT;\n#define NX(p) texture2D(uN, p)\n#define LUM(c) dot(c, vec3(.3,.59,.11))\nfloat h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n";
    function inject(m, key, o) {   // o: { vh, vb, fh, color, rough, metal, emi, normal }
        const prev = m.onBeforeCompile && m.userData.gfxK ? m.onBeforeCompile : null; m.userData.gfxK = (m.userData.gfxK || "") + "|" + key;
        m.onBeforeCompile = (sh, r) => {
            if (prev) prev(sh, r); Object.assign(sh.uniforms, U, o.uni || {});
            if (prev) { if (o.emi) sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + o.emi); return; }   // 이미 무늬를 넣은 재질: 빛만 더함
            sh.vertexShader = "varying vec3 vWP; varying vec3 vWN; uniform float uT;\n" + (o.vh || "") + "\n" + sh.vertexShader
                .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vec3 wn0 = objectNormal;\n#ifdef USE_INSTANCING\n mat3 im3 = mat3(instanceMatrix); wn0 = im3 * (wn0 / vec3(dot(im3[0], im3[0]), dot(im3[1], im3[1]), dot(im3[2], im3[2])));\n#endif\n vWN = normalize(mat3(modelMatrix) * wn0);")
                .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (o.vb || "") + "\n vec4 wp4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wp4 = instanceMatrix * wp4;\n#endif\n vWP = (modelMatrix * wp4).xyz;");
            let f = sh.fragmentShader; const after = (inc, code) => { if (code) f = f.replace("#include <" + inc + ">", "#include <" + inc + ">\n" + code); };
            after("color_fragment", o.color); after("roughnessmap_fragment", o.rough); after("metalnessmap_fragment", o.metal); after("emissivemap_fragment", o.emi);
            if (o.mask) f = f.replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.a = 1. - (" + o.mask + ");");
            if (o.normal) f = f.replace("#include <normal_fragment_begin>", o.normal); after("normal_fragment_maps", o.bump);
            sh.fragmentShader = HEAD + (o.fh || "") + "\n" + f;
        };
        const k = m.userData.gfxK; m.customProgramCacheKey = () => "r3dg" + k; return m;
    }
    const std = (o) => new T.MeshStandardMaterial({ roughness: 0.95, ...o });
    const BUMP = (amt, src) => `{ float bh = ${src}; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1); vec3 gr = sign(dt) * (dFdx(bh) * r1 + dFdy(bh) * r2); normal = normalize(abs(dt) * normal - gr * ${amt}); }`;
    // 땅: 풀밭 · 흙 · 모래 · 눈 (비탈이 급하면 바위) / 도시: 보도블록 바닥 + 군데군데 풀밭
    function ground(m, M) {
        const snow = !!(M.snow || M.surf === "snow"), city = !!M.urban;
        return inject(m, "gnd" + (city ? "c" : snow ? "s" : "g"), {
            color: `vec2 gp = vWP.xz; float ga = NX(gp / 97.).r, gb = NX(gp / 17.3 + .37).r, gc = NX(gp / 3.1).g, gd = clamp(1. - length(vViewPosition) / 90., 0., 1.);
              ${city ? `float grs = smoothstep(.55, .62, ga * .62 + gb * .38); vec2 sl = abs(fract(gp / 1.2) - .5); float jn = smoothstep(.485, .5, max(sl.x, sl.y)) * gd;
                 vec3 pv = diffuseColor.rgb * (.78 + .44 * gb) * (1. - .28 * jn) * (.93 + .14 * h21(floor(gp / 1.2)));
                 vec3 gn = vec3(LUM(diffuseColor.rgb)) * vec3(.62, .92, .34) * (.5 + .55 * gb + .5 * gc);
                 diffuseColor.rgb = mix(pv, gn, grs);`
              : `diffuseColor.rgb *= ${snow ? ".9 + .1 * ga + .08 * gb" : "(.36 + .42 * ga + .5 * gb) * (1. + (gc - .5) * .8 * (.3 + gd))"};
                 ${snow ? "" : "diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.5, 1.08, .7), smoothstep(.4, .8, NX(gp / 41. + .6).r) * .7); diffuseColor.rgb = mix(vec3(LUM(diffuseColor.rgb)), diffuseColor.rgb, .78);"}
                 float stp = 1. - smoothstep(.5, .78, abs(vWN.y)); vec3 rk = vec3(.17, .155, .135) * (.45 + .8 * NX(vec2(gp.x + gp.y, vWP.y * 2.) / 19.).r + .5 * NX(vec2(gp.x - gp.y, vWP.y) / 5.).r);
                 diffuseColor.rgb = mix(diffuseColor.rgb, rk * ${M.night ? ".7" : "1."}, stp);`}`,
            bump: BUMP(city ? ".006" : ".05", "(NX(vWP.xz / 3.1).g * .5 + NX(vWP.xz / 7.).r) * clamp(1. - length(vViewPosition) / 60., 0., 1.)"),
        });
    }
    // 눈: 그늘이 푸르게 비치고(빛이 눈 속에서 번짐) 가까운 알갱이가 반짝임
    function snowy(m, night) {
        return inject(m, "sno" + (night ? "n" : "d"), { emi: `{ vec2 sc = floor(vWP.xz * 34.); float sh = h21(sc), sv = h21(sc + floor(normalize(vViewPosition).xy * 14.)); float sn = clamp(1. - length(vViewPosition) / 26., 0., 1.);
            totalEmissiveRadiance += vec3(.85, .93, 1.) * step(.984, sh) * step(.72, sv) * sn * ${night ? ".35" : "1.1"} + diffuseColor.rgb * vec3(.012, .035, .085) * ${night ? ".5" : "1."}; }` });
    }
    // 포장길: 차선을 그림이 아니라 계산으로 그림 (가까이서 봐도 흐려지지 않음 · 실제 굵기 15cm)
    //   city: 노란 두 줄 / ow: 일방통행 흰 점선 / lanes 4: 흰 점선 차선 / plain: 선 없음(교차로 · 골목)
    const ASPH = (night, wet) => `vec2 ap = vWP.xz; float aa = NX(ap / 41.).r, ab = NX(ap / 9.7 + .21).r, ac = NX(ap / 1.9).g, ad2 = NX(ap / .63).g, near = clamp(1. - length(vViewPosition) / 45., 0., 1.);
        vec3 asp = vec3(.098, .1, .106) * (.66 + .4 * aa + .32 * ab) * (1. + (ac - .5) * .35 + (ad2 - .5) * .75 * near);
        float crk = smoothstep(.962, .985, NX(ap / 23. + .5).b) * smoothstep(.5, .66, aa) * near; asp *= 1. - .5 * crk; float wetA = ${wet ? "smoothstep(.42, .6, aa * .55 + ab * .45)" : "0."};`;
    function road(o) {
        const m = std({ roughness: 0.9, side: T.DoubleSide, ...(o.mat || {}) }), pl = !!o.plain, key = "road" + (pl ? "p" : (o.city ? "c" : "t") + (o.ow ? "w" : "") + (o.lanes === 4 ? 4 : 2)) + (o.wet ? "W" : "");
        return inject(m, key, {
            vh: pl ? "" : "attribute vec3 aR; varying vec3 vR;\n", vb: pl ? "" : "vR = aR;", fh: pl ? "" : `varying vec3 vR;
              float ln(float d, float hw) { float a = max(fwidth(d), .0001); return clamp((hw - abs(d)) / a + .5, 0., 1.) * min(1., 2. * hw / a); }
              float dsh(float s, float on, float per) { float a = max(fwidth(s), .0001), f = mod(s, per); float v = clamp(min(f, on - f) / a + .5, 0., 1.); return mix(v, on / per, clamp(a / per * 1.5, 0., 1.)); }`,
            color: ASPH(o.night, o.wet) + (pl ? "diffuseColor.rgb = asp;" : `
              float ro = vR.x, rs = vR.y, W = vR.z, lw = ${o.lanes === 4 ? "W * .25" : "W * .5"}, lc = mod(ro + W * .5, lw) - lw * .5;
              float tr0 = (abs(lc) - .78) / .26, trk = exp(-tr0 * tr0); asp *= 1. - .16 * trk * (.5 + ab); asp *= 1. - .18 * exp(-lc * lc * 9.) * smoothstep(.35, .75, ab);   // 바퀴 자국 · 가운데 기름때
              float worn = clamp(1.25 - .75 * smoothstep(.45, .85, NX(ap / 2.3 + .7).r) - .45 * ad2 * near, 0., 1.);
              float wh = ln(abs(ro) - (W * .5 - .42), .075) ${o.lanes === 4 ? "+ ln(abs(ro) - W * .25, .07) * dsh(rs, 3., 8.)" : ""} ${o.ow ? "+ ln(ro, .07) * dsh(rs, 3., 8.)" : ""};
              float ye = ${o.ow ? "0." : "ln(abs(ro) - .17, .07)"};
              asp = mix(asp, vec3(.66, .67, .66), clamp(wh, 0., 1.) * worn * .92); asp = mix(asp, vec3(.62, .37, .035), clamp(ye, 0., 1.) * worn * .95);
              diffuseColor.rgb = asp;`) + (o.wet ? "diffuseColor.rgb *= mix(.7, .42, wetA);" : ""),
            rough: `roughnessFactor = ${o.wet ? "mix(.34, .05, wetA)" : `.82 + .16 * ab ${pl ? "" : "- .2 * trk"}`};`,
            mask: o.wet ? "mix(.45, 1., wetA)" : "",   // 알파 칸 = 1 - 비치는 정도 (후처리의 반사가 읽음)
            bump: o.wet ? BUMP(".004", "NX(vWP.xz / 1.9).g * (1. - wetA) * near") : BUMP(".004", "(ad2 * .6 + ac) * near"),
        });
    }
    const roadAttr = (g, n, step, W) => { const a = []; for (let i = 0; i < n; i++) a.push(-W / 2, i * step, W, W / 2, i * step, W); g.setAttribute("aR", new T.Float32BufferAttribute(a, 3)); };
    // 콘크리트 (방호벽 · 옹벽 · 고가): 얼룩 · 빗물 자국
    function concrete(m) {
        return inject(m, "conc", { color: `vec2 cw = vec2(vWP.x + vWP.z, vWP.x - vWP.z); float ca = NX(cw / 23.).r, cb = NX(cw / 5.1 + vWP.y / 4.).r, cs = NX(vec2(cw.x / 2.7, vWP.y / 19.)).r, cg = NX(vec2(cw.x + vWP.y, cw.y - vWP.y) / 1.3).g;
            diffuseColor.rgb *= (.55 + .3 * ca + .35 * cb) * (1. + (cg - .5) * .22) * (1. - .34 * smoothstep(.5, .8, cs) * step(abs(vWN.y), .8)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.92, .9, .8), ca);`,
            rough: "roughnessFactor = .84 + .14 * cb;" });
    }
    // 지하차도 안벽: 흰 타일 + 색 띠 + 아래 검댕 (uv = 길 따라 m, 높이 m)
    function tunnel(m) {
        return inject(m, "tun", { vh: "attribute vec2 aW; varying vec2 vW;\n", vb: "vW = aW;", fh: "varying vec2 vW;\n", color: `vec2 tl = vW / vec2(.6, .3), tf = abs(fract(tl) - .5), tw = fwidth(tl); float gt = max(smoothstep(.5 - .03 - tw.x, .5 - tw.x * .5, tf.x), smoothstep(.5 - .05 - tw.y, .5 - tw.y * .5, tf.y)) * clamp(1. - max(tw.x, tw.y) * 2., 0., 1.);
            float tn = NX(vec2(vW.x / 31., vW.y / 11.)).r, inT = step(vW.y, 4.6); vec3 tc = vec3(.6, .61, .58) * (.86 + .14 * h21(floor(tl))); tc = mix(tc, vec3(.06, .22, .34), step(1.5, vW.y) * step(vW.y, 1.95)); tc = mix(tc, tc * .55, gt); tc *= .55 + .45 * smoothstep(0., 1.3, vW.y + (tn - .5) * 1.4); tc *= .75 + .4 * tn;
            vec3 cc = vec3(.3, .295, .28) * (.6 + .7 * tn); diffuseColor.rgb = mix(cc, tc, inT);`, rough: "roughnessFactor = mix(.9, .38 + .3 * tn, inT);" });
    }
    // 먼 건물 상자: 층 · 창문을 계산으로 새김 (밤에는 집집마다 다르게 불이 켜짐)
    function boxWin(m, night) {
        return inject(m, "bwin" + (night ? "n" : "d"), { vh: "attribute float aB; varying float vB;\n", vb: "vB = aB;", fh: "varying float vB;\n",   // aB = 건물이 선 땅 높이
            color: `vec3 wn = normalize(vWN); float wall = step(abs(wn.y), .5); vec2 wc = vec2(dot(vWP.xz, vec2(-wn.z, wn.x)), (vWP.y - vB)); vec2 cl = wc / vec2(2.7, 3.1), fw = fwidth(cl); vec2 id = floor(cl), f = fract(cl);
              float kF = clamp(1.35 - max(fw.x, fw.y) * 1.9, 0., 1.), hs = h21(floor(wc.xx / 41.) + floor(wn.xz * 7. + .37)), wd = mix(.27, .4, hs);
              vec2 e = clamp((vec2(wd, .3) - abs(f - vec2(.5, .55))) / max(fw, vec2(.001)) + .5, 0., 1.); float win = mix(wd * 1.2, e.x * e.y, kF) * wall * step(3.1, (vWP.y - vB));
              float bn = NX(vec2(wc.x / 37., wc.y / 29.) + hs).r, st = NX(vec2(wc.x / 4.1, wc.y / 41.)).r;
              diffuseColor.rgb *= mix(.72 + .4 * NX(vWP.xz / 13.).r, (.74 + .4 * bn) * (1. - .2 * smoothstep(.55, .85, st)), wall); diffuseColor.rgb *= 1. - .16 * wall * kF * smoothstep(.06, .0, f.y);
              diffuseColor.rgb *= mix(1., .62 + .38 * smoothstep(0., 3.4, (vWP.y - vB)), wall);
              float sh1 = wall * step((vWP.y - vB), 2.7) * step(.12, f.x) * step(.5, (vWP.y - vB)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .04, .05), sh1 * .75 * kF);
              diffuseColor.rgb = mix(diffuseColor.rgb, ${night ? "vec3(.02,.025,.035)" : "vec3(.07,.095,.125)"}, win * .92);`,
            rough: "roughnessFactor = mix(roughnessFactor, .12, win * kF);", metal: "metalnessFactor = mix(metalnessFactor, .35, win * kF);",
            emi: night ? "totalEmissiveRadiance += diffuseColor.rgb * (vec3(1., .6, .32) * .34 * exp(-(vWP.y - vB) / 9.) + vec3(.1, .09, .16) * .5) * wall; float on = h21(id + floor(wn.xz * 9. + .37) * 17.); vec3 lt = mix(vec3(1., .66, .32), vec3(.75, .88, 1.), step(.8, fract(on * 37.))); totalEmissiveRadiance += lt * win * mix(.12, step(.8, on), kF) * (.18 + .75 * pow(fract(on * 91.), 1.6)); totalEmissiveRadiance += vec3(1., .72, .42) * sh1 * kF * step(.6, h21(id + 3.)) * .5;" : "" });
    }
    // 실사 건물 그림(facMat): 어두운 유리 칸이 하늘을 비춤
    const GLASS = { rough: "float gl0 = (1. - smoothstep(.1, .26, LUM(sampledDiffuseColor.rgb))) * step(.5, 1. - vFac.z) * smoothstep(.0, .06, sampledDiffuseColor.b + .06 - sampledDiffuseColor.r * .8); roughnessFactor = mix(roughnessFactor, .1, gl0);", metal: "metalnessFactor = mix(metalnessFactor, .5, gl0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .24, .29), gl0 * .6);" };
    // ---------------------------------------------------- 나무: 잎 뭉치 판을 둥글게 모음 (빛은 공처럼 부드럽게)
    let s2 = 99; const R2 = () => ((s2 = (Math.imul(s2, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
    const cvT = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
    let TX = null;
    function leafTex() {
        if (TX) return TX; const leaf = (g, x, y, r, a, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.62, r, 0); g.quadraticCurveTo(0, r * 0.62, -r, 0); g.fill(); g.strokeStyle = `rgba(0,0,0,.18)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore(); };
        const L = cvT(256, 256, (g) => { for (let k = 0; k < 330; k++) { const a = R2() * 6.283, q = Math.pow(R2(), 0.62) * 112; leaf(g, 128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 9 + R2() * 7, R2() * 6.283, 120 + (k / 330) * 110 + R2() * 25 | 0); } });
        const N = cvT(256, 256, (g) => { g.lineCap = "round"; for (let b = 0; b < 15; b++) { const a = (b / 14 - 0.5) * 1.5, len = 235 - Math.abs(a) * 60; for (let t = 0.06; t < 1; t += 0.022) { const x = 128 + Math.sin(a) * t * len, y = 6 + Math.cos(a) * t * len, v = 105 + t * 95 + R2() * 45 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.1; for (const sd of [-1, 1]) { const an = a + sd * (0.65 + R2() * 0.35), l = 17 * (1 - t * 0.45); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(an) * l, y + Math.cos(an) * l); g.stroke(); } } } });
        const G = cvT(128, 128, (g) => { for (let k = 0; k < 60; k++) { const x = 10 + R2() * 108, h = 50 + R2() * 70, b = (R2() - 0.5) * 34, v = 120 + R2() * 130 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 2.4, 128); g.quadraticCurveTo(x + b * 0.3, 128 - h * 0.6, x + b, 128 - h); g.quadraticCurveTo(x + b * 0.4 + 2, 128 - h * 0.5, x + 2.4, 128); g.fill(); } });
        return (TX = { L, N, G });
    }
    function cards(list) { const P = [], N = [], UV = [], C = [], I = []; for (const c of list) { const b = P.length / 3; c.p.forEach((p, i) => { P.push(...p); const n = c.n[i] || c.n[0], l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); const v = Array.isArray(c.c) ? c.c[i] : c.c; C.push(v, v, v); }); UV.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
    function crown(n) {   // 지름 1 공 자리 (가지 뭉치 몇 개로 울퉁불퉁하게)
        const L = [], bl = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * 6.283 * 1.9 + R2(), y = -0.2 + k / 6 * 0.44; return [Math.cos(a) * 0.23 * (1 - Math.abs(y)), y, Math.sin(a) * 0.23 * (1 - Math.abs(y)), 0.2 + R2() * 0.07]; });
        for (let k = 0; k < n; k++) { const B = bl[k % 7]; let x, y, z, l; do { x = R2() * 2 - 1; y = R2() * 2 - 1; z = R2() * 2 - 1; l = Math.hypot(x, y, z); } while (l > 1 || l < 0.35); x = B[0] + x / l * B[3]; y = B[1] + y / l * B[3] * 0.9; z = B[2] + z / l * B[3];
            const s = 0.135 + R2() * 0.05, q = new T.Quaternion().setFromEuler(new T.Euler(R2() * 6.28, R2() * 6.28, R2() * 6.28)), ax = new T.Vector3(s, 0, 0).applyQuaternion(q), ay = new T.Vector3(0, s, 0).applyQuaternion(q), ps = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + ax.x * a + ay.x * b, y + ax.y * a + ay.y * b, z + ax.z * a + ay.z * b]);
            L.push({ p: ps, n: ps.map((p) => [p[0], p[1] + 0.12, p[2]]), c: 0.5 + 0.5 * Math.min(1, Math.max(0, (y + 0.42) / 0.8)) + (R2() - 0.5) * 0.16 }); }
        return cards(L);
    }
    function needle() {   // 침엽수: 층마다 처진 가지 (밑변 지름 1 · 높이 1 고깔 자리)
        const L = []; for (let t = 0; t < 9; t++) { const f = t / 8, y = -0.46 + f * 0.86, r = 0.56 * (1 - f) + 0.07, m = t < 5 ? 7 : 5; for (let k = 0; k < m; k++) { const a = (k + (t % 2) * 0.5 + R2() * 0.3) / m * 6.283, ca = Math.cos(a), sa = Math.sin(a), w = r * 0.62, y0 = y + 0.12, y1 = y - 0.06 - R2() * 0.03, pt = (d, s, yy) => [ca * d - sa * s, yy, sa * d + ca * s]; L.push({ p: [pt(0.01, -w * 0.9, y0), pt(0.01, w * 0.9, y0), pt(r, w, y1), pt(r, -w, y1)].map((p) => p), n: [[ca * 0.3, 0.9, sa * 0.3], [ca * 0.3, 0.9, sa * 0.3], [ca, 0.6, sa], [ca, 0.6, sa]], c: [0.35, 0.35, 0.75 + f * 0.3, 0.75 + f * 0.3] }); } } return cards(L);
    }
    function tuft() { const L = []; for (let k = 0; k < 4; k++) { const a = k / 4 * 3.1416 + 0.2, c = Math.cos(a) * 0.62, s = Math.sin(a) * 0.62; L.push({ p: [[-c, -0.5, -s], [c, -0.5, s], [c, 0.5, s], [-c, 0.5, -s]], n: [[0, 1, 0]], c: [0.4, 0.4, 1.05, 1.05] }); } return cards(L); }
    const geoC = {}, geo = (k) => geoC[k] || (geoC[k] = k === "leaf" ? crown(70) : k === "needle" ? needle() : tuft());
    function leafMat(kind) {
        const t = leafTex(), m = std({ map: kind === "needle" ? t.N : kind === "tuft" ? t.G : t.L, alphaTest: 0.36, side: T.DoubleSide, vertexColors: true, roughness: 0.82 }); m.alphaToCoverage = false;
        return inject(m, "leaf" + kind, { vb: `#ifdef USE_INSTANCING\n transformed.xz += vec2(sin(uT * 1.7 + instanceMatrix[3].x), cos(uT * 1.3 + instanceMatrix[3].z)) * .012 * (position.y + .5) + sin(uT * 4.1 + position.x * 17. + instanceMatrix[3].z) * .004;\n#endif`,
            color: "diffuseColor.rgb *= 1.35; float tv = NX(vWP.xz / 31.).r; diffuseColor.rgb *= mix(vec3(.82, .9, .8), vec3(1.12, 1.06, .9), tv);", normal: "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;",
            emi: "totalEmissiveRadiance += diffuseColor.rgb * .05;" });
    }
    // ---------------------------------------------------- 물: 잔물결 + 하늘 반사
    function water(m, night) {
        return inject(m, "wat" + (night ? "n" : "d"), { bump: `{ float wf = clamp(1. - length(vViewPosition) / 700., .06, 1.); vec2 w1 = NX(vWP.xz / 23. + uT * vec2(.011, .007)).rg - .5, w2 = NX(vWP.zx / 7.1 - uT * vec2(.017, .02)).rg - .5; vec3 wnr = normalize(vec3((w1.x + w2.x * .6) * .3 * wf, 1., (w1.y * .35 + w2.x * .5) * .3 * wf)); normal = normalize((viewMatrix * vec4(wnr, 0.)).xyz); }`, rough: "roughnessFactor = .07;" });
    }
    // ---------------------------------------------------- 하늘: 구름은 한 번만 구워 두고(그리는 부담 없음) 색 · 해 · 별은 그때그때
    const NOI = `float hs(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
      float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }`;
    const fsG = new T.PlaneGeometry(2, 2), fsC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
    const fsQ = new T.Mesh(fsG, null), fsS = new T.Scene(); fsQ.frustumCulled = false; fsS.add(fsQ);
    const pass = (mat, rt) => { fsQ.material = mat; renderer.setRenderTarget(rt); renderer.render(fsS, fsC); };
    const fsM = (frag, uni, o) => new T.ShaderMaterial({ vertexShader: fsV, fragmentShader: "varying vec2 vUv;\n#define TL(s, u) textureLod(s, u, 0.)\n" + frag.replace(/\btexture2D\(/g, "TL("),   /* 화면 효과 그림은 작은 단계(mipmap)가 없음 → 반복문 안에서도 안전하게 읽음 */ uniforms: uni, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...(o || {}) });
    function sky(M, sunDir) {
        const seed = ((M.sky ^ M.fog) & 255) / 17, cov = M.rain ? 0.36 : M.snow ? 0.4 : M.fogF < 250 && !M.night ? 0.38 : M.night ? 0.52 : 0.54, sd = sunDir.clone().normalize(), dayF = M.night ? 0 : 1;
        const rt = new T.WebGLRenderTarget(4096, 1024, { depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter, wrapS: T.RepeatWrapping });
        const bk = fsM(NOI + `uniform vec3 uS; uniform float uSeed, uCov; void main(){ float az = vUv.x * 6.28318, el = vUv.y * vUv.y * 1.5708; vec3 d = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az)); vec2 p = d.xz / (d.y + .16) * 1.15 + uSeed;
            vec2 w = vec2(fb(p * 1.3 + 3.1), fb(p * 1.3 + 9.7)); float n = fb(p + w * .55), n2 = fb(p + w * .55 + normalize(uS.xz + .001) * .16); float a = smoothstep(uCov, uCov + .2, n); float l = clamp(.62 + (n - n2) * 3.2 - (n - uCov) * .9, 0., 1.); float ci = smoothstep(.5, .85, fb(p * vec2(.5, 2.4) + 20.)) * .3; gl_FragColor = vec4(a, l, ci, 1.); }`, { uS: { value: sd }, uSeed: { value: seed }, uCov: { value: cov } });
        const old = renderer.getRenderTarget(); pass(bk, rt); renderer.setRenderTarget(old); bk.dispose();
        const uni = { uC: { value: rt.texture }, uTop: { value: V3(M.sky) }, uHor: { value: V3(M.fog) }, uSun: { value: V3(M.sun) }, uS: { value: sd }, uDay: { value: dayF }, uLow: { value: M.low ? 1 : 0 }, uStar: { value: M.night && !M.rain && !M.snow ? 1 : 0 }, uCity: { value: M.urban && M.night ? 1 : 0 }, uGnd: { value: V3(M.fog) }, uDisc: { value: 1 } };
        const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, uniforms: uni, vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; }",
            fragmentShader: NOI + `varying vec3 vD; uniform sampler2D uC; uniform vec3 uTop, uHor, uSun, uS, uGnd; uniform float uDay, uLow, uStar, uCity, uDisc;
            void main(){ vec3 d = normalize(vD); d.y = clamp(d.y, -1., 1.); float h = max(d.y, 0.); vec3 top = uTop * mix(1.5, mix(.62, .8, uLow), uDay); vec3 c = mix(uHor * mix(1.6, 1., uDay), top, 1. - pow(1. - h, mix(5., 4., uDay)));
              float s = max(dot(d, uS), 0.); c += uSun * uDay * (pow(s, 6.) * .2 * (1. + uLow) * (1. - h) + pow(s, 48.) * .35 + pow(s, 400.) * .8);
              c += vec3(.5, .24, .12) * uCity * pow(1. - h, 9.) * .22;
              if (uStar > .5 && d.y > 0.) { vec2 g = vec2(atan(d.z, d.x) * 90., asin(d.y) * 110.), i = floor(g); float r = hs(i + 5.); vec2 o = fract(g) - .5 - (vec2(hs(i + 1.7), hs(i + 8.3)) - .5) * .7; float cs = cos(asin(d.y)); o.x *= cs; c += vec3(.85, .92, 1.) * step(.93, r) * smoothstep(.09, .0, length(o)) * (.3 + 2.2 * pow(fract(r * 91.), 3.)) * smoothstep(.02, .3, d.y);
                vec3 md = normalize(vec3(-.55, .5, .62)); float m = dot(d, md); c += vec3(1., .96, .86) * smoothstep(.99955, .9997, m) * 2.4 + vec3(.3, .36, .5) * pow(max(m, 0.), 220.) * .35; }
              c += uSun * uDay * uDisc * smoothstep(.99965, .99985, dot(d, uS)) * 14.;
              vec4 k = d.y > 0. ? texture2D(uC, vec2(fract(atan(d.z, d.x) / 6.28318 + 1.), sqrt(asin(clamp(d.y, 0., 1.)) / 1.5708))) : vec4(0.);
              float fd = smoothstep(.015, .2, h); vec3 lit = mix(uTop * .45 + uHor * .3, uSun * mix(1.15, 1.3, uLow), k.g) * uDay + (1. - uDay) * mix(uHor * 1.1, uHor * 2.4 + vec3(.035, .042, .06), k.g); lit += uSun * uDay * pow(s, 12.) * (1. - k.r * .6) * .7;
              c = mix(c, lit, k.r * fd * mix(.85, .92, uDay)); c = mix(c, lit * 1.05, k.b * fd * (1. - k.r) * uDay);
              c = mix(uHor, c, smoothstep(0., .03, h)); if (d.y < 0.) c = mix(uHor, uGnd, clamp(-d.y * 4., 0., 1.)); gl_FragColor = vec4(c, 1.); }` });
        const mesh = new T.Mesh(new T.SphereGeometry(700, 48, 24), mat); mesh.renderOrder = -10; mesh.frustumCulled = false;
        // 반사판: 같은 하늘로 구움 (차 · 유리 · 물에 구름이 비침)
        const es = new T.Scene(), em = new T.Mesh(new T.SphereGeometry(50, 48, 24), mat); es.add(em); uni.uDisc.value = 0; uni.uGnd.value = V3(M.grass).multiplyScalar(M.night ? 0.6 : 0.45); const pm = new T.PMREMGenerator(renderer), er = pm.fromScene(es, 0.008); pm.dispose(); em.geometry.dispose(); uni.uDisc.value = 1; uni.uGnd.value = V3(M.fog);
        return { mesh, env: er.texture, rt: { dispose() { er.dispose(); rt.dispose(); } } };
    }
    function studio() {   // 차 고르는 화면: 조명 판 여러 장이 차에 비침
        const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(40, 16, 12), new T.MeshBasicMaterial({ color: 0x11141b, side: T.BackSide })));
        const P = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
        P(16, 5, 0, 11, 0, 0xffffff, 7); P(3, 9, -13, 4, 7, 0xbfd8ff, 5); P(3, 9, 13, 4, 5, 0xffe2c0, 5); P(14, 1.2, 0, 3, -14, 0xffffff, 6); const f = new T.Mesh(new T.CircleGeometry(38, 24), new T.MeshBasicMaterial({ color: 0x1b1e25 })); f.rotation.x = -Math.PI / 2; f.position.y = -1; s.add(f);
        const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.02); pm.dispose(); s.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); return { env: rt.texture, rt };
    }
    // ---------------------------------------------------- 후처리
    const okHF = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
    const P = { on: false, w: 0, h: 0, ao: false, rt: null, B: [], aoR: null };
    const hf = (w, h, o) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...(o || {}) });
    const uv0 = () => ({ value: null }), tx = () => ({ value: new T.Vector2() });
    const mDown = fsM(`uniform sampler2D a; uniform vec2 t; uniform float first, thr; vec3 S(vec2 o){ vec3 q = texture2D(a, vUv + o * t).rgb; return q.r >= 0. && q.g >= 0. && q.b >= 0. ? min(q, vec3(24.)) : vec3(0.); }
        void main(){ vec3 c = S(vec2(0.)) * 4. + S(vec2(-1., -1.)) + S(vec2(1., -1.)) + S(vec2(-1., 1.)) + S(vec2(1., 1.)); c /= 8.; if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(thr, thr * 2.2, l); } gl_FragColor = vec4(c, 1.); }`, { a: uv0(), t: tx(), first: { value: 0 }, thr: { value: 1 } });
    const mUp = fsM(`uniform sampler2D a; uniform vec2 t; void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(a, vUv + vec2(x, y) * t).rgb * float((2 - abs(x)) * (2 - abs(y))); gl_FragColor = vec4(c / 16., 1.); }`, { a: uv0(), t: tx() }, { blending: T.AdditiveBlending, transparent: true });
    const mAO = fsM(`uniform sampler2D dT; uniform vec2 t, pj; uniform float n, f; float Z(vec2 u){ float d = texture2D(dT, u).x; return n * f / (f - d * (f - n)); } vec3 Q(vec2 v){ vec2 u = (floor(v / t) + .5) * t; return vec3((u * 2. - 1.) * pj, -1.) * Z(u); }
        void main(){ vec3 p = Q(vUv); if (-p.z > 90.) { gl_FragColor = vec4(1.); return; } vec2 t2 = t * 2.; vec3 px = Q(vUv + vec2(t2.x, 0.)) - p, mx = p - Q(vUv - vec2(t2.x, 0.)), py = Q(vUv + vec2(0., t2.y)) - p, my = p - Q(vUv - vec2(0., t2.y)); vec3 nn = normalize(cross(abs(px.z) < abs(mx.z) ? px : mx, abs(py.z) < abs(my.z) ? py : my));
          float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.28318, o = 0., R = 1.1; vec2 rs = R / (-p.z) / pj * .5; for (int i = 0; i < 10; i++) { float r = (float(i) + .6) / 10., a = a0 + float(i) * 2.39996; vec3 v = Q(vUv + vec2(cos(a), sin(a)) * r * min(rs, vec2(.12))) - p; float l2 = dot(v, v); o += max(0., dot(v, nn) - .0035 * -p.z - .022) / (l2 + .06) * smoothstep(R * R * 2.2, 0., l2); }
          float ao = clamp(1. - o * .2, 0., 1.); gl_FragColor = vec4(vec3(mix(ao, 1., smoothstep(45., 90., -p.z))), 1.); }`, { dT: uv0(), t: tx(), pj: tx(), n: { value: 0.3 }, f: { value: 900 } });
    // 젖은 길 반사 (절반 크기): 화면에 보이는 차 · 등불을 길 위에서 되짚어 비춤. 길이 알파 칸에 적어 둔 곳만 계산
    const VZ = "float Z(vec2 u){ float d = texture2D(dT, u).x; return n * f / (f - d * (f - n)); } vec3 Q(vec2 u){ return vec3((u * 2. - 1.) * pj, -1.) * Z(u); }";
    const mRef = fsM(`uniform sampler2D a, dT; uniform vec2 t, pj; uniform vec3 up; uniform float n, f, tm; ${VZ}
        void main(){ gl_FragColor = vec4(0.); float k = clamp(1. - texture2D(a, vUv).a, 0., 1.); if (k < .05) return; vec3 p = Q(vUv); if (-p.z > 110.) return;
          vec2 g = gl_FragCoord.xy; float j = fract(52.9829189 * fract(dot(g, vec2(.06711056, .00583715))));
          vec3 v = normalize(p), dx = Q(vUv + vec2(t.x * 2., 0.)) - Q(vUv - vec2(t.x * 2., 0.)), dy = Q(vUv + vec2(0., t.y * 2.)) - Q(vUv - vec2(0., t.y * 2.)), nn = normalize(cross(dx, dy)); if (dot(nn, up) < .96) nn = up;
          vec3 r = normalize(reflect(v, normalize(nn + (j - .5) * .035 * v))); float c = clamp(dot(-v, nn), 0., 1.), F = .16 + .84 * pow(1. - c, 3.); if (r.z > .2) return;
          float s = .12 + j * .12, st = .16; for (int i = 0; i < 34; i++) { vec3 q = p + nn * .03 + r * s; if (q.z > -n) return; vec2 u = q.xy / (-q.z) / pj * .5 + .5; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return;
            float dz = -q.z - Z(u); if (dz > 0. && dz < st * 1.6 + .35) { vec4 h = texture2D(a, u); if (h.a < .6) { s += st; st *= 1.16; continue; }
              vec2 e = smoothstep(vec2(0.), vec2(.08), u) * smoothstep(vec2(0.), vec2(.08), 1. - u); float A = k * F * e.x * e.y * smoothstep(110., 60., -p.z) * smoothstep(60., 25., s); gl_FragColor = vec4(min(h.rgb, vec3(7.)) * A, A); return; }
            s += st; st *= 1.16; } }`, { a: uv0(), dT: uv0(), t: tx(), pj: tx(), up: { value: new T.Vector3(0, 1, 0) }, n: { value: 0.3 }, f: { value: 900 } });
    const MBN = 6, m4s = () => ({ value: Array.from({ length: MBN }, () => new T.Matrix4()) });
    const mFin = fsM(`uniform sampler2D a, b, o, dT, rf; uniform vec2 t, ot, rt2, pj; uniform float exp0, blm, aoK, vig, sat, tm, mbK, mbR, rfK, n, f, spd, uT; uniform vec3 tint; uniform mat4 mA, mB, cI[${MBN}], cB[${MBN}]; uniform int cN; ${VZ}
        bool inC(vec4 p, int i){ vec3 q = abs((cI[i] * p).xyz - vec3(0., .95, 0.)); return q.x < 1.15 && q.y < .84 && q.z < 2.6; }
        // 속도 번짐: 점마다 지난 순간 있던 자리를 구해 그 사이를 섞음. 차는 차의 움직임으로 따로 구해 또렷하게 남김
        vec3 blur(vec2 u){ vec3 c0 = texture2D(a, u).rgb, res = c0; if (mbK > 0.) { vec4 p = vec4(Q(u), 1.), A = mA * p, B = mB * p; bool own = false; for (int i = 0; i < ${MBN}; i++) { if (i >= cN) break; if (inC(p, i)) { if (i == 0) own = true; else B = cB[i] * p; break; } }
            if (!own && B.w >= .05 && A.w >= .05) { vec2 v = (A.xy / A.w - B.xy / B.w) * .5 * mbK; float l = length(v * vec2(1., t.x / t.y)); if (l >= t.x * .8) { v *= min(1., .05 / l);
            float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5, w = 1.; vec3 s = c0; for (int i = 0; i < 9; i++) { vec2 q = u + v * ((float(i) + .5 + j) / 9. - .5); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue; if (cN > 0 && inC(vec4(Q(q), 1.), 0)) continue; s += min(texture2D(a, q).rgb, vec3(24.)); w += 1.; } res = s / w; } } }
          else if (mbR > 0.) { vec2 d = u - vec2(.5, .55); float k = smoothstep(.27, .62, length(d)) * mbR; if (k > .002) { vec3 s = c0; for (int i = 1; i < 6; i++) s += texture2D(a, u - d * k * float(i) / 5.).rgb; res = s / 6.; } } return res; }
        vec3 aces(vec3 c){ const mat3 A = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777), B = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); c = A * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(B * c, 0., 1.); }
        void main(){ vec3 c = blur(vUv);
          // 속도감: 화면 가장자리만 가운데에서 바깥으로 번짐 (내 차는 남김)
          vec2 cen = vec2(.5, .55), dd = (vUv - cen) * vec2(t.y / t.x, 1.); float rr = length(dd) / length(vec2(.5 * t.y / t.x, .55));
          if (spd > 0.) { float k = smoothstep(.42, 1., rr) * spd; if (k > .002 && !(cN > 0 && mbK > 0. && inC(vec4(Q(vUv), 1.), 0))) { vec3 s = c; for (int i = 1; i < 6; i++) s += min(texture2D(a, vUv - (vUv - cen) * k * .07 * float(i) / 5.).rgb, vec3(24.)); c = mix(c, s / 6., k); } }
          if (aoK > 0.) { float q = 0.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) q += texture2D(o, vUv + (vec2(x, y) - 1.5) * ot).r; float l = dot(c, vec3(.3, .59, .11)); c *= mix(1., q / 16., aoK * (1. - smoothstep(.8, 2., l))); }
          if (rfK > 0.) { vec4 r = vec4(0.); float w = 0.; for (int y = -4; y <= 4; y++) { float g = exp(-float(y * y) * .11); r += (texture2D(rf, vUv + vec2(.5, float(y) * 1.7) * rt2) + texture2D(rf, vUv + vec2(-.5, float(y) * 1.7) * rt2)) * g; w += g * 2.; } r /= w; c = c * (1. - r.a * .55) + r.rgb * rfK; }
          c += texture2D(b, vUv).rgb * blm; c *= exp0 / .6 * tint; c = aces(c); float L = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(L), c, sat);
          if (spd > 0.) { float an = (atan(dd.y, dd.x + 1e-5) / 6.28318 + .5) * 140., id = floor(an), h1 = fract(sin(id * 12.9898) * 43758.5453), h2 = fract(sin(id * 78.233) * 12345.678), ph = fract(rr * 1.6 - uT * (2.5 + floor(h2 * 4.) * .5) + h2 * 7.);   // 속도선: 가운데에서 바깥으로 흐르는 가는 빛줄
            c += vec3(.75, .82, 1.) * (step(.8, h1) * (1. - smoothstep(.06, .3, abs(fract(an) - .5))) * smoothstep(0., .5, ph) * (1. - smoothstep(.5, .75, ph)) * smoothstep(.45, .95, rr) * spd * .75); }
          vec2 q = vUv - .5; c *= 1. - vig * smoothstep(.18, .62, dot(q, q) * 1.35); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(.0031308, c));
          c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`, { a: uv0(), b: uv0(), o: uv0(), t: tx(), ot: tx(), exp0: { value: 0.82 }, blm: { value: 0.1 }, aoK: { value: 0 }, vig: { value: 0.25 }, sat: { value: 1.08 }, tint: { value: new T.Vector3(1, 1, 1) }, dT: uv0(), rf: uv0(), rt2: tx(), pj: tx(), mbK: { value: 0 }, mbR: { value: 0 }, rfK: { value: 0 }, n: { value: 0.3 }, f: { value: 900 }, spd: { value: 0 }, uT: U.uT, mA: { value: new T.Matrix4() }, mB: { value: new T.Matrix4() }, cI: m4s(), cB: m4s(), cN: { value: 0 } });
    function free() { for (const r of [P.rt, P.aoR, P.rfR, ...P.B]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } P.rt = P.aoR = P.rfR = null; P.B = []; P.w = 0; }
    function size(w, h, lv) {   // lv 0 후처리 없음 · 1 번짐만 · 2 이상 틈 그늘까지
        P.on = lv > 0 && okHF; if (!P.on) { free(); return; } const ao = lv > 1; if (P.rt && P.w === w && P.h === h && P.ao === ao) return; free(); P.w = w; P.h = h; P.ao = ao;
        const dt = ao ? new T.DepthTexture(w, h, T.UnsignedIntType) : null; P.rt = hf(w, h, { depthBuffer: true, samples: 4, ...(dt ? { depthTexture: dt } : {}) });
        let bw = w >> 1, bh = h >> 1; for (let i = 0; i < 6 && bh > 6; i++) { P.B.push(hf(bw, bh)); bw >>= 1; bh >>= 1; } if (ao) P.aoR = new T.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false });
    }
    // 속도 번짐 재료: 흔들림을 뺀 카메라와 차들의 지난 자리. 화면이 1초에 몇 장이든 번지는 길이가 같게 시간으로 나눔
    const MV = { on: false, k: 0, v: 0, has: false, V0: new T.Matrix4(), V1: new T.Matrix4(), cars: [], n: 0 }, _a = new T.Matrix4(), _b = new T.Matrix4(), _c = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Vector3();
    function motion(view, cars, dt, v, on) {   // view: 카메라 자리 행렬(matrixWorld) · cars: 차 모형들 (0번 = 내 차)
        MV.v = v; if (!on || !(dt > 1e-4)) { MV.on = false; if (!on) MV.has = false; return; }
        const cut = !MV.has || _p.setFromMatrixPosition(view).distanceTo(_q.setFromMatrixPosition(MV.V1)) > 6; MV.V0.copy(cut ? view : MV.V1); MV.V1.copy(view); MV.has = true; MV.k = Math.min(5, 1 / 55 / dt); MV.n = 0;
        for (const m of cars) { m.updateMatrixWorld(); const u = m.userData; if (!u.mv1) { u.mv1 = m.matrixWorld.clone(); u.mv0 = u.mv1.clone(); } if (cut || u.mvF !== MV.f) u.mv0.copy(m.matrixWorld); else u.mv0.copy(u.mv1); u.mv1.copy(m.matrixWorld); u.mvF = (MV.f || 0) + 1; if (MV.n < MBN && m.visible !== false) MV.cars[MV.n++] = m; }
        MV.f = (MV.f || 0) + 1; MV.on = !cut;
    }
    function setMotion(cam) {
        const f = mFin.uniforms, on = MV.on && !!P.ao; f.mbK.value = on ? MV.k : 0; f.mbR.value = MV.on && !P.ao ? Math.min(0.05, Math.max(0, MV.v - 12) * 0.0016) : 0; if (!on) return;
        cam.updateMatrixWorld(); _a.copy(MV.V1).invert().multiply(cam.matrixWorld); f.mA.value.multiplyMatrices(cam.projectionMatrix, _a);
        _b.copy(MV.V0).invert(); _c.multiplyMatrices(cam.projectionMatrix, _b); _a.copy(_b).multiply(cam.matrixWorld); f.mB.value.multiplyMatrices(cam.projectionMatrix, _a);
        f.cN.value = MV.n; for (let i = 0; i < MV.n; i++) { const m = MV.cars[i]; _a.copy(m.matrixWorld).invert().multiply(cam.matrixWorld); f.cI.value[i].copy(_a); f.cB.value[i].copy(_b).multiply(m.userData.mv0).multiply(_a).premultiply(cam.projectionMatrix); }
    }
    const look = { exp: 0.82, bloom: 0.1, thr: 1, vig: 0.25, sat: 1.08, ao: 0.9 };
    function render(scene, cam) {
        if (!P.on || !P.rt) { renderer.setRenderTarget(null); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = look.exp; renderer.render(scene, cam); return; }
        const ac = renderer.autoClear; renderer.setRenderTarget(P.rt); renderer.render(scene, cam); const info = { ...renderer.info.render };
        renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
        let src = P.rt; P.B.forEach((r, i) => { mDown.uniforms.a.value = src.texture; mDown.uniforms.t.value.set(1 / src.width, 1 / src.height); mDown.uniforms.first.value = i ? 0 : 1; mDown.uniforms.thr.value = look.thr; pass(mDown, r); src = r; });
        for (let i = P.B.length - 1; i > 0; i--) { mUp.uniforms.a.value = P.B[i].texture; mUp.uniforms.t.value.set(1 / P.B[i].width, 1 / P.B[i].height); pass(mUp, P.B[i - 1]); }
        if (P.ao) { const u = mAO.uniforms; u.dT.value = P.rt.depthTexture; u.t.value.set(1 / P.w, 1 / P.h); const th = Math.tan(cam.fov * Math.PI / 360); u.pj.value.set(th * cam.aspect, th); u.n.value = cam.near; u.f.value = cam.far; pass(mAO, P.aoR); mFin.uniforms.o.value = P.aoR.texture; mFin.uniforms.ot.value.set(1 / P.aoR.width, 1 / P.aoR.height); }
        setMotion(cam); const tq = Math.tan(cam.fov * Math.PI / 360);
        if (P.ao && look.wet) {
            if (!P.rfR) P.rfR = hf(P.w >> 1, P.h >> 1); const u = mRef.uniforms; u.a.value = P.rt.texture; u.dT.value = P.rt.depthTexture; u.t.value.set(1 / P.w, 1 / P.h); u.pj.value.set(tq * cam.aspect, tq); u.n.value = cam.near; u.f.value = cam.far; u.up.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); pass(mRef, P.rfR);
            mFin.uniforms.rf.value = P.rfR.texture; mFin.uniforms.rt2.value.set(1 / P.rfR.width, 1 / P.rfR.height); mFin.uniforms.rfK.value = look.wet; } else mFin.uniforms.rfK.value = 0;
        { const u = mFin.uniforms; u.dT.value = P.rt.depthTexture; u.t.value.set(1 / P.w, 1 / P.h); u.pj.value.set(tq * cam.aspect, tq); u.n.value = cam.near; u.f.value = cam.far; }
        const f = mFin.uniforms; f.a.value = P.rt.texture; f.b.value = P.B[0].texture; f.exp0.value = look.exp; f.blm.value = look.bloom; f.aoK.value = P.ao ? look.ao : 0; f.vig.value = look.vig; f.sat.value = look.sat; f.spd.value = look.spd || 0;
        pass(mFin, null); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = true; Object.assign(renderer.info.render, { calls: info.calls, triangles: info.triangles });
    }
    // ---------------------------------------------------- 공기 속 효과
    // 빛줄기: 전조등(앞으로) · 가로등(아래로). 안개 · 비 · 눈일수록 진함. 길이 1 · 끝 반지름 1 고깔
    let bG = null; const beamGeo = () => { if (bG) return bG; const g = new T.CylinderGeometry(1, 0.06, 1, 28, 1, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); return (bG = g); };
    const beamMat = (col, k, M) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { c: { value: V3(col).multiplyScalar(k) }, uT: U.uT, far: { value: M.fogF } },
        vertexShader: `varying float vT; varying vec3 vP, vC; void main(){ vT = position.z; vec4 p = vec4(position, 1.), c0 = vec4(0., 0., position.z, 1.);
          #ifdef USE_INSTANCING
          p = instanceMatrix * p; c0 = instanceMatrix * c0;
          #endif
          p = modelViewMatrix * p; vP = p.xyz; vC = p.xyz - (modelViewMatrix * c0).xyz; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `varying float vT; varying vec3 vP, vC; uniform vec3 c; uniform float far; void main(){ float e = abs(dot(normalize(vC), normalize(vP))), a = pow(e, 2.2) * pow(max(0., 1. - vT), 1.6) * smoothstep(0., .04, vT) * smoothstep(.5, 3., -vP.z) * (1. - smoothstep(far * .4, far, -vP.z)); gl_FragColor = vec4(c * a, 1.); }` });
    // 비 · 눈: 세상에 붙어 있어 달리면 뒤로 흘러감 (비 = 속도만큼 기운 줄 · 눈 = 둥근 송이). 움직임은 그래픽 장치가 계산
    function fall(M) {
        const snow = !!M.snow, N = snow ? 1800 : 1500, S = snow ? 44 : 36, p = [], e = []; for (let i = 0; i < N; i++) { const a = [R2() * S, R2() * S, R2() * S]; p.push(...a); e.push(0); if (!snow) { p.push(...a); e.push(1); } }
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("e", new T.Float32BufferAttribute(e, 1));
        const u = { o: { value: new T.Vector3() }, d: { value: new T.Vector3(0, -0.4, 0) }, c: { value: V3(snow ? (M.night ? 0xa8b4cc : 0xffffff) : 0x9db0cc) }, uT: U.uT, al: { value: snow ? 0.85 : M.night ? 0.3 : 0.4 }, px: { value: 600 } };
        const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: u, vertexShader: `attribute float e; uniform vec3 o, d; uniform float uT, px; varying float vA; void main(){ vec3 p = position + o; ${snow ? "p.x += sin(uT * 1.3 + position.y) * .5; p.z += cos(uT * 1.1 + position.x) * .5;" : ""} p = mod(p, ${S}.) - ${S / 2}.; float l = length(p); vA = smoothstep(.8, 3., l) * smoothstep(${S / 2}., ${S / 4}., l) ${snow ? "" : "* (1. - .8 * e)"};
            p -= d * e; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; ${snow ? "gl_PointSize = clamp(px * (.035 + .05 * fract(position.x * 7.3)) / max(-q.z, .1), 1., px * .03);" : ""} }`,
            fragmentShader: `uniform vec3 c; uniform float al; varying float vA; void main(){ float a = vA * al; ${snow ? "a *= smoothstep(.5, .12, length(gl_PointCoord - .5));" : ""} gl_FragColor = vec4(c, a); #include <colorspace_fragment>
            }`.replace("gl_FragColor = vec4(c, a); #include", "gl_FragColor = vec4(c, a);\n#include") });
        const o = new (snow ? T.Points : T.LineSegments)(g, m); o.frustumCulled = false; o.renderOrder = 5; let last = null; const w = new T.Vector3(snow ? 1.2 : 1.5, snow ? -2.4 : -19, 0.6), v = new T.Vector3();
        o.userData.tick = (cam, dt) => { const c = cam.position; if (last && dt > 0) { v.copy(c).sub(last); if (v.length() > 6) v.set(0, 0, 0); for (const k of ["x", "y", "z"]) u.o.value[k] = ((u.o.value[k] - v[k] + w[k] * dt) % S + S) % S; if (!snow) { v.divideScalar(dt); u.d.value.lerp(v.multiplyScalar(-1).add(w).multiplyScalar(0.024), Math.min(1, dt * 8)); } } last = (last || new T.Vector3()).copy(c); o.position.copy(c); u.px.value = P.h || renderer.domElement.height; };
        return o;
    }
    // 연기 · 흙먼지 · 물보라: 태어나서 커지고 옅어짐 (aL = 남은 목숨 1 → 0)
    function puff(m) {
        m.onBeforeCompile = (sh) => { sh.vertexShader = "attribute float aL; varying float vL, vZ;\n" + sh.vertexShader.replace("gl_PointSize = size;", "gl_PointSize = size * (.35 + 1.5 * (1. - aL)); vL = aL; vZ = -mvPosition.z;"); sh.fragmentShader = "varying float vL, vZ;\n" + sh.fragmentShader.replace("#include <map_particle_fragment>", "#include <map_particle_fragment>\n diffuseColor.a *= smoothstep(0., .75, vL) * smoothstep(1., 3.6, vZ);"); };
        m.customProgramCacheKey = () => "r3dpuff"; return m;
    }
    // 바퀴 자국 그림: 무늬가 파인 고무 자국 (알파 + 높이)
    let TK = null; function tread() {
        if (TK) return TK; const mk = (h) => cvT(64, 256, (g, w, H) => { g.fillStyle = h ? "#808080" : "rgba(255,255,255,0)"; g.clearRect(0, 0, w, H); if (h) g.fillRect(0, 0, w, H); const e = g.createLinearGradient(0, 0, w, 0); if (h) { e.addColorStop(0, "#808080"); e.addColorStop(0.08, "#e0e0e0"); e.addColorStop(0.2, "#303030"); e.addColorStop(0.8, "#303030"); e.addColorStop(0.92, "#e0e0e0"); e.addColorStop(1, "#808080"); } else { e.addColorStop(0, "rgba(255,255,255,0)"); e.addColorStop(0.16, "rgba(255,255,255,.85)"); e.addColorStop(0.84, "rgba(255,255,255,.85)"); e.addColorStop(1, "rgba(255,255,255,0)"); } g.fillStyle = e; g.fillRect(0, 0, w, H);
            g.lineWidth = 6; g.strokeStyle = h ? "#a0a0a0" : "rgba(255,255,255,.35)"; if (!h) g.globalCompositeOperation = "destination-out"; for (let y = -32; y < H + 32; y += 16) { g.beginPath(); g.moveTo(13, y); g.lineTo(32, y + 12); g.lineTo(51, y); g.stroke(); } });
        const a = mk(false), b = mk(true); b.colorSpace = T.NoColorSpace; return (TK = { a, b });
    }
    const trackMat = (col, night) => { const t = tread(); return new T.MeshStandardMaterial({ color: col, map: t.a, bumpMap: t.b, bumpScale: 2.2, transparent: true, opacity: 0.62, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: night ? 0.6 : 1 }); };
    return { beamGeo, beamMat, fall, puff, trackMat, snowy, motion, MV, U, ground, road, roadAttr, concrete, tunnel, boxWin, GLASS, HEAD, geo, leafMat, water, sky, studio, size, render, look, post: P, free: () => { free(); U.uN.value.dispose(); if (TX) for (const t of Object.values(TX)) t.dispose(); if (TK) for (const t of Object.values(TK)) t.dispose(); if (bG) bG.dispose(); for (const g of Object.values(geoC)) g.dispose(); [mDown, mUp, mAO, mRef, mFin].forEach((m) => m.dispose()); fsG.dispose(); } };
};
