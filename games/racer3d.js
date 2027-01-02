// games/racer3d.js — 3D 레이서: three.js 로 그리는 3D 레이싱 (차 뒤 시점 · 운전석 시점)
//   모드: 고갯길(한국 20 · 일본 20) · 랠리 20맵 · 밤 드라이브(서울 25개 구 실제 도로) × 겨루기 / 고스트 타임어택
//   코스: 고갯길·밤 드라이브는 games/racer3d/roads3d.js 의 실제 도로 자료 (도로·건물 © OpenStreetMap contributors · 표고 Open-Meteo), 랠리는 씨앗으로 만든 코스. 달리는 데 인터넷이 필요 없다.
//   그래픽(하늘 · 길 · 나무 · 창문 무늬 · 후처리): games/racer3d/gfx3d.js (직접 만듦 · 꼭 있어야 함)
//   그래픽 라이브러리: games/racer3d/three3d.js (three.js 0.170.0, MIT) · 차 모델: games/racer3d/cars3.js (곡면을 계산으로 만드는 새 디자인 20대 · 모델 파일 없음)
//   인터넷: 사용자가 [B] 로 라디오를 고를 때만 Radio Browser 공개 목록과 방송 주소에 접속 (그 밖에는 없음)
"use strict";
(function () {
    const BASE = ((document.currentScript && document.currentScript.src) || "").replace(/[^/]*$/, "");   // games/ 폴더 주소
    let W = 480, H = 270;                // 화면 좌표 크기 — 가로 화면: H 270 고정 · W 480~640 / 세로 화면: W 270 고정 · H 360~640 (창 모양에 맞춰 fit 이 바꿈) (3D 는 화질 설정만큼, 글씨(HUD)는 창 크기만큼 따로 선명하게 그림)
    const STEP = 6, LANES = [-3.8, 0, 3.8]; let ROAD_W = 12, ROAD_OW = false, ROAD_LN = 2;   // 길 폭: 랠리 12m · 고갯길은 실제 도로 자료(OSM 폭·차로 수)
    // ------------------------------------------------------------ 환경 (하늘 · 빛 · 땅 · 노면 · 배경 묶음)
    const ENVS = {
        t_night: { name: "밤", sky: 0x03050c, fog: 0x04060e, fogN: 30, fogF: 220, sun: 0x7080b0, sunI: 0.12, moon: 0.28, hemi: [0x34406a, 0x0a0a12, 0.55], grass: 0x22381f, surf: "touge", night: true, set: "tnight", city: true },
        t_rain: { name: "비 오는 밤", sky: 0x0a0e18, fog: 0x10141e, fogN: 25, fogF: 200, sun: 0x8090b0, sunI: 0.25, hemi: [0x46566e, 0x141418, 0.85], grass: 0x1f3020, surf: "touge", night: true, rain: true, set: "tnight", city: true, wet: true },
        t_fog: { name: "안개 낀 밤", sky: 0x252b38, fog: 0x2a3040, fogN: 12, fogF: 110, sun: 0x8090b0, sunI: 0.25, hemi: [0x5a6478, 0x202028, 1.0], grass: 0x22381f, surf: "touge", night: true, set: "tnight" },
        t_dusk: { name: "노을", sky: 0xe07850, fog: 0xc8705a, fogN: 60, fogF: 380, sun: 0xffb070, sunI: 1.6, low: true, hemi: [0xffc0a0, 0x3a3040, 1.0], grass: 0x4a5a2a, surf: "touge", set: "tdusk" },
        t_day: { name: "맑은 낮", sky: 0x8ec4f4, fog: 0xcfe2f2, fogN: 80, fogF: 460, sun: 0xfff6e4, sunI: 2.0, hemi: [0xe8f2ff, 0x5a6458, 1.3], grass: 0x3a6a30, surf: "touge", set: "tnight" },
        t_dawn: { name: "새벽", sky: 0xb4c8ec, fog: 0xd4dcec, fogN: 50, fogF: 340, sun: 0xffe4c8, sunI: 1.8, low: true, hemi: [0xe4eaff, 0x58606a, 1.35], grass: 0x34502e, surf: "touge", set: "tnight" },
        t_snow: { name: "눈 내리는 밤", sky: 0x10141e, fog: 0x2a3040, fogN: 25, fogF: 200, sun: 0x9aa8c8, sunI: 0.35, hemi: [0x8090b8, 0x404858, 1.1], grass: 0xdfe6f0, surf: "tougeSnow", night: true, snow: true, set: "tsnow", city: true },
        t_city: { name: "도시 밤", sky: 0x05070f, fog: 0x0b0e1a, fogN: 50, fogF: 420, sun: 0x8090c0, sunI: 0.15, moon: 0.3, hemi: [0x4a5480, 0x15151d, 0.8], grass: 0x1c2a1c, surf: "touge", night: true, set: "city", water: 1 },
        forest: { name: "숲 · 흙길", sky: 0x9fd4ff, fog: 0xcfe6f2, fogN: 80, fogF: 420, sun: 0xfff4e0, sunI: 2.2, hemi: [0xe0f0ff, 0x4a6a3a, 1.2], grass: 0x5a8a3a, surf: "dirt", mount: true, set: "forest" },
        canyon: { name: "붉은 협곡 · 모래길", sky: 0xf0c080, fog: 0xe8b080, fogN: 90, fogF: 460, sun: 0xfff0d0, sunI: 2.4, hemi: [0xffe0c0, 0x8a4a2a, 1.2], grass: 0xb8643a, surf: "sand", mount: true, set: "canyon" },
        snow: { name: "설원 · 눈길", sky: 0xcfe4f8, fog: 0xe8f0f8, fogN: 60, fogF: 360, sun: 0xffffff, sunI: 2.0, hemi: [0xf0f4ff, 0x8090a0, 1.3], grass: 0xf0f4fa, surf: "snow", mount: true, set: "snow", snow: true },
        autumn: { name: "단풍 · 자갈길", sky: 0xa8c8e8, fog: 0xd8d0c0, fogN: 70, fogF: 400, sun: 0xffe8c8, sunI: 2.0, hemi: [0xf0e0c8, 0x5a4a2a, 1.1], grass: 0x8a8a3a, surf: "gravel", mount: true, set: "autumn" },
        coast: { name: "해안 · 노을", sky: 0xffa070, fog: 0xf0a080, fogN: 80, fogF: 460, sun: 0xffc08a, sunI: 1.8, low: true, hemi: [0xffd0a0, 0x4a4a5a, 1.0], grass: 0x7a9a4a, surf: "gravel", set: "coast", water: 1 },
        fog: { name: "안개 숲", sky: 0xc9cfc4, fog: 0xc9cfc4, fogN: 25, fogF: 170, sun: 0xfff0d8, sunI: 1.3, hemi: [0xe8eadf, 0x4a3a2a, 1.1], grass: 0x5f7f3a, surf: "dirt", mount: true, set: "forest" },
        desert: { name: "사막 · 모래길", sky: 0xf8e0a8, fog: 0xf0dcb0, fogN: 100, fogF: 520, sun: 0xffffff, sunI: 2.6, hemi: [0xfff0d0, 0x9a7a4a, 1.2], grass: 0xe0c080, surf: "sand", set: "desert" },
        farm: { name: "시골 들판 · 자갈길", sky: 0x9fd4ff, fog: 0xd8ecf8, fogN: 90, fogF: 480, sun: 0xfff4e0, sunI: 2.2, hemi: [0xe0f0ff, 0x5a7a3a, 1.2], grass: 0x7ab84a, surf: "gravel", set: "farm" },
        cherry: { name: "벚꽃 언덕 · 포장길", sky: 0xb8dcff, fog: 0xf0e0f0, fogN: 80, fogF: 420, sun: 0xffffff, sunI: 2.2, hemi: [0xffe8f4, 0x5a7a4a, 1.2], grass: 0x8ac860, surf: "tarmac", mount: true, set: "cherry" },
        volcano: { name: "화산 들판 · 자갈길", sky: 0x8a6a5a, fog: 0x6a5a5a, fogN: 50, fogF: 320, sun: 0xffb080, sunI: 1.6, low: true, hemi: [0xd0a090, 0x302828, 1.0], grass: 0x3a3434, surf: "gravel", mount: true, set: "volcano" },
        jungle: { name: "밀림 · 흙길", sky: 0x9ad0b0, fog: 0x8ab8a0, fogN: 40, fogF: 260, sun: 0xfff8e0, sunI: 2.0, hemi: [0xd0f0d8, 0x2a4a2a, 1.2], grass: 0x3a7a2a, surf: "dirt", mount: true, set: "jungle", water: -1 },
        birch: { name: "자작나무 숲 · 흙길", sky: 0xb0d4f0, fog: 0xdce8f0, fogN: 70, fogF: 400, sun: 0xfff8e8, sunI: 2.0, hemi: [0xf0f4ff, 0x6a7a3a, 1.2], grass: 0x9aa84a, surf: "dirt", set: "birch" },
        golden: { name: "황금 들판 · 노을", sky: 0xffb060, fog: 0xf0b880, fogN: 90, fogF: 480, sun: 0xffc080, sunI: 1.9, low: true, hemi: [0xffd8a8, 0x6a5a2a, 1.1], grass: 0xc8a848, surf: "gravel", set: "farm" },
    };
    // 미리 만든 맵 (씨앗 고정 → 매번 같은 코스). d = 어려움 0~1
    const MK = (list, mode) => list.map(([name, env, km], i) => ({ name, env, len: km * 1000, seed: (mode === "touge" ? 5000 : 9000) + i * 137, d: i / (list.length - 1), mode, idx: i }));
    const TENV = ["t_night", "t_dusk", "t_night", "t_dawn", "t_fog", "t_night", "t_rain", "t_snow"];
    const RD = (list, mode) => list.map(([name, road, note], i) => ({ name, road, note: note || "", len: 4000, env: TENV[i % TENV.length], seed: (mode === "jp" ? 5000 : 7000) + i * 137, d: 0.5, mode: "touge", region: mode, idx: i }));
    const MAPS = {
        jp: RD([["하루나산 (군마)", "haruna"], ["묘기산 (군마)", "myogi"], ["아카기산 (군마)", "akagi"], ["우스이 고개 (군마·나가노)", "usui"], ["제1 이로하자카 (닛코)", "iroha1", "실제 내리막 일방통행 길"], ["제2 이로하자카 (닛코)", "iroha2", "실제는 오르막 일방통행 — 게임에서는 거꾸로 내려감"],
            ["핫포가하라 (도치기)", "happo"], ["모미지 라인 (도치기)", "momiji"], ["쓰쿠바산 스카이라인 (이바라키)", "tsukuba"], ["쇼마루 고개 (사이타마)", "shomaru"], ["사다미네 고개 (사이타마)", "sadamine"], ["쓰치사카 고개 (군마·사이타마)", "tsuchisaka"], ["마제 고개 (사이타마)", "maze"],
            ["하코네 턴파이크 (가나가와)", "hakone"], ["나가오 고개 (하코네)", "nagao"], ["나나마가리 (하코네)", "nanamagari"], ["쓰바키 라인 (가나가와)", "tsubaki"], ["야비쓰 고개 (가나가와)", "yabitsu"], ["마나즈루 반도 (가나가와)", "manazuru"], ["하루나산 서쪽 (군마)", "haruna2", "하루나호에서 서쪽으로 내려가는 28번 도로"]], "jp"),
        kr: RD([["미시령 옛길 (고성·인제)", "misi"], ["한계령 (양양·인제)", "hangye"], ["진부령 (고성·인제)", "jinbu"], ["대관령 옛길 (강릉·평창)", "daegwan"], ["구룡령 (양양·홍천)", "guryong"], ["운두령 (평창·홍천)", "undu"], ["만항재 (정선·태백)", "manhang"], ["성삼재 (지리산)", "seongsam"], ["정령치 (지리산)", "jeongnyeong"], ["이화령 (문경·괴산)", "ihwa"],
            ["오도재 (함양)", "odo"], ["진고개 (강릉·평창)", "jingo"], ["삽당령 (강릉)", "sapdang"], ["도마령 (영동)", "doma"], ["육십령 (함양·장수)", "yuksip"], ["두문동재 (태백·정선)", "dumun"], ["화방재 (태백·영월)", "hwabang"], ["백복령 (정선·동해)", "baekbok"], ["광덕고개 (화천·포천)", "gwangdeok"], ["배후령 (춘천·화천)", "baehu"]], "kr"),
        rally: MK([["솔숲 임도", "forest", 3.0], ["붉은 협곡", "canyon", 3.2], ["눈꽃 평원", "snow", 3.2], ["단풍 계곡", "autumn", 3.4], ["해안 절벽길", "coast", 3.5], ["안개 숲", "fog", 3.5], ["모래 언덕", "desert", 3.6], ["자작나무 숲", "birch", 3.8], ["시골 들판", "farm", 3.8], ["벚꽃 언덕", "cherry", 4.0],
            ["화산 들판", "volcano", 4.0], ["깊은 밀림", "jungle", 4.2], ["설산 능선", "snow", 4.4], ["황금 들판", "golden", 4.4], ["바위 사막", "canyon", 4.6], ["강변 숲길", "jungle", 4.6], ["노을 해안", "coast", 4.8], ["북쪽 자작숲", "birch", 5.0], ["단풍 고원", "autumn", 5.2], ["챔피언 스테이지", "forest", 6.0]], "rally"),
    };
    MAPS.city = [["올림픽대로 (서울 강동)", "gd_olympic", -1], ["천호대로 (서울 강동)", "gd_cheonho", 0], ["양재대로 (서울 강동)", "gd_yangjae", 0]].map(([name, road, river], i) => ({ name, road, river, env: "t_city", len: 6000, seed: 7700 + i * 211, d: i / 2, mode: "touge", idx: i, region: "city", city: true, gi: i }));   // 밤 드라이브: 강동 · 송파 · 광진 실제 도로 (OSM) · river = 강이 있는 쪽 (-1 왼쪽)
    MAPS.gcity = MAPS.city.map((m) => ({ ...m, ghost: true })); MAPS.city = MAPS.city.map((m, i) => ({ ...m, free: true, fe: ["올림픽대로", "천호대로", "양재대로"][i], name: m.name.replace(" (서울 강동)", "에서 출발") })); MAPS.city.push(...["테헤란로", "송파대로", "강남대로", "반포대로", "한강대로", "퇴계로", "마포대로", "종로", "여의대로", "동일로", "통일로", "공항대로", "시흥대로", "동부간선로", "내부순환로"].map((fe, k) => ({ ...MAPS.city[0], fe, name: fe + "에서 출발", idx: 3 + k, gi: 3 + k, seed: 7700 + (3 + k) * 211 })));   // 자유 드라이브 출발 길 추가 (고스트 맵은 3개 그대로)   // 자유 드라이브: 출발 길만 다름 (올림픽대로 · 천호대로 · 양재대로)
    MAPS.grally = MAPS.rally.map((m, i) => ({ ...m, ghost: true, gi: i }));
    MAPS.gjp = MAPS.jp.map((m, i) => ({ ...m, ghost: true, gi: i })); MAPS.gkr = MAPS.kr.map((m, i) => ({ ...m, ghost: true, gi: i }));   // 고스트 타임어택: 고갯길 40개 혼자 달리기 + 내 최고 기록 고스트
    const MODE_N = { jp: "고갯길 · 일본 · 라이벌 배틀 (1:1)", kr: "고갯길 · 한국 · 라이벌 배틀 (1:1)", gjp: "고갯길 · 일본 · 고스트 타임어택", gkr: "고갯길 · 한국 · 고스트 타임어택", rally: "랠리 · 10대 레이스", grally: "랠리 · 고스트 타임어택", city: "밤 드라이브 · 자유 드라이브 (서울 25개 구)", gcity: "밤 드라이브 · 고스트 타임어택" }, MODES = ["kr", "gkr", "jp", "gjp", "rally", "grally", "city", "gcity"];
    // 시작 메뉴: 모드 → (고갯길) 지역 → 방식
    const PICK = [
        { t: "모드 고르기", o: [["고갯길", "실제 고갯길 · 한국 20개 · 일본 20개"], ["랠리", "흙길 · 눈길 20맵"], ["밤 드라이브", "서울 25개 구 실제 도로 · 자유 드라이브"]] },
        { t: "고갯길 · 지역 고르기", o: [["한국 고갯길", "미시령 · 한계령 · 대관령 등 20개"], ["일본 고갯길", "하루나 · 아카기 · 이로하자카 등 20개"]] },
    ];
    const PTYPE = [   // 방식 고르기 (모드마다): [이름, 설명, 겨루는 방식인가]
        { t: "고갯길 · 방식 고르기", o: [["라이벌 배틀", "상대 차 1대와 1:1 · 난이도를 고름", 1], ["고스트 타임어택", "혼자 달리기 · 내 기록이나 메달 고스트와 겨룸"]] },
        { t: "랠리 · 방식 고르기", o: [["10대 레이스", "9대와 함께 출발 · 난이도를 고름", 1], ["고스트 타임어택", "혼자 달리기 · 내 기록이나 메달 고스트와 겨룸"]] },
        { t: "밤 드라이브 · 방식 고르기", o: [["자유 드라이브", "서울 25개 구 전체 · 도시고속도로 · 작은 길 포함 도로 541개를 이어 자유롭게 · 갈림길에서 길을 고름"], ["고스트 타임어택", "혼자 달리기 · 내 기록이나 메달 고스트와 겨룸"]] },
    ];
    const GRIP = { touge: 12, tougeSnow: 9, tarmac: 12, dirt: 10.5, gravel: 10, sand: 9.5, snow: 8.5 };
    const SURF_N = { touge: "포장길", tougeSnow: "눈 덮인 포장길", tarmac: "포장길", dirt: "흙길", gravel: "자갈길", sand: "모래길", snow: "눈길" };
    const CARS = [
        { id: "race", name: "레이스카" }, { id: "race-future", name: "미래 레이스카" }, { id: "sedan-sports", name: "스포츠 세단" }, { id: "hatchback-sports", name: "스포츠 해치백" },
        { id: "suv-luxury", name: "고급 SUV" }, { id: "taxi", name: "택시" }, { id: "police", name: "경찰차" }, { id: "sedan", name: "세단" },
    ];
    // ------------------------------------------------------------ 직접 만든 차 20대 (실제 차종 아님 · 이름도 새로 지음)
    //   p: 옆모습 종류 hatch(해치백) fast(패스트백) notch(트렁크 있는 세단·쿠페) wagon mid(미드십) kei(경차) suv
    //   drive: FR 뒤바퀴 · 4WD 네바퀴 · FF 앞바퀴 · MR 가운데 엔진 — 드리프트 쉬움 정도와 접지가 달라짐
    const MYCARS = [
        { id: "j_hayate", r: "jp", name: "하야테 GT-Z", kind: "80년대 FR 해치백 쿠페", p: "hatch", L: 4.18, W: 1.66, H: 1.27, col: "#f1f1ec", two: "#1a1a1e", pop: 1, drive: "FR", pw: 0.55, kg: 940 },
        { id: "j_mikaz", r: "jp", name: "미카즈키 SR", kind: "80년대 FR 유선형 쿠페", p: "fast", L: 4.48, W: 1.76, H: 1.23, col: "#c9c4b6", two: "#2a2a30", pop: 1, drive: "FR", pw: 0.62, kg: 1150 },
        { id: "j_tsuba", r: "jp", name: "츠바사 RS", kind: "90년대 로터리 스포츠카", p: "fast", L: 4.29, W: 1.8, H: 1.17, col: "#f2b90c", two: "#151515", pop: 1, wing: 1, drive: "FR", pw: 0.8, kg: 1260 },
        { id: "j_raijin", r: "jp", name: "라이진 4WD", kind: "4WD 터보 랠리카", p: "notch", L: 4.42, W: 1.8, H: 1.36, col: "#e7e8ea", two: "#c02030", wing: 2, scoop: 1, drive: "4WD", pw: 0.78, kg: 1320 },
        { id: "j_fujin", r: "jp", name: "후진 STi-R", kind: "4WD 랠리 쿠페", p: "notch", L: 4.36, W: 1.8, H: 1.35, col: "#1f49b4", two: "#f0c020", wing: 2, scoop: 1, drive: "4WD", pw: 0.8, kg: 1330 },
        { id: "j_kagero", r: "jp", name: "카게로 MR2", kind: "경량 미드십 2인승", p: "mid", L: 4.12, W: 1.78, H: 1.18, col: "#c4141e", two: "#1a1a1e", drive: "MR", pw: 0.66, kg: 1120 },
        { id: "j_shiro", r: "jp", name: "시로가네 S", kind: "90년대 FR 드리프트 쿠페", p: "notch", L: 4.46, W: 1.77, H: 1.24, col: "#8e959e", two: "#2a2a30", drive: "FR", pw: 0.64, kg: 1200 },
        { id: "j_akatsu", r: "jp", name: "아카츠키 FB", kind: "80년대 로터리 쿠페", p: "fast", L: 4.36, W: 1.78, H: 1.23, col: "#d8501c", two: "#1a1a1e", pop: 1, drive: "FR", pw: 0.66, kg: 1230 },
        { id: "j_koma", r: "jp", name: "코마 타입-F", kind: "소형 FF 해치백", p: "hatch", L: 3.98, W: 1.72, H: 1.28, col: "#f3f3ee", two: "#c02030", wing: 1, drive: "FF", pw: 0.6, kg: 1070 },
        { id: "j_orochi", r: "jp", name: "오로치 GT-X", kind: "대형 4WD 터보 GT", p: "notch", L: 4.62, W: 1.84, H: 1.31, col: "#2d3240", two: "#9aa0a8", wing: 1, drive: "4WD", pw: 0.9, kg: 1500 },
        { id: "j_chibi", r: "jp", name: "치비 K-R", kind: "경차 스포츠 (미드십)", p: "kei", L: 3.4, W: 1.5, H: 1.17, col: "#e9d23a", two: "#1a1a1e", drive: "MR", pw: 0.38, kg: 720 },
        { id: "j_kaze", r: "jp", name: "카제 로드스터", kind: "FR 오픈 스포츠카", p: "fast", L: 4.14, W: 1.76, H: 1.2, col: "#1f5a3c", two: "#d8d4c8", drive: "FR", pw: 0.72, kg: 1180 },
        { id: "k_hanul", r: "kr", name: "한울 쿠페", kind: "90년대 FF 2도어 쿠페", p: "fast", L: 4.38, W: 1.76, H: 1.25, col: "#b81824", two: "#1a1a1e", wing: 1, drive: "FF", pw: 0.6, kg: 1200 },
        { id: "k_nuri", r: "kr", name: "누리 GT", kind: "2000년대 FF 쿠페", p: "fast", L: 4.42, W: 1.78, H: 1.27, col: "#1b4fc4", two: "#d8d4c8", drive: "FF", pw: 0.66, kg: 1280 },
        { id: "k_hanbit", r: "kr", name: "한빛 V6", kind: "FR V6 쿠페", p: "notch", L: 4.6, W: 1.86, H: 1.3, col: "#15171c", two: "#c02028", wing: 1, drive: "FR", pw: 0.78, kg: 1450 },
        { id: "k_baram", r: "kr", name: "바람 해치", kind: "소형 FF 해치백", p: "hatch", L: 3.92, W: 1.7, H: 1.32, col: "#eef0f0", two: "#2a50b0", drive: "FF", pw: 0.5, kg: 1030 },
        { id: "k_dasom", r: "kr", name: "다솜 S", kind: "FF 핫해치", p: "hatch", L: 4.06, W: 1.78, H: 1.33, col: "#e0641a", two: "#1a1a1e", wing: 1, drive: "FF", pw: 0.64, kg: 1180 },
        { id: "k_garam", r: "kr", name: "가람 세단", kind: "FF 스포츠 쿠페", p: "notch", L: 4.52, W: 1.78, H: 1.36, col: "#7d8792", two: "#3a3e48", drive: "FF", pw: 0.55, kg: 1250 },
        { id: "k_saebyeok", r: "kr", name: "새벽 미니", kind: "경차 핫해치", p: "kei", L: 3.56, W: 1.62, H: 1.34, col: "#58b4dc", two: "#f0f0f0", drive: "FF", pw: 0.36, kg: 820 },
        { id: "k_sanmaru", r: "kr", name: "산마루 4WD", kind: "4WD 랠리 쿠페", p: "notch", L: 4.26, W: 1.84, H: 1.42, col: "#43543a", two: "#1a1a1e", drive: "4WD", pw: 0.72, kg: 1380 },
    ];
    const DRIVE_N = { FR: "뒤바퀴 굴림 (드리프트 쉬움)", "4WD": "네바퀴 굴림 (출발 빠름 · 덜 미끄러짐)", FF: "앞바퀴 굴림 (안정적 · 드리프트 어려움)", MR: "미드십 (가볍고 예민함)" };
    // 성능: 가속 · 최고속 · 접지 · 드리프트 각도
    function carStats(c) {
        if (!c || !c.drive) return { acc: 9.5, vmax: 31.6, grip: 1, slip: 0.6, launch: 1 };
        const pwr = c.pw / (c.kg / 1200);
        return { acc: 7 + pwr * 4.5, vmax: 27.5 + c.pw * 6, grip: { FR: 1, "4WD": 1.06, FF: 1.02, MR: 1.04 }[c.drive] * (c.p === "suv" ? 0.93 : 1), slip: { FR: 0.68, "4WD": 0.45, FF: 0.35, MR: 0.62 }[c.drive], launch: c.drive === "4WD" ? 1.25 : 1 };
    }
    // 옆모습 (u: 0 뒤 → 1 앞, v: 0 바닥 → 1 지붕)
    const PROF = {
        hatch: { body: [[0, 0.16], [0, 0.56], [0.03, 0.6], [0.75, 0.62], [0.97, 0.52], [1, 0.42], [1, 0.16]], cab: [[0.03, 0.6], [0.1, 0.97], [0.5, 1], [0.72, 0.62]] },
        fast: { body: [[0, 0.17], [0, 0.55], [0.04, 0.6], [0.72, 0.6], [0.96, 0.46], [1, 0.38], [1, 0.17]], cab: [[0.04, 0.6], [0.3, 0.95], [0.52, 1], [0.7, 0.6]] },
        notch: { body: [[0, 0.17], [0, 0.6], [0.03, 0.64], [0.24, 0.64], [0.74, 0.62], [0.97, 0.54], [1, 0.42], [1, 0.17]], cab: [[0.24, 0.64], [0.33, 0.98], [0.56, 1], [0.72, 0.62]] },
        wagon: { body: [[0, 0.16], [0, 0.6], [0.02, 0.62], [0.76, 0.62], [0.97, 0.54], [1, 0.42], [1, 0.16]], cab: [[0.02, 0.62], [0.04, 0.98], [0.55, 1], [0.74, 0.62]] },
        mid: { body: [[0, 0.17], [0, 0.6], [0.04, 0.64], [0.32, 0.64], [0.72, 0.56], [0.97, 0.44], [1, 0.36], [1, 0.17]], cab: [[0.3, 0.64], [0.36, 0.98], [0.56, 1], [0.72, 0.56]] },
        kei: { body: [[0, 0.16], [0, 0.6], [0.02, 0.62], [0.72, 0.6], [0.95, 0.52], [1, 0.44], [1, 0.16]], cab: [[0.02, 0.62], [0.05, 0.98], [0.55, 1], [0.7, 0.6]] },
        suv: { body: [[0, 0.2], [0, 0.6], [0.02, 0.62], [0.78, 0.62], [0.98, 0.56], [1, 0.46], [1, 0.2]], cab: [[0.02, 0.62], [0.04, 0.98], [0.62, 1], [0.78, 0.62]] },
    };
    function shadeHex(h, k) { const n = parseInt(h.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
    function buildMyCar(T, c) {
        const g = new T.Group(), P = PROF[c.p], L = c.L, Hh = c.H, Wd = c.W, DT = [0.06, 0.56, 0.31, 0.81, 0.19, 0.69, 0.44, 0.94];
        const dt = (x, y) => DT[(x & 1) * 4 + (y & 3)];
        const mkTex = (cv) => { const t = new T.CanvasTexture(cv); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; return t; };
        const can = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
        const col = (k) => shadeHex(c.col, k), two = c.two || "#1a1a1e";
        const WR = 0.3, wu = [0.18, 0.8], rearV = P.body[1][1], noseV = P.body[P.body.length - 2][1];
        // ---------------- 옆면 (384×144 픽셀, 예전의 3배)
        const F = 2, TW = 384 * F, TH = 144 * F, [cv, x] = can(TW, TH), X = (u) => Math.round(u * TW), Y = (v) => Math.round((1 - v) * TH);
        const px = (xx, yy, cl) => { x.fillStyle = cl; x.fillRect(xx, yy, 1, 1); };
        for (let yy = 0; yy < TH; yy++) for (let xx = 0; xx < TW; xx++) {
            const v = 1 - yy / TH, band = Math.abs(v - 0.5) < 0.035 ? 0.22 : Math.abs(v - 0.5) < 0.06 ? 0.1 : 0;   // 옆구리 빛 띠
            let k = 0.66 + v * 0.5 + band + (dt(xx, yy) - 0.5) * 0.07 - (v < 0.26 ? 0.18 : 0);
            px(xx, yy, col(k));
        }
        const hline = (v, cl, th) => { x.fillStyle = cl; x.fillRect(0, Y(v), TW, (th || 1) * F); };
        hline(0.62, col(1.35)); hline(0.61, col(0.55));   // 어깨선 (밝음 + 그림자)
        hline(0.27, col(0.5)); hline(0.26, col(1.2));      // 사이드 스커트 위 선
        for (let yy = Y(0.25); yy < Y(0.16); yy++) for (let xx = 0; xx < TW; xx++) px(xx, yy, shadeHex(two === "#1a1a1e" ? "#2a2a30" : two, 0.7 + (dt(xx, yy) - 0.5) * 0.15 + (yy === Y(0.25) ? 0.4 : 0)));   // 스커트
        if (c.two && c.two !== "#1a1a1e") { x.fillStyle = c.two; x.fillRect(0, Y(0.42), TW, 5 * F); x.fillStyle = shadeHex(c.two, 1.4); x.fillRect(0, Y(0.42), TW, F); x.fillStyle = shadeHex(c.two, 0.5); x.fillRect(0, Y(0.42) + 5 * F, TW, F); }   // 줄무늬 (위 밝게 · 아래 그림자)
        // 문틈 · 손잡이 · 주유구 · 옆 방향등
        const door = c.p === "notch" || c.p === "suv" || c.p === "wagon" ? [0.31, 0.51, 0.73] : [0.29, 0.71];
        for (const u of door) for (let yy = Y(0.6); yy < Y(0.27); yy++) { px(X(u), yy, col(0.35)); px(X(u) + 1, yy, col(0.55)); px(X(u) + 2, yy, col(1.3)); }
        for (let xx = X(door[0]); xx < X(door[door.length - 1]); xx++) px(xx, Y(0.27) - 1, col(0.45));
        for (const u of door.length > 2 ? [0.45, 0.66] : [0.64]) { const xx = X(u), yy = Y(0.5); x.fillStyle = col(0.45); x.fillRect(xx - 2, yy - 2, 28, 10); x.fillStyle = "#0c0c10"; x.fillRect(xx, yy, 24, 6); x.fillStyle = "#e8ecf4"; x.fillRect(xx + 2, yy, 20, 2); x.fillStyle = "#8a90a0"; x.fillRect(xx + 2, yy + 2, 20, 2); }
        { const xx = X(0.12), yy = Y(0.52); x.fillStyle = col(0.4); x.fillRect(xx, yy, 20, 16); x.fillStyle = col(0.95); x.fillRect(xx + 2, yy + 2, 16, 12); x.fillStyle = col(1.3); x.fillRect(xx + 2, yy + 2, 16, 2); x.fillStyle = col(0.6); x.fillRect(xx + 14, yy + 6, 2, 4); }
        for (const [u, a, b] of [[0.9, "#ffb040", "#c06010"], [0.03, "#ff4040", "#801010"]]) { x.fillStyle = "#202024"; x.fillRect(X(u) - 1, Y(0.36) - 1, 14, 8); x.fillStyle = b; x.fillRect(X(u), Y(0.36), 12, 6); x.fillStyle = a; x.fillRect(X(u) + 1, Y(0.36) + 1, 7, 2); }   // 옆 방향등
        // 바퀴 집: 밝은 테 · 안쪽 어둠
        for (const u of wu) { const cx = u * TW, cy = (1 - (WR + 0.02) / Hh) * TH, r = (WR + 0.08) / L * TW, ky = (Hh / L) * (TW / TH);
            for (let yy = 0; yy < TH; yy++) for (let xx = 0; xx < TW; xx++) { const d = Math.hypot(xx - cx, (yy - cy) * ky); if (d < r + 6 && yy < cy + 36) px(xx, yy, d > r + 4 ? col(1.3) : d > r + 2 ? col(0.85) : d > r ? col(0.35) : d > r - 4 ? "#202024" : "#060608"); } }
        for (let k = 0; k < 40; k++) { const xx = Math.floor(((k * 97) % 100) / 100 * TW), yy = Y(0.45 + ((k * 37) % 13) / 100); px(xx, yy, col(1.45)); px(xx + 1, yy, col(1.3)); }   // 도장 반짝임
        if (c.drive === "MR") { const xx = X(0.33), yy = Y(0.52); for (let j = 0; j < 30; j++) for (let i = 0; i < 46; i++) px(xx + i, yy + j, j % 4 < 2 ? "#08080a" : "#2a2a30"); }   // 미드십 옆 공기구멍
        const tex = mkTex(cv); tex.repeat.set(1 / L, 1 / Hh);
        // ---------------- 유리 (192×72): 고무 테두리 · 비스듬한 반사 · 기둥
        const [gc, gx] = can(384, 144);
        for (let yy = 0; yy < 144; yy++) for (let xx = 0; xx < 384; xx++) { const r = (xx / 2 + yy * 0.8) % 70; let cl = yy < 8 || yy > 136 ? "#0a0a0c" : r < 6 ? "#7a96bc" : r < 9 ? "#4a6890" : (r > 30 && r < 33) ? "#3a5478" : shadeHex("#1c2640", 0.8 + yy / 144 * 0.5 + (dt(xx, yy) - 0.5) * 0.1); gx.fillStyle = cl; gx.fillRect(xx, yy, 1, 1); }
        const pil = (x0, w) => { gx.fillStyle = col(0.9); gx.fillRect(x0, 0, w, 144); gx.fillStyle = col(1.25); gx.fillRect(x0, 0, 2, 144); gx.fillStyle = "#0a0a0c"; gx.fillRect(x0 - 2, 0, 2, 144); gx.fillRect(x0 + w, 0, 2, 144); };
        pil(c.p === "wagon" || c.p === "suv" ? 236 : 208, 14); if (c.p === "notch" || c.p === "wagon" || c.p === "suv") pil(c.p === "notch" ? 176 : 128, 10);
        gx.fillStyle = "#0a0a0c"; gx.fillRect(0, 0, 384, 6); gx.fillStyle = "#c8ccd6"; gx.fillRect(0, 6, 384, 2);   // 위 고무 · 크롬 몰딩
        const gtex = mkTex(gc);
        { const a = P.cab, u0 = Math.min(...a.map((q) => q[0])), u1 = Math.max(...a.map((q) => q[0])), v0 = Math.min(...a.map((q) => q[1])); gtex.repeat.set(1 / ((u1 - u0) * L), 1 / ((1 - v0) * Hh)); gtex.offset.set(-u0 / (u1 - u0), -v0 / (1 - v0)); }
        // ---------------- 몸통 · 지붕
        const shp = (pts) => { const s = new T.Shape(); pts.forEach(([u, v], i) => { const Xp = u * L, Yp = v * Hh; i ? s.lineTo(Xp, Yp) : s.moveTo(Xp, Yp); }); return s; };
        const ext = (s, depth, mats) => { const geo = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, steps: 1 }); geo.rotateY(-Math.PI / 2); geo.translate(depth / 2, 0, -L / 2); return new T.Mesh(geo, mats); };
        const side = new T.MeshLambertMaterial({ map: tex }), top = new T.MeshLambertMaterial({ color: new T.Color(c.col).multiplyScalar(1.05) });
        g.add(ext(shp(P.body), Wd - 0.1, [side, top]));
        const cabW = Wd * (c.p === "suv" || c.p === "wagon" ? 0.9 : 0.82) - 0.1;
        g.add(ext(shp(P.cab), cabW, [new T.MeshLambertMaterial({ map: gtex, transparent: true, opacity: 0.72, depthWrite: false }), new T.MeshLambertMaterial({ color: 0x1a2232, transparent: true, opacity: 0.6, depthWrite: false })]));
        { const a = P.cab, r0 = a[1], r1 = a[2], rl = (r1[0] - r0[0]) * L; const roof = new T.Mesh(new T.BoxGeometry(cabW + 0.04, 0.05, rl), top); roof.position.set(0, Hh + 0.03, (r0[0] + r1[0]) / 2 * L - L / 2); g.add(roof); }
        // ---------------- 앞면 · 뒷면 그림 (빛나는 부분은 밤에 켜짐)
        const face = (front) => {
            const FW = 96, FH = 40, [fc, f] = can(FW, FH), [mc, m] = can(FW, FH); m.fillStyle = "#000"; m.fillRect(0, 0, FW, FH);
            const P2 = (xx, yy, cl, lit) => { f.fillStyle = cl; f.fillRect(xx, yy, 1, 1); if (lit) { m.fillStyle = lit; m.fillRect(xx, yy, 1, 1); } };
            for (let yy = 0; yy < FH; yy++) for (let xx = 0; xx < FW; xx++) P2(xx, yy, col(0.75 + (1 - yy / FH) * 0.35 + (dt(xx, yy) - 0.5) * 0.08));
            for (let xx = 0; xx < FW; xx++) { P2(xx, 0, col(1.3)); for (let yy = FH - 9; yy < FH; yy++) P2(xx, yy, shadeHex("#222228", 0.8 + (dt(xx, yy) - 0.5) * 0.3)); }   // 범퍼 아래 검정
            const rect = (x0, y0, w, h, fn) => { for (let yy = y0; yy < y0 + h; yy++) for (let xx = x0; xx < x0 + w; xx++) fn(xx, yy, xx - x0, yy - y0); };
            if (front) {
                if (c.pop) { for (const sx of [10, 62]) { rect(sx, 3, 24, 2, (a, b) => P2(a, b, col(0.45))); } rect(14, 16, 68, 2, (a, b) => P2(a, b, "#ffb030", "#ffb030")); }   // 팝업(닫힘) 틈 + 방향등
                else for (const sx of [6, 66]) rect(sx, 6, 24, 9, (a, b, i, j) => { const ref = (i + j * 2) % 7 < 2; P2(a, b, i === 0 || j === 0 || i === 23 || j === 8 ? "#202024" : ref ? "#ffffff" : "#d8e4f0", i > 0 && j > 0 && i < 23 && j < 8 ? "#fff6dc" : null); });
                rect(34, 8, 28, 8, (a, b, i, j) => P2(a, b, j % 2 ? "#0a0a0c" : "#3a3c44"));   // 그릴
                rect(24, FH - 8, 48, 5, (a, b, i, j) => P2(a, b, (i + j) % 2 ? "#08080a" : "#1a1a1e"));   // 아래 공기구멍
                for (const sx of [10, 80]) rect(sx, FH - 7, 6, 3, (a, b) => P2(a, b, "#e8e8d8", "#e8e8d8"));   // 안개등
                rect(40, FH - 14, 16, 5, (a, b, i, j) => P2(a, b, i === 0 || j === 0 || i === 15 || j === 4 ? "#555" : "#e8e8e0"));   // 번호판 칸
            } else {
                for (const sx of [4, 64]) rect(sx, 5, 28, 9, (a, b, i, j) => { const ring = (i - 7) ** 2 + (j - 4) ** 2 < 14 || (i - 20) ** 2 + (j - 4) ** 2 < 14; P2(a, b, i === 0 || j === 0 || i === 27 || j === 8 ? "#202024" : ring ? "#ff3040" : "#a01020", "#c01020"); });
                rect(32, 7, 32, 4, (a, b) => P2(a, b, two === "#1a1a1e" ? "#2a2a30" : two));   // 가운데 장식
                rect(38, 15, 20, 7, (a, b, i, j) => P2(a, b, i === 0 || j === 0 || i === 19 || j === 6 ? "#555" : (j === 3 && i % 3) ? "#333" : "#e8e8e0"));   // 번호판
                for (const sx of c.drive === "4WD" || c.p === "fast" ? [14, 76] : [76]) rect(sx, FH - 7, 7, 5, (a, b, i, j) => P2(a, b, (i - 3) ** 2 + (j - 2) ** 2 < 4 ? "#08080a" : "#b8bcc6"));   // 머플러 끝
            }
            const mat = new T.MeshLambertMaterial({ map: mkTex(fc), emissive: 0xffffff, emissiveMap: mkTex(mc), emissiveIntensity: 0, transparent: false });
            const fy0 = 0.16 * Hh, fy1 = (front ? noseV : rearV) * Hh - 0.02, pl = new T.Mesh(new T.PlaneGeometry(Wd - 0.06, fy1 - fy0), mat);
            pl.position.set(0, (fy0 + fy1) / 2, front ? L / 2 + 0.052 : -L / 2 - 0.052); if (!front) pl.rotation.y = Math.PI; pl.name = front ? "faceF" : "faceR"; g.add(pl); return mat;
        };
        const fm = face(true), rm = face(false);
        // ---------------- 바퀴: 타이어 + 휠 무늬 (5살 · 돌아감)
        const [wc, wx] = can(64, 64); for (let yy = 0; yy < 64; yy++) for (let xx = 0; xx < 64; xx++) { const dx = xx - 31.5, dy = yy - 31.5, d = Math.hypot(dx, dy) / 2, a = Math.atan2(dy, dx); let cl = null; if (d < 15.5) cl = d > 14.5 ? "#0a0a0c" : d > 13 ? (Math.abs(Math.sin(a * 24)) < 0.15 ? "#2a2a2e" : "#151517") : d > 12.4 ? "#e0e4ec" : d < 2 ? "#4a4e58" : d < 3.5 ? (Math.cos(a * 5 + 0.6) > 0.8 ? "#202024" : "#8a8e98") : Math.cos(a * 5) > 0.55 ? (dx - dy > 0 ? "#9aa0ad" : "#e8ecf4") : d > 11 ? "#c8ccd6" : (d > 7 && d < 10 ? (Math.cos(a * 20) > 0.6 ? "#3a3a40" : "#55585f") : "#1a1a1e"); if (cl) { wx.fillStyle = cl; wx.fillRect(xx, yy, 1, 1); } }
        const calMat = new T.MeshLambertMaterial({ color: c.drive === "4WD" || c.pw > 0.75 ? 0xd02020 : 0x6a6e78 }), wtex = mkTex(wc), wmat = new T.MeshLambertMaterial({ map: wtex, transparent: true, alphaTest: 0.5 }), tire = new T.MeshLambertMaterial({ color: 0x111114 });
        const tg = new T.CylinderGeometry(WR, WR, 0.22, 14).rotateZ(Math.PI / 2), fg = new T.CircleGeometry(WR * 0.98, 14).rotateY(Math.PI / 2);
        for (const [u, nm] of [[wu[0], "rear"], [wu[1], "front"]]) for (const sd of [-1, 1]) { const w = new T.Group(); w.name = "wheel-" + nm + (sd < 0 ? "-left" : "-right"); w.add(new T.Mesh(tg, tire)); const fc2 = new T.Mesh(fg, wmat); fc2.position.x = sd * 0.115; if (sd < 0) fc2.rotation.y = Math.PI; w.add(fc2); const cal = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 0.09), calMat); cal.position.set(sd * 0.05, 0.12, nm === "front" ? -0.08 : 0.08); w.add(cal); w.position.set(sd * (Wd / 2 - 0.12), WR, u * L - L / 2); g.add(w); }
        // ---------------- 미등(브레이크 때 밝아짐) · 거울 · 날개 · 공기구멍
        const tm = new T.MeshBasicMaterial({ color: 0xc01020 }), tail = new T.Group(), ty = rearV * Hh - 0.13;
        for (const sd of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(0.36, 0.1, 0.03), tm); b.position.set(sd * Wd * 0.33, ty, -L / 2 - 0.07); tail.add(b); } tail.material = tm; tail.name = "tail"; g.add(tail);
        const mm = new T.MeshLambertMaterial({ color: new T.Color(c.col).multiplyScalar(0.95) }), mg = new T.MeshLambertMaterial({ color: 0x8aa0c0 });
        { const a = P.cab[3], mz = a[0] * L - L / 2 - 0.05, my = a[1] * Hh + 0.08; for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(0.16, 0.1, 0.07), mm); m.position.set(sd * (cabW / 2 + 0.12), my, mz); g.add(m); const gl = new T.Mesh(new T.BoxGeometry(0.12, 0.07, 0.01), mg); gl.position.set(sd * (cabW / 2 + 0.12), my, mz - 0.04); g.add(gl); } }
        if (c.wing) { const wm = new T.MeshLambertMaterial({ color: c.wing === 2 ? new T.Color(c.col) : new T.Color(0x1a1a1e) }), wy = rearV * Hh + (c.wing === 2 ? 0.28 : 0.12); const w = new T.Mesh(new T.BoxGeometry(Wd * 0.92, 0.04, 0.3), wm); w.position.set(0, wy, -L / 2 + 0.2); g.add(w); for (const sd of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.05, wy - rearV * Hh + 0.02, 0.12), wm); p.position.set(sd * Wd * 0.33, (wy + rearV * Hh) / 2, -L / 2 + 0.2); g.add(p); const e = new T.Mesh(new T.BoxGeometry(0.03, 0.14, 0.32), wm); e.position.set(sd * Wd * 0.46, wy + 0.03, -L / 2 + 0.2); g.add(e); } }
        if (c.scoop) { const s = new T.Mesh(new T.BoxGeometry(0.5, 0.07, 0.4), new T.MeshLambertMaterial({ color: new T.Color(c.col).multiplyScalar(0.85) })); s.position.set(0, P.body[P.body.length - 3][1] * Hh + 0.04, L * 0.28); g.add(s); const h = new T.Mesh(new T.BoxGeometry(0.42, 0.04, 0.02), new T.MeshBasicMaterial({ color: 0x08080a })); h.position.set(0, P.body[P.body.length - 3][1] * Hh + 0.05, L * 0.28 + 0.2); g.add(h); }
        const dark = new T.MeshLambertMaterial({ color: 0x141418 }), chrome = new T.MeshLambertMaterial({ color: 0xc8ccd6 }), bodyM = new T.MeshLambertMaterial({ color: new T.Color(c.col).multiplyScalar(0.92) });
        for (const u of wu) for (const sd of [-1, 1]) { const arc = new T.Mesh(new T.TorusGeometry(WR + 0.07, 0.035, 4, 12, Math.PI), bodyM); arc.rotation.y = Math.PI / 2; arc.position.set(sd * (Wd / 2 - 0.03), WR, u * L - L / 2); g.add(arc); }   // 바퀴 아치 테
        for (const fr of [1, -1]) { const by = 0.17 * Hh + 0.08, b = new T.Mesh(new T.BoxGeometry(Wd - 0.04, 0.16, 0.1), bodyM); b.position.set(0, by, fr * (L / 2 + 0.03)); g.add(b); const lip = new T.Mesh(new T.BoxGeometry(Wd - 0.12, 0.04, 0.16), dark); lip.position.set(0, 0.17 * Hh - 0.02, fr * (L / 2 + 0.02)); g.add(lip); }   // 앞뒤 범퍼 · 아래 립
        { const a = P.cab[3], wz = a[0] * L - L / 2 + 0.05, wy = a[1] * Hh + 0.03; for (const sx of [-0.3, 0.2]) { const wp = new T.Mesh(new T.BoxGeometry(0.5, 0.02, 0.03), dark); wp.position.set(sx * cabW, wy, wz); wp.rotation.y = 0.08; g.add(wp); } }   // 와이퍼
        { const a = P.cab, r0 = a[1], r1 = a[2]; const ant = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.45, 4), dark); ant.position.set(cabW * 0.3, Hh + 0.24, r1[0] * L - L / 2 - 0.1); ant.rotation.x = -0.4; g.add(ant);
          if (c.p === "wagon" || c.p === "suv") for (const sd of [-1, 1]) { const rr = new T.Mesh(new T.BoxGeometry(0.04, 0.05, (r1[0] - r0[0]) * L * 0.9), chrome); rr.position.set(sd * cabW * 0.42, Hh + 0.08, (r0[0] + r1[0]) / 2 * L - L / 2); g.add(rr); } }   // 안테나 · 지붕 레일
        { const a = P.cab, cz = (a[0][0] + a[3][0]) / 2 * L - L / 2, fy = 0.62 * Hh;   // 실내 (반투명 유리로 보임)
          const seatM = new T.MeshLambertMaterial({ color: c.pw > 0.7 ? 0x3a1010 : 0x22232a });
          for (const sd of c.p === "kei" || c.p === "mid" ? [-1, 1] : [-1, 1]) { const s1 = new T.Mesh(new T.BoxGeometry(0.42, 0.42, 0.08), seatM); s1.position.set(sd * cabW * 0.25, fy + 0.18, cz - 0.15); s1.rotation.x = 0.15; g.add(s1); const hr = new T.Mesh(new T.BoxGeometry(0.22, 0.14, 0.08), seatM); hr.position.set(sd * cabW * 0.25, fy + 0.46, cz - 0.2); g.add(hr); }
          const dash = new T.Mesh(new T.BoxGeometry(cabW * 0.95, 0.16, 0.3), dark); dash.position.set(0, fy + 0.1, a[3][0] * L - L / 2 - 0.3); g.add(dash);
          const sw = new T.Mesh(new T.TorusGeometry(0.15, 0.02, 4, 12), dark); sw.position.set(-cabW * 0.25, fy + 0.24, a[3][0] * L - L / 2 - 0.5); sw.rotation.x = -0.5; g.add(sw); }
        { const ex = c.drive === "4WD" || c.p === "fast" ? [-1, 1] : [1]; for (const sd of ex) { const p = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.2, 8).rotateX(Math.PI / 2), chrome); p.position.set(sd * Wd * 0.33, 0.17 * Hh + 0.02, -L / 2 - 0.04); g.add(p); } }   // 머플러
        const holder = new T.Group(); holder.add(g); holder.userData.own = true; holder.userData.faces = [fm, rm]; return holder;
    }
    const carPool = (gm) => (gm === "jp" || gm === "kr" ? MYCARS.filter((c) => c.r === gm) : MYCARS);   // 랠리는 20대 모두
    const VIEW_N = ["차 뒤 (멀리)", "차 뒤 (가까이)", "운전석"];

    function loadScript(src) { return new Promise((ok, bad) => { const s = document.createElement("script"); s.async = false; s.src = src; s.onload = ok; s.onerror = () => bad(new Error(src + " 를 불러오지 못했습니다.")); document.head.appendChild(s); }); }
    let libP = null;
    function lib() {
        if (window.R3D_THREE && window.R3D_GFX && window.R3D_ROADS && window.R3D_CARGEN && window.R3D_UI) return Promise.resolve();
        // 한꺼번에 받고 차례대로 실행. 뒤의 다섯은 없어도 게임은 됨
        const get = (n, f, opt) => (window["R3D_" + n] ? 0 : opt ? loadScript(BASE + "racer3d/" + f).catch(() => 0) : loadScript(BASE + "racer3d/" + f));
        if (!libP) libP = Promise.all([get("UI", "ui3d.js"), get("THREE", "three3d.js"), get("GFX", "gfx3d.js"), get("ROADS", "roads3d.js"), get("CARGEN", "cars3.js", 1), get("SOUND", "sound3d.js", 1), get("VS", "vs3d.js", 1), get("CITY", "city3d.js", 1)]).catch((e) => { libP = null; throw e; });
        return libP;
    }
    // 서울 자료(약 11MB, 압축해서 4MB)는 자유 드라이브를 고를 때만 받음
    let seoulP = null, seoulOK = false;
    function seoul() {
        const get = (n, f, opt) => (window["R3D_" + n] ? 0 : opt ? loadScript(BASE + "racer3d/" + f).catch(() => 0) : loadScript(BASE + "racer3d/" + f));
        if (!seoulP) seoulP = Promise.all([get("NET", "seoul3d.js"), get("TERR", "terrain3d.js"), get("ALLEY", "alley3d.js", 1), get("BG", "bg3d.js", 1)]).then(() => { seoulOK = true; }).catch((e) => { seoulP = null; throw e; });
        return seoulP;
    }
    const WX = [null, "t_day", "t_dawn", "t_dusk", "t_night", "t_rain", "t_fog", "t_snow"];   // 고갯길 시간·날씨 고르기 (0 = 코스 기본)
    const DIFF = [{ n: "쉬움", v: 0.9, k: 0.8 }, { n: "보통", v: 1, k: 1 }, { n: "어려움", v: 1.06, k: 1.18 }];   // 상대 차 최고속 · 코너 속도 배수
    const PAINT = [[null, "기본"], [0xd01828, "빨강"], [0x1848c8, "파랑"], [0xf0c020, "노랑"], [0x18a050, "초록"], [0xf06010, "주황"], [0xf4f4f4, "흰색"], [0x101014, "검정"], [0x8030c0, "보라"], [0x20b8d0, "하늘"]];
    const MEDAL = [null, { n: "동메달", v: 26, k: 10, c: 0xc87838 }, { n: "은메달", v: 28.5, k: 13, c: 0xc8ccd4 }, { n: "금메달", v: 30, k: 16, c: 0xf0c020 }];
    const loadT = (k) => { const v = load(k, 0); return typeof v === "number" && v > 0 && v < 36000 ? v : 0; };   // 저장된 시간(초): 망가진 값은 기록 없음으로 봄
    const load = (k, d) => { try { const v = localStorage.getItem("racer3d." + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
    const save = (k, v) => { try { localStorage.setItem("racer3d." + k, JSON.stringify(v)); return true; } catch { return false; } };   // 저장됐으면 true
    // 고스트 기록 저장: 실패하면(저장 공간 부족) 가장 오래된 다른 고스트 기록부터 하나씩(3개까지) 지우며 다시 해 봄. 결과 { ok, cut: 지운 개수 }
    // 고스트 기록 검사: d 가 숫자 배열이고 길이가 3의 배수 · 6 이상, t 가 0보다 큰 숫자일 때만 씀 (아니면 null)
    const ghostOk = (g) => (g && typeof g === "object" && Array.isArray(g.d) && g.d.length >= 6 && g.d.length % 3 === 0 && g.d.every((x) => typeof x === "number" && isFinite(x)) && typeof g.t === "number" && g.t > 0 ? g : null);
    function saveGhost(k, v) {
        if (save(k, v)) return { ok: true, cut: 0 };
        const old = [];
        try { for (let i = 0; i < localStorage.length; i++) { const n = localStorage.key(i); if (n && n.startsWith("racer3d.ghostrec.") && n !== "racer3d." + k) { const m = /"at":(\d+)/.exec(localStorage.getItem(n) || ""); old.push([m ? +m[1] : 0, n]); } } } catch { /* 무시 */ }
        old.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));   // 저장한 때(at)가 이른 것부터 · 옛 기록(at 없음)이 맨 먼저
        let cut = 0, ok = false; for (const [, n] of old.slice(0, 3)) { try { localStorage.removeItem(n); cut++; } catch { /* 무시 */ } if ((ok = save(k, v))) break; }   // 하나 지울 때마다 다시 해 봄
        return { ok, cut };
    }
    function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const angD = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

    // ------------------------------------------------------------ 코스
    // 결과: { pts:[[x,z]], n, L, th[], k[], y[], rin[], startName, endName }
    function roadCourse(map) {   // 실제 도로: 15m 간격 점 → 두 번 다듬기 → 6m 간격, 높이는 60m 간격 실제 표고
        const D = window.R3D_ROADS && window.R3D_ROADS[map.road]; if (!D) return null;
        let P = [], x = 0, z = 0; for (const t of D.d.split(";")) { if (!t) continue; const [a, b] = t.split(",").map(Number); x += a; z += b; P.push([x, z]); }
        const ch = (Q) => { const o = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(Q[Q.length - 1]); return o; };
        P = ch(ch(P));
        let E0 = (D.e || "").split(",").map(Number); if (E0.length > 2 && E0[E0.length - 1] > E0[0] + 30) { P.reverse(); const l = P[0]; P = P.map((p) => [p[0] - l[0], p[1] - l[1]]); E0 = E0.slice().reverse(); }   // 오르막으로 받힌 길은 뒤집어 내리막으로
        const out = [P[0]]; let carry = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; let t = STEP - carry; while (t <= L) { out.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); t += STEP; } carry = L - (t - STEP); }
        let E = E0.filter((v) => isFinite(v)), e0 = E[0];   // 원본 D.e 는 바꾸지 않음 (두 번 불러도 같은 결과)
        if (D.flat) { E = []; for (let s = 0; s <= D.L + 60; s += 60) E.push(20 + 2.5 * Math.sin(s / 420) + 1.2 * Math.sin(s / 150 + 1)); e0 = E[0]; }   // 도시 도로: 평지 (완만한 오르내림만)
        else if (E.length < 2 || Math.max(...E) - Math.min(...E) < 5) { E = []; for (let s = 0; s <= D.L + 60; s += 60) E.push(1000 - s * 0.07 + 4 * Math.sin(s / 300)); e0 = E[0]; D.noElev = true; }   // 표고 자료가 없으면 고개 꼭대기에서 평균 7% 내리막
        const Es = E.map((_, i) => { let s = 0, c = 0; for (let j = i - 2; j <= i + 2; j++) if (j >= 0 && j < E.length) { s += E[j]; c++; } return s / c; }), s0 = Es[0];   // 표고 자료의 잔떨림 다듬기
        const yAt = (s) => { const f = clamp(s / 60, 0, Es.length - 1.001), i = Math.floor(f); return Es[i] + (Es[i + 1] - Es[i]) * (f - i) - s0; };
        void e0; if (map.rev) { const m = out.length - 1, l = out[m], Lr = m * STEP, yl = yAt(Lr); return { pts: out.slice().reverse().map((p) => [p[0] - l[0], p[1] - l[1]]), yAt: (s) => yAt(Lr - s) - yl }; }   // 오르막: 같은 길을 거꾸로
        return { pts: out, yAt };
    }
    function smoothTh(T0) {   // 길 방향을 앞뒤 7점 평균으로 (굽이 K 와 같은 폭) — 자료의 잔 꺾임 때문에 직진해도 차가 좌우로 까딱거리던 것 고침
        const n = T0.length, U = new Float64Array(n); U[0] = T0[0]; for (let i = 1; i < n; i++) U[i] = U[i - 1] + angD(T0[i] - T0[i - 1]);
        for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < n) { s += U[j]; c++; } T0[i] = s / c; }
    }
    function makeCourse(map) {
        const RW = window.R3D_ROADS && map.road && window.R3D_ROADS[map.road]; ROAD_W = map.city ? 15 : RW && RW.w ? RW.w : 12; ROAD_LN = map.city ? 4 : 2; ROAD_OW = !!(RW && RW.ow);
        const real = map.road ? roadCourse(map) : null;
        const r = rngOf(map.seed), n = real ? real.pts.length : Math.round(map.len / STEP) + 1, pts = real ? real.pts : [], d = map.d, touge = map.mode === "touge";
        let x = 0, z = 0, th = 0, k = 0, kt = 0, left = 0, sgn = 1;
        for (let i = 0; i < n && !real; i++) {
            if (left <= 0) {
                const q = r();
                if (map.city) { sgn = r() < 0.65 ? -sgn : sgn; if (q < 0.3) { kt = sgn / (150 + r() * 220); left = 12 + Math.floor(r() * 16); } else if (q < 0.5 + d * 0.15) { kt = sgn / (80 + r() * 60); left = 8 + Math.floor(r() * 8); } else { kt = 0; left = 12 + Math.floor(r() * 28); } }   // 도시 고속화도로: 길고 완만한 굽이
                else if (touge) { sgn = r() < 0.7 ? -sgn : sgn; if (q < 0.3 + d * 0.25) { kt = sgn / (15 + r() * 9); left = 6 + Math.floor(r() * 5); } else if (q < 0.75) { kt = sgn / (32 + r() * 30); left = 6 + Math.floor(r() * 10); } else { kt = 0; left = 4 + Math.floor(r() * 10); } }
                else { sgn = r() < 0.6 ? -sgn : sgn; if (q < 0.18 + d * 0.15) { kt = sgn / (24 + r() * 20); left = 5 + Math.floor(r() * 5); } else if (q < 0.6) { kt = sgn / (55 + r() * 110); left = 8 + Math.floor(r() * 14); } else { kt = 0; left = 8 + Math.floor(r() * 18); } }
                if (i < 18) kt = 0;
            }
            left--; k += (kt - k) * 0.12; th += k * STEP; pts.push([x, z]); x += Math.cos(th) * STEP; z += Math.sin(th) * STEP;
        }
        const C = { pts, map, slope: touge && !map.city, real: !!real, startName: touge && !map.city ? map.name.replace(/ \(.*\)$/, "") + (map.rev ? " 아래" : " 위") : "출발", endName: touge && !map.city ? (map.rev ? "위" : "아래") : "도착" };
        C.n = n; C.L = (n - 1) * STEP;
        const T0 = new Float64Array(n), K = new Float64Array(n), Y = new Float64Array(n);
        for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T0[i] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
        const kr = new Float64Array(n); for (let i = 1; i < n - 1; i++) kr[i] = angD(T0[i + 1] - T0[i - 1]) / (2 * STEP);
        for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < n) { s += kr[j]; c++; } K[i] = s / c; } smoothTh(T0);
        const A = 6 + d * 6, ph = r() * 6;
        for (let i = 0; i < n; i++) { const s = i * STEP; Y[i] = real ? real.yAt(s) : map.city ? (3.5 * Math.sin(s / 330 + ph) + 1.5 * Math.sin(s / 120 + 1 + ph)) * Math.min(1, s / 200) : touge ? -s * (0.055 + d * 0.025) + 3 * Math.sin(s / 90 + ph) : A * (0.6 * Math.sin(s / 180 + ph) + 0.35 * Math.sin(s / 61 + 1 + ph) + 0.8 * Math.sin(s / 410 + 2)) * Math.min(1, s / 150); }
        if (C.slope && real) {   // 고갯길 높이 다듬기 (v76): 표고 자료의 잡음으로 생긴 가짜 급경사를 없앰 — 앞뒤 150m 로 고르고, 경사를 13% 안으로 · 전체 높이차는 유지
            const sm = (A, w) => { const o = new Float64Array(n), P = new Float64Array(n + 1); for (let i = 0; i < n; i++) P[i + 1] = P[i] + A[i]; for (let i = 0; i < n; i++) { const q = Math.min(w, i, n - 1 - i); o[i] = (P[i + q + 1] - P[i - q]) / (2 * q + 1); } return o; }, y0 = Y[0], tot = Y[n - 1] - Y[0], mx = 0.13 * STEP; let Q = sm(sm(Y, 25), 12), g = new Float64Array(n - 1);
            for (let i = 0; i < n - 1; i++) g[i] = clamp(Q[i + 1] - Q[i], -mx, mx); for (let k = 0; k < 8; k++) { let t = 0, m = 0; for (const v of g) t += v; const e = tot - t; if (Math.abs(e) < 0.05) break; for (const v of g) if (Math.abs(v + Math.sign(e) * 1e-4) < mx) m++; for (let i = 0; i < n - 1; i++) if (m) g[i] = clamp(g[i] + e / m, -mx, mx); }
            Y[0] = y0; for (let i = 1; i < n; i++) Y[i] = Y[i - 1] + g[i - 1]; Y.set(sm(Y, 5));
        }
        C.th = T0; C.k = K; C.y = Y;
        const rin = new Float64Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let j = i - 12; j <= i + 12; j++) if (j >= 0 && j < n) m = Math.max(m, Math.abs(K[j])); rin[i] = m > 1e-4 ? 0.85 / m : 1e4; }
        C.rin = rin;
        if (real) { let b = 0; for (let i = 0; i < n; i++) b += Math.abs(K[i]); map.d = clamp((b / n - 0.006) / 0.03, 0, 1); map.len = C.L; }
        // 옆 여유: 같은 길의 다른 구간(지그재그 위아래 길)이 옆에 있으면 그 반까지만 땅·벽·그림을 펼침
        const G = new Map(), gk = (x, z) => Math.floor(x / 40) + "," + Math.floor(z / 40); pts.forEach((p, i) => { const k = gk(p[0], p[1]); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
        const lim = [new Float64Array(n).fill(170), new Float64Array(n).fill(170)];
        for (let i = 0; i < n; i++) { const p = pts[i], tx = Math.cos(T0[i]), tz = Math.sin(T0[i]), cx = Math.floor(p[0] / 40), cz = Math.floor(p[1] / 40);
            for (let a = cx - 2; a <= cx + 2; a++) for (let b = cz - 2; b <= cz + 2; b++) { const L = G.get(a + "," + b); if (L) for (const j of L) { if (Math.abs(j - i) < 12) continue; const vx = pts[j][0] - p[0], vz = pts[j][1] - p[1], al = vx * tx + vz * tz, la = -vx * tz + vz * tx; if (Math.abs(al) > 20) continue; const sd = la > 0 ? 1 : 0, h = Math.abs(la) / 2 - 0.5; if (h < lim[sd][i]) lim[sd][i] = Math.max(ROAD_W / 2 + 0.6, h); } } }
        // 땅을 펼치는 방향으로 나아가다 다른 구간 길(위아래 지그재그 길)에 14m 안으로 닿으면 그 앞에서 멈춤 — 비스듬히 겹치는 산 땅이 아래 길을 덮지 않게
        for (let i = 0; i < n; i++) for (const sd of [0, 1]) { const p = pts[i], nx = -Math.sin(T0[i]) * (sd ? 1 : -1), nz = Math.cos(T0[i]) * (sd ? 1 : -1);
            for (let dd = 8; dd < lim[sd][i] + 14; dd += 4) { const qx = p[0] + nx * dd, qz = p[1] + nz * dd, cx = Math.floor(qx / 40), cz = Math.floor(qz / 40); let hit = false;
                for (let a = cx - 1; a <= cx + 1 && !hit; a++) for (let b = cz - 1; b <= cz + 1 && !hit; b++) { const L = G.get(a + "," + b); if (L) for (const j of L) { if (Math.abs(j - i) < 25) continue; if (Math.hypot(pts[j][0] - qx, pts[j][1] - qz) < 14) { hit = true; break; } } }
                if (hit) { lim[sd][i] = Math.max(ROAD_W / 2 + 0.6, Math.min(lim[sd][i], dd - 12)); break; } } }
        C.lim = lim.map((A) => A.map((_, i) => { let m = 999; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < n) m = Math.min(m, A[j]); return m; }));
        return C;
    }
    // s 위치의 점·방향·높이 (보간)
    function at(C, s) {
        const f = clamp(s / STEP, 0, C.n - 1.001), i = Math.floor(f), t = f - i, a = C.pts[i], b = C.pts[i + 1];
        return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: C.y[i] + (C.y[i + 1] - C.y[i]) * t, th: C.th[i] + angD(C.th[i + 1] - C.th[i]) * t, k: C.k[i] + (C.k[i + 1] - C.k[i]) * t, i };
    }
    // ------------------------------------------------------------ 밤 드라이브 · 자유 드라이브: 강동구 도로망 (R3D_NET) — 길마다 코스 하나, 갈림길에서 이어 달림
    function mkC(pts, lim) {   // 점 목록(6m 간격) → 코스 (평지)
        const n = pts.length, T0 = new Float64Array(n), K = new Float64Array(n), kr = new Float64Array(n), rin = new Float64Array(n);
        for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T0[i] = Math.atan2(b[1] - a[1], b[0] - a[0]); }
        for (let i = 1; i < n - 1; i++) kr[i] = angD(T0[i + 1] - T0[i - 1]) / (2 * STEP);
        for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < n) { s += kr[j]; c++; } K[i] = s / c; } smoothTh(T0);
        for (let i = 0; i < n; i++) { let m = 0; for (let j = i - 12; j <= i + 12; j++) if (j >= 0 && j < n) m = Math.max(m, Math.abs(K[j])); rin[i] = m > 1e-4 ? 0.85 / m : 1e4; }
        return { pts, n, L: (n - 1) * STEP, th: T0, k: K, y: Float64Array.from(pts, (p) => p[2] || 0), rin, lim: lim || [new Float64Array(n).fill(170), new Float64Array(n).fill(170)], real: true, free: true, startName: "출발", endName: "" };
    }
    function resamp(P) {   // 꺾은선 → 6m 간격 점
        const out = [P[0]]; let carry = 0;
        for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; let t = STEP - carry; while (t <= L) { out.push(a[2] || b[2] ? [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t / L] : [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); t += STEP; } carry = L - (t - STEP); }
        return out;
    }
    // ------------------------------------------------------------ 서울 땅 높이판 (terrain3d.js · 실제 표고): 자유 드라이브의 길 · 건물 · 물건 · 차를 모두 이 위에 얹음. 파일이 없으면 예전처럼 평지
    let TRR = null;
    function terr() {
        if (TRR || !window.R3D_TERR) return TRR; const D = window.R3D_TERR, nx = D.nx, nz = D.nz, q = new Int32Array(nx * nz), t = D.d, cd = (c) => (c < 92 ? c - 35 : c - 36); let i = 0, k = 0, zr = 0;
        for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++, k++) { let e = 0; if (zr > 0) zr--; else { const c = t.charCodeAt(i++); if (c === 32) zr = cd(t.charCodeAt(i++)); else { const v = cd(c); if (v === 90) { e = cd(t.charCodeAt(i)) * 90 + cd(t.charCodeAt(i + 1)) - 4000; i += 2; } else e = v - 44; } }
            q[k] = e + (z ? (x ? q[k - 1] + q[k - nx] - q[k - nx - 1] : q[k - nx]) : x ? q[k - 1] : 0); }
        const NX = nx * 2 - 1, NZ = nz * 2 - 1, H = new Float32Array(NX * NZ), md = (a, b, c, d) => (9 * (b + c) - a - d) / 16;   // 50m → 25m: 사이 점은 부드러운 곡선으로
        for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const o = z * 2 * NX + x * 2, a = z * nx + x; H[o] = q[a] * 0.2; if (x < nx - 1) H[o + 1] = 0.2 * md(q[x ? a - 1 : a], q[a], q[a + 1], q[x < nx - 2 ? a + 2 : a + 1]); }
        for (let z = 1; z < NZ; z += 2) for (let x = 0; x < NX; x++) { const f = (y) => H[clamp(y, 0, NZ - 1) * NX + x]; H[z * NX + x] = md(f(z - 3), f(z - 1), f(z + 1), f(z + 3)); }
        return (TRR = { x0: D.x0, z0: D.z0, nx: NX, nz: NZ, s: 25, H });
    }
    let HGX = 0, HGZ = 0;   // 마지막으로 잰 자리의 기울기 (동쪽 · 남쪽)
    function hq(x, z) {
        const t = TRR; if (!t) { HGX = HGZ = 0; return 0; } const u = clamp((x - t.x0) / 25, 0, t.nx - 1.001), v = clamp((z - t.z0) / 25, 0, t.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * t.nx + i, H = t.H, h0 = H[k], h1 = H[k + 1], h2 = H[k + t.nx], h3 = H[k + t.nx + 1];
        HGX = ((h1 - h0) * (1 - b) + (h3 - h2) * b) / 25; HGZ = ((h2 - h0) * (1 - a) + (h3 - h1) * a) / 25; return (h0 * (1 - a) + h1 * a) * (1 - b) + (h2 * (1 - a) + h3 * a) * b;
    }
    const inTun = (y) => clamp(-y / 2, 0, 1);   // 길이 땅 밑이면 1: 옆으로 기울지 않게 (산비탈을 따라 눕지 않게)
    let NETC = null;
    const HWRE = /^(올림픽대로|강변북로|내부순환로|동부간선로|북부간선로|북부간선도로|서부간선로|서부간선도로|강남순환로|분당수서로|경부고속도로|수도권제1순환고속도로)$/;   // 자동차 전용 길: 중앙분리대 · 옆 방호벽, 보도 · 가로수 · 가게 · 횡단보도 없음
    function netCourses() {   // 길 35개를 코스로 (한 번만 만듦) · 옆 여유(lim)는 다른 길까지 따져서 땅이 다른 길을 덮지 않게
        if (NETC) return NETC; const N = window.R3D_NET; if (!N) return null; terr();
        const ch = (Q) => { const o = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(Q[Q.length - 1]); return o; };
        const E = N.edges.map((e, id) => { const P = ch(e.p.split(";").filter(Boolean).map((t) => t.split(",").map(Number))), pts = resamp(P); return { id, name: e.n, a: e.a, b: e.b, w: e.w || 15, bld: e.b2 || "", pts, rpts: pts.slice().reverse() }; });
        const hd = N.nodes.map(() => 0); for (const e of E) if (HWRE.test(e.name)) { hd[e.a]++; hd[e.b]++; }
        const UP = hd.map((v) => v >= 2);   // 자동차 전용 길이 이어지는 교차점: 고가가 내려오지 않고 위로 지나감 (다른 길은 그 밑 땅 높이 · 갈아탈 때만 오르내리는 길)
        for (const e of E) { const n = e.pts.length, L = (n - 1) * STEP; if (!HWRE.test(e.name)) continue; e.up = [UP[e.a], UP[e.b]]; if (!e.up[0] && !e.up[1] && L < 420) continue;   // 그 밖의 끝은 36m 지나 120m 에 걸쳐 6.5m 오르내림
            const r0 = Math.min(36, L * 0.2), rl = Math.max(1, Math.min(120, L - r0 - 1)), sm = (d) => { const t = clamp((d - r0) / rl, 0, 1); return t * t * (3 - 2 * t); };
            e.pts.forEach((p, i) => { p[2] = 6.5 * Math.min(e.up[0] ? 1 : sm(i * STEP), e.up[1] ? 1 : sm((n - 1 - i) * STEP)); }); }
        if (TRR && window.R3D_MT) {   // 산을 뚫는 터널: 땅은 산 그대로 두고 길만 양 끝 높이를 이은 곧은 선을 따라 산 밑으로 (p[2] = 땅에서 잰 높이)
            const G2 = new Map(), key = (x, z) => Math.floor(x / 40) + "," + Math.floor(z / 40);
            for (const [t, ha, hb] of window.R3D_MT) { const Q = t.split(";").map((u) => u.split(",").map(Number)); let L = 0; const D = [0]; for (let k = 1; k < Q.length; k++) D.push((L += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1])));
                for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], l = D[k] - D[k - 1] || 1; for (let d = 0; d < l; d += 8) { const f = d / l, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, kk = key(x, z); if (!G2.has(kk)) G2.set(kk, []); G2.get(kk).push([x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l, ha + (hb - ha) * (D[k - 1] + d) / L]); } } }
            for (const e of E) { const n = e.pts.length, V = new Float64Array(n), F = new Uint8Array(n); let any = false;
                for (let i = 0; i < n; i++) { const p = e.pts[i], q = e.pts[Math.min(n - 1, i + 1)], o = e.pts[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, cx = Math.floor(p[0] / 40), cz = Math.floor(p[1] / 40); let bd = 13;
                    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of G2.get((cx + a) + "," + (cz + b)) || []) { const d = Math.hypot(m[0] - p[0], m[1] - p[1]); if (d < bd && Math.abs((m[2] * (q[0] - o[0]) + m[3] * (q[1] - o[1])) / l) > 0.85) { bd = d; V[i] = m[4]; F[i] = 1; any = true; } } }
                if (!any) continue; e.mt = F; e.tun = true;
                for (let i = 0; i < n; i++) if (F[i]) { let a = i, b = i; while (a > 0 && F[a - 1]) a--; while (b < n - 1 && F[b + 1]) b++; for (let j = a; j <= b; j++) { const p = e.pts[j], w = Math.min(a === 0 ? 1 : (j - a) * STEP / 36, b === n - 1 ? 1 : (b - j) * STEP / 36, 1), d = Math.min(0, V[j] - hq(p[0], p[1])) * w; if (d < 0) p[2] = (p[2] || 0) * clamp(1 + d / 6, 0, 1) + d; } i = b; } }
        }
        if (TRR) {   // 산 터널과 그 위로 지나는 길이 한 교차점으로 묶인 곳: 터널끼리 새 교차점으로 떼어 냄 (땅속에서 산 위 길로 꺾어 나오지 않게)
            const ends = N.nodes.map(() => []); for (const e of E) { ends[e.a].push([e, 0]); ends[e.b].push([e, 1]); }
            const last = (q) => q[0].pts[q[1] ? q[0].pts.length - 1 : 0], tie = (q) => { q[0].tie = q[0].tie || [0, 0]; q[0].tie[q[1]] = 1; };
            for (let k = 0, K = ends.length; k < K; k++) { const deep = ends[k].filter((q) => (last(q)[2] || 0) < -8), top = ends[k].filter((q) => !deep.includes(q)); if (deep.length >= 2 && top.length) { const id = N.nodes.length; N.nodes.push(N.nodes[k].slice()); UP.push(UP[k]); for (const q of deep) q[0][q[1] ? "b" : "a"] = id; } else if (deep.length && top.length) deep.forEach(tie);
                if (top.some((q) => (last(q)[2] || 0) > -0.3)) top.forEach((q) => { if ((last(q)[2] || 0) < -0.3) tie(q); }); }
        }
        if (window.R3D_TUN) {   // 지하차도 (OSM tunnel=yes): 그 자리 길을 7m 내리고 앞뒤 110m 에 걸쳐 오르내림
            const TG = new Map(), tk = (x, z) => Math.floor(x / 60) + "," + Math.floor(z / 60);
            for (const w of window.R3D_TUN) { const Q = w.split(";").map((t) => t.split(",").map(Number)); for (let k = 0; k < Q.length - 1; k++) { const a = Q[k], b = Q[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= L; d += 30) { const key = tk(a[0] + (b[0] - a[0]) * d / (L || 1), a[1] + (b[1] - a[1]) * d / (L || 1)); let arr = TG.get(key); if (!arr) TG.set(key, (arr = [])); arr.push(a, b); } } }
            const dseg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2, 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
            for (const e of E) { const n = e.pts.length, fl = new Uint8Array(n); let any = false;
                for (let i = 0; i < n; i++) { if (e.mt && e.mt[i]) continue; const p = e.pts[i], gx = Math.floor(p[0] / 60), gz = Math.floor(p[1] / 60); outer: for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const arr = TG.get((gx + dx) + "," + (gz + dz)); if (!arr) continue; for (let q = 0; q < arr.length; q += 2) { const A0 = arr[q], A1 = arr[q + 1], la2 = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) || 1, pp = e.pts[Math.min(n - 1, i + 1)], pm = e.pts[Math.max(0, i - 1)], lb2 = Math.hypot(pp[0] - pm[0], pp[1] - pm[1]) || 1; if (Math.abs(((A1[0] - A0[0]) * (pp[0] - pm[0]) + (A1[1] - A0[1]) * (pp[1] - pm[1])) / la2 / lb2) > 0.85 && dseg(p, A0, A1) < 9) { fl[i] = 1; any = true; break outer; } } } }   // 같은 방향으로 겹치는 지하차도만 (밑으로 지나가는 다른 길 때문에 내려가지 않게)
                if (!any) continue; const dd = new Float64Array(n).fill(1e9); let last = -1e9; for (let i = 0; i < n; i++) { if (fl[i]) last = i; dd[i] = (i - last) * STEP; } last = 1e9; for (let i = n - 1; i >= 0; i--) { if (fl[i]) last = i; dd[i] = Math.min(dd[i], (last - i) * STEP); }
                const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }; let deep = 0;
                e.pts.forEach((p, i) => { const f = sm(1 - dd[i] / 110) * Math.min(sm((i * STEP - 25) / 90), sm(((n - 1 - i) * STEP - 25) / 90)); if (f > 0 && !((p[2] || 0) < 0)) { p[2] = (p[2] || 0) * (1 - f) - 7 * f; deep = Math.max(deep, f); } });
                if (deep > 0.3) e.tun = true; }
        }
        if (TRR) for (const e of E) if (e.tun) {   // 땅 밑으로 드나드는 자리: 경사가 13%를 넘지 않게 미리 내려가기 시작함 (땅 높이로 이어지는 끝은 그대로)
            const n = e.pts.length, g = 0.13 * STEP, h = e.pts.map((p) => hq(p[0], p[1])), y = h.map((v, i) => v + (e.pts[i][2] || 0)), z = y.slice(), T0 = [0, n - 1].map((i, k) => (e.tie && e.tie[k] ? h[i] : (e.pts[i][2] || 0) > -0.3 ? y[i] : null));
            let m = 1e9; for (let i = 0; i < n; i++) { if ((e.pts[i][2] || 0) < -0.3) m = Math.min(m + g, y[i]); else m += g; z[i] = Math.min(z[i], m); } m = 1e9; for (let i = n - 1; i >= 0; i--) { if ((e.pts[i][2] || 0) < -0.3) m = Math.min(m + g, y[i]); else m += g; z[i] = Math.min(z[i], m); }
            T0.forEach((v, k) => { if (v != null) for (let i = 0; i < n; i++) z[i] = Math.max(z[i], Math.min(h[i] + Math.max(0, e.pts[i][2] || 0), v - g * (k ? n - 1 - i : i))); });
            for (let q = 0; q < 3; q++) { const w = z.slice(); for (let i = 1; i < n - 1; i++) if (Math.min(w[i - 1] - h[i - 1], w[i] - h[i], w[i + 1] - h[i + 1]) < -0.3) z[i] = Math.min((w[i - 1] + 2 * w[i] + w[i + 1]) / 4, h[i] + Math.max(0, e.pts[i][2] || 0)); }
            for (let i = 0; i < n; i++) { const d = z[i] - h[i]; if (Math.abs(d - (e.pts[i][2] || 0)) > 0.01) e.pts[i][2] = d; }
        }
        const G = new Map(), gk = (x, z) => Math.floor(x / 40) + "," + Math.floor(z / 40);
        E.forEach((e) => e.pts.forEach((p, i) => { const k = gk(p[0], p[1]); if (!G.has(k)) G.set(k, []); G.get(k).push(e.id, i); }));
        for (const e of E) {
            const pts = e.pts, n = pts.length, lim = [new Float64Array(n).fill(170), new Float64Array(n).fill(170)], C = mkC(pts, lim), T0 = C.th, hw = e.w / 2;
            for (let i = 0; i < n; i++) { const p = pts[i], tx = Math.cos(T0[i]), tz = Math.sin(T0[i]), cx = Math.floor(p[0] / 40), cz = Math.floor(p[1] / 40);
                for (let a = cx - 2; a <= cx + 2; a++) for (let b = cz - 2; b <= cz + 2; b++) { const L = G.get(a + "," + b); if (L) for (let q = 0; q < L.length; q += 2) { const id = L[q], j = L[q + 1]; if (id === e.id && Math.abs(j - i) < 12) continue; const o = E[id].pts[j], vx = o[0] - p[0], vz = o[1] - p[1], al = vx * tx + vz * tz, la = -vx * tz + vz * tx; if (Math.abs(al) > 20) continue; const sd = la > 0 ? 1 : 0, h = Math.abs(la) / 2 - 0.5; if (h < lim[sd][i]) lim[sd][i] = h; } } }
            for (let i = 0; i < n; i++) for (const sd of [0, 1]) { const p = pts[i], nx = -Math.sin(T0[i]) * (sd ? 1 : -1), nz = Math.cos(T0[i]) * (sd ? 1 : -1);
                for (let dd = 8; dd < lim[sd][i] + 14; dd += 4) { const qx = p[0] + nx * dd, qz = p[1] + nz * dd, cx = Math.floor(qx / 40), cz = Math.floor(qz / 40); let hit = false;
                    for (let a = cx - 1; a <= cx + 1 && !hit; a++) for (let b = cz - 1; b <= cz + 1 && !hit; b++) { const L = G.get(a + "," + b); if (L) for (let q = 0; q < L.length; q += 2) { const id = L[q], j = L[q + 1]; if (id === e.id && Math.abs(j - i) < 25) continue; const o = E[id].pts[j]; if (Math.hypot(o[0] - qx, o[1] - qz) < 14) { hit = true; break; } } }
                    if (hit) { lim[sd][i] = Math.max(hw + 0.6, Math.min(lim[sd][i], dd - 12)); break; } } }
            C.lim = lim.map((A) => A.map((_, i) => { let m = 999; for (let j = i - 3; j <= i + 3; j++) if (j >= 0 && j < n) m = Math.min(m, A[j]); return Math.max(0, m); }));
            e.C = C;
        }
        NETC = { N, E, UP }; return NETC;
    }
    let LMC = null;
    function lmNear() {   // 이름난 곳마다 가장 가까운 길 자리 (길 번호 e · 점 번호 i · 어느 쪽 sd · 거리 d)
        if (LMC) return LMC; LMC = []; if (!NETC || !window.R3D_LM) return LMC;
        const GS = 250, G = new Map();   // 길 점을 250m 칸에 담아 가까운 칸부터 찾음 (전에는 이름난 곳마다 모든 길 점을 다 봄 — 시작이 2.8초 느려짐)
        for (const e of NETC.E) for (let i = 0; i < e.pts.length; i += 2) { const k = Math.floor(e.pts[i][0] / GS) + "," + Math.floor(e.pts[i][1] / GS); let a = G.get(k); if (!a) G.set(k, a = []); a.push(e.id, i); }
        for (const [name, kind, x, z] of window.R3D_LM) { let b = null; const gx = Math.floor(x / GS), gz = Math.floor(z / GS);
            for (let r = 0; r < 80 && !(b && b.d <= (r - 1) * GS); r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const a = G.get((gx + dx) + "," + (gz + dz)); if (!a) continue;
                for (let q = 0; q < a.length; q += 2) { const pt = NETC.E[a[q]].pts[a[q + 1]], d = Math.hypot(pt[0] - x, pt[1] - z); if (!b || d < b.d) b = { e: a[q], i: a[q + 1], d }; } }
            if (!b) continue; const C = NETC.E[b.e].C, i = Math.min(b.i, C.n - 1), p = C.pts[i]; LMC.push({ name, kind, x, z, e: b.e, i, d: Math.round(b.d), sd: (x - p[0]) * -Math.sin(C.th[i]) + (z - p[1]) * Math.cos(C.th[i]) >= 0 ? 1 : -1 }); }
        return LMC;
    }
    // 가게 이름: 업종마다 지어낸 이름 몇 개를 돌려 씀 (실제 상표를 쓰지 않음 · 비슷하게 흉내 내지도 않음)
    const SHOPN = { c: [["하루24 편의점", "#1f8a5a"], ["모퉁이 편의점", "#2a5ad0"], ["별밤 편의점", "#7a3ac0"]], k: [["달콩커피", "#6a4a2a"], ["구름다방", "#3a8aa0"], ["솔바람 카페", "#2a7a4a"]], f: [["버거마루", "#d04a1a"], ["한입분식", "#e0902a"], ["튀김공방", "#c0352a"]], n: [["새솔은행", "#1a4a9a"], ["두레은행", "#0a7a6a"]], g: [["달려 주유소", "#d03a2a"], ["한길 주유소", "#e0a01a"]], m: [["큰장마트", "#d0352a"], ["알뜰 장터", "#e07a1a"]], d: [["별빛 백화점", "#8a2a6a"]], b: [["빵굽는 집", "#a8702a"]], p: [["늘봄약국", "#1a8a4a"]], v: [["은하 영화관", "#4a2a8a"]],
        r: [["엄마손 국밥", "#8a3a1a"], ["돌솥집", "#5a3a2a"], ["맛나 칼국수", "#2a6a8a"], ["불맛 갈비", "#b02a1a"], ["바다횟집", "#1a5aa0"], ["청기와 냉면", "#1a7a8a"], ["골목 떡볶이", "#d0402a"], ["장터 순대국", "#7a4a1a"], ["옛날 짜장", "#3a3a3a"], ["숯불 닭갈비", "#c04a1a"], ["시골 보리밥", "#5a7a2a"], ["만두 빚는 집", "#8a5a3a"]] };
    let SHC = null;
    function shopNear() {
        if (SHC) return SHC; SHC = []; if (!NETC || !window.R3D_SHOP) return SHC;
        for (const t of window.R3D_SHOP.split(";")) { const v = t.split(","), cat = v[8], N = SHOPN[cat]; if (!N || !NETC.E[+v[0]] || HWRE.test(NETC.E[+v[0]].name)) continue; const nm = N[Math.abs(Math.round(+v[0] * 31 + +v[1] * 7)) % N.length];
            SHC.push({ e: +v[0], s: +v[1], sd: +v[2], front: +v[3], w: +v[4], dp: +v[5], h: +v[6], slab: v[7] === "1", cat, t: nm[0], col: nm[1] }); }
        return SHC;
    }
    const netFe = (map) => (typeof map.fe === "number" ? map.fe : NETC.E.filter((e) => e.name === map.fe).sort((a, b) => b.pts[0][0] - a.pts[0][0])[0].id);   // 출발 길: 그 이름의 길 가운데 가장 동쪽(강동구) 토막
    const netPts = (c) => (c.d > 0 ? NETC.E[c.id].pts : NETC.E[c.id].rpts);
    const netEnd = (c) => (c.d > 0 ? NETC.E[c.id].b : NETC.E[c.id].a);
    const netHead = (c, end) => { const P = netPts(c), n = P.length, k = Math.min(n - 1, 4), a = end ? P[n - 1 - k] : P[0], b = end ? P[n - 1] : P[k]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    function netOpts(cur) {   // 갈림길에서 고를 수 있는 길 (돌아가는 길 빼고) · 회전각 순 (음수 = 왼쪽)
        const node = netEnd(cur), h = netHead(cur, true), o = [];
        for (const e of NETC.E) { if (e.id === cur.id) continue; if (e.a === node) o.push({ id: e.id, d: 1 }); if (e.b === node) o.push({ id: e.id, d: -1 }); }
        o.push({ id: cur.id, d: -cur.d });   // 유턴 (왔던 길로 되돌아가기)
        for (const c of o) c.ang = angD(netHead(c, false) - h);
        return o.sort((p, q) => p.ang - q.ang);
    }
    function netPick(cur, want) { const o = netOpts(cur); if (want < 0) return o[0]; if (want > 0) return o[o.length - 1]; return o.reduce((m, c) => (Math.abs(c.ang) < Math.abs(m.ang) ? c : m)); }
    function netChain(F) {   // 지금 길(F.cur, 앞 F.t0 m 잘라냄) + 갈림길 곡선 + 다음 길(F.nxt) → 하나의 코스
        const A = netPts(F.cur), B = netPts(F.nxt), LA = (A.length - 1) * STEP, LB = (B.length - 1) * STEP, nd = NETC.N.nodes[netEnd(F.cur)], uturn = F.nxt.id === F.cur.id;
        const hA = A[A.length - 1][2] || 0, hB = B[0][2] || 0, rampM = !uturn && Math.abs(hA - hB) > 3;   // 고가 ↔ 아랫길: 오른쪽으로 빠지는 긴 진출입로 (130m)
        const Ta = rampM && hA > hB ? Math.min(130, LA * 0.45) : Math.min(20, LA * 0.35, LB * 0.35), Tb = rampM && hB > hA ? Math.min(130, LB * 0.45) : Math.min(20, LA * 0.35, LB * 0.35);
        const i0 = Math.min(A.length - 3, Math.round(F.t0 / STEP)), i1 = Math.max(i0 + 1, A.length - 1 - Math.round(Ta / STEP)), j0 = Math.max(1, Math.round(Tb / STEP));
        const P = A.slice(i0, i1 + 1), p0 = A[i1], p2 = B[j0]; let la = 0; for (let i = 1; i < P.length; i++) la += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        const pa = A[Math.max(0, i1 - 1)], tl = Math.hypot(p0[0] - pa[0], p0[1] - pa[1]) || 1, tx = (p0[0] - pa[0]) / tl, tz = (p0[1] - pa[1]) / tl;
        const pb = B[Math.min(B.length - 1, j0 + 1)], tl2 = Math.hypot(pb[0] - p2[0], pb[1] - p2[1]) || 1, ux = (pb[0] - p2[0]) / tl2, uz = (pb[1] - p2[1]) / tl2;
        let c1, c2;
        if (uturn) { c1 = [p0[0] + tx * 20 - tz * 10, p0[1] + tz * 20 + tx * 10]; c2 = [p0[0] + tx * 20 + tz * 10, p0[1] + tz * 20 - tx * 10]; }   // 유턴: 오른쪽으로 부풀었다 돌아오는 물방울 모양
        else if (rampM) { const k1 = Ta * 0.45, k2 = Tb * 0.45; c1 = [p0[0] + tx * k1 - tz * 10, p0[1] + tz * k1 + tx * 10]; c2 = [p2[0] - ux * k2 - uz * 10, p2[1] - uz * k2 + ux * 10]; }   // 진출입로: 두 길 모두 오른쪽 바깥으로
        const K = rampM ? Math.max(16, Math.round((Ta + Tb) / 7)) : 12;
        let lb = 0, q = p0; for (let k = 1; k <= K; k++) { const t = k / K, u = 1 - t, b = c1 ? [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]] : [u * u * p0[0] + 2 * u * t * nd[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * nd[1] + t * t * p2[1]]; const z0 = p0[2] || 0, z2 = p2[2] || 0; if (z0 || z2) { const w = t * t * (3 - 2 * t); b[2] = z0 + (z2 - z0) * w; if (TRR && Math.min(z0, z2) < -2) { const a0 = z0 + hq(p0[0], p0[1]), a2 = z2 + hq(p2[0], p2[1]); b[2] = a0 + (a2 - a0) * w - hq(b[0], b[1]); } } lb += Math.hypot(b[0] - q[0], b[1] - q[1]); q = b; P.push(b); }
        F.ramp = (p0[2] || 0) > 0.3 || (p2[2] || 0) > 0.3 ? [p0, ...P.slice(-K)] : null;   // 높이가 있는 갈림길 곡선: 오르내리는 길을 그려 줌
        F.rampM = rampM;
        for (let j = j0 + 1; j < B.length; j++) P.push(B[j]);
        const C = mkC(resamp(P)); C.map = F.map; if (TRR) { C.rel = C.y; C.y = C.y.map((y, i) => y + hq(C.pts[i][0], C.pts[i][1])); }   // rel = 땅에서 잰 높이 · y = 실제 높이
        F.sJ = la + lb / 2; F.sB = la + lb; F.T = j0 * STEP; F.C = C;
        F.safe = NETC.UP[netEnd(F.cur)] || hA > 0.3 ? LA - F.t0 - 150 : 1e9;   // 진출입로가 생길 수 있는 갈림길: 150m 앞에서 길 고르기를 굳힘
        return C;
    }
    function pacenote(C, s) {
        let best = 0, sign = 0;
        for (let d = 25; d <= 110; d += 6) { const kk = at(C, s + d).k; if (Math.abs(kk) > Math.abs(best)) { best = kk; sign = Math.sign(kk); } }
        const r = Math.abs(best) > 1e-5 ? 1 / Math.abs(best) : 1e9;
        const g = r < 25 ? 1 : r < 45 ? 2 : r < 70 ? 3 : r < 110 ? 4 : r < 170 ? 5 : r < 260 ? 6 : 0;
        return { g, dir: sign };   // dir>0 오른쪽
    }

    // ------------------------------------------------------------ 그림 재료 (캔버스로 만드는 무늬)
    function cvs(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c; }
    function roadTex(kind) {
        return cvs(64, 64, (g, w, h) => {
            const B = { touge: [78, 80, 88], tougeSnow: [70, 72, 80], tarmac: [84, 86, 92], dirt: [168, 116, 70], gravel: [140, 128, 112], sand: [214, 150, 90], snow: [226, 232, 242] }[kind] || [80, 80, 88];
            const N = kind === "gravel" ? 34 : kind === "snow" ? 10 : 18;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (Math.random() - 0.5) * N; g.fillStyle = `rgb(${B[0] + v | 0},${B[1] + v | 0},${B[2] + v | 0})`; g.fillRect(x, y, 1, 1); }
            const ruts = (col) => { g.fillStyle = col; for (const rx of [13, 45]) for (let y = 0; y < h; y++) g.fillRect(rx + Math.round(Math.sin(y / 9) * 1), y, 6, 1); };
            if (kind === "touge") { g.fillStyle = "#f2f2f2"; g.fillRect(1, 0, 2, h); g.fillRect(w - 3, 0, 2, h); g.fillStyle = "#f0c020"; g.fillRect(29, 0, 2, h); g.fillRect(33, 0, 2, h); return; }
            if (kind === "tougeSnow") { for (let y = 0; y < h; y++) { const e = 6 + Math.round(Math.sin(y / 5) * 2 + Math.random()); g.fillStyle = "#e8eef8"; g.fillRect(0, y, e, 1); g.fillRect(w - e, y, e, 1); g.fillStyle = "#c8d0dc"; g.fillRect(27 + (y % 7 < 3 ? 1 : 0), y, 10, 1); } return; }
            if (kind === "tarmac") { g.fillStyle = "#f2f2f2"; g.fillRect(1, 0, 2, h); g.fillRect(w - 3, 0, 2, h); g.fillRect(31, 0, 2, h * 0.5); return; }
            if (kind === "dirt") { ruts("rgba(110,72,40,.55)"); return; }
            if (kind === "sand") { ruts("rgba(170,100,50,.5)"); return; }
            if (kind === "snow") { ruts("rgba(150,160,180,.7)"); return; }
            if (kind === "gravel") { ruts("rgba(90,80,70,.45)"); for (let k = 0; k < 40; k++) { g.fillStyle = Math.random() < 0.5 ? "#d8d0c0" : "#5a5048"; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 1, 1); } }
        });
    }
    // ------------------------------------------------------------ 실사풍 그래픽 (G 로 켜고 끔) — 반사 재질 · 하늘 반사 · 그림자 · 균열 아스팔트 · 콘크리트 옹벽
    let CITY_RD = false;   // 도시 길: 중앙선을 굵은 노란 두 줄로
    function asphaltTex(kind, touge) {
        return cvs(256, 1024, (g, w, h) => {
            const B = { dirt: [150, 108, 70], gravel: [128, 118, 104], sand: [196, 146, 96], snow: [222, 228, 238] }[kind] || [88, 90, 96];
            const id = g.createImageData(w, h), d = id.data, R = rngOf(4242);
            for (let i = 0; i < w * h; i++) { const v = (R() - 0.5) * 26 + (R() < 0.04 ? (R() - 0.5) * 70 : 0); d[i * 4] = B[0] + v; d[i * 4 + 1] = B[1] + v; d[i * 4 + 2] = B[2] + v; d[i * 4 + 3] = 255; }
            g.putImageData(id, 0, 0);
            if (kind === "snow") { g.fillStyle = "rgba(120,130,150,.35)"; for (const x0 of [52, 180]) g.fillRect(x0, 0, 26, h); return; }
            if (/dirt|gravel|sand/.test(kind)) { g.fillStyle = "rgba(60,40,20,.25)"; for (const x0 of [50, 178]) g.fillRect(x0, 0, 30, h); return; }
            // 바퀴 자국 (조금 어둡고 매끈) · 땜질 자국 · 균열
            if (ROAD_LN === 4) { for (let y = 0; y < h; y += 256) { g.fillStyle = "#e4e4de"; g.fillRect(62, y, 4, 110); g.fillRect(190, y, 4, 110); } }   // 4차로: 흰 점선 차선
            g.fillStyle = "rgba(20,20,24,.18)"; for (const x0 of [44, 92, 162, 210]) g.fillRect(x0, 0, 18, h);
            for (let k = 0; k < 6; k++) { const x0 = 30 + R() * 190, y0 = R() * h, rx = 12 + R() * 28, ry = 20 + R() * 50; g.fillStyle = "rgba(30,30,34,.22)"; g.beginPath(); g.ellipse(x0, y0, rx, ry, R(), 0, Math.PI * 2); g.fill(); }
            g.strokeStyle = "rgba(12,12,14,.85)"; g.lineWidth = 1.2;
            for (let k = 0; k < 14; k++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 18; s++) { x += (R() - 0.5) * 14; y += R() * 16 - 3; g.lineTo(x, y); if (R() < 0.15) { g.moveTo(x, y); } } g.stroke(); }
            // 차선 (닳은 가장자리)
            const line = (x0, ww, col) => { for (let y = 0; y < h; y++) for (let x = x0; x < x0 + ww; x++) { if (R() < 0.12) continue; g.fillStyle = col; g.globalAlpha = 0.75 + R() * 0.25; g.fillRect(x, y, 1, 1); } g.globalAlpha = 1; };
            line(6, 6, "#e8e8e4"); line(w - 12, 6, "#e8e8e4");
            if (kind === "tougeSnow") {   // 눈: 가장자리에 쌓이고 가운데는 띄엄띄엄 얇게 — 노란 중앙선은 눈 위로 다시 그려 보이게
                for (let y = 0; y < h; y++) { const e = 30 + Math.sin(y / 23) * 8 + Math.sin(y / 7) * 3, c = Math.sin(y / 40) > 0.2 ? 9 + Math.sin(y / 31 + 2) * 4 : 0;
                    for (const [x0, x1] of [[0, e], [w - e, w], [128 - c, 128 + c]]) for (let x = Math.max(0, x0 | 0); x < Math.min(w, x1); x++) { const edge = Math.min(x - x0, x1 - x); if (edge < 4 && R() < 0.5) continue; const v = 215 + R() * 30; g.fillStyle = `rgb(${v},${v + 4},${v + 12})`; g.fillRect(x, y, 1, 1); } }
                g.globalAlpha = 0.85; if (!ROAD_OW) { line(119, 5, "#e8b830"); line(132, 5, "#e8b830"); } g.globalAlpha = 1;
                for (let k = 0; k < 60; k++) { const y = R() * h | 0, x = 116 + R() * 24 | 0, v = 220 + R() * 25; g.fillStyle = `rgb(${v},${v + 4},${v + 12})`; g.fillRect(x, y, 2 + R() * 4 | 0, 1 + R() * 3 | 0); }   // 선 위에 눈 몇 점
                return; }
            if (CITY_RD) { g.fillStyle = "#ffc61a"; g.fillRect(117, 0, 8, h); g.fillRect(131, 0, 8, h); } else if (touge && ROAD_OW) { for (let y = 0; y < h; y += 256) { g.fillStyle = "#ecece6"; g.fillRect(125, y, 6, 128); } } else if (touge) { line(119, 5, "#e8b830"); line(132, 5, "#e8b830"); } else for (let y = 0; y < h; y += 256) { g.fillStyle = "#e8e8e4"; g.fillRect(125, y, 6, 128); }
        });
    }
    function skyTex(M) {   // 하늘 그림: 위 하늘색 → 지평선 안개색, 낮에는 구름 · 밤에는 별
        return cvs(1024, 512, (g, w, h) => {
            const hx6 = (n) => "#" + n.toString(16).padStart(6, "0"), gr = g.createLinearGradient(0, 0, 0, h / 2); gr.addColorStop(0, hx6(M.sky)); gr.addColorStop(0.55, hx6(M.sky)); gr.addColorStop(1, hx6(M.fog)); g.fillStyle = gr; g.fillRect(0, 0, w, h / 2); g.fillStyle = hx6(M.fog); g.fillRect(0, h / 2, w, h / 2);
            const R = rngOf(M.sky & 0xffff);
            if (M.night) { for (let k = 0; k < 500; k++) { const a = 0.3 + R() * 0.7; g.fillStyle = `rgba(255,255,${200 + R() * 55 | 0},${a})`; const s = R() < 0.1 ? 2 : 1; g.fillRect(R() * w, R() * h * 0.45, s, s); } if (!M.rain && !M.snow) { const mx = w * 0.3, my = h * 0.16; const mg = g.createRadialGradient(mx, my, 0, mx, my, 40); mg.addColorStop(0, "rgba(255,250,230,1)"); mg.addColorStop(0.3, "rgba(255,250,230,1)"); mg.addColorStop(0.36, "rgba(200,210,255,.25)"); mg.addColorStop(1, "rgba(200,210,255,0)"); g.fillStyle = mg; g.fillRect(mx - 40, my - 40, 80, 80); } return; }
            if (M.fogF < 250) return;
            const sc = new (window.R3D_THREE.THREE.Color)(M.sun).lerp(new (window.R3D_THREE.THREE.Color)(0xffffff), M.low ? 0.3 : 0.9), rgb = `${sc.r * 255 | 0},${sc.g * 255 | 0},${sc.b * 255 | 0}`;
            for (let k = 0; k < 16; k++) { const cx = R() * w, cy = h * (0.2 + R() * 0.24), n = 5 + R() * 6; for (let j = 0; j < n; j++) { const x = cx + (R() - 0.5) * 120, y = cy + (R() - 0.5) * 14, r = 14 + R() * 26; for (const dx of [0, -w, w]) { const cg = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); cg.addColorStop(0, `rgba(${rgb},.55)`); cg.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = cg; g.fillRect(x + dx - r, y - r * 0.5, r * 2, r); } } }
        });
    }
    function soundTex() {   // 방음벽: 아래는 콘크리트 받침 + 금속 판, 위쪽은 반투명 판 (기둥 간격 4m)
        return cvs(384, 256, (g, w, h) => {
            g.fillStyle = "#8a9498"; g.fillRect(0, 0, w, h); g.fillStyle = "#6c8a8e"; g.fillRect(0, 0, w, 90);   // (v=1 이 위)
            const R = rngOf(77); for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${R() * 0.06})`; g.fillRect(R() * w, R() * h, 2, 2); }
            g.fillStyle = "rgba(170,200,210,.9)"; g.fillRect(0, 6, w, 78); g.fillStyle = "#4a565c"; g.fillRect(0, 0, w, 6); g.fillRect(0, 84, w, 6);
            for (let y = 100; y < 215; y += 14) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, y, w, 2); }
            g.fillStyle = "#9a9a92"; g.fillRect(0, 215, w, 41); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 215, w, 3);
            for (let x = 0; x < w; x += 128) { g.fillStyle = "#3e484e"; g.fillRect(x, 0, 8, 215); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(x + 1, 0, 2, 215); }
        });
    }
    let NEON = false;   // 자유 드라이브(밤): 창문을 네온 색으로, 더 많이 켬
    function aptTex(seed, emis) {   // 아파트 벽: 창문 격자, 일부만 불 켜짐 (emis = 빛나는 부분만)
        return cvs(256, 256, (g, w, h) => {
            g.fillStyle = emis ? "#000" : "#3a3e48"; g.fillRect(0, 0, w, h); const R = rngOf(seed);
            for (let r = 0; r < 22; r++) for (let c = 0; c < 16; c++) { const lit = R() < (NEON ? 0.4 : 0.26), x = 3 + c * 15.8, y = 6 + r * 11.3;
                if (emis) { if (lit) { g.fillStyle = (NEON ? ["#ff5ab8", "#5ae8ff", "#b07aff", "#ffd890", "#ff8a5a", "#7affc0", "#fff0c8", "#ff5ab8"] : ["#ffd890", "#fff0c8", "#ffc870", "#d8e8ff"])[Math.floor(R() * (NEON ? 8 : 4))]; g.fillRect(x, y, 11, 7); } else R(); }
                else { g.fillStyle = lit ? (NEON ? "#b070a8" : "#c8a868") : "#181c26"; g.fillRect(x, y, 11, 7); R(); } }
            if (!emis) { g.fillStyle = "rgba(255,255,255,.06)"; for (let c = 0; c < 16; c += 2) g.fillRect(c * 16, 0, 2, h); }
        });
    }
    function signTex(lim) {   // 표지판 묶음: 왼쪽 = 속도 제한(숫자), 오른쪽 = 초록 안내판(글자 대신 화살표 · 줄무늬)
        return cvs(384, 128, (g) => {
            g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#d81820"; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 53, 0, 7); g.stroke();
            g.fillStyle = "#111"; g.font = "bold 62px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(lim || 80), 64, 68);
            g.fillStyle = "#0a6a3a"; g.fillRect(128, 0, 256, 128); g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(134, 6, 244, 116);
            g.fillStyle = "#fff"; for (const [x, yy, ww] of [[150, 28, 120], [150, 52, 84], [150, 84, 104]]) g.fillRect(x, yy, ww, 12);
            for (const [x, up] of [[310, true], [350, false]]) { g.beginPath(); if (up) { g.moveTo(x, 20); g.lineTo(x + 18, 48); g.lineTo(x + 6, 48); g.lineTo(x + 6, 104); g.lineTo(x - 6, 104); g.lineTo(x - 6, 48); g.lineTo(x - 18, 48); } else { g.moveTo(x - 14, 30); g.lineTo(x + 16, 30); g.lineTo(x + 16, 60); g.lineTo(x + 8, 52); g.lineTo(x - 10, 104); g.lineTo(x - 20, 98); g.lineTo(x - 2, 46); g.lineTo(x - 14, 46); } g.fill(); }
        });
    }
    function wallTex() {
        return cvs(512, 256, (g, w, h) => {
            const R = rngOf(99), id = g.createImageData(w, h), d = id.data;
            for (let i = 0; i < w * h; i++) { const v = (R() - 0.5) * 18; d[i * 4] = 178 + v; d[i * 4 + 1] = 176 + v; d[i * 4 + 2] = 160 + v; d[i * 4 + 3] = 255; }
            g.putImageData(id, 0, 0);
            for (let k = 0; k < 40; k++) { const x = R() * w, y = R() * h, r = 8 + R() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, R() < 0.6 ? "rgba(90,110,60,.35)" : "rgba(90,70,50,.3)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }   // 이끼 · 물때
            for (let x = 0; x < w; x += 128) { g.fillStyle = "rgba(60,60,55,.8)"; g.fillRect(x, 0, 3, h); g.fillStyle = "rgba(230,230,220,.5)"; g.fillRect(x + 3, 0, 2, h); }   // 판 이음매
            g.fillStyle = "rgba(225,225,215,1)"; g.fillRect(0, 0, w, 22); g.fillStyle = "rgba(80,80,72,.7)"; g.fillRect(0, 22, w, 4);   // 위 턱
            for (let x = 0; x < w; x += 128) for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(70,70,60,.35)"; g.fillRect(x + 20 + R() * 90, 30 + R() * 200, 2, 10 + R() * 40); }   // 물 흐른 자국
        });
    }
    function rockGeo(T) {   // 바위: 모난 덩어리
        const g = new T.IcosahedronGeometry(0.5, 2), p = g.attributes.position, v = new T.Vector3(), C = [[0.7, 0.5, 0.3], [-0.6, 0.65, 0.35], [0.2, 0.75, -0.6], [-0.5, 0.1, -0.8], [0.9, -0.1, -0.35], [0.1, 0.2, 0.95], [-0.95, -0.05, 0.1]].map((a) => new T.Vector3(...a).normalize());
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); C.forEach((c, k) => { const d = v.dot(c), m = 0.36 + (k % 3) * 0.035; if (d > m) v.addScaledVector(c, m - d); }); v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 17 + v.z * 23) * Math.sin(v.y * 19)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g;
    }
    function mtGeo(T) {   // 먼 산: 골이 진 봉우리 (고깔 대신)
        const g = new T.ConeGeometry(1, 1, 28, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), f = y + 0.5; if (r < 1e-4) continue; const k = 1 + 0.2 * Math.sin(a * 5 + f * 4) * (1 - f) + 0.11 * Math.sin(a * 11 + 1.3 - f * 7) + 0.07 * Math.sin(a * 17 + f * 13); p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y + 0.05 * Math.sin(a * 7 + f * 9) * (1 - f)); } g.computeVertexNormals(); return g;
    }
    // 하늘 반사판 (위: 하늘색 · 가운데: 지평선 안개색 · 아래: 땅색 · 해 쪽 밝은 점)
    function makeEnv(T, renderer, M) {
        const sc = new T.Scene(), geo = new T.SphereGeometry(100, 32, 16), cols = [], top = new T.Color(M.sky), hor = new T.Color(M.fog), gnd = new T.Color(M.grass).multiplyScalar(0.5), sunC = new T.Color(M.sun);
        const p = geo.attributes.position, sd = new T.Vector3(M.low ? -0.8 : -0.4, M.low ? 0.25 : 0.8, 0.4).normalize(), v = new T.Vector3();
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const c = v.y > 0 ? hor.clone().lerp(top, Math.pow(v.y, 0.6)) : hor.clone().lerp(gnd, Math.min(1, -v.y * 3)); const s = Math.pow(Math.max(0, v.dot(sd)), 60) * (M.night ? 0.3 : 4); c.add(sunC.clone().multiplyScalar(s)); cols.push(c.r, c.g, c.b); }
        geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
        sc.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
        const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(sc, 0.02); pm.dispose(); geo.dispose();
        return { env: rt.texture, cols, rt };
    }
    // 차 재질을 실사풍으로 (밝은 회색 = 크롬, 아주 어두움 = 고무·플라스틱, 반투명 = 유리, 나머지 = 광택 도장)
    function realify(T, obj) {
        const cache = new Map();
        obj.traverse((o) => {
            if (!o.isMesh) return;
            const conv = (m) => {
                if (!m || !m.isMeshLambertMaterial) return m; if (cache.has(m)) return cache.get(m);
                const c = m.color, lum = (c.r + c.g + c.b) / 3, gray = Math.abs(c.r - c.g) + Math.abs(c.g - c.b) < 0.06;
                let n;
                if (m.transparent && m.opacity < 1) n = new T.MeshPhysicalMaterial({ map: m.map, color: 0x3a4a5c, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 0.9 });
                else if (!m.map && gray && lum > 0.65) n = new T.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 1, roughness: 0.18 });
                else if (!m.map && lum < 0.12) n = new T.MeshStandardMaterial({ color: c, metalness: 0, roughness: 0.85 });
                else n = new T.MeshPhysicalMaterial({ map: m.map, color: c, metalness: 0.1, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, alphaTest: m.alphaTest, transparent: m.transparent });
                if (m.map) { m.map.magFilter = T.LinearFilter; m.map.needsUpdate = true; }
                cache.set(m, n); return n;
            };
            o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
            o.castShadow = true;
        });
        if (obj.userData.faces) obj.userData.faces = obj.userData.faces.map((m) => cache.get(m) || m);
        return obj;
    }
    function winTex(night) {
        return cvs(32, 64, (g, w, h) => {
            g.fillStyle = night ? "#1a1c26" : "#c9c3b8"; g.fillRect(0, 0, w, h);
            for (let y = 3; y < h - 2; y += 6) for (let x = 2; x < w - 2; x += 6) { const on = Math.random() < (night ? 0.45 : 1); g.fillStyle = night ? (on ? (Math.random() < 0.7 ? "#ffd889" : "#bfe2ff") : "#11131a") : "#6f8fb0"; g.fillRect(x, y, 4, 3); }
        });
    }
    function chevTex() { return cvs(32, 32, (g) => { g.fillStyle = "#ffd400"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#111"; for (const o of [2, 13]) { g.beginPath(); g.moveTo(o, 4); g.lineTo(o + 9, 4); g.lineTo(o + 17, 16); g.lineTo(o + 9, 28); g.lineTo(o, 28); g.lineTo(o + 8, 16); g.fill(); } }); }
    function checkTex() { return cvs(32, 8, (g) => { for (let x = 0; x < 32; x += 4) for (let y = 0; y < 8; y += 4) { g.fillStyle = ((x + y) / 4) % 2 ? "#111" : "#fff"; g.fillRect(x, y, 4, 4); } }); }

    // ------------------------------------------------------------ 배경 픽셀 스프라이트 (코드로 한 점씩 그려 한 장의 묶음 그림에 모음)
    //   flat: 길 쪽을 보는 판 한 장 · 아니면 + 자로 엇갈린 판 두 장 (어느 쪽에서 봐도 보임)
    const SPR = {
        pine: { w: 24, h: 48, H: 9 }, pineSnow: { w: 24, h: 48, H: 9 }, oak: { w: 32, h: 36, H: 8 }, autumn: { w: 32, h: 36, H: 8 }, cherry: { w: 32, h: 36, H: 7 },
        birch: { w: 18, h: 44, H: 10 }, dead: { w: 24, h: 36, H: 7 }, palm: { w: 30, h: 44, H: 10 }, cactus: { w: 16, h: 28, H: 4 }, jungle: { w: 32, h: 40, H: 9 },
        bush: { w: 20, h: 14, H: 1.6 }, rock: { w: 24, h: 16, H: 2.2 }, pebble: { w: 12, h: 8, H: 0.7 }, flowers: { w: 16, h: 8, H: 0.5 }, grass: { w: 12, h: 10, H: 0.8 }, reeds: { w: 12, h: 18, H: 1.6 },
        house: { w: 48, h: 40, H: 7, flat: 1 }, barn: { w: 48, h: 40, H: 8, flat: 1 }, pole: { w: 10, h: 48, H: 9, flat: 1 }, hay: { w: 20, h: 16, H: 1.6 },
        crowd: { w: 40, h: 24, H: 1.9, flat: 1 }, tent: { w: 32, h: 24, H: 3, flat: 1 }, flag: { w: 12, h: 32, H: 5, flat: 1 }, fence: { w: 32, h: 12, H: 1.2, flat: 1 },
        mirror: { w: 14, h: 34, H: 3.2, flat: 1 }, tires: { w: 16, h: 14, H: 1.1 }, snowman: { w: 16, h: 20, H: 1.6 }, shrine: { w: 20, h: 28, H: 3, flat: 1 },
    };
    function buildAtlas() {
        const AW = 512, AH = 256, c = document.createElement("canvas"); c.width = AW; c.height = AH; const g = c.getContext("2d");
        const DT = [0.06, 0.56, 0.31, 0.81, 0.19, 0.69, 0.44, 0.94];
        let ox = 0, oy = 0, rowH = 0;
        const P = (x, y, col) => { g.fillStyle = col; g.fillRect(ox + Math.round(x), oy + Math.round(y), 1, 1); };
        const SH = (pal, t, x, y) => { const f = clamp(t, 0, 0.999) * (pal.length - 1), i = Math.floor(f); return pal[f - i > DT[(x & 1) * 4 + (y & 3)] ? i + 1 : i]; };
        const R = rngOf(777);
        // 둥근 덩어리 여러 개 (나뭇잎 · 덤불 · 바위): 왼쪽 위에서 빛, 가장자리 어둡게
        const blobs = (list, pal, w, h, outline) => {
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                let best = -1, bt = 0; for (const [cx, cy, r] of list) { const d = Math.hypot(x - cx, (y - cy) * 1.05) / r; if (d < 1 && (best < 0 || d < bt)) { best = 1; bt = d; } }
                if (best < 0) continue;
                let lit = 0; for (const [cx, cy, r] of list) { const d = Math.hypot(x - cx, y - cy); if (d < r) lit = Math.max(lit, (1 - d / r) * 0.6 + ((cx - x) + (cy - y)) / r * 0.25); }
                P(x, y, bt > 0.86 && outline ? pal[0] : SH(pal, 0.2 + lit, x, y));
            }
        };
        const trunk = (x0, y0, x1, y1, wdt, pal) => { const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, ww = wdt * (1 - t * 0.4); for (let q = -ww / 2; q <= ww / 2; q += 0.5) P(x + q, y, SH(pal, 0.75 - (q + ww / 2) / ww * 0.6, Math.round(x + q), Math.round(y))); } };
        const conifer = (w, h, pal, snow) => {
            trunk(w / 2, h - 1, w / 2, h - 8, 3, ["#2a1a10", "#4a3018", "#6b4a2e"]);
            for (let y = 1; y < h - 6; y++) { const tier = ((y - 1) % 9) / 9, base = (y / (h - 6)), half = Math.max(0.5, base * (w / 2 - 1) * (0.6 + tier * 0.4));
                for (let x = Math.floor(w / 2 - half); x <= Math.ceil(w / 2 + half); x++) { const e = Math.abs(x - w / 2) / half, l = 0.65 - (x - w / 2) / w * 1.2 - e * 0.2; let col = e > 0.92 ? pal[0] : SH(pal, l, x, y); if (snow && tier < 0.35 && e < 0.95) col = tier < 0.18 ? "#f4f8ff" : "#c8d4e8"; P(x, y, col); } }
        };
        const leafy = (w, h, pal, n) => { trunk(w / 2, h - 1, w / 2 + 1, h * 0.45, 4, ["#2a1a10", "#4a3018", "#6b4a2e"]); const L = []; for (let k = 0; k < n; k++) L.push([w / 2 + (R() - 0.5) * w * 0.55, h * 0.18 + R() * h * 0.38, w * (0.2 + R() * 0.1)]); L.push([w / 2, h * 0.32, w * 0.3]); blobs(L, pal, w, h, true); };
        const people = (w, h) => {
            const shirts = ["#e04040", "#3a70d0", "#f0c030", "#40a050", "#e080c0", "#f0f0f0", "#303030", "#f08030"];
            for (let k = 0; k < 8; k++) { const x0 = 2 + k * 4.6 + (R() - 0.5) * 2, tall = 15 + Math.floor(R() * 4), sh = shirts[Math.floor(R() * shirts.length)], skin = R() < 0.5 ? "#f0c8a0" : "#c89070", up = R() < 0.35;
                for (let y = h - tall; y < h; y++) for (let x = 0; x < 4; x++) { const yy = y - (h - tall); let col = null;
                    if (yy < 3 && x > 0 && x < 3) col = yy === 0 ? "#3a2a1a" : skin; else if (yy >= 3 && yy < 9) col = SH([sh, sh, "#ffffff40"], 0.2 + (x < 2 ? 0.3 : 0), x, y); else if (yy >= 9 && (x === 0 || x === 3 || x === 1)) col = x === 3 && yy < 12 ? "#202a40" : "#202a40";
                    if (col) P(x0 + x, y, col); }
                if (up) { P(x0 - 1, h - tall + 2, skin); P(x0 - 1, h - tall + 1, skin); P(x0 + 4, h - tall + 2, skin); P(x0 + 4, h - tall + 1, skin); } }
        };
        const DRAW = {
            pine: (w, h) => conifer(w, h, ["#0c2414", "#173a20", "#24522c", "#33703a", "#4a8a48"]),
            pineSnow: (w, h) => conifer(w, h, ["#0c2018", "#163428", "#22483a", "#2e5c4a"], true),
            oak: (w, h) => leafy(w, h, ["#14301a", "#22502a", "#2f6e34", "#45903e", "#66b04e"], 5),
            autumn: (w, h) => leafy(w, h, ["#4a1a0c", "#8a2e14", "#c04a1a", "#e8762a", "#f8a83a"], 5),
            cherry: (w, h) => leafy(w, h, ["#7a3a50", "#c06a88", "#e898b0", "#f8c0d4", "#fff0f6"], 6),
            jungle: (w, h) => leafy(w, h, ["#0a2a14", "#14441e", "#1e602a", "#2e7e34", "#4aa040"], 7),
            birch: (w, h) => { for (let y = 10; y < h; y++) for (let x = 7; x < 11; x++) P(x, y, (y * 7 + x * 3) % 11 < 2 ? "#202020" : x === 7 ? "#c8c8c0" : "#f0f0ea"); blobs([[9, 9, 7], [5, 14, 5], [13, 13, 5], [9, 20, 4]], ["#3a4a10", "#6a7a1a", "#9aaa2a", "#c8d040"], w, h, true); },
            dead: (w, h) => { trunk(12, h - 1, 12, 8, 4, ["#2a2018", "#4a3a2a", "#6a5a48"]); trunk(12, 20, 4, 8, 2, ["#2a2018", "#4a3a2a", "#6a5a48"]); trunk(12, 16, 21, 5, 2, ["#2a2018", "#4a3a2a", "#6a5a48"]); trunk(12, 12, 9, 1, 1.5, ["#2a2018", "#4a3a2a"]); trunk(7, 12, 2, 10, 1, ["#2a2018", "#4a3a2a"]); },
            palm: (w, h) => { for (let y = 10; y < h; y++) { const x = 15 + Math.sin(y / 9) * 3; for (let q = -1.5; q <= 1.5; q++) P(x + q, y, y % 3 === 0 ? "#5a4020" : q < 0 ? "#a07a40" : "#806030"); }
                for (let f = 0; f < 7; f++) { const a = -Math.PI / 2 + (f - 3) * 0.5, L = 12 + R() * 3; for (let t = 0; t < L; t++) { const x = 15 + Math.cos(a) * t, y = 10 + Math.sin(a) * t + (t * t) * 0.045; P(x, y, "#1e5a1e"); P(x, y + 1, t > 3 ? "#3a8a2a" : "#2a7020"); if (t % 2) P(x + Math.sin(a) * 2, y + 2, "#4aa03a"); } } },
            cactus: (w, h) => { const C = ["#1a4a1a", "#2a6a2a", "#3a8a3a", "#5aaa4a"]; const box = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) P(x, y, (x - x0) % 2 === 1 ? C[3] : SH(C, 0.7 - (x - x0) / (x1 - x0) * 0.6, x, y)); }; box(6, 2, 10, h); box(1, 10, 4, 18); box(1, 16, 7, 18); box(12, 6, 15, 15); box(9, 13, 15, 15); },
            bush: (w, h) => blobs([[6, 9, 6], [13, 8, 7], [10, 5, 5]], ["#123018", "#1e4a22", "#2c6a2e", "#44883c"], w, h, true),
            rock: (w, h) => blobs([[9, 10, 8], [16, 11, 6], [12, 7, 6]], ["#2a2a30", "#4a4a52", "#6a6a74", "#9090a0"], w, h, true),
            pebble: (w, h) => blobs([[4, 5, 3.5], [8, 6, 3]], ["#3a3a40", "#5a5a64", "#8a8a96"], w, h, true),
            flowers: (w, h) => { for (let k = 0; k < 14; k++) { const x = R() * w, y = 2 + R() * (h - 2); P(x, y + 1, "#2a6a2a"); P(x, y, ["#ff6080", "#ffe040", "#ffffff", "#c080ff", "#ff9a40"][k % 5]); } },
            grass: (w, h) => { for (let k = 0; k < 10; k++) { const x0 = 1 + R() * (w - 2), L = 4 + R() * (h - 4), lean = (R() - 0.5) * 3; for (let t = 0; t < L; t++) P(x0 + lean * t / L, h - 1 - t, t > L * 0.6 ? "#7ab84a" : "#3a7a2a"); } },
            reeds: (w, h) => { for (let k = 0; k < 7; k++) { const x0 = 1 + k * 1.6, L = 10 + R() * 7; for (let t = 0; t < L; t++) P(x0 + Math.sin(t / 6) * 0.8, h - 1 - t, t > L - 3 ? "#8a5a2a" : "#6a7a3a"); } },
            house: (w, h) => { for (let y = 16; y < h; y++) for (let x = 4; x < 44; x++) P(x, y, (y - 16) % 4 === 0 ? "#b8a888" : x < 6 ? "#a89878" : "#d8c8a8");
                for (let y = 2; y < 18; y++) { const half = 6 + (y - 2) * 1.35; for (let x = 24 - half; x < 24 + half; x++) P(x, y, (x + y) % 3 === 0 ? "#5a2a24" : y < 4 ? "#3a1a18" : "#7a3a30"); }
                for (const wx of [9, 30]) for (let y = 22; y < 30; y++) for (let x = wx; x < wx + 8; x++) P(x, y, x === wx + 4 || y === 26 ? "#6a5a40" : "#3a5070"); for (let y = 26; y < h; y++) for (let x = 20; x < 27; x++) P(x, y, "#5a3a20"); },
            barn: (w, h) => { for (let y = 14; y < h; y++) for (let x = 4; x < 44; x++) P(x, y, x % 4 === 0 ? "#7a1a14" : "#a82a20"); for (let y = 1; y < 16; y++) { const half = 8 + y * 1.1; for (let x = 24 - half; x < 24 + half; x++) P(x, y, y < 3 ? "#2a2a2a" : "#4a4a4a"); }
                for (let t = 0; t < 14; t++) { P(17 + t, 24 + t, "#f0f0f0"); P(30 - t, 24 + t, "#f0f0f0"); } for (let y = 24; y < 38; y++) { P(17, y, "#f0f0f0"); P(31, y, "#f0f0f0"); } },
            pole: (w, h) => { for (let y = 3; y < h; y++) for (let x = 4; x < 6; x++) P(x, y, x === 4 ? "#7a5a3a" : "#5a3a20"); for (let x = 0; x < 10; x++) P(x, 6, "#4a3018"); for (const x of [1, 8]) { P(x, 4, "#e0e8f0"); P(x, 5, "#a0b0c0"); } },
            hay: (w, h) => blobs([[10, 8, 8]], ["#7a5a1a", "#b0882a", "#d8b040", "#f0d878"], w, h, true),
            crowd: (w, h) => { for (let x = 0; x < w; x++) for (let y = h - 3; y < h; y++) P(x, y, (x % 6 < 1) ? "#888" : "#c8c8c8"); people(w, h - 2); },
            tent: (w, h) => { for (let y = 2; y < h; y++) { const half = (y - 2) / (h - 2) * 15; for (let x = 16 - half; x < 16 + half; x++) P(x, y, Math.floor((x - 16 + 15) / 5) % 2 ? "#e03030" : "#f8f8f8"); } for (let y = 0; y < 3; y++) P(16, y, "#555"); },
            flag: (w, h) => { for (let y = 0; y < h; y++) P(1, y, "#c0c0c0"); for (let y = 1; y < 13; y++) for (let x = 2; x < 12; x++) P(x + 0, y + Math.round(Math.sin(x / 2) * 0.8), (Math.floor(x / 2.5) + Math.floor(y / 3)) % 2 ? "#111" : "#f4f4f4"); },
            fence: (w, h) => { for (let x = 0; x < w; x++) for (const y of [3, 7]) { P(x, y, "#8a6a40"); P(x, y + 1, "#5a4020"); } for (const x0 of [1, 15, 29]) for (let y = 1; y < h; y++) { P(x0, y, "#a07a48"); P(x0 + 1, y, "#6a4a28"); } },
            mirror: (w, h) => { for (let y = 12; y < h; y++) { P(6, y, "#e07020"); P(7, y, "#a04a10"); } for (let y = 0; y < 13; y++) for (let x = 0; x < 14; x++) { const d = Math.hypot(x - 6.5, y - 6.5); if (d < 6.5) P(x, y, d > 5.2 ? "#f08020" : SH(["#2a3a5a", "#5a7aa0", "#a0c0e0", "#e0f0ff"], 0.4 + (x - y) / 14 * 0.6, x, y)); } },
            tires: (w, h) => { for (let k = 0; k < 3; k++) for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x - 7.5) / 8, (y - 2) / 2.6); if (d < 1) P(x, h - 5 - k * 4 + y, d > 0.85 ? "#050505" : k === 1 && y === 2 ? "#e8e8e8" : SH(["#0a0a0a", "#1a1a1a", "#2e2e2e"], 0.6 - y * 0.12, x, y)); } },
            snowman: (w, h) => { blobs([[8, 15, 5], [8, 7, 3.6]], ["#9aa8c0", "#c8d4e8", "#e8f0fa", "#ffffff"], w, h, true); P(7, 6, "#111"); P(9, 6, "#111"); P(8, 8, "#f08020"); for (let x = 5; x < 12; x++) P(x, 3, "#202020"); for (let x = 6; x < 11; x++) { P(x, 2, "#202020"); P(x, 1, "#202020"); } },
            shrine: (w, h) => { for (let y = 4; y < h; y++) { P(4, y, "#c02818"); P(5, y, "#901810"); P(15, y, "#c02818"); P(16, y, "#901810"); } for (let x = 0; x < 20; x++) { P(x, 3, "#202020"); P(x, 4, "#c02818"); P(x, 9, "#c02818"); } },   // 길가 붉은 문 (일반 모양)
        };
        const defs = {};
        for (const [name, d] of Object.entries(SPR)) {
            if (ox + d.w + 1 > AW) { ox = 0; oy += rowH + 1; rowH = 0; }
            DRAW[name](d.w, d.h);
            defs[name] = { ...d, u0: ox / AW, u1: (ox + d.w) / AW, v0: 1 - (oy + d.h) / AH, v1: 1 - oy / AH };
            ox += d.w + 1; rowH = Math.max(rowH, d.h);
        }
        return { canvas: c, defs };
    }
    // 배경 묶음: 맵 환경마다 가까운 곳(길가 0~6m) · 먼 곳(6~50m)에 놓을 것과 비율
    const SETS = {
        city: { near: { bush: 2, grass: 1 }, far: { autumn: 5, oak: 2, pine: 1 } },
        tnight: { near: { grass: 3, rock: 2, pebble: 2, bush: 2 }, far: { pine: 6, oak: 2, dead: 1 }, poles: 1 },
        tdusk: { near: { grass: 3, rock: 2, bush: 2, flowers: 1 }, far: { autumn: 4, pine: 3, oak: 2 }, poles: 1 },
        tsnow: { near: { rock: 2, pebble: 2, snowman: 0.3 }, far: { pineSnow: 6, dead: 1 }, poles: 1 },
        forest: { near: { grass: 4, bush: 3, rock: 2, flowers: 1, pebble: 2 }, far: { pine: 6, oak: 3, birch: 1 }, crowd: 1 },
        canyon: { near: { rock: 4, pebble: 3, cactus: 1 }, far: { rock: 3, cactus: 2, dead: 1 }, crowd: 1 },
        snow: { near: { rock: 2, pebble: 2, snowman: 0.5 }, far: { pineSnow: 7, dead: 1 }, crowd: 1 },
        autumn: { near: { grass: 3, bush: 2, rock: 2, flowers: 1 }, far: { autumn: 6, oak: 2, pine: 2 }, crowd: 1, houses: 0.3 },
        coast: { near: { reeds: 3, rock: 3, grass: 2 }, far: { palm: 5, bush: 2, rock: 2 }, crowd: 1, houses: 0.2 },
        desert: { near: { pebble: 4, rock: 2, cactus: 2 }, far: { cactus: 4, dead: 2, rock: 2, palm: 0.4 }, crowd: 1 },
        farm: { near: { grass: 4, flowers: 3, fence: 1 }, far: { hay: 3, oak: 3, house: 0.6, barn: 0.5 }, crowd: 1, poles: 1, houses: 1 },
        cherry: { near: { grass: 3, flowers: 4, bush: 2 }, far: { cherry: 6, oak: 2, house: 0.3 }, crowd: 1, houses: 0.5 },
        volcano: { near: { rock: 4, pebble: 4 }, far: { dead: 3, rock: 4 }, crowd: 1 },
        jungle: { near: { grass: 3, bush: 4, reeds: 1 }, far: { jungle: 6, palm: 3, bush: 2 }, crowd: 1 },
        birch: { near: { grass: 4, bush: 2, flowers: 2 }, far: { birch: 6, pine: 2, oak: 1 }, crowd: 1, houses: 0.2 },
    };
    // ------------------------------------------------------------ 소리 (엔진음은 직접 만들고, 효과음·음악은 Chip)
    // ------------------------------------------------------------ 소리 장치 (엔진음 · 효과음 · 유로비트풍 배경음악) — 소리 파일 없이 Web Audio 로 만듦
    //   공용 chip.js 는 그대로 두고, 3D 레이서 안에서만 씀. 소리 끄기는 Chip.isMuted() (게임 공용 설정) 을 따름
    // 엔진 종류: cyl 실린더 수(소리 높이) · red 최고 회전 · rough 거친 정도 · turbo 터빈 · pops 후연소 펑펑 · burble 엇박 울림(수평대향) · buzz 로터리 윙윙
    const ENG = {
        na4: { name: "4기통 고회전", cyl: 4, idle: 900, red: 8500, rough: 0.35, tone: 1.0 },
        vtec: { name: "4기통 초고회전", cyl: 4, idle: 1000, red: 9000, rough: 0.45, tone: 1.25, pops: 0.3 },
        turbo4: { name: "4기통 터보", cyl: 4, idle: 850, red: 7200, rough: 0.5, tone: 0.9, turbo: 1, pops: 0.6 },
        boxer: { name: "수평대향 4기통 터보", cyl: 4, idle: 800, red: 7500, rough: 0.6, tone: 0.8, turbo: 1, burble: 1, pops: 0.7 },
        rotary: { name: "로터리", cyl: 4, idle: 1000, red: 9000, rough: 0.25, tone: 1.4, buzz: 1, pops: 0.9 },
        i6: { name: "직렬 6기통 터보", cyl: 6, idle: 750, red: 7500, rough: 0.3, tone: 0.95, turbo: 1, pops: 0.4 },
        v6: { name: "V6", cyl: 6, idle: 750, red: 7000, rough: 0.55, tone: 0.75, pops: 0.3 },
        kei: { name: "3기통 경차 터보", cyl: 3, idle: 1100, red: 9500, rough: 0.5, tone: 1.3, turbo: 0.6 },
        suv: { name: "4기통 디젤", cyl: 4, idle: 750, red: 4500, rough: 0.9, tone: 0.6, turbo: 0.8, diesel: 1 },
    };
    const CAR_ENG = { j_hayate: "na4", j_mikaz: "i6", j_tsuba: "rotary", j_raijin: "turbo4", j_fujin: "boxer", j_kagero: "vtec", j_shiro: "i6", j_akatsu: "rotary", j_koma: "vtec", j_orochi: "i6", j_chibi: "kei", j_kaze: "i6",
        k_hanul: "na4", k_nuri: "v6", k_hanbit: "v6", k_baram: "na4", k_dasom: "turbo4", k_garam: "na4", k_saebyeok: "kei", k_sanmaru: "suv" };
    // 소리 장치는 racer3d/sound3d.js (처음 열 때 불러옴). 파일이 없으면 소리 없이 돌아감
    function makeAudio() {
        let A = null, V = [1, 1]; const real = () => A || (window.R3D_SOUND ? ((A = window.R3D_SOUND(ENG)), A.setVol(V[0], V[1]), A) : null), no = { kind: "", gear: () => 1, rpm: () => 0, red: 1, update() {}, off() {} };
        const sub = (k) => new Proxy({}, { get: (_, f) => (...a) => { const R = real(); return R && R[k][f] ? R[k][f](...a) : f === "name" ? "" : undefined; } });
        return { engine: (...a) => (real() ? A.engine(...a) : no), loopsOn: (e) => real() && A.loopsOn(e), loopsSet: (...a) => A && A.loopsSet(...a), loopsOff: () => A && A.loopsOff(), fx: sub("fx"), music: sub("music"), setVol(m, f) { V = [m, f]; if (A) A.setVol(m, f); }, close() { if (A) A.close(); A = null; } };
    }

    // ------------------------------------------------------------ 게임
    function start(api) {
        const el = api.el;
        const wrap = document.createElement("div"); wrap.style.cssText = "position:relative;flex:none;margin:auto;background:#000;";
        const glc = document.createElement("canvas"), hud = document.createElement("canvas");
        glc.width = W; glc.height = H; hud.width = W * 2; hud.height = H * 2;
        glc.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;"; hud.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;";
        const fxc = document.createElement("canvas"); fxc.width = 120; fxc.height = 68; fxc.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;mix-blend-mode:screen;pointer-events:none;display:none;";   // 빛 번짐: 밝은 곳만 남긴 작은 그림을 늘려 덧씌움
        const fxx = fxc.getContext("2d"), FXOK = "filter" in fxx;
        wrap.appendChild(glc); wrap.appendChild(fxc); wrap.appendChild(hud); el.appendChild(wrap);
        const elBg = el.style.background; el.style.background = "#000";   // 무대에 꽉 채우고(16:9 유지) 남는 곳은 검게 — 닫을 때 되돌림
        let UI = null, cam = null, rev = 0;   // UI: 메뉴 · 설정 · 결과 화면 (ui3d.js) · rev: 메뉴 내용이 바뀐 횟수
        const port = () => H > W, fovP = (f) => (port() ? Math.min(100, Math.atan(Math.tan(f * 0.68 * Math.PI / 360) / (W / H)) * 360 / Math.PI) : f);   // 세로 화면: 좌우로 보이는 폭이 너무 좁아지지 않게 화각을 넓힘
        let HK = 2;   // 글씨(HUD) 캔버스 배율: 화면에 보이는 크기 그대로 (3D 화질 P 와 따로) — 좌표는 늘 480×270 기준
        let refit = null;   // 창 크기가 바뀌면 3D 그리는 크기도 맞춤
        const fit = () => {
            const ew = el.clientWidth || 480, eh = el.clientHeight || 270, as = ew / eh;   // 창 모양에 맞춰 화면을 꽉 채움 (아주 길쭉한 창만 남는 곳이 검게)
            if (as < 1) { W = 270; H = Math.round(clamp(270 / as, 360, 640)); } else if (as < 16 / 9) { W = 480; H = Math.round(480 / as); } else { H = 270; W = Math.round(clamp(270 * as, 480, 640)); }
            const k = Math.max(0.25, Math.min(ew / W, eh / H)), cw = Math.max(1, Math.floor(W * k)), ch = Math.max(1, Math.floor(H * k));
            wrap.style.width = cw + "px"; wrap.style.height = ch + "px";
            const hw = Math.round(clamp(cw * Math.min(3, window.devicePixelRatio || 1), W * 2, 2880)), hh = Math.round(hw * H / W);
            if (hud.width !== hw || hud.height !== hh) { hud.width = hw; hud.height = hh; } HK = hud.width / W; if (refit) refit(); if (typeof cam === "object" && cam) { cam.aspect = W / H; cam.updateProjectionMatrix(); } if (UI) { UI.sync(); if (RK.el) RK.place(); if (VSM) VSM.place(); }
        };
        fit(); const ro = new ResizeObserver(fit); ro.observe(el);
        const hx = hud.getContext("2d");
        // 라디오 (온라인일 때만 · 사용자가 [B] 로 고를 때만 인터넷에 나감): Radio Browser 공개 목록에서 한국 방송 중 바로 틀 수 있는 것(https · HLS 아님)을 가져옴
        const RADIO = { list: null, i: load("radioI", 0) | 0, el: null, name: "", busy: false, again: false, gen: 0, fail: 0 };
        const radioWant = () => alive && st.snd === "radio";
        const limit = (pr, ms) => new Promise((ok, bad) => { const tm = setTimeout(() => bad(new Error("시간 초과")), ms); Promise.resolve(pr).then((v) => { clearTimeout(tm); ok(v); }, (e) => { clearTimeout(tm); bad(e); }); });
        function radioFail(msg) {   // 라디오가 안 될 때: 안내하고 게임 음악으로 돌아감
            radioOff(); st.snd = "music"; st.radioErr = 4; st.radioMsg = msg;
            if (st.snd === "music" && st.mode === "race" && race && race.phase !== "done") playSong();
        }
        function radioBad(el) {   // 듣는 중에 끊김: 다음 방송을 두 번까지 해 보고, 그래도 안 되면 게임 음악으로
            if (RADIO.el !== el || !radioWant()) return;
            if (++RADIO.fail <= 2) { radioOff(); st.radioErr = 3; st.radioMsg = "라디오가 끊김 → 다음 방송을 틉니다"; radioOn(true); } else { RADIO.fail = 0; radioFail("라디오가 계속 끊김 → 게임 음악"); }
        }
        async function radioOn(next) {
            if (!radioWant()) return;
            if (RADIO.busy) { RADIO.again = true; return; }   // 앞선 시도가 끝나면 다시 틂
            RADIO.busy = true; const gen = RADIO.gen, live = () => radioWant() && gen === RADIO.gen;   // live: 기다리는 동안 게임이 닫히거나 사용자가 끄지 않았는가
            let el = null;
            try {
                if (!navigator.onLine) throw new Error("오프라인");
                if (!RADIO.list) {
                    const ab = new AbortController(), tm = setTimeout(() => ab.abort(), 8000); let j;   // 목록 받기: 8초 제한
                    try { const r = await fetch("https://de1.api.radio-browser.info/json/stations/search?countrycode=KR&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=80", { signal: ab.signal }); if (!r.ok) throw new Error("목록 응답 " + r.status); j = await r.json(); } finally { clearTimeout(tm); }
                    if (!Array.isArray(j)) throw new Error("목록 형식 오류");
                    RADIO.list = j.filter((x) => !x.hls && !/KBS|MBC|SBS|CBS|EBS|YTN|TBS|CPBC|FEBC|OBS|BBS|아리랑|Arirang|극동방송/i.test(String(x.name)) && /^(MP3|AAC|AAC\+|OGG)$/.test(x.codec) && /^https:/.test(x.url_resolved)).map((x) => ({ name: String(x.name).trim().slice(0, 30), url: x.url_resolved })).slice(0, 24);
                }
                if (!live()) return;
                if (!RADIO.list.length) throw new Error("틀 수 있는 방송 없음");
                if (next) RADIO.i++; RADIO.i = ((RADIO.i % RADIO.list.length) + RADIO.list.length) % RADIO.list.length; save("radioI", RADIO.i);
                radioOff(); const S = RADIO.list[RADIO.i]; el = new Audio(); el.preload = "none"; el.src = S.url; el.volume = 0.55; RADIO.el = el; RADIO.name = S.name;
                await limit(el.play(), 8000);   // 8초 안에 소리가 안 나오면 실패
                if (!live() || RADIO.el !== el) { stopEl(el); if (RADIO.el === el) RADIO.el = null; return; }
                const me = el; let stT = 0;
                me.addEventListener("error", () => radioBad(me));
                me.addEventListener("stalled", () => { if (stT || RADIO.el !== me) return; const t0 = me.currentTime; stT = setTimeout(() => { stT = 0; if (RADIO.el === me && me.currentTime === t0) radioBad(me); }, 8000); });   // 8초 동안 전혀 나아가지 않으면 끊긴 것으로 봄
                me.addEventListener("timeupdate", () => { if (RADIO.el === me && me.currentTime > 15) RADIO.fail = 0; });
                if (race) race.songT = 5;
            } catch (er) {
                if (el) { stopEl(el); if (RADIO.el === el) RADIO.el = null; }
                if (live()) { RADIO.fail = 0; radioFail("라디오를 틀 수 없음 (오프라인이거나 막힘) → 게임 음악"); }   // 사용자가 그사이 끈 경우에는 설정(st.snd)을 건드리지 않고 조용히 끝냄
            } finally {
                RADIO.busy = false;
                if (RADIO.again) { RADIO.again = false; if (radioWant() && st.mode === "race" && race && race.phase !== "done") radioOn(false); }
            }
        }
        const stopEl = (a) => { try { a.pause(); a.removeAttribute("src"); a.load(); } catch { /* 무시 */ } };
        function radioOff() { if (RADIO.el) { const a = RADIO.el; RADIO.el = null; stopEl(a); } }
        const playSong = () => { const m = race ? race.map : curMap(); AUD.music.play(st.songI, m.city ? "wave" : m.mode === "rally" ? "rock" : "euro"); st.songI = (st.songI + 1) % 840; save("songI", st.songI); if (race) { race.songT = 4; race.finS = false; } };   // 고갯길 = 유로비트 · 랠리 = 기타 록 · 밤 드라이브 = 신스웨이브
        const menuBgm = () => { if (st.mode === "menu" && st.sndM === "music" && st.snd !== "off" && !AUD.music.on()) AUD.music.play(0, "menu"); };   // 메뉴 음악 (키를 처음 누른 뒤부터)
        const setVol = () => AUD.setVol(st.vm / 10, st.vs / 10);
        const bgmStart = () => { AUD.music.stop(); if (st.snd === "music") playSong(); else if (st.snd === "radio") radioOn(false); };
        const bgmStop = () => { AUD.music.stop(); RADIO.gen++; RADIO.again = false; radioOff(); };   // gen: 기다리던 라디오 시도를 무효로 함
        const st = { still: load("still", typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0) ? 1 : 0, buzz: load("buzz", 1) === 0 ? 0 : 1, mb: load("mb", true) !== false ? 1 : 0, auto: load("autoGas", false) === true, keyHelp: load("keyHelp", true) !== false, sndM: ((v) => (v === "music" || v === "off" ? v : v === "radio" ? "music" : null))(load("snd", "")) || (load("music", true) ? "music" : "off"), sndC: /^(off|music)$/.test(load("sndC", "radio")) ? load("sndC", "radio") : "radio", vm: clamp(load("vm", 10) | 0, 0, 10), vs: clamp(load("vs", 10) | 0, 0, 10), volT: 0, radioErr: 0, songI: clamp(load("songI", 0) | 0, 0, 839), q: clamp(load("q2", window.matchMedia && matchMedia("(pointer: coarse)").matches ? 1 : 2) | 0, 0, 3), qSet: load("q2", null) != null, diff: clamp(load("diff", 1) | 0, 0, 2), wx: clamp(load("wx", 0) | 0, 0, WX.length - 1), paint: clamp(load("paint", 0) | 0, 0, PAINT.length - 1), gsel: clamp(load("gsel", 0) | 0, 0, 4), rn: !!load("rn", false), gfx: 1, mode: "load", gm: MODES.includes(load("gm", "kr")) ? load("gm", "kr") : "kr", pk: { lv: 0, i: 0 }, up: !!load("up", false), cwx: clamp(load("cwx", 0) | 0, 0, 3), mapI: (() => { const o = load("mapI", {}), r = {}; for (const g of Object.keys(MAPS)) { const v = o && typeof o === "object" ? o[g] : 0, n = MAPS[g].length; r[g] = typeof v === "number" && isFinite(v) ? ((Math.floor(v) % n) + n) % n : 0; } return r; })(), carId: Object.assign({ jp: "j_hayate", kr: "k_hanul", gjp: "j_hayate", gkr: "k_hanul", rally: "j_fujin", grally: "j_fujin", city: "j_tsuba", gcity: "j_tsuba" }, load("carId", {})), car: load("car", 0), view: clamp(load("view", 0) | 0, 0, 2), music: load("music", true), msg: "그래픽 불러오는 중...", err: "" };
        const cityNow = () => !!((st.mode === "race" && race ? race.map : curMap()) || {}).city;   // 밤 드라이브: 라디오 · 게임 음악 · 고갯길·랠리: 게임 음악만
        Object.defineProperty(st, "snd", { get: () => (cityNow() ? st.sndC : st.sndM), set: (v) => { if (cityNow()) st.sndC = v === "radio" || v === "music" ? v : "off"; else st.sndM = v === "music" ? "music" : "off"; } });
        const sndKey = () => (cityNow() ? "sndC" : "snd");
        const keys = {}; let raf = 0, alive = true, last = 0, dead = false, glLost = false;   // dead: loop 가 오류로 멈춤 · glLost: WebGL 연결 끊김
        const AUD = makeAudio(); setVol();
        let T, GX, renderer, scene, carProto = {}, world = null, race = null, menu = null;
        api.status("3D 레이서");

        lib().then(() => {
            if (!alive) return;
            T = window.R3D_THREE.THREE;
            try { renderer = new T.WebGLRenderer({ canvas: glc, antialias: false, powerPreference: "high-performance" }); }
            catch (e) { st.mode = "error"; st.err = "3D 그래픽(WebGL)을 켤 수 없습니다: " + e.message; return; }
            renderer.setPixelRatio(1); GX = window.R3D_GFX(T, renderer); applyPix();
            refit = () => { try { if (alive && !glLost) applyPix(); } catch { /* 무시 */ } }; return loadCars();
        }).then(() => { if (!alive || st.mode === "error") return; buildMenu(); st.mode = "menu"; mkUI(); }).catch((e) => { st.mode = "error"; st.err = String(e.message || e); });
        raf = requestAnimationFrame(loop);

        const QN = ["굵은 픽셀", "가볍게", "선명", "최고"];
        function applyPix() {   // 화질 (P): 0 굵은 픽셀 · 1 화면 크기의 80%까지 · 2 화면 크기 그대로 + 틈 그늘 · 3 화면보다 촘촘히(1.5배) + 큰 그림자
            if (!renderer) return; const q = st.q, cw = wrap.clientWidth || W * 2, dpr = Math.min(window.devicePixelRatio || 1, q === 1 ? 1.5 : 2);
            const pt = port() ? 0.6 : 1, w = q === 0 ? W * 0.6 : clamp(cw * dpr * (q === 1 ? 0.8 : q === 3 ? 1.5 : 1), W, (q === 1 ? 1440 : q === 2 ? 2560 : 3840) * pt), pw = Math.round(w), ph = Math.round(w * H / W);
            if (glc.width !== pw || glc.height !== ph) renderer.setSize(pw, ph, false); glc.style.imageRendering = q ? "auto" : "pixelated"; GX.size(pw, ph, q);
            if (world && world.sun && world.sun.castShadow) { const S = SHQ[q]; if (world.sun.shadow.mapSize.x !== S[0]) { world.sun.shadow.mapSize.set(S[0], S[0]); if (world.sun.shadow.map) { world.sun.shadow.map.dispose(); world.sun.shadow.map = null; } const c2 = world.sun.shadow.camera; c2.left = c2.bottom = -S[1]; c2.right = c2.top = S[1]; c2.updateProjectionMatrix(); } }
        }
        const SHQ = [[1024, 28], [2048, 40], [4096, 75], [4096, 95]];   // 그림자 그림 크기 · 반지름(m)
        let slow = 0, slowN = 0;   // 느린 기기: 화질을 고른 적이 없으면 스스로 한 단계 낮춤
        function autoQ(dt) { if (st.qSet || st.q < 1 || dt > 0.2 || document.hidden) return; slow += dt; if (++slowN < 150) return; const f = slowN / slow; slow = slowN = 0; if (f < 38 && race && race.t > 3) { st.q--; applyPix(); st.qMsg = 4; } }
        // 차 원본: 필요한 차만 그때 풀어 냄 (gzip 으로 줄인 glb → Blender 모델). 모델 파일이 없으면 코드로 만든 차로 대신함
        const carWait = {}; let CG = null; const carGen = () => CG || (CG = window.R3D_CARGEN(T));
        // 도시 꾸밈 자료 (city3d.js · 없어도 됨): Blender 로 구운 건물 겉면 그림 4종 + 길가 소품 모형
        let CITY = null, cityP = null;
        function ensureCity() {
            const D = window.R3D_CITY; if (!D) return Promise.resolve();
            if (!cityP) cityP = (async () => {
                const bin = Uint8Array.from(atob(D.props), (c) => c.charCodeAt(0)), g = await new Promise((ok, bad) => new window.R3D_THREE.GLTFLoader().parse(bin.buffer, "", ok, bad)), G = {};
                g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) { const ge = o.geometry.clone(); ge.applyMatrix4(o.matrixWorld); G["p_" + o.name] = ge; } });
                const tex = async (src) => { const im = new Image(); im.src = src; await im.decode(); const t = new T.Texture(im); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
                const fac = []; for (const f of D.fac) fac.push({ u: await tex(f.u), g: await tex(f.g), ue: await tex(f.ue), ge: await tex(f.ge) });
                CITY = { G, fac };
            })().catch(() => { CITY = null; });
            return cityP;
        }
        function facMat(k, night, neon, noShop) {   // noShop: 산비탈 집 (1층 가게 없이 위층 그림만) · 건물 겉면: 건물 크기에 맞춰 그림을 반복 (8m × 6m 한 장 · 1층은 가게 그림) · 창문 불은 칸마다 따로 켜짐
            const F = CITY.fac[k], m = new T.MeshStandardMaterial({ map: F.u, emissiveMap: F.ue, emissive: 0xffffff, emissiveIntensity: night ? 1.1 : 0.04, roughness: 0.85 });
            m.onBeforeCompile = (sh) => {
                sh.uniforms.gMap = { value: F.g }; sh.uniforms.gEm = { value: F.ge }; sh.uniforms.uNeon = { value: neon ? 1 : 0 }; sh.uniforms.uLit = { value: neon ? 0.34 : 0.26 }; sh.uniforms.uOff = { value: noShop ? 12 : 0 };
                sh.vertexShader = "varying vec3 vFac; varying vec2 vSeed;\n" + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
                    vec3 fsc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                    float along = abs(normal.x) > 0.5 ? fsc.z : fsc.x;
                    vFac = vec3(uv.x * max(1.0, floor(along / 8.0 + 0.5)), uv.y * fsc.y - 1.0, normal.y > 0.5 ? 1.0 : 0.0); vSeed = mod(floor(instanceMatrix[3].xz), 97.0);`);
                sh.fragmentShader = "varying vec3 vFac; varying vec2 vSeed; uniform sampler2D gMap; uniform sampler2D gEm; uniform float uNeon; uniform float uLit; uniform float uOff;\n" + sh.fragmentShader
                    .replace("#include <map_fragment>", `float mh = vFac.y + uOff; vec2 tu = vec2(vFac.x, mh < 3.0 ? mh / 3.0 : (mh - 3.0) / 6.0);
                    vec4 sampledDiffuseColor = mh < 3.0 ? texture2D(gMap, tu) : texture2D(map, tu);
                    if (vFac.z > 0.5) sampledDiffuseColor = vec4(0.30, 0.31, 0.33, 1.0);
                    diffuseColor *= sampledDiffuseColor;`)
                    .replace("#include <emissivemap_fragment>", `vec4 emc = mh < 3.0 ? texture2D(gEm, tu) : texture2D(emissiveMap, tu);
                    float h1 = fract(sin(dot(floor(vec2(vFac.x * 2.0, (mh - 3.0) / 3.0)) + floor(vSeed + 0.5), vec2(12.9898, 78.233))) * 43758.5453);
                    float isWin = smoothstep(0.5, 0.9, min(emc.r, min(emc.g, emc.b))) * step(3.0, mh);
                    vec3 tint = mix(vec3(1.0, 0.86, 0.62), 0.55 + 0.45 * cos(6.2832 * (h1 * 7.0 + vec3(0.0, 0.33, 0.67))), uNeon * 0.8 * step(0.8, fract(h1 * 53.0))) * (0.35 + 0.65 * fract(h1 * 29.0));
                    emc.rgb *= mix(vec3(1.0), tint * step(h1, uLit), isWin);
                    if (vFac.z > 0.5) emc.rgb = vec3(0.0); if (uLit > 0.0 && emissive.r > 0.5) emc.rgb += diffuseColor.rgb * vec3(1.0, 0.6, 0.32) * 0.3 * exp(-max(vFac.y, 0.0) / 9.0) * (1.0 - vFac.z);
                    totalEmissiveRadiance *= emc.rgb;`)
                    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + GX.GLASS.rough).replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n" + GX.GLASS.metal);
                sh.fragmentShader = sh.fragmentShader.replace("void main() {", "#define LUM(c) dot(c, vec3(.3,.59,.11))\nvoid main() {");
            };
            m.customProgramCacheKey = () => "r3dfac" + k + (neon ? "n" : "") + (noShop ? "s" : ""); return m;
        }
        function ensureCars(ids) {
            return Promise.all(ids.map((id) => {
                if (carProto[id]) return 0;
                if (!carWait[id]) carWait[id] = (async () => {
                    await 0; try { carProto[id] = carGen().build(CG.SPEC[id], false); } catch (e) { console.warn(e); carProto[id] = realify(T, buildMyCar(T, MYCARS.find((c) => c.id === id))); }
                })();
                return carWait[id];
            }));
        }
        async function loadCars() { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; await ensureCars([curCar().id]); }
        function cloneCar(id, paint) {   // paint: 차체 색 (Blender 차의 "paint" 재질만 바꿈)
            const c = cloneCar0(id); if (paint != null) c.traverse((o) => { if (o.isMesh && o.material && o.material.name === "paint") { o.material = o.material.clone(); o.material.userData.cl = true; o.material.color.setHex(paint); } }); return c;
        }
        const carLo = {};   // 자유 드라이브의 다른 차: 가벼운 모형 (Blender 고급 모형은 내 차만) — 차 20대가 화면 삼각형의 대부분이던 것을 줄임
        function mergeParts(root, skip) {   // 같은 재질의 조각을 하나로 합침 (차 한 대가 수십 번 그려지던 것을 몇 번으로)
            root.updateMatrixWorld(true); const inv = new T.Matrix4().copy(root.matrixWorld).invert(), by = new Map(), dead = [];
            root.traverse((o) => { if (!o.isMesh || o === root || Array.isArray(o.material)) return; for (let q = o; q && q !== root; q = q.parent) if (skip(q)) return;
                const mx = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(mx); g.userData.flip = mx.determinant() < 0;
                if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); dead.push(o); });
            for (const o of dead) o.parent.remove(o);
            for (const [mat, gs] of by) { let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let k = 0;
                for (const g of gs) { const c = g.attributes.position.count, a = g.attributes;
                    for (let v = 0; v < c; v++) { const w = g.userData.flip ? v - v % 3 + [0, 2, 1][v % 3] : v, d = k + v; P[d * 3] = a.position.getX(w); P[d * 3 + 1] = a.position.getY(w); P[d * 3 + 2] = a.position.getZ(w); if (a.normal) { N[d * 3] = a.normal.getX(w); N[d * 3 + 1] = a.normal.getY(w); N[d * 3 + 2] = a.normal.getZ(w); } if (a.uv) { U[d * 2] = a.uv.getX(w); U[d * 2 + 1] = a.uv.getY(w); } }
                    k += c; g.dispose(); }
                const G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(P, 3)); G.setAttribute("normal", new T.BufferAttribute(N, 3)); G.setAttribute("uv", new T.BufferAttribute(U, 2)); const m = new T.Mesh(G, mat); m.castShadow = true; root.add(m); }
            return root;
        }
        function trafficCar(id) {
            if (!carLo[id]) try { carLo[id] = carGen().build(CG.SPEC[id], true); } catch (e) { console.warn(e); }
            if (!carLo[id]) { const h = realify(T, buildMyCar(T, MYCARS.find((c) => c.id === id))), wh = []; h.traverse((o) => { if (/^wheel/.test(o.name)) wh.push(o); }); mergeParts(h, (q) => /^wheel/.test(q.name) || q.name === "tail"); for (const w of wh) mergeParts(w, () => false); carLo[id] = h; }
            return cloneCar0(id, carLo[id]);
        }
        function cloneCar0(id, proto) {
            const PR = proto || carProto[id], c = PR.clone(true), wheels = [];
            c.traverse((o) => { if (/^wheel/.test(o.name)) wheels.push(o); });
            if (PR.userData.own) { let tl = null; c.traverse((o) => { if (o.name === "tail") tl = o; }); const tm = new T.MeshBasicMaterial({ color: 0xc01020 }); tm.userData.cl = true; tl.children.forEach((b) => (b.material = tm)); tl.material = tm; const steer = [], up = !world || !world.M || world.M.night || world.M.rain; c.traverse((o) => { if (o.name === "steer") steer.push(o); else if (o.name === "popU") o.visible = !!up; else if (o.name === "popD") o.visible = !up; }); c.userData = { wheels, steer, tail: tl, own: true, hq: !!PR.userData.hq }; return c; }
            // 미등 (밤에 빨갛게)
            const tl = new T.Group(), tm = new T.MeshBasicMaterial({ color: 0xff2030 }); tm.userData.cl = true; for (const sd of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(0.34, 0.14, 0.04), tm); b.position.set(sd * 0.62, 0.72, -2.16); tl.add(b); } tl.material = tm; c.add(tl); c.add(tl);
            c.userData = { wheels, tail: tl }; return c;
        }

        // ---------------------------------------------------- 메뉴 (차 고르기 화면 — 차가 천천히 돎)
        const regK = (m) => m.reg || (m.region || m.mode) + (m.mode === "touge" && !m.city ? "_s" : "");   // 기록 이름: 고갯길은 경사를 넣은 v76 부터 새로 시작 (_s) — 옛 기록은 지우지 않고 쓰지 않음
        const curMap = () => { if (st.tmp) return st.tmp.map; const m = MAPS[st.gm][st.mapI[st.gm]]; return st.up && m.road && !m.city ? m._r || (m._r = { ...m, rev: true }) : m; };
        const clearOv = () => { api.clearOver(); rkHide(); };
        const ghostKey = (m) => "ghostrec." + regK(m) + "." + m.idx + (m.rev ? "r" : "");
        // 온라인 코스 순위 (Firebase Cloud Firestore · 인터넷이 될 때만 · 순위 창을 열거나 기록을 올릴 때만 바깥에 나감)
        //   자료: /rk/{코스}/s/{자동 id} = { n: 닉네임, t: 기록(1/1000초), c: 차 id } · 콘솔 보안 규칙이 추가만 허용
        const RK = { base: "https://firestore.googleapis.com/v1/projects/racer3d-41fe2/databases/(default)/documents", cache: {}, el: null, map: null };
        const rkId = () => { const a = crypto.getRandomValues(new Uint8Array(20)), s = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; return Array.from(a, (x) => s[x % 62]).join(""); };
        const rkCol = (m) => (m.week ? "wk" : "rk"), rkKey = (m) => m.week || m.day || (m.region || m.mode) + (m.idx + (m.mode === "touge" && !m.city ? 40 : 0)) + (m.rev ? "r" : "");
        // 정식 웹에서 온 요청이라는 표(App Check): online.js 에 설정이 있을 때만 받아 붙임. 없거나 못 받으면 예전처럼 보냄
        const ACK = { t: "", end: 0, p: null };
        const ackNow = () => (ACK.t && Date.now() < ACK.end ? { "X-Firebase-AppCheck": ACK.t } : {});
        async function ackHead() {
            const c = (window.R3D_ONLINE || {}).appCheck; if (!c || !c.siteKey || !c.appId || !c.apiKey || Date.now() < ACK.end) return ackNow();
            ACK.p = ACK.p || (async () => {
                try {
                    if (!window.grecaptcha || !window.grecaptcha.enterprise) await limit(loadScript("https://www.google.com/recaptcha/enterprise.js?render=" + encodeURIComponent(c.siteKey)), 8000);
                    const g = window.grecaptcha.enterprise; await limit(new Promise((ok) => g.ready(ok)), 8000); const tok = await limit(g.execute(c.siteKey, { action: "racer3d" }), 8000);
                    const r = await limit(fetch("https://firebaseappcheck.googleapis.com/v1/projects/racer3d-41fe2/apps/" + encodeURIComponent(c.appId) + ":exchangeRecaptchaEnterpriseToken?key=" + encodeURIComponent(c.apiKey), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recaptchaEnterpriseToken: tok }) }), 8000);
                    if (!r.ok) throw new Error("HTTP " + r.status); const j = await r.json(); ACK.t = j.token || ""; ACK.end = Date.now() + Math.max(60, (parseFloat(j.ttl) || 3600) * 0.8) * 1000;
                } catch (e) { ACK.t = ""; ACK.end = Date.now() + 60000; } finally { ACK.p = null; }
            })(); await ACK.p; return ackNow();
        }
        // 익명 로그인 (online.js 의 authKey 가 있을 때만): 기록 자리를 브라우저마다 하나로 정해 같은 사람이 순위를 채우지 못하게 함
        let AN = null; async function anon() {
            const key = (window.R3D_ONLINE || {}).authKey; if (!key) return null; if (AN && Date.now() < AN.end) return AN;
            const ask = async (u, o) => { const r = await limit(fetch(u + encodeURIComponent(key), o), 8000); if (!r.ok) throw new Error("로그인 " + r.status); return r.json(); }, old = load("anon", null); let j = null;
            if (typeof old === "string" && old) try { const q = await ask("https://securetoken.googleapis.com/v1/token?key=", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(old) }); j = { uid: q.user_id, tok: q.id_token, ref: q.refresh_token, ex: q.expires_in }; } catch (e) { if (!/400/.test(e.message)) throw e; }
            if (!j) { const q = await ask("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{\"returnSecureToken\":true}" }); j = { uid: q.localId, tok: q.idToken, ref: q.refreshToken, ex: q.expiresIn }; }
            save("anon", j.ref); return (AN = { uid: j.uid, tok: j.tok, end: Date.now() + Math.max(60, (+j.ex || 3600) - 300) * 1000 });
        }
        const rkFetch = async (url, body, who) => { const hd = { ...(await ackHead()), ...(who ? { Authorization: "Bearer " + who.tok } : {}) }, ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000); return fetch(url, { method: who ? "PATCH" : "POST", headers: { "Content-Type": "application/json", ...hd }, body: JSON.stringify(body), signal: ac.signal }).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).finally(() => clearTimeout(tm)); };
        async function rkLoad(m, force) {   // 상위 10개 (60초 동안 기억)
            const k = rkKey(m), c = RK.cache[k]; if (!force && c && Date.now() - c.at < 60000) return c.list;
            if (!navigator.onLine) throw new Error("오프라인");
            const j = await rkFetch(RK.base + "/" + rkCol(m) + "/" + k + ":runQuery", { structuredQuery: { from: [{ collectionId: "s" }], orderBy: [{ field: { fieldPath: "t" }, direction: "ASCENDING" }], limit: 20 } }), hid = load("rep", null), seen = new Set();
            const list = (Array.isArray(j) ? j : []).filter((x) => x.document).map((x) => { const f = x.document.fields || {}; return { id: String(x.document.name || "").split("/").pop(), n: cleanN(f.n && f.n.stringValue) || "?", t: Number((f.t && f.t.integerValue) || 0) / 1000, c: String((f.c && f.c.stringValue) || "") }; }).filter((x) => x.t > 0 && !(Array.isArray(hid) && hid.includes(rkCol(m) + "_" + k + "_" + x.id)) && !(m.week && (seen.has(x.n) || !seen.add(x.n)))).slice(0, 10);   // 내가 신고한 기록은 이 기기에서 숨김 · 주간은 닉네임마다 가장 좋은 것만
            RK.cache[k] = { at: Date.now(), list }; return list;
        }
        const BADW = ["시발", "씨발", "병신", "fuck", "shit"];
        const cleanN = (v) => { const q = String(v || "").replace(/[\u0000-\u001f\u007f-\u009f<>\u115f\u1160\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\u2800\u3164\ufeff\uffa0]/g, "").trim(); let n = ""; for (const c of q) { if (n.length + c.length > 12) break; if (!/^[\ud800-\udfff]$/.test(c)) n += c; } return n.replace(/[\u200c\u200d\s]+$/, ""); };   // 이모지를 반으로 자르지 않고, 안 보이는 글자 · 글 방향을 뒤집는 글자는 뺌
        const rkNick = (v) => { const n = cleanN(v); return n && !BADW.some((w) => n.toLowerCase().includes(w)) ? n : ""; };
        function rkHide() { if (RK.el) { RK.el.remove(); RK.el = null; RK.map = null; } }
        // 순위 창 (send = 올릴 수 있는 내 기록 { t, car })
        // ---- 온라인 1등 주행 (고스트로 불러옴): 기록을 순위에 올릴 때 주행도 함께 올림
        const TOP = {};
        // 주행 자료가 실제로 달린 것인지: 0.2초마다 한 점 · 낼 수 없는 속도로 건너뛴 곳이 없고 · 끝까지 감
        function runOk(d, t, L) {
            if (!Array.isArray(d) || d.length < 300 || d.length % 3 || !d.every(Number.isFinite) || Math.abs(d.length / 15 - t) > 3) return false;
            for (let i = 3; i < d.length; i += 3) { const a = d[i] - d[i - 3]; if (a > 15 || a < -8 || Math.abs(d[i + 1]) > 60) return false; } return d[0] < 80 && d[d.length - 3] > L - 40 && d[d.length - 3] <= L + 5;
        }
        const topOf = (m) => { const o = st.gsel === 4 && TOP[rkKey(m)]; return o && o.gd ? o.gd : null; };
        async function topGet(m) {
            const k = rkKey(m), o = TOP[k]; if (o && Date.now() - o.at < 60000) return; let gd = null, bad = false;
            try {
                const j = await rkFetch(RK.base + "/top/" + k + ":runQuery", { structuredQuery: { from: [{ collectionId: "s" }], orderBy: [{ field: { fieldPath: "t" }, direction: "ASCENDING" }], limit: 3 } }), L = preview(m).L;
                for (const x of Array.isArray(j) ? j : []) { const f = x.document && x.document.fields; if (!f || gd) continue; const t = Number(f.t && f.t.integerValue) / 1000, c = f.c && f.c.stringValue; let d = null; try { d = JSON.parse(f.d.stringValue); } catch { /* 깨진 자료 */ } if (MYCARS.some((q) => q.id === c) && runOk(d, t, L)) gd = { t, car: c, dt: 0.2, d, nick: rkNick(f.n && f.n.stringValue) || "1등" }; }
            } catch { bad = true; }
            TOP[k] = { at: bad ? 0 : Date.now(), gd }; if (UI) UI.toast(gd ? `온라인 1등 ${gd.nick} · ${fmtT(gd.t)}` : bad ? "온라인 1등 주행을 받지 못해 내 기록과 달립니다" : "아직 올라온 주행이 없어 내 기록과 달립니다");
        }
        async function topPut(m, n, send, who) {
            const d = send.rec; if (!d || !runOk(d, send.t, preview(m).L)) return; const s = JSON.stringify(d); if (s.length > 100000) return;
            try { await rkFetch(RK.base + "/top/" + rkKey(m) + "/s" + (who ? "/" + who.uid : "?documentId=" + send.id), { fields: { n: { stringValue: n }, t: { integerValue: String(Math.round(send.t * 1000)) }, c: { stringValue: String(send.car).slice(0, 16) }, d: { stringValue: s } } }, who); delete TOP[rkKey(m)]; } catch { /* 주행은 못 올려도 순위는 올라감 */ }
        }
        // 주간 순위: 오늘의 코스를 달린 날이 많은 사람이 위, 같으면 시간 합이 짧은 사람이 위. 점수 = (7 - 달린 날) × 1억 + 시간 합(1/1000초)
        const rkT = (m, t) => { if (!m.week) return fmtT(t); const v = Math.round(t * 1000); return `${7 - Math.floor(v / 1e8)}일 · ${fmtT((v % 1e8) / 1000)}`; };
        function weekInfo() { const dow = (new Date(Date.now() + 324e5).getUTCDay() + 6) % 7, L = dayLog(); let n = 0, ms = 0; for (let i = 0; i <= dow; i++) { const t = L[dayN(i)]; if (t) { n++; ms += Math.round(t * 1000); } } return { key: "wk" + dayN(dow), n, v: (7 - n) * 1e8 + ms, sum: ms / 1000 }; }
        const WS = {}; function weekShow() { const w = weekInfo(), did = load("wkSent", "") === w.key + ":" + w.v; rkShow({ week: w.key, name: "이번 주 순위 (월요일부터)", idx: 0 }, w.n ? did ? undefined : WS.k === w.key + ":" + w.v ? WS.s : (WS.k = w.key + ":" + w.v, WS.s = { t: w.v / 1000, car: "" }) : null); }   // 같은 점수는 창을 다시 열어도 같은 기록으로 봄
        // ---- 도전 과제: 이미 저장된 기록에서 바로 셈 (따로 올리는 값이 없어 기록을 가져와도 맞음)
        const ACH = [["fin1", "첫 완주", "아무 코스나 끝까지", "fin", 1], ["gold1", "첫 금메달", "고스트 모드에서 금메달", "gold", 1], ["gold10", "금메달 수집가", "금메달 10개", "gold", 10], ["goldkr", "한국 고갯길 정복", "한국 고갯길 내리막 전부 금메달", "goldkr", "gkr"], ["goldjp", "일본 고갯길 정복", "일본 고갯길 내리막 전부 금메달", "goldjp", "gjp"], ["goldra", "랠리 정복", "랠리 전부 금메달", "goldra", "grally"], ["up10", "오르막의 강자", "고갯길 오르막 금메달 10개", "up", 10], ["win1", "고갯길 첫 승리", "고갯길 배틀에서 이김", "win", 1], ["win20", "고갯길의 이름", "서로 다른 고갯길 20곳에서 승리", "win", 20], ["cup1", "랠리 금컵", "랠리 컵 하나를 금컵으로", "cup", 1], ["cup5", "랠리 챔피언", "랠리 컵 5개 모두 금컵", "cup", 5], ["dlv1", "첫 배달", "밤 드라이브에서 배달 1번", "dlv", 1], ["dlv50", "동네 배달왕", "배달 50번", "dlv", 50], ["dlv300", "서울의 밤을 나르다", "배달 300번", "dlv", 300], ["day3", "사흘 연속", "오늘의 코스 3일 연속", "run", 3], ["day7", "일주일 개근", "오늘의 코스 7일 연속", "run", 7], ["day30", "한 달 개근", "오늘의 코스 30일 연속", "run", 30], ["rank1", "이름을 남기다", "온라인 순위에 기록 올리기", "up1", 1], ["vs1", "첫 대전", "온라인 대전 완주", "vs", 1], ["vs20", "대전 단골", "온라인 대전 20번 완주", "vs", 20]];
        function achCount() {
            const c = { fin: 0, gold: 0, goldkr: 0, goldjp: 0, goldra: 0, up: 0, win: 0, cup: 0, dlv: DLV().n, run: 0, up1: load("rkUp", 0) ? 1 : 0, vs: load("vsN", 0) | 0 };
            try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith("racer3d.")) continue; const q = k.slice(8); if (/tut/.test(q)) continue; if (q.startsWith("best.")) c.fin++; else if (q.startsWith("win.") && !q.endsWith("r")) c.win++; else if (q.startsWith("medal.ghostrec.") && !/day/.test(q) && load(q, 0) >= 3) { c.gold++; if (q.endsWith("r")) c.up++; else if (/\.kr_s\./.test(q)) c.goldkr++; else if (/\.jp_s\./.test(q)) c.goldjp++; else if (/\.rally\./.test(q)) c.goldra++; } } } catch { /* 저장소가 막힘 */ }
            for (let i = 0; i < MAPS.rally.length; i += 4) if (cupOf(i).n === "금컵") c.cup++;
            const D = Object.keys(dayLog()).sort(); let n = 0, p = 0; for (const k of D) { const t = Date.UTC(2000 + +k.slice(0, 2), +k.slice(2, 4) - 1, +k.slice(4)); n = t - p === 864e5 ? n + 1 : 1; p = t; c.run = Math.max(c.run, n); } return c;
        }
        const achHave = () => { const o = load("ach", null); return Array.isArray(o) ? o.filter((x) => ACH.some((a) => a[0] === x)) : []; };
        function achList() { const c = achCount(), have = achHave(); return ACH.map(([id, n, d, k, g]) => { const goal = typeof g === "string" ? MAPS[g].length : g, v = Math.min(goal, c[k]); return { id, n, d, v: have.includes(id) ? goal : v, goal, ok: have.includes(id) || v >= goal }; }); }
        function achCheck() { const have = achHave(), N = achList().filter((a) => a.ok && !have.includes(a.id)); if (!N.length) return; save("ach", have.concat(N.map((a) => a.id))); rev++; if (UI) UI.toast(N.length === 1 ? `도전 과제 달성: ${N[0].n}` : `도전 과제 ${N.length}개 달성: ${N[0].n} 외`); }
        function rkShow(m, send) {
            rkHide(); RK.map = m; if (getComputedStyle(el).position === "static") el.style.position = "relative";
            const d = document.createElement("div"); RK.el = d;
            RK.place = () => {   // 창 크기나 방향이 바뀌어도 다시 맞춤
            const cv = el.querySelector("canvas"), cr = cv ? cv.getBoundingClientRect() : el.getBoundingClientRect(), er = el.getBoundingClientRect(), fz = Math.max(13, Math.round(Math.min(cr.height / 34, cr.width / 26)));   // 게임 화면(16:9) 크기에 맞춤 · 왼쪽 코스 그림 자리
            const pt = port(), dn = !!send; d.style.cssText = `position:absolute;left:${Math.round(cr.left - er.left + cr.width * (pt ? 0.03 : 0.02))}px;top:${Math.round(cr.top - er.top + cr.height * (pt ? (dn ? 0.24 : 0.1) : dn ? 0.04 : 0.13))}px;width:${Math.round(cr.width * (pt ? 0.94 : dn ? 0.4 : 0.5))}px;max-height:${Math.round(cr.height * (pt ? (dn ? 0.55 : 0.75) : dn ? 0.92 : 0.84))}px;overflow:auto;z-index:41;background:rgba(10,12,24,.92);color:#fff;border-radius:12px;padding:${Math.round(fz * 0.8)}px ${fz}px;font:${fz}px/1.5 'Pretendard','Malgun Gothic',system-ui,sans-serif;box-shadow:0 4px 18px #0008;box-sizing:border-box`;
            }; RK.place();
            const h = document.createElement("div"); h.style.cssText = "font-weight:800;color:#ffd479;font-size:1.1em;margin-bottom:6px"; h.textContent = m.week ? m.name : (m.day ? "오늘의 코스 순위 · " : "온라인 순위 · ") + m.name.replace(/ \(.*\)$/, "") + (m.rev ? " (오르막)" : ""); d.appendChild(h);
            const box = document.createElement("div"); box.textContent = "불러오는 중…"; box.style.minHeight = "40px"; d.appendChild(box);
            const msg = document.createElement("div"); msg.style.cssText = "margin-top:6px;color:#9fd;font-size:.9em"; d.appendChild(msg);
            const ask = (r, row) => {   // 신고: 까닭을 고르면 서버의 rep 에 적힘 (게임 주인만 콘솔에서 봄)
                const old = d.querySelector("[data-rep]"); if (old) old.remove(); const w = document.createElement("div"); w.dataset.rep = "1"; w.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 8px 2em";
                for (const [k, t] of [["fake", "기록이 가짜 같음"], ["name", "닉네임이 나쁨"], ["", "취소"]]) { const q = document.createElement("button"); q.type = "button"; q.textContent = t; q.style.cssText = "border:none;border-radius:8px;min-height:38px;padding:0 12px;font:inherit;font-size:.9em;cursor:pointer;color:#fff;background:" + (k ? "#7a3140" : "#3a4060"); q.onclick = async () => {
                    if (!k) return w.remove(); w.remove(); msg.textContent = "신고하는 중…"; const key = rkCol(m) + "_" + rkKey(m) + "_" + r.id;
                    try { await rkFetch(RK.base + "/rep?documentId=" + encodeURIComponent(key + "_" + k), { fields: { k: { stringValue: rkCol(m) }, c: { stringValue: rkKey(m) }, i: { stringValue: r.id }, r: { stringValue: k }, n: { stringValue: r.n } } }); }
                    catch (er) { if (!/409/.test(er.message)) { if (RK.el === d) msg.textContent = "신고하지 못했습니다. 잠시 뒤 다시 해 주세요"; return; } }   // 409 = 다른 사람이 이미 신고함
                    const L = load("rep", null); save("rep", (Array.isArray(L) ? L : []).concat(key).slice(-200)); delete RK.cache[rkKey(m)]; if (RK.el === d) { msg.textContent = "신고했습니다. 이 기기에서는 이 기록이 보이지 않습니다"; load1(true); }
                }; w.appendChild(q); } row.after(w);
            };
            const draw = (list, mine) => { box.textContent = ""; if (!list.length) { box.textContent = "아직 기록이 없습니다"; return; }
                list.forEach((r, i) => { const row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px" + (mine && Math.abs(r.t - mine.t) < 0.0005 && r.n === mine.n ? ";color:#7ee0a0;font-weight:700" : ""); const a = document.createElement("span"); a.style.cssText = "width:1.6em;text-align:right;opacity:.7"; a.textContent = i + 1; const b = document.createElement("span"); b.style.cssText = "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"; const car = MYCARS.find((x) => x.id === r.c); b.textContent = r.n + (car ? "  · " + car.name : ""); const c = document.createElement("span"); c.textContent = rkT(m, r.t); row.append(a, b, c); if (r.id && r.n !== load("nick", "")) { const q = document.createElement("button"); q.type = "button"; q.textContent = "신고"; q.setAttribute("aria-label", r.n + " 기록 신고"); q.style.cssText = "border:none;background:none;color:#aab0c8;font:inherit;font-size:.8em;min-width:3em;min-height:32px;cursor:pointer"; q.onclick = () => ask(r, row); row.append(q); } box.appendChild(row); }); };
            const load1 = (force, mine) => rkLoad(m, force).then((l) => { if (RK.el === d) draw(l, mine); }).catch(() => { if (RK.el === d) box.textContent = "순위를 불러올 수 없음 (인터넷 연결이 없거나 막힘)"; });
            load1(false);
            if (send && (m.week || (send.t >= 20 && send.t <= 3600))) {
                const f = document.createElement("div"); f.style.cssText = "margin-top:10px;display:flex;gap:6px";
                const inp = document.createElement("input"); inp.maxLength = 12; inp.placeholder = "닉네임"; inp.value = load("nick", ""); inp.style.cssText = "flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:none;font:inherit";
                const btn = document.createElement("button"); btn.type = "button"; btn.textContent = "순위에 올리기 · " + rkT(m, send.t); btn.style.cssText = "padding:6px 10px;border-radius:8px;border:none;background:#ffd479;color:#1a1d2a;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap";
                const go = async () => {
                    if (send.up) { msg.textContent = "올리는 중…"; return; } const n = rkNick(inp.value); if (!n) { msg.textContent = "닉네임을 1~12자로 적어 주세요"; return; }
                    if (!navigator.onLine) { msg.textContent = "인터넷 연결이 없어 올릴 수 없음"; return; }
                    send.up = true; btn.disabled = true; msg.textContent = "올리는 중…"; save("nick", n); if (!send.id) send.id = rkId();   // 기록마다 이름표가 하나라, 답을 못 받아 다시 올려도 두 줄이 되지 않음
                    try { const me0 = await anon(); await rkFetch(RK.base + "/" + rkCol(m) + "/" + rkKey(m) + "/s" + (me0 ? "/" + me0.uid : "?documentId=" + send.id), { fields: { n: { stringValue: n }, t: { integerValue: String(Math.round(send.t * 1000)) }, c: { stringValue: String(send.car).slice(0, 12) } } }, me0).catch((er) => { if (me0 || !/409/.test(er.message)) throw er; });   // 409 = 앞서 올린 것이 이미 들어가 있음
                        if (m.week) save("wkSent", m.week + ":" + Math.round(send.t * 1000)); save("rkUp", 1); topPut(m, n, send, me0); if (RK.el !== d) return; msg.textContent = "올렸습니다"; f.remove(); hint.remove(); load1(true, { n, t: Math.round(send.t * 1000) / 1000 });
                    } catch (er) { send.up = false; if (RK.el !== d) return; btn.disabled = false; msg.textContent = /403/.test(er.message) && (window.R3D_ONLINE || {}).authKey ? "이미 더 빠른 내 기록이 순위에 있습니다" : "올리지 못함 (인터넷 연결이 없거나 막힘)"; }
                };
                btn.onclick = go; inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); go(); } if (e.key === "Escape") inp.blur(); });
                inp.addEventListener("keyup", (e) => e.stopPropagation());
                f.append(inp, btn); d.appendChild(f);
                const hint = document.createElement("div"); hint.style.cssText = "margin-top:4px;opacity:.6;font-size:.82em"; hint.textContent = send.rec ? "닉네임을 적고 [순위에 올리기]를 누르세요. 주행도 함께 올라가 다른 사람이 겨룰 수 있습니다" : "닉네임을 적고 [순위에 올리기]를 누르세요"; d.appendChild(hint);
            } else { const hint = document.createElement("div"); hint.style.cssText = "margin-top:6px;opacity:.6;font-size:.82em"; hint.textContent = m.week ? send === null ? "이번 주 오늘의 코스를 달리면 올릴 수 있습니다" : "내 이번 주 기록은 이미 올렸습니다" : "코스를 끝까지 달리면 기록을 올릴 수 있음"; d.appendChild(hint); }
            { const x = document.createElement("button"); x.type = "button"; x.textContent = "닫기"; x.style.cssText = "margin-top:10px;min-height:40px;padding:0 16px;border-radius:8px;border:none;background:#3a4060;color:#fff;font:inherit;font-weight:700;cursor:pointer"; x.onclick = rkHide; d.appendChild(x); }
            el.appendChild(d);
        }
        // 온라인 대전 (vs3d.js): 고갯길 · 랠리 (타임어택 · 도시 제외) — [O]
        let VSM = null;
        const vsOk = (m) => !!(window.R3D_VS && window.RTCPeerConnection && !m.ghost && !m.free && !m.city);
        const vsMod = () => VSM || (VSM = window.R3D_VS({ base: RK.base, head: ackHead, headNow: ackNow, el, load, save, nick: rkNick,
            courseOf: (h) => {   // 방 목록에 보일 코스 이름. 대전할 수 없는 코스면 ""
                const m = MAPS[h.gm] && MAPS[h.gm][h.i]; if (!m || !vsOk(m)) return ""; const w = m.mode === "touge" && h.wx && WX[h.wx] && ENVS[WX[h.wx]];
                return ({ kr: "한국 고갯길", jp: "일본 고갯길", rally: "랠리" }[h.gm] || "") + " · " + m.name.replace(/ \(.*\)$/, "") + (h.up && m.road ? " · 오르막" : "") + (m.mode === "rally" ? (h.rn ? " · 밤" : "") : w ? " · " + w.name.split(" · ").pop() : "");
            },
            meta: (gm) => { const m = curMap(), P = carPool(gm || st.gm); return { gm: st.gm, i: st.mapI[st.gm], up: !!m.rev, wx: st.wx, rn: !!st.rn, car: (P.find((c) => c.id === st.carId[gm || st.gm]) || P[0]).id, paint: st.paint, key: rkKey(m) }; },
            course: () => curMap().name.replace(/ \(.*\)$/, "") + (curMap().rev ? " (오르막)" : ""),
            start: (ses) => {   // 들어간 쪽은 방을 만든 쪽의 코스 · 날씨를 따름
                const h = ses.meta; if (MAPS[h.gm] && MAPS[h.gm][h.i]) { st.gm = h.gm; st.mapI[h.gm] = h.i; st.up = !!h.up; st.wx = WX[h.wx] !== undefined ? h.wx | 0 : 0; st.rn = !!h.rn; }
                st.pk = null; st.note = ""; AUD.fx.ui(1); newRace(ses).catch((er) => { st.mode = "error"; st.err = String(er.message || er); });
            } }));
        // ---- 오늘의 코스 · 연습 주행: 고른 설정은 그대로 두고 잠깐 다른 코스로 달림 (메뉴로 나오면 되돌림)
        function tmpStart(map, gm, car, o) {
            if (st.tmp || st.mode !== "menu") return;   // 두 번 눌러도 한 번만 (원래 설정을 잃지 않게)
            const K = ["gm", "up", "wx", "cwx", "rn", "gsel", "pk"], keep = {}; for (const k of K) keep[k] = st[k];
            st.tmp = { map, keep, car: [gm, st.carId[gm]] }; Object.assign(st, { gm, up: false, wx: 0, cwx: 0, rn: false, gsel: 0, pk: null, note: "" }, o || {}); if (car) st.carId[gm] = car;
            AUD.fx.ui(1); rkHide(); newRace().catch((er) => { st.mode = "error"; st.err = String(er.message || er); });
        }
        function tmpEnd() { const t = st.tmp; if (!t) return; st.tmp = null; Object.assign(st, t.keep); st.carId[t.car[0]] = t.car[1]; rev++; tutEnd(); }
        // 오늘의 코스: 한국 시각 날짜로 정해지므로 그날은 모두 같은 코스 · 날씨 · 차
        function dayInfo() {
            const d = new Date(Date.now() + 324e5), n = (d.getUTCFullYear() % 100) * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), key = "day" + String(n).padStart(6, "0"); if (st.dayC && st.dayC.key === key) return st.dayC;
            const r = rngOf(n * 31 + 7); for (let i = 0; i < 5; i++) r(); const gm = ["gkr", "gjp", "grally"][Math.floor(r() * 3)], L = MAPS[gm], base = L[Math.floor(r() * L.length)], up = !!base.road && r() < 0.4, P = carPool(gm === "gkr" ? "kr" : gm === "gjp" ? "jp" : "rally"), car = P[Math.floor(r() * P.length)];
            const wx = base.road ? Math.floor(r() * WX.length) : 0, rn = !base.road && r() < 0.35, map = { ...base, rev: up || undefined, reg: key, day: key };
            return (st.dayC = { key, gm, map, car, wx, rn, label: QN2(base) + (up ? " (오르막)" : ""), env: (base.road ? ENVS[wx ? WX[wx] : base.env].name : ENVS[base.env].name + (rn ? " · 밤" : "")).split(" · ").pop() });
        }
        // 날마다의 가장 좋은 기록 { 연월일: 초 } · 연속으로 달린 날 수
        const dayLog = () => { const o = load("dayLog", null), r = {}; if (o && typeof o === "object") for (const k in o) if (/^\d{6}$/.test(k) && o[k] >= 20 && o[k] <= 7200) r[k] = o[k]; return r; };
        const dayN = (back) => { const d = new Date(Date.now() + 324e5 - back * 864e5); return String((d.getUTCFullYear() % 100) * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()).padStart(6, "0"); };
        const dayRun = (L) => { let n = 0, i = L[dayN(0)] ? 0 : 1; while (L[dayN(i)]) { n++; i++; } return n; };
        function daySave(m, t) { const k = m.day.slice(3), L = dayLog(); if (L[k] && L[k] <= t) return; L[k] = Math.round(t * 1000) / 1000; for (const x of Object.keys(L).sort().slice(0, -400)) delete L[x]; save("dayLog", L); }
        async function dayShare() {
            const D = dayInfo(), L = dayLog(), t = L[dayN(0)], n = dayRun(L); if (!t) return;
            const k = dayN(0), text = `3D 레이서 오늘의 코스 ${+k.slice(2, 4)}월 ${+k.slice(4)}일\n${D.label} · ${D.car.name} · ${fmtT(t)}${n > 1 ? `\n${n}일 연속` : ""}`, url = "https://hunterkmyp.github.io/racer3d/";
            if (navigator.share && isTouch()) { try { await navigator.share({ text, url }); } catch { /* 취소 */ } return; }
            try { await navigator.clipboard.writeText(text + "\n" + url); UI.toast("기록을 복사했습니다. 붙여 넣어 공유하세요"); } catch { UI.toast("복사하지 못했습니다"); }
        }
        function dayGo(top) {
            const D = dayInfo(); try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (/^racer3d\.[a-z.]+\.?day\d{6}\./.test(k) && !k.includes(D.key)) localStorage.removeItem(k); } } catch { /* 무시 */ }   // 지난 날의 기록은 이 기기에서 지움 (순위는 서버에 남음)
            tmpStart(D.map, D.gm, D.car.id, { wx: D.wx, rn: D.rn, gsel: top ? 4 : 0 });
        }
        // 연습 주행: 첫 랠리 맵에서 혼자 달리며 네 가지를 해 봄
        let TUT = null;
        const TUTS = () => { const t = isTouch(), a = st.auto, k = (x, y, p) => (GP.on ? p : t ? x : y); return [
            [a ? "자동 가속이 켜져 있습니다. 시속 60km까지 기다려 보세요" : k("[가속]을 누르고 시속 60km까지 달려 보세요", "↑ 를 누르고 시속 60km까지 달려 보세요", "RT 를 누르고 시속 60km까지 달려 보세요"), (m) => m.v * 3.6 >= 60],
            [st.tilt ? "휴대폰을 좌우로 기울여 차를 움직여 보세요" : k("◀ ▶ 로 차를 좌우로 움직여 보세요", "← → 로 차를 좌우로 움직여 보세요", "왼쪽 스틱으로 차를 좌우로 움직여 보세요"), (m, T1) => { const d = Math.sign(Math.round(m.steer * 2)); if (d) T1["s" + d] = 1; return T1.s1 && T1["s-1"]; }],
            [k("[브레이크]로 시속 40km 아래로 줄여 보세요", "↓ 로 시속 40km 아래로 줄여 보세요", "LT 로 시속 40km 아래로 줄여 보세요"), (m, T1) => { if (m.v * 3.6 > 50) T1.f = 1; return T1.f && (keys.ArrowDown || keys.s || GP.brk) && m.v * 3.6 < 40; }],
            [k("시속 60km까지 다시 달린 뒤, 핸들을 꺾은 채 [드리프트]를 톡 눌러 보세요", "시속 60km까지 다시 달린 뒤, 핸들을 꺾은 채 Space 를 톡 눌러 보세요", "시속 60km까지 다시 달린 뒤, 핸들을 꺾은 채 B 를 톡 눌러 보세요"), (m) => Math.abs(m.slip) > 0.14 && m.v > 8],
        ]; };
        function tutGo() { const b = MAPS.grally[0]; save("tut", 1); tmpStart({ ...b, reg: "tut", tut: 1, name: "연습 주행" }, "grally", null, {}); }
        function tutEnd() { if (TUT) { TUT.el.remove(); TUT = null; } }
        function tutTick(dt) {
            if (!race || !race.map.tut) { if (TUT) tutEnd(); return; } const L = TUTS();
            if (!TUT || TUT.race !== race) { tutEnd(); const d = document.createElement("div"); d.style.cssText = "position:absolute;left:50%;top:24%;transform:translateX(-50%);z-index:38;max-width:min(86%,34em);padding:.7em 1em;border-radius:12px;background:rgba(10,12,24,.86);color:#fff;font:700 clamp(14px,2.6vmin,22px)/1.45 system-ui,sans-serif;text-align:center;pointer-events:none;word-break:keep-all"; wrap.appendChild(d); TUT = { el: d, i: 0, T1: {}, race, ok: 0, last: "" }; }
            const U = TUT, me = race.me; let t;
            if (U.i >= L.length) { U.ok += dt; t = "잘했습니다! 이제 달릴 준비가 됐습니다\n밤 드라이브에서는 " + (isTouch() ? "[◀ 길] [길 ▶]" : "Z · X") + " 로 갈림길을 고릅니다"; if (U.ok > 5) { AUD.fx.ui(1); clearOv(); endSound(); buildMenu(); st.mode = "menu"; return; } }
            else if (race.phase !== "go") t = "연습 주행 · 출발 신호를 기다리세요";
            else if (U.ok > 0) { U.ok -= dt; t = "좋습니다!"; if (U.ok <= 0) { U.ok = 0; U.i++; U.T1 = {}; } }
            else { t = `${U.i + 1}/${L.length} · ${L[U.i][0]}`; if (L[U.i][1](me, U.T1)) { U.ok = 1; AUD.fx.gate(); } }
            if (me.s > race.C.L - 260) { me.s = START_S; race.camP = null; }   // 연습은 도착 없이 이어짐
            U.off = Math.abs(me.lat) > ROAD_W / 2 + 0.3 && me.v < 14 ? (U.off || 0) + dt : 0; if (U.off > 2.5) { U.off = 0; me.lat = 0; me.yaw = 0; me.slip = 0; race.camP = null; }   // 길을 벗어나 느려지면 길 가운데로
            if (t !== U.last) { U.last = t; U.el.style.whiteSpace = "pre-line"; U.el.textContent = t; }
        }
        // ---- 기록 내보내기 · 가져오기 (이 브라우저에만 있는 최고 기록 · 메달 · 배달)
        const BKR = /^(split\.)?(best|medal|ghostrec|drift|win|rp)\.([a-z_]+\.){0,2}\d{1,3}r?$/, keepK = (k) => (BKR.test(k) && !/day|tut/.test(k)) || k === "dlv" || k === "nick" || k === "dayLog" || k === "ach" || k === "vsN" || k === "rkUp";
        function bkOut() {
            const d = {}; let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("racer3d.") && keepK(k.slice(8))) { const v = load(k.slice(8), null); if (v != null) { d[k.slice(8)] = v; n++; } } } } catch { /* 무시 */ }
            if (!n) { UI.toast("내보낼 기록이 아직 없습니다"); return; }
            const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify({ app: "racer3d", v: 1, at: new Date().toISOString(), d })], { type: "application/json" })); a.href = u; a.download = "racer3d-" + new Date(Date.now() + 324e5).toISOString().slice(0, 10) + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); UI.toast("기록을 파일로 내보냈습니다");
        }
        function bkMerge(j) {   // 더 좋은 쪽만 남김. 이상한 값은 버림. 돌려줌: 바뀐 개수 (-1 = 이 게임의 기록 파일이 아님)
            if (!j || j.app !== "racer3d" || !j.d || typeof j.d !== "object") return -1; let n = 0; const D = j.d, num = (v, a, b) => typeof v === "number" && isFinite(v) && v >= a && v <= b, put = (k, v) => { if (save(k, v)) n++; }, has = (k) => Object.prototype.hasOwnProperty.call(D, k);
            for (const k of Object.keys(D).slice(0, 3000)) {
                if (!keepK(k)) continue; const v = D[k], c = load(k, null);
                if (k.startsWith("best.")) { if (!num(v, 20, 7200) || (num(c, 1, 7200) && c <= v)) continue; put(k, v); const sk = "split." + k, q = has(sk) ? D[sk] : null; if (Array.isArray(q) && q.length === 3 && q.every((x) => num(x, 0.1, 7200))) save(sk, q); else try { localStorage.removeItem("racer3d." + sk); } catch { /* 무시 */ } }
                else if (/^(medal|win)\./.test(k)) { if (num(v, 1, 3) && v % 1 === 0 && !(c >= v)) put(k, v); }
                else if (/^(drift|rp)\./.test(k)) { if (num(v, 1, k[0] === "r" ? 25 : 1e8) && v % 1 === 0 && !(c >= v)) put(k, v); }
                else if (k.startsWith("ghostrec.")) { const g = ghostOk(v); if (!g || g.d.length > 60000 || !num(g.t, 20, 7200) || !MYCARS.some((x) => x.id === g.car) || (ghostOk(c) && c.t <= g.t)) continue; if (saveGhost(k, { t: g.t, car: g.car, dt: num(g.dt, 0.05, 1) ? g.dt : 0.1, at: num(g.at, 0, 4e12) ? g.at : Date.now(), d: g.d }).ok) n++; }
                else if (k === "dlv") { if (v && num(v.n, 0, 1e6) && num(v.w, 0, 1e12) && (!c || !(c.w >= v.w))) put(k, { n: Math.floor(v.n), w: Math.floor(v.w), b: num(v.b, 0, 1e6) ? Math.floor(v.b) : 0 }); }
                else if (k === "dayLog") { const A = dayLog(); let ch = false; if (v && typeof v === "object") for (const x of Object.keys(v).slice(0, 400)) if (/^\d{6}$/.test(x) && num(v[x], 20, 7200) && !(A[x] <= v[x])) { A[x] = v[x]; ch = true; } if (ch) put(k, A); }
                else if (k === "ach") { const A = achHave(), N = Array.isArray(v) ? ACH.map((a) => a[0]).filter((x) => v.includes(x) && !A.includes(x)) : []; if (N.length) put(k, A.concat(N)); }
                else if (k === "vsN" || k === "rkUp") { if (num(v, 1, k === "vsN" ? 1e6 : 1) && v % 1 === 0 && !(c >= v)) put(k, v); }
                else if (k === "nick" && !c && rkNick(v)) put(k, rkNick(v));
            }
            return n;
        }
        function bkIn() {
            const f = document.createElement("input"); f.type = "file"; f.accept = ".json,application/json"; f.onchange = async () => {
                const b = f.files && f.files[0]; if (!b) return; if (b.size > 3e7) { UI.toast("파일이 너무 큽니다"); return; }
                let n = -1; try { n = bkMerge(JSON.parse(await b.text())); } catch { /* 아래에서 알림 */ } UI.toast(n < 0 ? "3D 레이서 기록 파일이 아닙니다" : n ? `기록 ${n}개를 가져왔습니다` : "이미 같거나 더 좋은 기록이 있습니다"); rev++; UI.sync(true);
            }; f.click();
        }
        const vsOpen = (browse) => { rkHide(); vsMod().open(browse); };
        const vsEnd = () => { if (VSM) { VSM.close(); VSM.end(); } };
        const curCar = () => { const P = carPool(st.gm); return P.find((c) => c.id === st.carId[st.gm]) || P[0]; };
        const CWX = [null, { name: "도시 · 비 오는 밤", rain: true, wet: true, fogF: 300 }, { name: "도시 · 새벽", from: "t_dawn" }, { name: "도시 · 노을", from: "t_dusk" }];
        const envId = (map) => (map.mode === "touge" && !map.city && st.wx ? WX[st.wx] : map.env);
        function envOf(map) { let e = ENVS[envId(map)]; if (map.city && st.cwx) { const c = CWX[st.cwx], f = c.from && ENVS[c.from]; e = f ? { ...e, name: c.name, sky: f.sky, fog: f.fog, fogN: f.fogN, fogF: f.fogF, sun: f.sun, sunI: f.sunI, low: f.low, hemi: f.hemi, night: false, moon: 0, grass: 0x34502e } : { ...e, ...c }; } if (map.mode === "rally" && st.rn) e = { ...e, name: e.name + " · 밤", sky: 0x05070f, fog: 0x0b0e1a, fogN: Math.min(e.fogN, 45), fogF: Math.min(e.fogF, 300), sun: 0x8090c0, sunI: 0.15, moon: 0.3, hemi: [0x4a5480, 0x15151d, 0.8], night: true, low: false }; return { ...e, touge: map.mode === "touge", urban: !!map.city, water: map.city ? map.river || 0 : e.water, dust: !/touge|tarmac/.test(e.surf) }; }
        function buildMenu() {
            if (RK.el && !RK.el.querySelector("input") && RK.map !== curMap()) rkShow(curMap(), null);   // 순위 창이 열려 있으면 바뀐 코스로
            tmpEnd(); disposeWorld(); st.mode = st.mode === "race" ? "menu" : st.mode; applyPix(); renderer.toneMapping = st.gfx ? T.ACESFilmicToneMapping : T.NoToneMapping;
            const M = envOf(curMap());
            scene = new T.Scene(); scene.background = new T.Color(M.sky); scene.fog = new T.Fog(M.fog, 10, 60);
            scene.add(new T.HemisphereLight(0xffffff, 0x404050, 0.35)); const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(-1, 9, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; { const c2 = sun.shadow.camera; c2.left = c2.bottom = -7; c2.right = c2.top = 7; c2.far = 30; sun.target.position.set(4, 0, 0); scene.add(sun.target); } scene.add(sun);   // 차 고르는 화면은 늘 밝게
            const fl = new T.Mesh(new T.CylinderGeometry(7, 7, 0.3, 24), new T.MeshLambertMaterial({ color: M.night ? 0x2a2f45 : 0x55606a })); fl.position.y = -0.15; scene.add(fl);
            cam = new T.PerspectiveCamera(40, W / H, 0.1, 200); menuCam();
            { const E = GX.studio(); scene.environment = E.env; scene.userData.envRT = E.rt; scene.background = new T.Color(0x0c0e14); scene.fog = null; }
            if (st.gfx) { fl.material = new T.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.28, metalness: 0.3 }); fl.position.x = 4.3; fl.scale.set(0.62, 1, 0.62); fl.receiveShadow = true; }
            menu = { car: new T.Group(), a: 0.6 }; scene.add(menu.car); setCarMenu();
            world = { menuOnly: true };
        }
        function menuCam() {   // 메뉴 창에 가려지지 않은 자리 한가운데에 차가 오게 (UI.hole = 빈 자리의 왼쪽 · 위 · 오른쪽 · 아래 비율)
            const h = (UI && UI.hole()) || [0, 0, 1, 1], fw = Math.max(0.2, h[2] - h[0]), fh = Math.max(0.15, h[3] - h[1]), tn = Math.tan(20 * Math.PI / 180), d = Math.max(6.2 / (2 * tn * W / H * fw), 2.9 / (2 * tn * fh), 6.5);
            const v = new T.Vector3(0, 0.2, 1).normalize(); cam.position.set(4.3, 0.55, 0).addScaledVector(v, d); cam.lookAt(4.3, 0.55, 0);
            cam.setViewOffset(1000, 1000, (0.5 - (h[0] + h[2]) / 2) * 1000, (0.5 - (h[1] + h[3]) / 2) * 1000, 1000, 1000); cam.aspect = W / H; cam.updateProjectionMatrix(); menu && (menu.hk = h.join() + W + H);
        }
        function setCarMenu() { rev++; if (!menu) return; const id = curCar().id, m0 = menu; if (!carProto[id]) { ensureCars([id]).then(() => { if (menu === m0 && curCar().id === id) setCarMenu(); }); return; } scene.remove(menu.car); freeCar(menu.car); menu.car = cloneCar(id, PAINT[st.paint][0]); menu.car.position.x = 4.3; scene.add(menu.car); }
        function freeCar(c) { c.traverse((o) => { const m = o.material; if (m && m.userData && m.userData.cl) m.dispose(); }); }   // 치운 차: 복제해 만든 재질(차체 색 · 미등)만 해제 (원본과 같이 쓰는 것은 그대로)
        const prevCache = {};
        function preview(map) { const k = (map.region || map.mode) + map.idx + (map.rev ? "r" : ""); if (!prevCache[k]) prevCache[k] = makeCourse(map); return prevCache[k]; }
        // 자유 드라이브인데 서울 자료가 아직 없음
        const needS = () => !seoulOK && !!curMap().free;
        let sw = false; function seoulGo() {
            if (sw) return; sw = true; seoul().then(() => { sw = false; rev++; }, () => { sw = false; if (!alive) return; rev++; if (st.mode === "menu" && !st.pk && needS()) { st.pk = { lv: 0, i: 2, md: 2, rg: 0 }; if (UI) UI.toast("서울 지도를 받지 못했습니다. 인터넷 연결을 확인해 주세요"); } });
        }
        async function newRace(vs) {
            st.mode = "gen"; st.msg = "코스 만드는 중...";
            if (needS()) { st.msg = "서울 지도 받는 중... (처음 한 번 · 약 4MB)"; await seoul(); if (!alive || st.mode !== "gen") return; st.msg = "코스 만드는 중..."; }
            await new Promise((ok) => setTimeout(ok, 30));
            if (!alive) return;
            if (curMap().ghost && !curMap().tut && st.gsel === 4 && !vs) { st.msg = "온라인 1등 주행 받는 중..."; await topGet(curMap()); if (!alive || st.mode !== "gen") return; st.msg = "코스 만드는 중..."; }
            const map = curMap(), C = map.free ? freeInit(map) : makeCourse(map);
            // 고스트 기록의 차가 지금 차 목록(MYCARS)에 없으면 그 기록은 무시 (setupRace 도 같은 확인을 함)
            { const pool = carPool(map.region || "rally").map((c) => c.id).filter((id) => id !== curCar().id); const gd = map.ghost ? topOf(map) || ghostOk(load(ghostKey(map), null)) : null; if (map.ghost) await ensureCars([curCar().id, ...(gd && MYCARS.some((c) => c.id === gd.car) ? [gd.car] : [])]); else await ensureCars([curCar().id, ...(map.free ? [] : map.mode === "touge" ? [pool[map.idx % pool.length]] : Array.from({ length: 9 }, (_, k) => pool[(k * 2 + 1) % pool.length]))]); await ensureCity(); if (!alive || glLost || st.mode !== "gen") return; }
            if (vs && vsP(vs).length) { for (const q of vsP(vs)) if (!MYCARS.some((c) => c.id === q.opp.car)) q.opp.car = curCar().id; await ensureCars([curCar().id, ...vsP(vs).map((q) => q.opp.car)]); if (!alive) return; }
            buildWorld(C, map); setupRace(C, map, vs); warm();
        }
        // 예열: 재질마다 물체 하나씩만 미리 그려 둠. 달리다가 처음 보는 재질이 나올 때 그래픽 프로그램을 만드느라 잠깐 멈추는 것을 막음
        function warm() {
            const keep = [], seen = new Set();
            scene.traverse((o) => { keep.push([o, o.visible, o.frustumCulled]); o.frustumCulled = false; if (!(o.isMesh || o.isPoints || o.isLine)) { if (!o.isLight) o.visible = true; return; }
                const k = [].concat(o.material).map((m) => m.uuid).join() + (o.isInstancedMesh ? (o.instanceColor ? "c" : "i") : "") + (o.castShadow ? "s" : ""); o.visible = !seen.has(k); seen.add(k); });
            try { place(0); for (const [o, v] of keep) if (o === race.me.mesh) o.visible = true; Object.assign(GX.look, world.look); GX.render(scene, cam); }
            finally { for (const [o, v, f] of keep) { o.visible = v; o.frustumCulled = f; } last = 0; }
        }
        function disposeWorld() {
            if (scene) scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { for (const tk of ["map", "emissiveMap"]) { const tx = m[tk]; if (tx && tx.isCanvasTexture && tx !== ATL.tex) tx.dispose(); } m.dispose(); }); } });
            if (scene) { if (scene.userData.envRT) scene.userData.envRT.dispose(); else if (scene.environment) scene.environment.dispose(); scene.environment = null; }   // 반사판 (PMREM) 해제
            if (world && world.sun && world.sun.shadow) world.sun.shadow.dispose();   // 해 그림자 맵 해제
            scene = null; world = null; race = null; menu = null;
        }
        const ATL = { tex: null, defs: null };
        function buildWorld(C, map) {
            disposeWorld();
            const M = map.free ? { ...envOf(map), water: 0 } : envOf(map), rnd = rngOf(map.seed * 7 + 3), TXC = {};
            CITY_RD = !!map.city; NEON = !!(map.free && M.night); if (NEON) { M.sky = 0x150a30; M.fog = 0x2e1a4a; }   // 보랏빛 밤하늘
            const world3 = {}; const REAL = !!st.gfx, Mat = (o) => (REAL ? new T.MeshStandardMaterial({ roughness: 0.95, ...o }) : new T.MeshLambertMaterial(o));
            scene = new T.Scene(); scene.background = new T.Color(M.sky); if (M.urban && !M.night) { M.fogN = 60; M.fogF = 760; M.grass = 0x77746a; } else if (M.urban) { M.grass = 0x3c3d40; if (!M.rain) M.fogF = 620; } else if (!M.night && M.fogF >= 300) M.fogF *= 1.35;
            if (!M.night && !M.snow && M.fogF >= 250) { const mx = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k).getHex(), warm = M.low && ((M.sky >> 16) & 255) > (M.sky & 255) + 40;   // 낮 하늘은 더 파랗게 · 노을은 위쪽을 푸르게 (화면 전체가 한 색이 되지 않게)
                if (warm) { M.sky = mx(M.sky, 0x4a72c0, 0.72); M.fog = mx(M.fog, 0xd9b9a6, 0.5); M.hemi = [mx(M.hemi[0], 0xb8c4e8, 0.6), M.hemi[1], M.hemi[2]]; } else if ((M.sky & 255) > ((M.sky >> 16) & 255)) { M.sky = mx(M.sky, 0x2f7ae0, 0.5); M.fog = mx(M.fog, 0xb9d2ee, 0.4); } }
            scene.fog = new T.Fog(M.fog, M.fogN, M.fogF);
            renderer.toneMapping = st.gfx ? T.ACESFilmicToneMapping : T.NoToneMapping; renderer.shadowMap.enabled = !!st.gfx;
            if (M.night && !M.urban && !M.rain && !M.snow && M.fogF > 150) { M.fog = 0x0e1524; M.sky = 0x060a18; M.fogF *= 1.6; M.sunI = 0.5; scene.fog.color.setHex(M.fog); scene.fog.far = M.fogF; }
            const sunP = M.night ? new T.Vector3(-55, 50, 62) : M.low ? new T.Vector3(-60, M.urban ? 34 : 24, 40) : new T.Vector3(-38, 72, 40), SK = GX.sky(M, sunP), sky = SK.mesh; scene.add(sky);
            world3.look = { exp: M.night ? 1.0 : M.urban ? 1.12 : 1.02, bloom: M.night ? 0.13 : 0.05, thr: M.night ? 0.9 : 1.9, vig: M.night ? 0.42 : 0.22, sat: M.night ? 1.12 : 1.06, ao: M.night ? 0.7 : 0.95, wet: M.wet ? 1 : 0 };
            scene.add(new T.HemisphereLight(M.hemi[0], M.hemi[1], M.hemi[2] * (M.night ? 0.8 : 0.35)));
            const sun = new T.DirectionalLight(M.sun, (M.night && REAL ? Math.max(M.sunI, M.moon || 0.55) : M.sunI) * (REAL ? (M.night ? 0.9 : 1.9) : 1));   // 밤: 달빛 (해가 실제로 켜진 뒤 밝기 맞춤: 1.6 → 낮 0.95 · 밤 0.9)
            sun.position.copy(sunP); scene.add(sun); scene.add(sun.target);
            scene.environment = SK.env; scene.userData.envRT = SK.rt; scene.environmentIntensity = M.night ? 0.65 : 0.75;   // 반사판 (Blender 차는 실사 재질이라 픽셀풍에서도 씀)
            if (REAL) { sun.castShadow = true; const S = SHQ[st.q]; sun.shadow.mapSize.set(S[0], S[0]); const sc2 = sun.shadow.camera; sc2.left = sc2.bottom = -S[1]; sc2.right = sc2.top = S[1]; sc2.near = 1; sc2.far = 460; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.1; }
            const sunOff = sun.position.clone().normalize().multiplyScalar(240);
            cam = new T.PerspectiveCamera(70, W / H, 0.3, 1400); const fitFar = () => { if (TR) { cam.far = 30000; cam.updateProjectionMatrix(); } };
            const tileAdd = (m, far) => {   // 큰 덩어리를 1km 칸으로 나눠 넣고 먼 칸은 안 그림
                const g = m.geometry, I = g.index ? g.index.array : null; if (!I) { scene.add(m); return; }
                const A = Object.entries(g.attributes), P = g.attributes.position.array, TL = new Map();
                for (let t = 0; t < I.length; t += 3) { const k = Math.floor(P[I[t] * 3] / 1000) + "," + Math.floor(P[I[t] * 3 + 2] / 1000); if (!TL.has(k)) TL.set(k, { m: new Map(), a: A.map(() => []), i: [] }); const B = TL.get(k);
                    for (let q = 0; q < 3; q++) { const v = I[t + q]; let w = B.m.get(v); if (w === undefined) { w = B.m.size; B.m.set(v, w); A.forEach(([, at], j) => { for (let c = 0; c < at.itemSize; c++) B.a[j].push(at.array[v * at.itemSize + c]); }); } B.i.push(w); } }
                for (const B of TL.values()) { const g2 = new T.BufferGeometry(); A.forEach(([n, at], j) => g2.setAttribute(n, new T.Float32BufferAttribute(B.a[j], at.itemSize))); g2.setIndex(B.i); g2.computeBoundingSphere(); const m2 = new T.Mesh(g2, m.material); m2.renderOrder = m.renderOrder; m2.receiveShadow = m.receiveShadow; m2.castShadow = m.castShadow; scene.add(m2); (world3.cull || (world3.cull = [])).push([m2, far]); }
                g.dispose(); };
            const TR = map.free ? terr() : null;   // 땅 높이판 (자유 드라이브만)
            const waterAt = (() => {   // 물 자리 판 (20m 칸 · 한 번만 그림)
                let G = null, X0 = 0, Z0 = 0, NX = 0, NZ = 0; const S = 20;
                return (x, z) => {
                    if (!window.R3D_WATER) return false;
                    if (!G) {
                        const R = window.R3D_WATER.map((p) => p.map((r) => r.split(";").map((t) => t.split(",").map(Number)))); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
                        for (const p of R) for (const [px, pz] of p[0]) { a = Math.min(a, px); b = Math.max(b, px); c = Math.min(c, pz); d = Math.max(d, pz); }
                        X0 = a; Z0 = c; NX = Math.ceil((b - a) / S) + 1; NZ = Math.ceil((d - c) / S) + 1; G = new Uint8Array(NX * NZ);
                        for (let iz = 0; iz < NZ; iz++) { const zz = Z0 + (iz + 0.5) * S, xs = [];
                            for (const p of R) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [x1, z1] = r[i], [x2, z2] = r[j]; if ((z1 > zz) !== (z2 > zz)) xs.push(x1 + (zz - z1) * (x2 - x1) / (z2 - z1)); }
                            xs.sort((u, v) => u - v); for (let k = 0; k + 1 < xs.length; k += 2) for (let ix = Math.max(0, Math.ceil((xs[k] - X0) / S - 0.5)); ix < NX && X0 + (ix + 0.5) * S <= xs[k + 1]; ix++) G[iz * NX + ix] ^= 1; }
                    }
                    if (x === null) return { G, X0, Z0, NX, NZ, S };   // 물 면 만들 때 칸 판 그대로 씀
                    const ix = Math.floor((x - X0) / S), iz = Math.floor((z - Z0) / S); return ix >= 0 && iz >= 0 && ix < NX && iz < NZ && G[iz * NX + ix] === 1;
                };
            })();
            const addCourse = (C, o) => {   // 코스 하나의 길·땅·벽·그림 (자유 드라이브는 길 35개마다 부름)
                const o0net = !!o.net, HWY = !!o.hw; const NETW = !!o.net;   // 도로망: 강은 실제 물 자리로만 (한쪽을 통째로 강으로 칠하지 않음)
            const cf = (i, x, z) => (TR && C.free && C.y[i] < 0 ? inTun(C.y[i]) * (hq(C.pts[i][0], C.pts[i][1]) - hq(x, z)) : 0), tp3 = (i) => (TR ? Math.min(0.25, C.y[i] + 7.45) : 0.25);   // tp3: 지하차도 · 터널 지붕 높이 (깊은 터널은 길에서 7.45m 위)
            const n = C.n, pt = (i, off, dy) => { const p = C.pts[i], th = C.th[i]; return [p[0] - Math.sin(th) * off, C.y[i] + (dy || 0) + (C.free && C.y[i] < -0.05 && Math.abs(off) > ROAD_W / 2 + 0.2 ? -C.y[i] : 0) + (Math.abs(off) <= ROAD_W / 2 + 0.2 ? cf(i, p[0] - Math.sin(th) * off, p[1] + Math.cos(th) * off) : 0), p[1] + Math.cos(th) * off]; };   // 지하차도 옆(길 밖)은 땅 높이   // off>0 오른쪽 (n = (-sin, cos))
            // 도로 띠
            {
                const pos = [], uv = [], idx = [];
                for (let i = 0; i < n; i++) { const a = pt(i, -ROAD_W / 2, 0.02), b = pt(i, ROAD_W / 2, 0.02); pos.push(...a, ...b); const v = i * STEP / 14; uv.push(0, v, 1, v); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } }
                const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
                const tx = TXC.r || (TXC.r = new T.CanvasTexture(roadTex(M.surf))); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.magFilter = T.NearestFilter; tx.colorSpace = T.SRGBColorSpace;
                if (/^(touge|tarmac)$/.test(M.surf)) { GX.roadAttr(g, n, STEP, ROAD_W); const rk = "rd" + ROAD_LN + (!CITY_RD && ROAD_OW ? "w" : ""), rm = new T.Mesh(g, TXC[rk] || (TXC[rk] = GX.road({ city: CITY_RD, lanes: ROAD_LN, ow: !CITY_RD && (ROAD_OW || !M.touge), wet: M.wet, night: M.night }))); rm.receiveShadow = true; scene.add(rm); }
                else if (REAL) { const at2 = TXC["a" + ROAD_LN] || (TXC["a" + ROAD_LN] = new T.CanvasTexture(asphaltTex(M.surf, M.touge))); at2.wrapS = at2.wrapT = T.RepeatWrapping; at2.colorSpace = T.SRGBColorSpace; at2.anisotropy = 8; const rm = new T.Mesh(g, TXC.rl || (TXC.rl = ((m9) => (/now$/.test(M.surf) ? GX.snowy(m9, M.night) : m9))(GX.concrete(new T.MeshStandardMaterial({ map: at2, side: T.DoubleSide }))))); rm.receiveShadow = true; scene.add(rm); }
                else scene.add(new T.Mesh(g, M.wet ? new T.MeshPhongMaterial({ map: tx, shininess: 90, specular: 0x8899aa, side: T.DoubleSide }) : Mat({ map: tx, side: T.DoubleSide })));
            }
            // 땅 높이 (길 기준, off>0 오른쪽): 마디 사이를 곧게 이음 — 땅 그물과 배경 그림이 같은 높이를 씀
            const OFF = [-170, -45, -16, -ROAD_W / 2 - 0.3, ROAD_W / 2 + 0.3, 16, 45, 170];
            const kv = (i, o) => {
                const a = Math.abs(o), s = i * STEP, ph = (o < 0 ? 1.7 : 0) + (a > 100 ? 3 : a > 30 ? 1 : 0), far = a > 100, mid = a > 30 && !far;
                if (HWY && C.y[i] > 0.01) return (far ? 1.2 : mid ? 0.5 : 0.1) - C.y[i];   // 고가: 길만 올라가고 땅은 길 바로 옆까지 제 높이 그대로 (비탈 없음 · 기둥으로 받침)
                if (a <= ROAD_W / 2 + 0.5) return -0.02;
                if (M.urban) return M.water && !NETW && Math.sign(o) === M.water ? (mid || far ? -3 : -0.5) : (far ? 1.2 : mid ? 0.5 : 0.1);   // 도시: 왼쪽 평지(아파트) · 오른쪽 강
                if (M.touge) return o < 0 ? (mid ? 14 + 4 * Math.sin(s / 31 + ph) : far ? 55 + 20 * Math.sin(s / 120 + ph) : 8) : (mid ? -22 + 4 * Math.sin(s / 37 + ph) : far ? -90 : -6);
                if (M.water && Math.sign(o) === M.water) return mid || far ? -2.5 : -0.8;
                if (far) return M.mount ? 40 + 25 * Math.sin(s / 140 + ph) : -1.5 + 3 * Math.sin(s / 90 + ph);
                if (mid) return M.mount ? 6 + 6 * Math.sin(s / 53 + ph) : 0.5 * Math.sin(s / 40 + ph);
                return -0.35;
            };
            const offAt = (i, o) => { const inner = (C.k[i] > 0) === (o > 0); let a = Math.abs(o); if (inner && a > 16) a = Math.max(16, Math.min(a, C.rin[i])); a = Math.min(a, C.lim[o > 0 ? 1 : 0][i]); if (TR && o0net) a = Math.min(a, 60); return Math.sign(o) * a; };   // 굽이 안쪽 · 옆 구간과 겹치지 않게
            const gy = (i, o) => { const sd = o < 0 ? -1 : 1, ks = sd < 0 ? [3, 2, 1, 0] : [4, 5, 6, 7], a = Math.abs(o); for (let q = 0; q < 3; q++) { const o0 = Math.abs(OFF[ks[q]]), o1 = Math.abs(OFF[ks[q + 1]]); if (a <= o1) { const t = clamp((a - o0) / (o1 - o0), 0, 1); return kv(i, OFF[ks[q]]) * (1 - t) + kv(i, OFF[ks[q + 1]]) * t; } } return kv(i, OFF[ks[3]]); };
            {
                const cols = [], pos = [], idx = [], NC = OFF.length;
                const oN = !!o.net;
                const gc = new T.Color(M.grass), wc = new T.Color(M.urban ? (M.night ? 0x0a1626 : 0x3a5878) : 0x2a68b0), sc = new T.Color({ dirt: 0x8a6a42, sand: 0xc08050, gravel: 0x8a8070, snow: 0xd8e0ea, tougeSnow: 0xd8e0ea }[M.surf] || 0x77746c);
                for (let i = 0; i < n; i++) {
                    for (let j = 0; j < NC; j++) {
                        const o = offAt(i, OFF[j]), side = o > 0 ? 1 : -1, a = Math.abs(OFF[j]);
                        const P3 = pt(i, o, Math.abs(o) < a - 0.5 ? gy(i, o) : kv(i, OFF[j]));   // 굽이 안쪽 등으로 당겨진 땅은 그 자리 높이로 (세로 벽이 생기지 않게)
                        const wet = !!(oN && a > ROAD_W / 2 + 1 && waterAt(P3[0], P3[2])); if (wet) P3[1] = -2.5;   // 강·호수 위 땅은 물 아래로 (다리 옆이 풀밭으로 보이지 않게)
                        pos.push(...P3);
                        const edge = a < ROAD_W / 2 + 1 && !(HWY && C.y[i] > 0.01), wat = wet || (!NETW && M.water === side && a > 20);
                        const col = (edge ? sc : wat ? wc : gc).clone(); col.offsetHSL(0, 0, (rnd() - 0.5) * 0.05 + (a > 100 && M.mount ? -0.06 : 0) + (M.touge && side > 0 && a > 20 ? -0.08 : 0)); cols.push(col.r, col.g, col.b);
                        if (i && j) { const p0 = (i - 1) * NC + j - 1, p1 = p0 + 1, p2 = i * NC + j - 1, p3 = p2 + 1; if (j !== NC / 2) idx.push(p0, p2, p1, p1, p2, p3); }   // 가운데(도로 자리)는 비움
                    }
                }
                for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ny = (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]); if (ny < 0) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } }   // 접힌 세모(옆 여유로 당겨진 곳)도 위를 보게 — 밤에 새까만 땅 조각이 생기던 것
                const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
                { const gm2 = new T.Mesh(g, TXC.gnd || (TXC.gnd = ((m9) => (!M.urban && /now$/.test(M.surf) ? GX.snowy(m9, M.night) : m9))(GX.ground(Mat({ vertexColors: true, side: T.DoubleSide }), M)))); gm2.receiveShadow = true; scene.add(gm2); }
                if (oN) {   // 지하차도: 깊은 곳(5m 넘게 내려간 곳)은 위를 덮는 판 + 안쪽 벽 위 등 줄
                    const hw = ROAD_W / 2, RP = [], RI = [], LP2 = [], LI2 = []; let pr = -1, pl = -1;
                    const at3 = (i, off, y) => { const p = C.pts[i], th = C.th[i], x = p[0] - Math.sin(th) * off, z = p[1] + Math.cos(th) * off; return [x, y + cf(i, x, z), z]; };
                    for (let i = 0; i < n; i++) { if (C.y[i] > -5.2) { pr = pl = -1; continue; }
                        const b = RP.length / 3; const ty = tp3(i); RP.push(...at3(i, -hw - 0.4, ty), ...at3(i, hw + 0.4, ty), ...at3(i, -hw - 0.4, ty - 0.7), ...at3(i, hw + 0.4, ty - 0.7));
                        if (pr >= 0) RI.push(pr, b, pr + 1, pr + 1, b, b + 1, pr + 2, pr + 3, b + 2, pr + 3, b + 3, b + 2); pr = b;
                        const l = LP2.length / 3; for (const sd of [-1, 1]) LP2.push(...at3(i, sd * (hw - 0.2), ty - 0.75), ...at3(i, sd * (hw - 0.55), ty - 0.75));
                        if (pl >= 0) for (const q of [0, 2]) LI2.push(pl + q, l + q, pl + q + 1, pl + q + 1, l + q, l + q + 1); pl = l; }
                    const WP = [], WI = [], WA = []; for (const sd of [-1, 1]) { let pw = -1; for (let i = 0; i < n; i++) { if (C.y[i] > -0.3) { pw = -1; continue; } const b = WP.length / 3; WP.push(...at3(i, sd * (hw + 0.3), C.y[i] - 0.05), ...at3(i, sd * (hw + 0.3), tp3(i) - 0.1)); WA.push(i * STEP, 0, i * STEP, tp3(i) - 0.05 - C.y[i]); if (pw >= 0) WI.push(pw, b, pw + 1, pw + 1, b, b + 1); pw = b; } }   // 내려간 길 양옆 옹벽
                    if (WI.length) { const wg2 = new T.BufferGeometry(); wg2.setAttribute("position", new T.Float32BufferAttribute(WP, 3)); wg2.setAttribute("aW", new T.Float32BufferAttribute(WA, 2)); wg2.setIndex(WI); wg2.computeVertexNormals(); const wm3 = new T.Mesh(wg2, TXC.tun || (TXC.tun = GX.tunnel(Mat({ color: 0xffffff, side: T.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.03 })))); wm3.receiveShadow = true; scene.add(wm3); }
                    if (RI.length) { const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.Float32BufferAttribute(RP, 3)); rg.setIndex(RI); rg.computeVertexNormals(); const rm = new T.Mesh(rg, TXC.trf || (TXC.trf = GX.concrete(Mat({ color: 0x77787a, side: T.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.03 })))); rm.castShadow = true; rm.receiveShadow = true; scene.add(rm);
                        const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(LP2, 3)); lg.setIndex(LI2); scene.add(new T.Mesh(lg, new T.MeshBasicMaterial({ color: new T.Color(0xffd88a).multiplyScalar(3), side: T.DoubleSide, toneMapped: false }))); }
                }
                let my = Infinity; for (let i = 0; i < n; i++) my = Math.min(my, C.y[i]);
                if (o.first && !(TR && o.net)) { const base = new T.Mesh(new T.PlaneGeometry(o.net ? 30000 : 8000, o.net ? 30000 : 8000), o.net ? GX.ground(Mat({ color: gc }), M) : Mat({ color: M.water ? wc : gc.clone().offsetHSL(0, 0, -0.05) })); base.rotation.x = -Math.PI / 2; base.position.y = my - (o.net ? 0.1 : M.urban ? 3.3 : M.touge ? 160 : M.water ? 2.6 : 4); (o.root || scene).add(base); }
            }
            if (M.touge && !o.net) {
                // 왼쪽 바위벽 (울퉁불퉁)
                const pos = [], cols = [], idx = [], c0 = new T.Color(0x5a5248);
                for (let i = 0; i < n; i++) { const j1 = Math.sin(i * 1.7) * 0.4 + Math.sin(i * 0.37) * 0.6; const lw = C.lim[0][i], wk = clamp((lw - ROAD_W / 2 - 0.6) / 4, 0.15, 1); for (const [o, dy] of M.urban && M.water === -1 ? [[-ROAD_W / 2 - 1.0, -0.4], [-ROAD_W / 2 - 1.02, 0.85], [-ROAD_W / 2 - 1.3, 0.9]] : M.urban ? [[-ROAD_W / 2 - 1.0, -0.4], [-ROAD_W / 2 - 1.02, 3.4], [-ROAD_W / 2 - 0.5, 5.2]] : [[-ROAD_W / 2 - 1.0, -0.4], [-Math.min(lw, ROAD_W / 2 + 1.6 + j1 * 0.5), 3.5 * wk], [-Math.min(lw, ROAD_W / 2 + 3.2 + j1), 9 * wk]]) { pos.push(...pt(i, o, dy)); const c = c0.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.1 + dy * 0.004); cols.push(c.r, c.g, c.b); } if (i) for (let k = 0; k < 2; k++) { const a = (i - 1) * 3 + k, c = i * 3 + k; idx.push(a, a + 1, c, a + 1, c + 1, c); } }
                const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
                if (REAL) { const uv = []; for (let i = 0; i < n; i++) for (const v of M.urban ? [0, 0.65, 1] : [0, 0.4, 1]) uv.push(i * STEP / (M.urban ? 12 : 10), v); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); const wt = new T.CanvasTexture(M.urban && M.water !== -1 ? soundTex() : wallTex()); wt.wrapS = T.RepeatWrapping; wt.colorSpace = T.SRGBColorSpace; wt.anisotropy = 8; const wm2 = new T.Mesh(g, GX.concrete(new T.MeshStandardMaterial({ map: wt, color: 0xd8d8d4, side: T.DoubleSide }))); wm2.receiveShadow = true; scene.add(wm2); }   // 콘크리트 옹벽
                else scene.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
                // 오른쪽 가드레일 (기둥 + 띠 두 줄) · 기둥마다 주황 반사판
                const rp = [], ri = [];
                for (let i = 0; i < n; i++) { for (const h of [0.55, 0.85]) rp.push(...pt(i, ROAD_W / 2 + 0.9, h)); if (i) { const a = (i - 1) * 2, c = i * 2; ri.push(a, a + 1, c, a + 1, c + 1, c); } }
                const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
                scene.add(new T.Mesh(rg, new T.MeshLambertMaterial({ color: 0xc8ccd4, side: T.DoubleSide })));
                const cnt = Math.floor(n / 2), posts = new T.InstancedMesh(new T.BoxGeometry(0.12, 1, 0.12), new T.MeshLambertMaterial({ color: 0x9a9ea8 }), cnt), refl = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.16, 0.16), new T.MeshBasicMaterial({ color: 0xffa020 }), cnt), reflL = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.16, 0.16), new T.MeshBasicMaterial({ color: 0xf4f4ff }), cnt);
                const m4 = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
                for (let k = 0; k < cnt; k++) { const i = k * 2, p = pt(i, ROAD_W / 2 + 0.95, 0.45), r = pt(i, ROAD_W / 2 + 0.95, 1.0), l = pt(i, -ROAD_W / 2 - 0.9, 0.7); m4.compose(new T.Vector3(...p), q, one); posts.setMatrixAt(k, m4); m4.compose(new T.Vector3(...r), q, one); refl.setMatrixAt(k, m4); m4.compose(new T.Vector3(...l), q, k % 3 ? new T.Vector3(0, 0, 0) : one); reflL.setMatrixAt(k, m4); }
                scene.add(posts); scene.add(refl); scene.add(reflL);
                // 낭떠러지 아래 먼 도시 불빛 (밤)
                if (M.urban && M.water && !NETW) {   // 강 건너편 불빛
                    const N = 700, a = new Float32Array(N * 3), cl = new Float32Array(N * 3);
                    for (let k = 0; k < N; k++) { const i = Math.floor(rnd() * n), p = pt(i, (M.water || 1) * (260 + rnd() * 500), 0); a[k * 3] = p[0]; a[k * 3 + 1] = C.y[i] + 1 + rnd() * rnd() * 70; a[k * 3 + 2] = p[2]; const c = new T.Color().setHSL(0.08 + rnd() * 0.1, 0.8, 0.5 + rnd() * 0.3); if (rnd() < 0.2) c.setHSL(0.58, 0.6, 0.75); cl.set([c.r, c.g, c.b], k * 3); }
                    const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(a, 3)); cg.setAttribute("color", new T.BufferAttribute(cl, 3));
                    scene.add(new T.Points(cg, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false })));
                }
                if (M.city) {
                const N = 900, a = new Float32Array(N * 3), cl = new Float32Array(N * 3); let my = Infinity; for (let i = 0; i < n; i++) my = Math.min(my, C.y[i]);
                for (let k = 0; k < N; k++) { const i = Math.floor(rnd() * n), p = pt(i, 160 + rnd() * 700, 0); a[k * 3] = p[0]; a[k * 3 + 1] = my - 120 - rnd() * 20; a[k * 3 + 2] = p[2]; const c = new T.Color().setHSL(0.08 + rnd() * 0.1, 0.8, 0.55 + rnd() * 0.3); if (rnd() < 0.2) c.setHSL(0.58, 0.6, 0.75); cl.set([c.r, c.g, c.b], k * 3); }
                const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(a, 3)); cg.setAttribute("color", new T.BufferAttribute(cl, 3));
                scene.add(new T.Points(cg, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false })));
                }
            }
            // 배경 픽셀 그림 (한 묶음 그림 · 한 번에 그림)
            {
                if (!ATL.tex) { const A = buildAtlas(); ATL.tex = new T.CanvasTexture(A.canvas); ATL.tex.magFilter = T.NearestFilter; ATL.tex.minFilter = T.NearestFilter; ATL.tex.colorSpace = T.SRGBColorSpace; ATL.tex.generateMipmaps = false; ATL.defs = A.defs; }
                const D = ATL.defs, SET = SETS[M.set], pos = [], uv = [], nor = [], idx = [];
                const pick = (w) => { let tot = 0; for (const v of Object.values(w)) tot += v; let r = rnd() * tot; for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; } return Object.keys(w)[0]; };
                // 나무 · 바위 · 덤불은 3D 로우폴리 (한 종류를 한 번에 그림), 나머지 작은 것은 그림판
                const K3 = { pine: { g: "needle", th: 0.25, cy: 0.62, cs: [0.5, 0.8], cols: [0x24522c, 0x33703a, 0x2a6030] }, pineSnow: { g: "needle", th: 0.25, cy: 0.62, cs: [0.5, 0.8], cols: [0xdfe8f2, 0xc8d4e8, 0x9ab0a8] },
                    oak: { g: "leaf", th: 0.45, cy: 0.68, cs: [0.72, 0.7], cols: [0x2f6e34, 0x45903e, 0x3a8038] }, autumn: { g: "leaf", th: 0.45, cy: 0.68, cs: [0.72, 0.7], cols: [0xa8522a, 0xc07a34, 0xc89a48, 0x8a4326, 0x8f8a3e] }, cherry: { g: "leaf", th: 0.45, cy: 0.68, cs: [0.66, 0.58], cols: [0xe898b0, 0xf8c0d4, 0xf0a8c0] },
                    jungle: { g: "leaf", th: 0.4, cy: 0.66, cs: [0.75, 0.66], cols: [0x1e602a, 0x2e7e34, 0x185024] }, birch: { g: "leaf", th: 0.55, cy: 0.76, cs: [0.45, 0.48], cols: [0x9aaa2a, 0xc8d040], tcol: 0xe8e8e0 }, dead: { g: null, th: 0.9, tr: 1.6, cols: [0] },
                    palm: { g: "leaf", th: 0.86, cy: 0.9, cs: [0.6, 0.16], cols: [0x2a7020, 0x3a8a2a], tcol: 0x8a6a3a }, cactus: { g: "cyl", th: 0, cy: 0.5, cs: [0.28, 1], cols: [0x2a6a2a, 0x3a8a3a] },
                    rock: { g: "dode", th: 0, cy: 0.35, cs: [1.2, 0.8], cols: [0x6a6a74, 0x55555e, 0x7c7c86] }, pebble: { g: "dode", th: 0, cy: 0.3, cs: [1.2, 0.8], cols: [0x6a6a74, 0x8a8a96] }, bush: { g: "leaf", th: 0, cy: 0.42, cs: [1.3, 0.95], cols: [0x1e4a22, 0x2c6a2e, 0x44883c] }, hay: { g: "cyl", th: 0, cy: 0.5, cs: [1, 1], cols: [0xd8b040, 0xb0882a] },
                    grass: { g: "tuft", th: 0, cy: 0.45, cs: [0.9, 0.9], cols: [0x3a7a2a, 0x4a8a34, 0x5a9a3a] }, reeds: { g: "tuft", th: 0, cy: 0.5, cs: [0.3, 1], cols: [0x6a7a3a, 0x8a8a4a] }, flowers: { g: "ico", th: 0, cy: 0.7, cs: [0.55, 0.55], cols: [0xff6080, 0xffe040, 0xffffff, 0xc080ff, 0xff9a40] }, tent: { g: "roof", th: 0, cy: 0.5, cs: [1.7, 1], cols: [0xe03030, 0xf4f4f4, 0x3060d0, 0xf0c030] } };
                const inst = o.net && world3.NI ? world3.NI : { trunk: [], leaf: [], needle: [], tuft: [], cone: [], ico: [], dode: [], cyl: [], box: [], roof: [], glow: [], mount: [] }, m4 = new T.Matrix4(), q4 = new T.Quaternion(), yAx = new T.Vector3(0, 1, 0);
                if (o.net) world3.NI = inst;   // 자유 드라이브: 길 35구간의 물체를 한데 모아 마지막에 한 번만 묶음 (그리기 요청 줄이기)
                const put3 = (k, p, h) => {
                    const sn = M.snow && !/Snow|rock|pebble/.test(k.name || "") && rnd() < 0.5;
                    if (k.th) { const r = h * 0.035 * (k.tr || 1); inst.trunk.push([m4.compose(new T.Vector3(p[0], p[1] + h * k.th / 2, p[2]), q4.identity(), new T.Vector3(r, h * k.th, r)).clone(), k.tcol || 0x5a4028]); }
                    if (k.g) { q4.setFromAxisAngle(yAx, rnd() * 6.28); const c = new T.Color(k.cols[Math.floor(rnd() * k.cols.length)]); c.offsetHSL(0, 0, (rnd() - 0.5) * 0.06); if (sn) c.lerp(new T.Color(0xe8eef6), 0.6); inst[k.g].push([m4.compose(new T.Vector3(p[0], p[1] + h * k.cy, p[2]), q4, new T.Vector3(h * k.cs[0], h * k.cs[1], h * k.cs[0])).clone(), c.getHex()]); }
                };
                const pushI = (k, x, y, z, q, sx, sy, sz, hex) => inst[k].push([new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)), hex]);
                const yawQ = (i) => new T.Quaternion().setFromAxisAngle(yAx, -C.th[i]), pickc = (a) => a[Math.floor(rnd() * a.length)], qI = new T.Quaternion();
                const putHouse = (p, h, i, sd, barn) => {   // 집 · 헛간: 몸통 + 지붕 + 길 쪽 창 2개(밤에 불 켜짐) + 문
                    const q = yawQ(i), w = h * 1.25, d = h * 0.9, hb = h * 0.55, nx = -Math.sin(C.th[i]) * -sd, nz = Math.cos(C.th[i]) * -sd, tx = Math.cos(C.th[i]), tz = Math.sin(C.th[i]);
                    pushI("box", p[0], p[1] + hb / 2, p[2], q, w, hb, d, barn ? 0xa82a20 : pickc([0xe8dcc0, 0xd8d0c8, 0xc8b8a0, 0xf0e8e0]));
                    pushI("roof", p[0], p[1] + hb + h * 0.21, p[2], q, w * 1.12, h * 0.42, d * 1.12, M.snow ? 0xe8eef6 : barn ? 0x4a4a4a : pickc([0x7a3a30, 0x4a5a6a, 0x5a4a3a]));
                    for (const k of [-1, 1]) pushI(M.night ? "glow" : "box", p[0] + nx * (d / 2 + 0.03) + tx * k * w * 0.27, p[1] + hb * 0.58, p[2] + nz * (d / 2 + 0.03) + tz * k * w * 0.27, q, w * 0.17, hb * 0.28, 0.06, M.night ? 0xffd889 : 0x3a5070);
                    pushI("box", p[0] + nx * (d / 2 + 0.03), p[1] + hb * 0.3, p[2] + nz * (d / 2 + 0.03), q, w * 0.13, hb * 0.6, 0.06, 0x5a3a20);
                };
                const putPole = (p, h, i) => { pushI("trunk", p[0], p[1] + h / 2, p[2], qI, 0.09, h, 0.09, 0x5a4028); pushI("box", p[0], p[1] + h * 0.9, p[2], yawQ(i), 0.1, 0.1, 1.8, 0x4a3018); pushI("box", p[0], p[1] + h * 0.8, p[2], yawQ(i), 0.08, 0.08, 1.3, 0x4a3018); };
                const put3b = (name, p, h, i, sd) => {   // 관중 · 깃발 · 울타리 · 거울 · 타이어 · 눈사람 · 붉은 문 (3D)
                    const q = yawQ(i), tx = Math.cos(C.th[i]), tz = Math.sin(C.th[i]);
                    if (name === "crowd") { for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.6 + (rnd() - 0.5) * 0.3, x = p[0] + tx * a, z = p[2] + tz * a, hh = 1.55 + rnd() * 0.3; pushI("box", x, p[1] + hh * 0.3, z, q, 0.32, hh * 0.6, 0.22, 0x202a40); pushI("box", x, p[1] + hh * 0.72, z, q, 0.4, hh * 0.32, 0.26, pickc([0xe04040, 0x3a70d0, 0xf0c030, 0x40a050, 0xe080c0, 0xf0f0f0, 0x303030, 0xf08030])); pushI("box", x, p[1] + hh * 0.95, z, q, 0.22, 0.22, 0.22, pickc([0xf0c8a0, 0xc89070, 0xe0b090])); } return true; }
                    if (name === "flag") { pushI("trunk", p[0], p[1] + 2.5, p[2], qI, 0.04, 5, 0.04, 0xc0c0c0); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) pushI("box", p[0] + tx * (0.2 + a * 0.35), p[1] + 4.6 - b * 0.35, p[2] + tz * (0.2 + a * 0.35), q, 0.04, 0.35, 0.35, (a + b) % 2 ? 0x111111 : 0xf4f4f4); return true; }
                    if (name === "fence") { for (let k = -1; k <= 1; k++) pushI("box", p[0] + tx * k * 1.6, p[1] + 0.55, p[2] + tz * k * 1.6, q, 0.1, 1.1, 0.1, 0x8a6a40); for (const yy of [0.4, 0.85]) pushI("box", p[0], p[1] + yy, p[2], q, 0.05, 0.1, 3.4, 0xa07a48); return true; }
                    if (name === "mirror") { pushI("trunk", p[0], p[1] + 1.4, p[2], qI, 0.05, 2.8, 0.05, 0xe07020); pushI("cyl", p[0], p[1] + 2.9, p[2], new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, -C.th[i] + Math.PI / 2, "YXZ")), 0.9, 0.06, 0.9, 0xb8d0e8); pushI("cyl", p[0] - tx * 0.0, p[1] + 2.9, p[2], new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, -C.th[i] + Math.PI / 2, "YXZ")), 1.0, 0.04, 1.0, 0xf08020); return true; }
                    if (name === "tires") { for (let k = 0; k < 3; k++) { pushI("cyl", p[0], p[1] + 0.13 + k * 0.26, p[2], qI, 0.7, 0.24, 0.7, 0x111114); if (k === 1) pushI("cyl", p[0], p[1] + 0.13 + k * 0.26, p[2], qI, 0.72, 0.06, 0.72, 0xe8e8e8); } return true; }
                    if (name === "snowman") { pushI("ico", p[0], p[1] + 0.45, p[2], qI, 0.9, 0.85, 0.9, 0xf4f8ff); pushI("ico", p[0], p[1] + 1.1, p[2], qI, 0.6, 0.58, 0.6, 0xf4f8ff); pushI("cyl", p[0], p[1] + 1.45, p[2], qI, 0.4, 0.3, 0.4, 0x202020); return true; }
                    if (name === "shrine") { for (const k of [-1, 1]) pushI("trunk", p[0] + tx * k, p[1] + 1.5, p[2] + tz * k, qI, 0.1, 3, 0.1, 0xc02818); for (const [yy, ww] of [[3.05, 2.9], [2.5, 2.3]]) pushI("box", p[0], p[1] + yy, p[2], q, 0.18, 0.16, ww, 0xc02818); return true; }
                    return false;
                };
                const add = (name, i, off, sc, faceRoad) => {
                    const d = D[name]; if (!d) return; i = Math.min(n - 1, Math.floor(i)); const o = offAt(i, off); if (Math.abs(o) < Math.abs(off) - 0.5 || Math.abs(off) > C.lim[off > 0 ? 1 : 0][i] - 1) return;   // 굽이 안쪽 접힌 땅 위는 건너뜀
                    const p = pt(i, o, gy(i, off) - 0.15), h = d.H * sc, w = h * d.w / d.h;
                    if (REAL && K3[name]) { put3(K3[name], p, h); return; }   // 픽셀풍에서는 나무도 픽셀 그림
                    if (REAL && (name === "house" || name === "barn")) { putHouse(p, h, i, Math.sign(off), name === "barn"); return; }
                    if (REAL && name === "pole") { putPole(p, h, i); return; }
                    if (REAL && put3b(name, p, h, i, Math.sign(off))) return;
                    const angs = d.flat || faceRoad ? [C.th[i]] : [rnd() * Math.PI, null]; if (angs[1] === null) angs[1] = angs[0] + Math.PI / 2;
                    for (const a of angs) {
                        const ax = Math.cos(a) * w / 2, az = Math.sin(a) * w / 2, b = pos.length / 3;
                        pos.push(p[0] - ax, p[1], p[2] - az, p[0] + ax, p[1], p[2] + az, p[0] + ax, p[1] + h, p[2] + az, p[0] - ax, p[1] + h, p[2] - az);
                        uv.push(d.u0, d.v0, d.u1, d.v0, d.u1, d.v1, d.u0, d.v1);
                        for (let q = 0; q < 4; q++) nor.push(-Math.sin(a) * 0.3, 0.95, Math.cos(a) * 0.3);
                        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
                    }
                };
                for (let i = o.net ? 5 : 3; i < n - (o.net ? 5 : 3); i++) for (const sd of [-1, 1]) {
                    const wallL = M.touge && sd < 0, cliffR = M.touge && sd > 0, wat = !NETW && M.water === sd;
                    // 길가 가까이
                    for (let q = 0; q < (M.touge ? 1 : 2); q++) if (rnd() < (M.touge ? 0.5 : 0.8) && !wallL && !HWY) add(pick(SET.near), i + rnd(), sd * (ROAD_W / 2 + (M.urban ? 1.8 + rnd() * 1.2 : 0.8 + rnd() * (q ? 12 : 5))), 0.7 + rnd() * 0.6);   // 도시: 가로수는 길가 한 줄(1.8~3m)에만 — 가게 · 건물은 그 뒤
                    // 먼 곳 (나무 · 바위 · 집)
                    const nf = M.touge ? 2 : 3;
                    for (let q = 0; q < nf; q++) { if (rnd() < 0.75 && !(wat)) { if (M.urban) continue; const off = wallL ? 12 + rnd() * 30 : cliffR ? 12 + rnd() * 30 : 8 + rnd() * 62; add(pick(SET.far), i, sd * off, 0.75 + rnd() * 0.6); } }
                    if (M.urban && cliffR && !HWY && i % 3 === 0) add("autumn", i, ROAD_W / 2 + 2.2 + rnd() * 0.8, 0.8 + rnd() * 0.3);   // 강변 가로수
                    if (SET.houses && rnd() < 0.02 * SET.houses && !wallL && !wat) add(rnd() < 0.5 ? "house" : "barn", i, sd * (24 + rnd() * 20), 0.9 + rnd() * 0.3, true);
                    if (SET.poles && !HWY && sd > 0 && i % 6 === 0) add("pole", i, M.touge ? ROAD_W / 2 + 2.6 : ROAD_W / 2 + 6, 1, true);
                    // 랠리: 굽이 바깥 관중 · 출발 근처 천막 · 깃발 · 타이어
                    if (!M.touge && SET.crowd && i % 3 === 0 && Math.abs(C.k[i]) > 1 / 70 && Math.sign(C.k[i]) === -sd && rnd() < 0.7 && !wat) add("crowd", i, sd * (ROAD_W / 2 + 7 + rnd() * 5), 1, true);
                    if (!M.touge && i * STEP < START_S + 60 && i * STEP > START_S - 50) { if (i % 2 === 0) add("crowd", i, sd * (ROAD_W / 2 + 5 + rnd() * 2), 1, true); if (i % 5 === 0) add("tent", i, sd * (ROAD_W / 2 + 12), 1, true); if (i % 3 === 0) add("flag", i, sd * (ROAD_W / 2 + 2.5), 1, true); if (i % 4 === 0) add("tires", i, sd * (ROAD_W / 2 + 1.4), 1); }
                    if (!M.touge && i * STEP > C.L - 80 && i % 2 === 0) add("crowd", i, sd * (ROAD_W / 2 + 5), 1, true);
                    // 고개: 급한 굽이 바깥 굽은 거울 · 가끔 길가 붉은 문
                    if (M.touge && i % 7 === 0 && Math.abs(C.k[i]) > 1 / 30 && Math.sign(C.k[i]) === -sd) add("mirror", i, sd * (ROAD_W / 2 + 0.6), 1, true);
                    if (M.touge && cliffR && rnd() < 0.004) add("shrine", i, ROAD_W / 2 + 3, 1, true);
                }
                const lamps = [];
                const pool = { pos: [], uv: [], idx: [] };
                if (M.night || M.urban) for (let i = 8; i < n - 4; i += M.urban ? 6 : M.touge ? 8 : 10) {   // 가로등 (밤): 기둥 + 팔 + 등 — 빛은 가까운 3개만 실제로 켬
                    const off = ROAD_W / 2 + 1.3; if (C.lim[1][i] < off + 0.6 || (C.free && C.y[i] < -5.2)) continue; const p = pt(i, off, 0), nx = -Math.sin(C.th[i]), nz = Math.cos(C.th[i]), q = yawQ(i);
                    { const o1 = ROAD_W / 2 + 1.5, o0 = o1 - Math.min(13, ROAD_W + 2), b = pool.pos.length / 3; pool.pos.push(...pt(i - 1, o0, 0.05), ...pt(i - 1, o1, 0.05), ...pt(i + 1, o1, 0.05), ...pt(i + 1, o0, 0.05)); pool.uv.push(0, 0, 1, 0, 1, 1, 0, 1); pool.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }   // 길 위에 깔리는 빛 (미리 그린 빛 무늬)
                    pushI("trunk", p[0], p[1] + 3.5, p[2], qI, 0.07, 7, 0.07, 0x70747c); pushI("box", p[0] - nx * 1.2, p[1] + 7, p[2] - nz * 1.2, q, 0.08, 0.08, 2.4, 0x70747c); pushI("glow", p[0] - nx * 2.3, p[1] + 6.92, p[2] - nz * 2.3, q, 0.3, 0.1, 0.6, M.night ? 0xffe0a0 : 0xb8bcc0);
                    lamps.push({ s: i * STEP, x: p[0] - nx * 2.3, y: p[1] + 6.8, z: p[2] - nz * 2.3, th: C.th[i], rx: p[0] - nx * 6, rz: p[2] - nz * 6 });
                }
                if (lamps.length && M.night) { const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.Float32BufferAttribute(lamps.flatMap((l) => [l.x, l.y, l.z]), 3)); const ht = TXC.lmH || (TXC.lmH = new T.CanvasTexture(cvs(64, 64, (g2) => { const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(0.1, "rgba(255,215,150,.5)"); gr.addColorStop(0.3, "rgba(255,200,120,.14)"); gr.addColorStop(0.6, "rgba(255,190,110,.035)"); gr.addColorStop(1, "rgba(255,180,90,0)"); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); })));   // 그림은 한 장을 모든 구역이 같이 씀
                    scene.add(new T.Points(hg, new T.PointsMaterial({ map: ht, size: 3.4, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })));
                    { const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.Float32BufferAttribute(pool.pos, 3)); pg.setAttribute("uv", new T.Float32BufferAttribute(pool.uv, 2)); pg.setIndex(pool.idx);
                      const ptx = TXC.lmP || (TXC.lmP = new T.CanvasTexture(cvs(64, 64, (g2) => { const gr = g2.createRadialGradient(46, 32, 0, 40, 32, 34); gr.addColorStop(0, "rgba(255,190,110,.55)"); gr.addColorStop(0.5, "rgba(255,170,90,.2)"); gr.addColorStop(1, "rgba(255,160,80,0)"); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); })));
                      const pm = new T.Mesh(pg, new T.MeshBasicMaterial({ map: ptx, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); pm.renderOrder = 2; scene.add(pm); }
                    (world3.lamps || (world3.lamps = [])).push(...lamps); if (!world3.lampL) world3.lampL = [0, 1, 2].map(() => { const pl = new T.PointLight(0xffc880, 0, 32, 1.6); (world3.root || scene).add(pl); return pl; }); }
                if (NETW && M.night && lamps.length) {   // 젖은 길에 비친 가로등 빛 (길 방향으로 길게 늘인 빛 판 · 구역마다 한 덩어리)
                    const P = [], U = [], I = []; for (const l of lamps) { const tx = Math.cos(l.th) * 9, tz = Math.sin(l.th) * 9, nx = -Math.sin(l.th) * 1.4, nz = Math.cos(l.th) * 1.4, y = l.y - 6.8 + 0.05, b = P.length / 3; P.push(l.rx - tx - nx, y, l.rz - tz - nz, l.rx + tx - nx, y, l.rz + tz - nz, l.rx + tx + nx, y, l.rz + tz + nz, l.rx - tx + nx, y, l.rz - tz + nz); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
                    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
                    const tx = TXC.lmS || (TXC.lmS = new T.CanvasTexture(cvs(64, 16, (c2) => { const gr = c2.createRadialGradient(32, 8, 0, 32, 8, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c2.fillStyle = gr; c2.save(); c2.translate(0, 8); c2.scale(1, 0.25); c2.translate(0, -8); c2.fillRect(0, -40, 64, 96); c2.restore(); })));
                    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, color: 0xffc27a, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.renderOrder = 1; scene.add(m);   // 땅 높이는 drape 가 더함
                }
                {
                    const AG = new T.BoxGeometry(1, 1, 1), FACN = CITY ? 4 : 2, list = Array.from({ length: FACN }, () => []);
                    const RB = o.net ? o.bld : M.urban && window.R3D_ROADS[map.road] && window.R3D_ROADS[map.road].b, has = [new Uint8Array(n), new Uint8Array(n)];
                    if (RB) for (const t of RB.split(";")) { const [bs, bo, bw, bd, bh] = t.split(",").map(Number), i = clamp(Math.round(bs / STEP), 1, n - 2), sd = bo > 0 ? 1 : 0; if (Math.abs(bo) + bd / 2 > C.lim[sd][i] + 30) continue; const p = pt(i, bo, 0); list[Math.abs(Math.round(bs * 0.37 + bo)) % FACN].push(new T.Matrix4().compose(new T.Vector3(p[0], p[1] + bh / 2 - 1, p[2]), yawQ(i), new T.Vector3(bw, bh, bd))); for (let j = Math.max(0, i - 6); j < Math.min(n, i + 7); j++) has[sd][j] = 1; }   // 실제 건물 (OSM 윤곽 · 높이)
                    if (M.urban && !o.net) for (let i = 6; i < n - 4; i += 5) for (const sd of [-1, 1]) for (let row = 0; row < 2; row++) { if (sd === M.water || has[sd > 0 ? 1 : 0][i] || rnd() < 0.3) continue; const w = 26 + rnd() * 26, dp = 11 + rnd() * 4, hh = (10 + Math.floor(rnd() * 14)) * 2.9, off = sd * (ROAD_W / 2 + 26 + row * 46 + rnd() * 14); if (Math.abs(off) > C.lim[sd > 0 ? 1 : 0][i] - dp) continue; const p = pt(i, off, 0); list[Math.floor(rnd() * FACN)].push(new T.Matrix4().compose(new T.Vector3(p[0], p[1] + hh / 2 - 1, p[2]), new T.Quaternion().setFromAxisAngle(yAx, -C.th[i] + (rnd() < 0.3 ? Math.PI / 2 : 0)), new T.Vector3(dp, hh, w))); }
                    else if (M.touge && M.night) for (let i = 12; i < n - 6; i += 7) {   // 고갯길 밤: 낭떠러지 쪽 산비탈 마을 (창문 불빛)
                        if (rnd() > 0.3) continue; const w = 12 + rnd() * 14, dp = 9 + rnd() * 3, off = 30 + rnd() * 45; if (off + w > C.lim[1][i] - 4) continue; const g0 = gy(i, off), up = 3 + Math.floor(rnd() * 5) * 2.9, hh = -g0 + up + 6, p = pt(i, off, 0);
                        list[Math.floor(rnd() * 2)].push(new T.Matrix4().compose(new T.Vector3(p[0], p[1] + g0 - 6 + hh / 2, p[2]), new T.Quaternion().setFromAxisAngle(yAx, -C.th[i] + (rnd() < 0.4 ? Math.PI / 2 : 0)), new T.Vector3(dp, hh, w))); }
                    list.forEach((L, k) => { if (!L.length) return; let bm; if (FACN === 4) bm = TXC["f" + k] || (TXC["f" + k] = facMat(k, M.night, NEON, !M.urban)); else { const t1 = new T.CanvasTexture(aptTex(31 + k * 17, false)), t2 = new T.CanvasTexture(aptTex(31 + k * 17, true)); t1.colorSpace = t2.colorSpace = T.SRGBColorSpace; bm = new T.MeshStandardMaterial({ map: t1, emissiveMap: t2, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.9 }); } const im = new T.InstancedMesh(AG, bm, L.length); L.forEach((mx, j) => im.setMatrixAt(j, mx)); im.userData.flat = true; im.computeBoundingSphere(); im.castShadow = st.q > 1; im.receiveShadow = true; scene.add(im); ATL.count = (ATL.count || 0) + L.length; });
                    if (M.touge) {   // 속도 제한 표지판 · (도시) 초록 안내판
                    const stx = new T.CanvasTexture(signTex(M.urban ? 80 : ROAD_W >= 8 ? 60 : 40)); stx.colorSpace = T.SRGBColorSpace; const sm = new T.MeshBasicMaterial({ map: stx, toneMapped: false, color: M.night ? 0xb0b0b0 : 0xffffff });
                    const quad = (u0, u1, w, h) => { const g2 = new T.PlaneGeometry(w, h), uvA = g2.attributes.uv; for (let k = 0; k < 4; k++) uvA.setX(k, u0 + uvA.getX(k) * (u1 - u0)); return g2; }, gS = quad(0, 1 / 3, 1.1, 1.1), gG = quad(1 / 3, 1, 7, 3.5);
                    for (let i = 40; i < n - 20; i += 95) { const so = ROAD_W / 2 + 1.9; if (C.lim[1][i] < so + 0.6 || (C.free && C.y[i] < -2)) continue; const p = pt(i, so, 2.6), b = new T.Mesh(gS, sm), th = C.th[i]; b.position.set(p[0], p[1], p[2]); b.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th)); scene.add(b); pushI("trunk", p[0], p[1] - 1.3, p[2], qI, 0.05, 2.6, 0.05, 0x9a9ea8); }
                    if (M.urban) for (let i = 120; i < n - 30; i += 260) { if (C.free && C.y[i] < -2) continue; const th = C.th[i], q = yawQ(i), c = pt(i, 0, 0); for (const sd of [-1, 1]) { const p = pt(i, sd * (ROAD_W / 2 + 0.7), 0); pushI("trunk", p[0], p[1] + 3.6, p[2], qI, 0.14, 7.2, 0.14, 0x8a8e98); } pushI("box", c[0], c[1] + 7.1, c[2], q, 0.25, 0.3, ROAD_W + 1.6, 0x8a8e98); const pg = pt(i, ROAD_W / 4, 7.4), b = new T.Mesh(gG, sm); b.position.set(pg[0] - Math.cos(th) * 0.2, pg[1] + 1.6, pg[2] - Math.sin(th) * 0.2); b.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th)); scene.add(b); }
                    }
                }
                if (REAL && M.fogF >= 300 && !M.urban) for (let i = 10; i < n; i += 22) for (const sd of [-1, 1]) {   // 먼 산 (다른 구간 길을 덮지 않는 자리에만)
                    const r = 110 + rnd() * 130, hh = 70 + rnd() * 150, off = sd * (330 + rnd() * 260), p = pt(i, off, 0); let ok = true;
                    for (let j = 0; j < n; j += 4) if (Math.hypot(C.pts[j][0] - p[0], C.pts[j][1] - p[2]) < r + 60) { ok = false; break; }
                    if (ok) { const c = new T.Color(M.snow ? 0xdfe6f0 : M.grass).multiplyScalar(0.55 + rnd() * 0.2); pushI("mount", p[0], C.y[i] - (M.touge && sd > 0 ? 150 : 25) + hh / 2, p[2], qI, r, hh, r, c.getHex()); }
                }
                // 그림 판(나무·풀 등): 300m 구역마다 한 덩어리 → 카메라 시야 밖 구역은 그리지 않음 (덩어리마다 경계구로 자동 판정)
                { const CELL = 300, cells = new Map(), sm = TXC.sm || (TXC.sm = new T.MeshLambertMaterial({ map: ATL.tex, alphaTest: 0.5, side: T.DoubleSide }));
                  for (let q = 0; q < pos.length / 12; q++) { const k = Math.floor(pos[q * 12] / CELL) + "," + Math.floor(pos[q * 12 + 2] / CELL); let c = cells.get(k); if (!c) cells.set(k, (c = { p: [], u: [], n: [], i: [] })); const b = c.p.length / 3; for (let v = 0; v < 12; v++) { c.p.push(pos[q * 12 + v]); c.n.push(nor[q * 12 + v]); } for (let v = 0; v < 8; v++) c.u.push(uv[q * 8 + v]); for (const o of [0, 1, 2, 0, 2, 3]) c.i.push(b + o); }
                  for (const c of cells.values()) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(c.p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(c.u, 2)); g.setAttribute("normal", new T.Float32BufferAttribute(c.n, 3)); g.setIndex(c.i); scene.add(new T.Mesh(g, sm)); } }
                ATL.count = pos.length / 12;
                if (CITY) {   // 길가 소품 (Blender 모형) — 도시: 난간 · 전봇대 · 입간판 · 자판기 · 버스 정류장 · 신호등 / 고갯길: 시선유도봉 · 반사경 · 전봇대 / 랠리: 짚단 · 막이 띠 · 나무 울타리 · 전봇대
                    const pr = rngOf(n * 31 + 7), qPi = new T.Quaternion().setFromAxisAngle(yAx, Math.PI), one = new T.Vector3(1, 1, 1);
                    const put = (k, i, sd, off) => { if (C.lim[sd > 0 ? 1 : 0][i] < off + 3 || (TR && C.free && C.y[i] < -5.2)) return; const p = pt(i, sd * off, 0), q = yawQ(i); if (sd > 0) q.multiply(qPi); const mx = new T.Matrix4().compose(new T.Vector3(p[0], p[1] + (M.urban ? 0 : gy(i, sd * off)), p[2]), q, one); for (const kk of ["p_" + k, "p_" + k + "_lit"]) if (CITY.G[kk]) (inst[kk] || (inst[kk] = [])).push([mx, 0xffffff]); if (!M.urban && !M.touge) (world3.obs || (world3.obs = [])).push({ s: i * STEP, lat: sd * off, hard: k === "pole" || k === "wfence", w: k === "wfence" || k === "tape" ? 3 : 0.8, hit: false }); };   // 랠리: 소품에 부딪힘
                    const e0 = o.net ? 7 : 14, hw = ROAD_W / 2;
                    if (M.urban && HWY) {   // 자동차 전용 길: 가운데 분리대(노란 중앙선 덮음) + 양옆 방호벽 + 가로등
                        const up = o.up || [], ea = up[0] ? 0 : e0, eb = n - 1 - (up[1] ? 0 : e0), wp = [], wi = [], sec = (i, off, w, h) => { const c = Math.cos(C.th[i]), sn = Math.sin(C.th[i]), x = C.pts[i][0], z = C.pts[i][1]; for (const [d, y] of [[-w, 0], [-w * 0.45, h], [w * 0.45, h], [w, 0]]) { const xx = x - sn * (off + d), zz = z + c * (off + d); wp.push(xx, y + C.y[i] + cf(i, xx, zz), zz); } };
                        const gap = (i) => (up[0] && i * STEP < 150) || (up[1] && (n - 1 - i) * STEP < 150);   // 고가가 지나가는 교차점 앞뒤 150m: 옆 방호벽을 비워 진출입로가 빠짐
                        for (const [off, w, h] of [[0, 0.85, 0.95], [hw + 0.6, 0.35, 0.9], [-hw - 0.6, 0.35, 0.9]]) { let prev = -1; for (let i = ea; i <= eb; i++) { if (off && gap(i)) { prev = -1; continue; } const b = wp.length / 3; sec(i, off, w, h); if (prev >= 0) for (let q = 0; q < 3; q++) wi.push(prev + q, prev + q + 1, b + q, prev + q + 1, b + q + 1, b + q); prev = b; } }
                        for (const sd of [-1, 1]) { const b0 = wp.length / 3; let k = 0, prev = false;   // 고가 옆면 (두께 1.1m 들보 · 낮은 오르막 구간은 땅까지 막음)
                            for (let i = ea; i <= eb; i++) { const y = C.y[i]; if (y < 0.05) { prev = false; continue; } const c = Math.cos(C.th[i]), sn = Math.sin(C.th[i]), off = sd * (hw + 0.95), x = C.pts[i][0] - sn * off, z = C.pts[i][1] + c * off; wp.push(x, y + 0.02, z, x, Math.max(0, y - 1.1), z); if (prev) { const a = b0 + (k - 1) * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } prev = true; k++; } }
                        for (let i = e0 + 2; i <= n - 1 - e0; i += 5) { const y = C.y[i] - 1.1; if (y < 1.2) continue; const c = Math.cos(C.th[i]), sn = Math.sin(C.th[i]), x = C.pts[i][0], z = C.pts[i][1], hl = hw * 0.5, ha = 0.9, b0 = wp.length / 3;   // 기둥 (30m 마다)
                            for (const yy of [0, y]) for (const [u, v] of [[-ha, -hl], [ha, -hl], [ha, hl], [-ha, hl]]) wp.push(x + c * u - sn * v, yy, z + sn * u + c * v);
                            for (let q = 0; q < 4; q++) { const a = b0 + q, b = b0 + (q + 1) % 4; wi.push(a, b, a + 4, b, b + 4, a + 4); } }
                        if (wi.length) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); g.setIndex(wi); g.computeVertexNormals(); const wm2 = new T.Mesh(g, TXC.bar || (TXC.bar = GX.concrete(Mat({ color: 0xaeaea8, side: T.DoubleSide })))); wm2.castShadow = true; wm2.receiveShadow = true; scene.add(wm2); }
                        for (let i = e0; i < n - e0; i++) if (i % 9 === 4) put("pole", i, i % 18 === 4 ? 1 : -1, C.y[i] > 0.05 ? hw + 0.6 : hw + 1.7);
                    } else if (M.urban) {
                        for (let i = e0; i < n - e0; i++) {
                            for (const sd of [-1, 1]) { if (i % 12 !== (sd > 0 ? 5 : 11)) put("fence", i, sd, hw + 0.7); if (pr() < 0.07) put("sign" + Math.floor(pr() * 3), i, sd, hw + 2.8); else if (pr() < 0.03) put("vend", i, sd, hw + 3.4); }
                            if (i % 9 === 4) put("pole", i, i % 18 === 4 ? 1 : -1, hw + 1.7);
                            if (i % 70 === 35) put("stop", i, 1, hw + 2.4);
                        }
                        if (o.net && n > 30) { put("signal", n - 8, 1, hw + 1.1); put("signal", 7, -1, hw + 1.1); }
                    } else if (M.touge) {
                        let lastM = -99;
                        for (let i = e0; i < n - e0; i++) {
                            if (i % 4 === 0) for (const sd of [-1, 1]) put("delin", i, sd, hw + 0.35);
                            const k = C.k[i]; if (Math.abs(k) > 0.022 && Math.abs(k) >= Math.abs(C.k[i - 1]) && Math.abs(k) >= Math.abs(C.k[i + 1]) && i - lastM > 14) { put("mirror", i, k > 0 ? -1 : 1, hw + 1.0); lastM = i; }   // 굽이 꼭대기 바깥쪽
                            if (i % 11 === 5) put("pole", i, -1, hw + 2.2);
                        }
                    } else {
                        for (let i = e0; i < n - e0; i++) {
                            const k = C.k[i], out = k > 0 ? -1 : 1;
                            if (Math.abs(k) > 0.012) { put("tape", i, out, hw + 2.2); if (i % 2 === 0) put("bale", i, out, hw + 1.0); }
                            else if (Math.floor(i / 14) % 3 === 0) put("wfence", i, Math.floor(i / 14) % 2 ? 1 : -1, hw + 4.5);
                            if (i % 15 === 7) put("pole", i, 1, hw + 6);
                        }
                    }
                }
                const G3 = { box: new T.BoxGeometry(1, 1, 1), roof: new T.ConeGeometry(0.707, 1, 4).rotateY(Math.PI / 4), glow: new T.BoxGeometry(1, 1, 1), mount: mtGeo(T), trunk: new T.CylinderGeometry(1, 1.3, 1, 5), cone: new T.ConeGeometry(0.5, 1, 7), ico: new T.IcosahedronGeometry(0.5, 0), dode: rockGeo(T), cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12) }; for (const k of ["leaf", "needle", "tuft"]) if (inst[k] && inst[k].length) G3[k] = GX.geo(k).clone();
                if (CITY) Object.assign(G3, CITY.G);
                if (!o.net || o.last) for (const [k, L0] of Object.entries(inst)) { if (!L0.length) continue; const lit = k.endsWith("_lit"), leafy = k === "leaf" || k === "needle" || k === "tuft", mat = leafy ? TXC["lf" + k] || (TXC["lf" + k] = GX.leafMat(k)) : k === "glow" || lit ? new T.MeshBasicMaterial({ toneMapped: false, vertexColors: lit, color: new T.Color(1, 1, 1).multiplyScalar(M.night ? 3.2 : lit ? 1 : 0.7) }) : k === "mount" ? GX.ground(new T.MeshStandardMaterial({ roughness: 1 }), M) : k === "dode" ? GX.concrete(new T.MeshStandardMaterial({ roughness: 1 })) : new T.MeshStandardMaterial({ flatShading: true, roughness: k.startsWith("p_") ? 0.7 : 0.95, vertexColors: k.startsWith("p_") }), CELL = k === "mount" ? 1e9 : 300, cells = new Map(), v = new T.Vector3();   // 같은 모양은 한 번에(인스턴싱) · 300m 구역으로 나눠 시야 밖은 빼기 (먼 산은 한 덩어리)
                    for (const e of L0) { v.setFromMatrixPosition(e[0]); const key = Math.floor(v.x / CELL) + "," + Math.floor(v.z / CELL); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(e); }
                    for (const L of cells.values()) { const im = new T.InstancedMesh(G3[k], mat, L.length), c = new T.Color(); L.forEach(([mx, hex], j) => { im.setMatrixAt(j, mx); im.setColorAt(j, c.setHex(hex)); }); im.computeBoundingSphere(); im.castShadow = k !== "tuft" && k !== "glow" && k !== "mount" && k !== "p_fence" && !lit; im.receiveShadow = true; scene.add(im); if (o.net) (world3.cull || (world3.cull = [])).push([im, k === "p_fence" ? 240 : k.startsWith("p_") ? 330 : 0]); }
                    ATL.count += L0.length; }
            }
            // 커브 표지판 (급한 굽이 바깥쪽 갈매기 무늬) — 모든 분위기, 밤에는 빛남
            {
                const tx = new T.CanvasTexture(chevTex()); tx.magFilter = T.NearestFilter; tx.colorSpace = T.SRGBColorSpace;
                const geo = new T.PlaneGeometry(1.4, 1.4), matR = new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide, fog: !M.night }), pole = new T.MeshLambertMaterial({ color: 0x888888 });
                let lastI = -99;
                for (let i = 10; i < n - 10; i++) {
                    if (Math.abs(C.k[i]) < 1 / 55 || i - lastI < 4) continue; lastI = i;
                    const dir = Math.sign(C.k[i]), p = pt(i, -dir * (ROAD_W / 2 + (M.touge ? 0.5 : 1.6)), 1.1);
                    const b = new T.Mesh(geo, matR); b.position.set(p[0], p[1], p[2]);
                    const th = C.th[i]; b.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th)); if (dir < 0) b.scale.x = -1; scene.add(b);
                    const pl = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1.2, 4), pole); pl.position.set(p[0], p[1] - 1.0, p[2]); scene.add(pl);
                }
            }
            // 출발 · 도착 문
            const gate = (s, label) => {
                const i = Math.round(s / STEP), g = new T.Group(), pm = new T.MeshLambertMaterial({ color: 0xdddddd });
                for (const sd of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.5, 6, 0.5), pm); p.position.set(sd * (ROAD_W / 2 + 0.8), 3, 0); g.add(p); }
                const tx = new T.CanvasTexture(checkTex()); tx.magFilter = T.NearestFilter; tx.wrapS = T.RepeatWrapping; tx.repeat.set(3, 1);
                const bar = new T.Mesh(new T.BoxGeometry(ROAD_W + 2.2, 1.2, 0.3), new T.MeshBasicMaterial({ map: tx })); bar.position.y = 6; g.add(bar);
                const p = C.pts[i]; g.position.set(p[0], C.y[i], p[1]); g.rotation.y = Math.PI / 2 - C.th[i]; scene.add(g); void label;
            };
            if (!o.net) { gate(START_S, "출발"); gate(C.L - 12, "도착"); }
            if (!o.net && !map.city) for (const cs of cpS(C)) {   // 체크포인트 문 (파란 띠)
                const i = Math.round(cs / STEP), g = new T.Group(), pm = new T.MeshLambertMaterial({ color: 0xdddddd }), bm = new T.MeshBasicMaterial({ color: 0x2a8cff, toneMapped: false });
                for (const sd of [-1, 1]) { const q = new T.Mesh(new T.BoxGeometry(0.4, 5.5, 0.4), pm); q.position.set(sd * (ROAD_W / 2 + 0.8), 2.75, 0); g.add(q); }
                const bar = new T.Mesh(new T.BoxGeometry(ROAD_W + 2, 0.8, 0.25), bm); bar.position.y = 5.5; g.add(bar);
                const p = C.pts[i]; g.position.set(p[0], C.y[i], p[1]); g.rotation.y = Math.PI / 2 - C.th[i]; scene.add(g); }
            };
            const PRE = new Set(scene.children), DG = new WeakSet();
            const drape = (o) => {   // 평지 기준으로 만든 물체를 땅 높이만큼 올림 (세로로만 밀어 올리므로 기둥 · 벽은 똑바로 섬)
                if (!TR || o.userData.dr || !(o.isMesh || o.isPoints || o.isGroup)) return; o.userData.dr = 1; const P0 = o.position, id = !P0.x && !P0.z && !o.rotation.x && !o.rotation.y && !o.rotation.z && o.scale.x === 1 && o.scale.y === 1;
                if (o.isInstancedMesh) { const A = o.instanceMatrix.array;
                    for (let k = 0; k < o.count; k++) { const b = k * 16, x = A[b + 12], z = A[b + 14]; let h = hq(x, z);
                        if (o.userData.flat) { for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) h = Math.min(h, hq(x + A[b] * u + A[b + 8] * v, z + A[b + 2] * u + A[b + 10] * v)); }   // 건물: 기울이지 않고 네 귀퉁이 가운데 가장 낮은 땅에 세움
                        else { const gx = HGX, gz = HGZ; for (const c of [0, 4, 8]) A[b + c + 1] += gx * A[b + c] + gz * A[b + c + 2]; }
                        A[b + 13] += h; }
                    o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); return; }
                if (o.isGroup && id) { for (const c of o.children) drape(c); return; }
                if (id && o.geometry) { const g = o.geometry; if (DG.has(g)) return; DG.add(g); const A = g.attributes.position, a = A.array, N = g.attributes.normal && g.attributes.normal.array;
                    for (let k = 0; k < a.length; k += 3) { a[k + 1] += hq(a[k], a[k + 2]); if (N && (HGX || HGZ)) { const ny = N[k + 1]; if (ny > 0.3 || ny < -0.3) { const x = N[k] - ny * HGX, z = N[k + 2] - ny * HGZ, l = Math.hypot(x, ny, z); N[k] = x / l; N[k + 1] = ny / l; N[k + 2] = z / l; } } }
                    A.needsUpdate = true; if (g.boundingSphere || o.isPoints) g.computeBoundingSphere(); return; }
                P0.y += hq(P0.x, P0.z);
            };
            let lampN = 0; const liftLamps = () => { const L = world3.lamps || []; for (; lampN < L.length; lampN++) if (TR) L[lampN].y += hq(L[lampN].x, L[lampN].z); };
            if (map.free) {   // 길 구간마다 따로 묶어, 차 가까운 구간만 만들고 먼 구간은 지움 (구역 불러오기 · 넓은 지도용)
                const ROOT = scene; world3.root = ROOT; const EB = NETC.E.map((e) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of e.C.pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d]; }), built = new Map(), SH = new Set(CITY ? Object.values(CITY.G) : []);
                const dist = (k, x, z) => { const [a, b, c, d] = EB[k]; return Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d)); };
                let baseDone = false;
                if (M.night) { world3.lamps = []; world3.lampL = [0, 1, 2].map(() => { const pl = new T.PointLight(0xffc880, 0, 32, 1.6); ROOT.add(pl); return pl; }); }   // 가로등 목록은 이 배열 하나를 계속 씀 (새 구역은 더하고 지운 구역은 뺌)
                const buildEdge = (k) => { const l0 = (world3.lamps || []).length, e = NETC.E[k], g = new T.Group(), c0 = (world3.cull || (world3.cull = [])).length; scene = g; world3.NI = null; ROAD_W = e.w; ROAD_LN = e.w >= 15 ? 4 : 2;
                    try { addCourse(e.C, { net: true, hw: HWRE.test(e.name), up: e.up, first: !baseDone, last: true, root: ROOT, bld: [e.bld, (window.R3D_B3 || {})[e.id]].filter(Boolean).join(";") }); } finally { scene = ROOT; ROAD_W = 15; ROAD_LN = 4; }
                    baseDone = true; g.userData.cull = world3.cull.slice(c0); drape(g); liftLamps(); g.userData.lamps = (world3.lamps || []).slice(l0); ROOT.add(g); built.set(k, g); };
                const dropEdge = (k) => { const g = built.get(k); built.delete(k); ROOT.remove(g); if (g.userData.lamps.length) { const i = world3.lamps.indexOf(g.userData.lamps[0]); world3.lamps.splice(i, g.userData.lamps.length); lampN = world3.lamps.length; } const cs = new Set(g.userData.cull.map((c) => c[0])); for (let i = world3.cull.length - 1; i >= 0; i--) if (cs.has(world3.cull[i][0])) world3.cull.splice(i, 1);
                    g.traverse((o) => { if (o.geometry && !SH.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); };
                const NEAR = 2000, FAR = 2700, s0 = NETC.E[netFe(map)].C.pts[0]; world3.cull = world3.cull || [];
                NETC.E.forEach((e, k) => { if (dist(k, s0[0], s0[1]) < NEAR) buildEdge(k); });
                let tAcc = 0; world3.stream = (x, z, dt) => { tAcc += dt; if (tAcc < 0.25) return; tAcc = 0;   // 0.25초마다 한 구간씩만 만들기 (끊김 줄이기)
                    let best = -1, bd = NEAR; for (let k = 0; k < NETC.E.length; k++) if (!built.has(k)) { const d = dist(k, x, z); if (d < bd) { bd = d; best = k; } }
                    if (best >= 0) buildEdge(best);
                    for (const k of [...built.keys()]) if (dist(k, x, z) > FAR) dropEdge(k); };
                world3.streamN = () => built.size;
                ROAD_W = 15; ROAD_LN = 4;
                {   // 보도 (길 양쪽 3.3m 띠 · 보도블록 무늬) + 교차로 (아스팔트 덮개 · 횡단보도 · 정지선)
                    const flat = (P, U, I, tex, color, y, order) => { if (!P.length) return; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]) < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } }   // 세모가 모두 위를 보게
                        const mat = tex === "road" ? GX.road({ plain: true, wet: M.wet, mat: { polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order } }) : new T.MeshStandardMaterial({ map: tex || null, color, roughness: 0.95, transparent: !!(tex && tex.userData.alpha), polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order }), TL = new Map();   // 1km 칸으로 나눠 먼 칸은 안 그림
                        for (let t = 0; t < I.length; t += 3) { const k = Math.floor(P[I[t] * 3] / 1000) + "," + Math.floor(P[I[t] * 3 + 2] / 1000); if (!TL.has(k)) TL.set(k, { m: new Map(), p: [], u: [], i: [] }); const B = TL.get(k); for (let q = 0; q < 3; q++) { const v = I[t + q]; let w = B.m.get(v); if (w === undefined) { w = B.p.length / 3; B.m.set(v, w); B.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (U) B.u.push(U[v * 2], U[v * 2 + 1]); } B.i.push(w); } }
                        for (const B of TL.values()) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(B.p, 3)); if (U) g.setAttribute("uv", new T.Float32BufferAttribute(B.u, 2)); g.setIndex(B.i); g.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(B.p.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = order; scene.add(m); (world3.cull || (world3.cull = [])).push([m, 1500]); } };
                    const walkT = new T.CanvasTexture(cvs(64, 64, (g) => { g.fillStyle = "#9c988e"; g.fillRect(0, 0, 64, 64); const R2 = rngOf(909); for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { const v = 140 + R2() * 34 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(x + ((y / 8) % 2 ? 4 : 0) % 64, y, 7, 7); } g.fillStyle = "#c8c6c0"; g.fillRect(0, 0, 5, 64); })); walkT.wrapS = walkT.wrapT = T.RepeatWrapping; walkT.colorSpace = T.SRGBColorSpace; walkT.anisotropy = 4; walkT.userData = {};
                    const zebT = new T.CanvasTexture(cvs(64, 16, (g) => { g.clearRect(0, 0, 64, 16); g.fillStyle = "#f4f4f0"; for (let x = 1; x < 64; x += 8) g.fillRect(x, 0, 5, 16); })); zebT.wrapS = T.RepeatWrapping; zebT.colorSpace = T.SRGBColorSpace; zebT.userData = { alpha: 1 };
                    const SP = [], SU = [], SI = [], ZP = [], ZU = [], ZI = [], LP = [], LI = [], AP = [], AI = [], deg = NETC.N.nodes.map(() => 0); for (const e of NETC.E) { deg[e.a]++; deg[e.b]++; }
                    const q4 = (P, a, b, c, d) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); return k; };
                    for (const e of NETC.E) { const ehw = HWRE.test(e.name), C2 = e.C, hw2 = e.w / 2, n2 = C2.n, pos = (i, off, y) => [C2.pts[i][0] - Math.sin(C2.th[i]) * off, y, C2.pts[i][1] + Math.cos(C2.th[i]) * off];
                        if (!ehw) for (let i = 4; i < n2 - 5; i++) for (const sd of [-1, 1]) { if (TR && C2.y[i] < -7.5) continue; const li = sd > 0 ? 1 : 0; if (C2.lim[li][i] < hw2 + 4.5 || C2.lim[li][i + 1] < hw2 + 4.5) continue; const k = q4(SP, pos(i, sd * (hw2 + 0.15), 0.09), pos(i + 1, sd * (hw2 + 0.15), 0.09), pos(i + 1, sd * (hw2 + 3.5), 0.09), pos(i, sd * (hw2 + 3.5), 0.09)); SU.push(0, i * 2, 0, i * 2 + 2, 1.1, i * 2 + 2, 1.1, i * 2); if (sd > 0) SI.push(k, k + 2, k + 1, k, k + 3, k + 2); else SI.push(k, k + 1, k + 2, k, k + 2, k + 3); }
                        for (const [node, i0, dir] of [[e.a, 0, 1], [e.b, n2 - 1, -1]]) { if (deg[node] < 3 || n2 < 12 || ehw) continue;   // 교차로 쪽 끝: 횡단보도(끝에서 13~17.5m) · 정지선(19m)
                            const at2 = (d, off, y) => { const f = d / STEP, j = Math.floor(f), t = f - j, a = i0 + dir * j, b = a + dir, pa = pos(a, off, y), pb = pos(b, off, y); return [pa[0] + (pb[0] - pa[0]) * t, y, pa[2] + (pb[2] - pa[2]) * t]; }, w = hw2 - 0.5;
                            const k = q4(ZP, at2(13, -w, 0.075), at2(13, w, 0.075), at2(17.5, w, 0.075), at2(17.5, -w, 0.075)); ZU.push(0, 0, w / 2, 0, w / 2, 1, 0, 1); ZI.push(k, k + 1, k + 2, k, k + 2, k + 3);
                            const o0 = dir > 0 ? -w : 0.3, o1 = dir > 0 ? -0.3 : w, k2 = q4(LP, at2(19, o0, 0.075), at2(19, o1, 0.075), at2(19.9, o1, 0.075), at2(19.9, o0, 0.075)); LI.push(k2, k2 + 1, k2 + 2, k2, k2 + 2, k2 + 3); } }
                    NETC.N.nodes.forEach((nd, id) => { if (deg[id] < 3) return; const k = AP.length / 3, R2 = 11.5; AP.push(nd[0], 0.06, nd[1]); for (let a = 0; a < 20; a++) AP.push(nd[0] + Math.cos(a / 20 * 6.2832) * R2, 0.06, nd[1] + Math.sin(a / 20 * 6.2832) * R2); for (let a = 0; a < 20; a++) AI.push(k, k + 1 + (a + 1) % 20, k + 1 + a); });   // 교차로 가운데: 겹친 차선 · 중앙선을 아스팔트로 덮음
                    flat(SP, SU, SI, walkT, 0xffffff, 0, 1); flat(AP, null, AI, "road", 0, 0, 2); flat(ZP, ZU, ZI, zebT, 0xc8c8c4, 0, 3); flat(LP, null, LI, null, 0xc8c8c4, 0, 3);
                }
                const boards = (L0, hwid, y0, y1, offAdd, legs) => {   // 길가 글자 판: 같은 글자는 그림 한 칸을 같이 씀 (그림 한 장에 모음)
                    if (!L0.length) return; const keyOf2 = (m) => m.col + m.t, uniq = [...new Map(L0.map((m) => [keyOf2(m), m])).values()], slot = new Map(uniq.map((m, k) => [keyOf2(m), k])), L = uniq, NC2 = Math.min(16, Math.max(4, L.length)), rows = Math.ceil(L.length / NC2), cv = cvs(NC2 * 192, rows * 48, (g) => { g.scale(0.75, 0.75); g.textAlign = "center"; g.textBaseline = "middle"; L.forEach((m, k) => { const x = (k % NC2) * 256, y = Math.floor(k / NC2) * 64; g.fillStyle = m.col; g.fillRect(x, y, 256, 64); g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 248, 56); g.fillStyle = "#fff"; const t = m.t; let fs = 30; g.font = `bold ${fs}px sans-serif`; while (g.measureText(t).width > 236 && fs > 12) { fs -= 2; g.font = `bold ${fs}px sans-serif`; } g.fillText(t, x + 128, y + 34); }); });
                    const P = [], U = [], I = [], PP = [], PI = [];
                    L0.forEach((m) => { const k = slot.get(keyOf2(m)), C2 = NETC.E[m.e].C; let i = clamp(m.i, 8, C2.n - 9), tries = 0; while (USED[m.e + ":" + m.sd + ":" + i] && tries++ < 6) i = Math.min(C2.n - 9, i + 3); if (USED[m.e + ":" + m.sd + ":" + i]) return; USED[m.e + ":" + m.sd + ":" + i] = 1;
                        const p = C2.pts[i], th = C2.th[i], nx = -Math.sin(th) * m.sd, nz = Math.cos(th) * m.sd, off = NETC.E[m.e].w / 2 + offAdd, cx = p[0] + nx * off, cz = p[1] + nz * off, u0 = (k % NC2) / NC2, v1 = 1 - Math.floor(k / NC2) / rows, v0 = v1 - 1 / rows;
                        for (const f of [1, -1]) { const b = P.length / 3, ax = nx * hwid * f, az = nz * hwid * f, ex = Math.cos(th) * 0.06 * f, ez = Math.sin(th) * 0.06 * f; P.push(cx - ax + ex, y0, cz - az + ez, cx + ax + ex, y0, cz + az + ez, cx + ax + ex, y1, cz + az + ez, cx - ax + ex, y1, cz - az + ez); U.push(u0 + 1 / NC2, v0, u0, v0, u0, v1, u0 + 1 / NC2, v1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
                        for (const q of legs) { const b = PP.length / 3, x = cx + nx * q, z = cz + nz * q, w = 0.06; PP.push(x - w, 0, z - w, x + w, 0, z - w, x + w, 0, z + w, x - w, 0, z + w, x - w, y0, z - w, x + w, y0, z - w, x + w, y0, z + w, x - w, y0, z + w); PI.push(b, b + 1, b + 5, b, b + 5, b + 4, b + 1, b + 2, b + 6, b + 1, b + 6, b + 5, b + 2, b + 3, b + 7, b + 2, b + 7, b + 6, b + 3, b, b + 4, b + 3, b + 4, b + 7); } });
                    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
                    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const sm = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide, toneMapped: false })); sm.frustumCulled = false; scene.add(sm);
                    const g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(PP, 3)); g2.setIndex(PI); const pm = new T.Mesh(g2, new T.MeshBasicMaterial({ color: 0x8a8f96, side: T.DoubleSide })); tileAdd(pm, 1500);
                };
                if (window.R3D_WATER) {   // 한강 · 호수 (OSM 물 테두리 → 평평한 물 면)
                    waterAt(0, 0); const { G, X0, Z0, NX, NZ, S } = waterAt(null, null), wp = [];   // 물 칸 판에서 줄마다 이어진 칸을 네모 하나로 (모양 쪼개기가 실패해 구멍 나던 것)
                    const g = (ix, iz) => (ix >= 0 && iz >= 0 && ix < NX && iz < NZ ? G[iz * NX + ix] : 0), cx = (ix) => X0 + (ix + 0.5) * S, cz = (iz) => Z0 + (iz + 0.5) * S;
                    for (let iz = -1; iz < NZ; iz++) for (let ix = -1; ix < NX; ix++) {   // 칸 가운데 점 4개 사이 네모마다 물가를 비스듬히 자름 (계단 모양 대신)
                        const v = [g(ix, iz), g(ix + 1, iz), g(ix + 1, iz + 1), g(ix, iz + 1)], k = v[0] + v[1] + v[2] + v[3]; if (!k) continue;
                        if (k === 4) { let e = ix + 1; while (e + 1 < NX && (!TR || e - ix < 3) && g(e, iz) && g(e + 1, iz) && g(e + 1, iz + 1) && g(e, iz + 1)) e++; const x0 = cx(ix), x1 = cx(e), z0 = cz(iz), z1 = cz(iz + 1); wp.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0); ix = e - 1; continue; }
                        const C = [[cx(ix), cz(iz)], [cx(ix + 1), cz(iz)], [cx(ix + 1), cz(iz + 1)], [cx(ix), cz(iz + 1)]], P = [];
                        for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; if (v[q]) P.push(C[q]); if (v[q] !== v[r]) P.push([(C[q][0] + C[r][0]) / 2, (C[q][1] + C[r][1]) / 2]); }
                        for (let t = 1; t + 1 < P.length; t++) wp.push(P[0][0], 0, P[0][1], P[t + 1][0], 0, P[t + 1][1], P[t][0], 0, P[t][1]);
                    }
                    const wMat = GX.water(new T.MeshStandardMaterial({ color: M.night ? 0x060d16 : 0x1c3a48, roughness: 0.07, metalness: 0.35 }), M.night), TL = new Map();   // 1km 칸으로 나눠 화면 밖 · 먼 물은 안 그림
                    for (let t = 0; t < wp.length; t += 9) { const key = Math.floor(wp[t] / 1000) + "," + Math.floor(wp[t + 2] / 1000); if (!TL.has(key)) TL.set(key, []); const L = TL.get(key); for (let q = 0; q < 9; q++) L.push(wp[t + q]); }
                    let wm = null; for (const L of TL.values()) { const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(L, 3)); wg.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(L.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); wg.computeBoundingSphere(); wm = new T.Mesh(wg, wMat); wm.position.y = -0.05; wm.receiveShadow = true; scene.add(wm); (world3.cull || (world3.cull = [])).push([wm, 2400]); }
                }
                {   // 이름난 건물 모형 (실제 생김새를 흉내 낸 것 · 이름은 지어낸 것): 초고층 타워 · 평화의 문 · 호수 섬 성
                    const at = (nm) => (window.R3D_LM || []).find((v) => v[0] === nm), std = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 0.5, ...(o || {}) }), add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };
                    const tw = at("잠실 초고층 타워"); if (tw) {   // 실제 555m · 위로 갈수록 가늘어지는 네모 몸통 · 밤에 창 줄무늬
                        const wt = new T.CanvasTexture(cvs(64, 256, (g) => { const R2 = rngOf(77); g.fillStyle = "#000"; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 4) { g.fillStyle = R2() < 0.6 ? "#cfe0ff" : "#203048"; g.fillRect(0, y, 64, 2); } })); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(4, 8);
                        const H = 520, body = new T.CylinderGeometry(1, 1, H, 4, 40, true); body.rotateY(Math.PI / 4); const pa = body.attributes.position;
                        for (let i = 0; i < pa.count; i++) { const f = (pa.getY(i) + H / 2) / H, r = 31 * (1 - 0.8 * Math.pow(f, 1.6)); pa.setX(i, pa.getX(i) * r); pa.setZ(i, pa.getZ(i) * r); } body.computeVertexNormals();
                        add(new T.Mesh(body, std(0x9fb2c4, { metalness: 0.6, roughness: 0.18, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: M.night ? 0.55 : 0 })), tw[2], H / 2, tw[3]);
                        add(new T.Mesh(new T.ConeGeometry(4.5, 34, 4).rotateY(Math.PI / 4), std(0xc8d4de, { metalness: 0.7, roughness: 0.2 })), tw[2], H + 17, tw[3]);
                        const lamp = add(new T.Mesh(new T.SphereGeometry(2, 8, 6), new T.MeshBasicMaterial({ color: 0xff2020, toneMapped: false })), tw[2], H + 36, tw[3]); lamp.castShadow = false;
                        add(new T.Mesh(new T.BoxGeometry(90, 40, 70), std(0x8d97a2, { metalness: 0.3, roughness: 0.4 })), tw[2] - 75, 20, tw[3] + 25); }   // 옆 쇼핑몰 덩어리
                    const gt = at("올림픽공원 세계평화의문"); if (gt) {   // 기둥 위에 비스듬한 큰 날개 지붕 두 장
                        const wing = std(0xe8e4d8, { roughness: 0.6 }), pil = std(0x8a8478); for (const sd of [-1, 1]) { const w = add(new T.Mesh(new T.BoxGeometry(34, 1.6, 40), wing), gt[2] + sd * 17, 21, gt[3]); w.rotation.z = sd * 0.22; for (const z of [-14, 14]) add(new T.Mesh(new T.BoxGeometry(1.6, 18, 1.6), pil), gt[2] + sd * 6, 9, gt[3] + z); } }
                    const st = at("올림픽 주경기장"); if (st) {   // 타원 관중석 그릇 + 흰 지붕 띠 + 잔디 · 붉은 트랙
                        const bowl = new T.CylinderGeometry(1, 1.25, 36, 56, 1, true); bowl.scale(118, 1, 96); add(new T.Mesh(bowl, std(0xb8b4aa, { side: T.DoubleSide })), st[2], 18, st[3]);
                        const roof = new T.CylinderGeometry(1.3, 1.25, 4, 56, 1, true); roof.scale(118, 1, 96); add(new T.Mesh(roof, std(0xf2f2ee, { side: T.DoubleSide })), st[2], 37, st[3]);
                        const trk = new T.CircleGeometry(1, 48); trk.rotateX(-Math.PI / 2); trk.scale(112, 1, 90); add(new T.Mesh(trk, std(0xa84a3a)), st[2], 0.15, st[3]);
                        const fld = new T.CircleGeometry(1, 48); fld.rotateX(-Math.PI / 2); fld.scale(84, 1, 62); add(new T.Mesh(fld, std(0x3f7a34)), st[2], 0.25, st[3]); }
                    const nt = at("남산 전망 타워"); if (nt) {   // 낮은 언덕 + 가는 기둥 + 전망대 원반 + 안테나 (생김새만)
                        const nb = TR ? -4 : 45; if (!TR) add(new T.Mesh(new T.ConeGeometry(160, 45, 24), std(0x3a5a32)), nt[2], 22, nt[3]);   // 실제 땅 높이가 있으면 지어낸 언덕은 뺌
                        add(new T.Mesh(new T.CylinderGeometry(5, 8, 140, 16), std(0xe8e8e4)), nt[2], nb + 70, nt[3]);
                        add(new T.Mesh(new T.CylinderGeometry(16, 13, 18, 24), std(0xc8ccd4, { metalness: 0.4, roughness: 0.3, emissive: 0xffe0a0, emissiveIntensity: M.night ? 0.5 : 0 })), nt[2], nb + 140 + 9, nt[3]);
                        add(new T.Mesh(new T.CylinderGeometry(1.2, 2.5, 60, 8), std(0xd84040)), nt[2], nb + 158 + 30, nt[3]); }
                    const cs = at("호수 섬 놀이공원"); if (cs) {   // 하얀 성: 탑 여러 개 + 파란 원뿔 지붕
                        const wl = std(0xf2f0ea), rf = std(0x2f68c8, { roughness: 0.4 }); [[0, 0, 7, 48], [-14, 6, 4, 30], [13, 5, 4, 32], [-6, -12, 3.5, 26], [8, -11, 3.5, 24], [0, 14, 5, 22]].forEach(([dx, dz, r, h]) => { add(new T.Mesh(new T.CylinderGeometry(r, r * 1.1, h, 12), wl), cs[2] + dx, h / 2, cs[3] + dz); add(new T.Mesh(new T.ConeGeometry(r * 1.35, r * 3, 12), rf), cs[2] + dx, h + r * 1.5, cs[3] + dz); });
                        add(new T.Mesh(new T.BoxGeometry(30, 14, 22), wl), cs[2], 7, cs[3]); }
                }
                if (window.R3D_ALLEY || window.R3D_BG) {   // 동네 골목 · 동네 건물 (OSM · 보이기만 함): 1km 칸을 차 가까이 갈 때 만들고 멀어지면 지움 (처음에 전부 만들지 않음)
                    const RT = world3.root || scene, AL = window.R3D_ALLEY || {}, BG = window.R3D_BG || {};
                    const am = GX.road({ plain: true, wet: M.wet, mat: { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } });
                    const bm = GX.boxWin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), M.night), PAL = [0xd8d2c4, 0xc9b9a0, 0xb8bcc2, 0xe2ddd2, 0xa89c8c, 0xcfd6dc].map((c) => new T.Color(c)), dk = M.night ? 0.6 : 1;
                    const mkAlley = (key) => { if (!AL[key]) return null; const P = [], I = [];
                        for (const w of AL[key].split(";")) { const big = w[0] === "t", tk = (big ? w.slice(1) : w).split(" "), hw = big ? 3.5 : 2.6; let x = 0, z = 0; const Q = tk.map((t, i) => { const [a, b] = t.split(",").map(Number); if (i) { x += a; z += b; } else { x = a; z = b; } return [x, z]; });
                            for (let i = 0; i < Q.length - 1; i++) { const [X0, Z0] = Q[i], [X1, Z1] = Q[i + 1], L = Math.hypot(X1 - X0, Z1 - Z0) || 1, nx = -(Z1 - Z0) / L * hw, nz = (X1 - X0) / L * hw, ns = TR ? Math.ceil(L / 20) : 1; for (let q = 0; q < ns; q++) { const x0 = X0 + (X1 - X0) * q / ns, z0 = Z0 + (Z1 - Z0) * q / ns, x1 = X0 + (X1 - X0) * (q + 1) / ns, z1 = Z0 + (Z1 - Z0) * (q + 1) / ns, v = P.length / 3;   // 땅을 따라 굽게 20m 씩 나눔
                                P.push(x0 + nx, 0.02, z0 + nz, x0 - nx, 0.02, z0 - nz, x1 + nx, 0.02, z1 + nz, x1 - nx, 0.02, z1 - nz); I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } } }
                        if (!P.length) return null; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(P.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); g.computeBoundingSphere();
                        const m = new T.Mesh(g, am); m.receiveShadow = true; m.renderOrder = 1; m.userData.far = 900; return m; };
                    const mkBg = (key) => { if (!BG[key]) return null; const P = [], C = [], I = [], AB = [], [kx, kz] = key.split(",").map(Number), ox = kx * 1000, oz = kz * 1000;   // 자리는 칸 모서리에서 잰 값
                        for (const t of BG[key].split(";")) { const [rx, rz, w, d, a100, h] = t.split(",").map(Number), cx = ox + rx, cz = oz + rz, a = a100 / 100, ca = Math.cos(a), sa = Math.sin(a), hw = w / 2, hd = d / 2, col = PAL[(((cx * 7 + cz * 13) % 6) + 6) % 6];
                            const cn = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + u * ca - v * sa, cz + u * sa + v * ca]), b0 = TR ? Math.min(hq(cx, cz), ...cn.map((c) => hq(c[0], c[1]))) : 0, y0 = TR ? b0 - 1 : 0, y1 = b0 + h; for (let q = 0; q < 20; q++) AB.push(b0);
                            for (let k = 0; k < 4; k++) { const A = cn[k], B = cn[(k + 1) % 4], v = P.length / 3, f = (k % 2 ? 0.82 : 0.95) * dk; P.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1]); for (let q = 0; q < 4; q++) C.push(col.r * f, col.g * f, col.b * f); I.push(v, v + 2, v + 1, v, v + 3, v + 2); }
                            const v = P.length / 3; for (const [x, z] of cn) { P.push(x, y1, z); C.push(col.r * 0.75 * dk, col.g * 0.75 * dk, col.b * 0.75 * dk); } I.push(v, v + 2, v + 1, v, v + 3, v + 2); }
                        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("aB", new T.Float32BufferAttribute(AB, 1)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
                        const m = new T.Mesh(g, bm); m.userData.dr = 1; m.userData.far = 800; m.castShadow = st.q > 1; m.receiveShadow = true; return m; };
                    // 땅 (1km 칸 · 25m 그물) + 산의 나무
                    const DIP = new Set(), RDC = new Set(); if (TR) for (const e of NETC.E) for (let i = 0; i < e.pts.length; i++) { const p = e.pts[i], y = p[2] || 0, a = Math.floor(p[0] / 25), b = Math.floor(p[1] / 25); if (y > -7.6 && y < -0.3) for (const u of [-6, 6]) for (const v of [-6, 6]) DIP.add(Math.floor((p[0] + u) / 25) + "," + Math.floor((p[1] + v) / 25)); if (y > -8) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) RDC.add((a + u) + "," + (b + v)); }
                    const gc0 = new T.Color(M.grass), gcF = new T.Color(M.night ? 0x1b2a1a : 0x47602f), tG = (() => { const g = new T.IcosahedronGeometry(1, 1), a = g.attributes.position, n = new Float32Array(a.count * 3), c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 0.86 + 0.24 * Math.abs(Math.sin(x * 9.1 + y * 5.3) * Math.cos(z * 7.7 - y * 3.1)), l = 0.42 + 0.58 * clamp((y + 0.8) / 1.5, 0, 1); a.setXYZ(i, x * k, y * k, z * k); n.set([x, y, z], i * 3); c.set([l, l, l], i * 3); } g.setAttribute("normal", new T.BufferAttribute(n, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3)); return g; })(), tM = new T.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), TC = (M.night ? [0x1f3320, 0x2a3c22, 0x4a3420, 0x34401f] : [0x3d5c30, 0x4d6a34, 0x7c6a3a, 0x5f6a34]).map((c) => new T.Color(c));
                    const mkTer = (key) => { if (!TR) return []; const [kx, kz] = key.split(",").map(Number), N = 40, P = [], C = [], Nn = [], I = [], FR = [], occ = new Set(), c = new T.Color(), R2 = rngOf(kx * 7919 + kz * 104729 + 5);
                        if (BG[key]) for (const t of BG[key].split(";")) { const v = t.split(",").map(Number); for (const a of [-9, 9]) for (const b of [-9, 9]) occ.add(Math.floor((kx * 1000 + v[0] + a) / 25) + "," + Math.floor((kz * 1000 + v[1] + b) / 25)); }
                        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = kx * 1000 + i * 25, z = kz * 1000 + j * 25, wet = waterAt(x, z), h = hq(x, z), l = Math.hypot(HGX, 1, HGZ), sl = Math.hypot(HGX, HGZ), f = wet ? 0 : Math.max(clamp((sl - 0.09) / 0.12, 0, 1), clamp((h - 70) / 40, 0, 1)); P.push(x, h - (wet ? 2.6 : 0.35), z); Nn.push(-HGX / l, 1 / l, -HGZ / l); c.copy(gc0).lerp(gcF, f); C.push(c.r, c.g, c.b); FR.push(f); }
                        const TL = [[], [], [], []]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, ck = (kx * 40 + i) + "," + (kz * 40 + j); if (!DIP.has(ck)) I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
                            if (FR[a] > 0.5 && FR[a + N + 2] > 0.4 && !RDC.has(ck) && !occ.has(ck)) { const K = (j < 20 ? 0 : 2) + (i < 20 ? 0 : 1); for (let q = 0; q < 3; q++) TL[K].push([kx * 1000 + (i + (q + R2()) / 3) * 25, kz * 1000 + (j + R2()) * 25, 3.6 + R2() * 3.2]); } }
                        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Nn, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere();
                        const m = new T.Mesh(g, TXC.gnd); m.userData.dr = 1; m.userData.far = 900; m.receiveShadow = true; const out = [m];
                        for (const L of TL) if (L.length) { const im = new T.InstancedMesh(tG, tM, L.length), m4 = new T.Matrix4(), q4 = new T.Quaternion(), up = new T.Vector3(0, 1, 0); L.forEach(([x, z, w], k) => { m4.compose(new T.Vector3(x, hq(x, z) + w * 0.75, z), q4.setFromAxisAngle(up, R2() * 6.28), new T.Vector3(w, w * (1 + R2() * 0.35), w)); im.setMatrixAt(k, m4); im.setColorAt(k, c.copy(TC[Math.floor(R2() * 4)]).multiplyScalar(0.8 + R2() * 0.4)); }); im.computeBoundingSphere(); im.receiveShadow = true; im.userData.dr = 1; im.userData.far = 480; im.userData.keep = 1; out.push(im); }
                        return out; };
                    if (TR) {   // 먼 산줄기 (북한산 · 관악산 · 남산 …): 안개 너머 실루엣 — 200m 그물 한 덩어리
                        const q = 8, nx = Math.floor((TR.nx - 1) / q) + 1, nz = Math.floor((TR.nz - 1) / q) + 1, P = new Float32Array(nx * nz * 3), I = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; P[k * 3] = TR.x0 + i * q * 25; P[k * 3 + 1] = TR.H[j * q * TR.nx + i * q]; P[k * 3 + 2] = TR.z0 + j * q * 25; if (i && j && Math.max(P[k * 3 + 1], P[(k - 1) * 3 + 1], P[(k - nx) * 3 + 1], P[(k - nx - 1) * 3 + 1]) > 25) I.push(k - nx - 1, k - 1, k - nx, k - nx, k - 1, k); }
                        const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const hz = new T.Color(M.fog), mc = M.night ? hz.clone().multiplyScalar(0.3) : hz.clone().lerp(new T.Color(0x3d5a48), 0.62);
                        const fm = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { a: { value: hz }, b: { value: mc }, n: { value: M.fogF * 0.95 }, d: { value: M.night ? 0 : 1 } }, vertexShader: "varying vec3 w; varying vec3 m; varying float e; void main(){ w = position; m = normal; vec4 v = modelViewMatrix * vec4(position, 1.); e = length(v.xyz); gl_Position = projectionMatrix * v; }",
                            fragmentShader: "varying vec3 w; varying vec3 m; varying float e; uniform vec3 a; uniform vec3 b; uniform float n; uniform float d; void main(){ if (e < n) discard; float h = smoothstep(18., 95., w.y) * smoothstep(n, n * 1.9, e) * (1. - .6 * smoothstep(1500., 15000., e)); if (h < .01) discard; float l = mix(1., .82 + .36 * dot(normalize(m), normalize(vec3(-.5, .4, .6))), d); gl_FragColor = vec4(mix(a, b * l, h), 1.); }" }));
                        fm.frustumCulled = false; fm.renderOrder = -9; fm.material.depthWrite = false; fm.material.depthTest = false; fm.material.side = T.FrontSide; fm.userData.dr = 1; RT.add(fm); }
                    const LT = new Map(), cull = world3.cull || (world3.cull = []), dC = (kx, kz, x, z) => Math.hypot(Math.max(kx * 1000 - x, 0, x - kx * 1000 - 1000), Math.max(kz * 1000 - z, 0, z - kz * 1000 - 1000));
                    const tiles = (x, z, max) => { const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000); let n = 0;
                        for (let dx = -1; dx <= 1 && n < max; dx++) for (let dz = -1; dz <= 1 && n < max; dz++) { const key = (tx + dx) + "," + (tz + dz); if (LT.has(key) || dC(tx + dx, tz + dz, x, z) > 950) continue; const ms = [mkAlley(key), mkBg(key), ...mkTer(key)].filter(Boolean); for (const m of ms) { drape(m); RT.add(m); cull.push([m, m.userData.far]); } LT.set(key, ms); n++; }
                        for (const [key, ms] of LT) { const [kx, kz] = key.split(",").map(Number); if (dC(kx, kz, x, z) < 1700) continue; for (const m of ms) { RT.remove(m); if (m.userData.keep) m.dispose(); else m.geometry.dispose(); const i = cull.findIndex((c) => c[0] === m); if (i >= 0) cull.splice(i, 1); } LT.delete(key); } };
                    const p0 = NETC.E[netFe(map)].C.pts[0]; tiles(p0[0], p0[1], 99);
                    const st0 = world3.stream; let tk2 = 0; world3.stream = (x, z, dt) => { if (st0) st0(x, z, dt); if (++tk2 % 20 === 0) tiles(x, z, 1); };   // 약 1/3초마다 한 칸씩
                }
                const USED = {};
                boards(lmNear().map((m) => ({ ...m, t: m.name + (m.d > 60 ? `  ${Math.round(m.d / 10) * 10}m` : ""), col: { s: "#2a6ad8", l: "#a8642a", p: "#2a8a4a", h: "#22909a" }[m.kind] })), 2.2, 3.3, 4.4, 2.6, [-1.8, 1.8]);   // 이름난 곳 안내판 (역 · 유적 · 공원 · 병원 등 · OSM)
                {   // 가게 건물: 실제 가게 자리(OSM)에 1층짜리 가게를 세움 — 앞면에 간판 · 진열창 · 문 (이름은 지어낸 것, 실제 상표 아님)
                    const L0 = shopNear(), keyOf2 = (m) => m.col + m.t, uniq = [...new Map(L0.map((m) => [keyOf2(m), m])).values()], slot = new Map(uniq.map((m, k) => [keyOf2(m), k])), NCOL = 16, rows = Math.ceil(uniq.length / NCOL);
                    const draw = (em) => cvs(NCOL * (em ? 96 : 192), rows * (em ? 48 : 96), (g) => { g.scale(em ? 0.375 : 0.75, em ? 0.375 : 0.75); g.textAlign = "center"; g.textBaseline = "middle"; uniq.forEach((m, k) => { const x = (k % NCOL) * 256, y = Math.floor(k / NCOL) * 128;
                        g.fillStyle = em ? "#000" : "#d6d1c6"; g.fillRect(x, y, 256, 128); g.fillStyle = m.col; g.fillRect(x + 4, y + 6, 248, 36);
                        g.fillStyle = "#fff"; const t = m.t; let fs = 28; g.font = `bold ${fs}px sans-serif`; while (g.measureText(t).width > 232 && fs > 12) { fs -= 2; g.font = `bold ${fs}px sans-serif`; } g.fillText(t, x + 128, y + 25);
                        if (!em) { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x + 4, y + 42, 248, 5); g.fillStyle = "#2a2e36"; g.fillRect(x + 10, y + 52, 168, 70); g.fillRect(x + 186, y + 50, 58, 76); g.fillStyle = "#8a8478"; g.fillRect(x, y + 122, 256, 6); }
                        g.fillStyle = em ? "#ffdf9c" : "#6a7c8c"; g.fillRect(x + 14, y + 56, 160, 62); g.fillStyle = em ? "#d8b878" : "#566874"; g.fillRect(x + 190, y + 54, 50, 70);
                        if (!em) { g.fillStyle = "#2a2e36"; g.fillRect(x + 93, y + 56, 3, 62); g.fillRect(x + 214, y + 54, 2, 70); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x + 20, y + 60, 30, 54); } }); });
                    const P = [], U = [], I = [], BP = [], BI = [], WP = [], WU = [], WI = [], quad = (A, a, b, c, d) => { const k = A.length / 3; A.push(...a, ...b, ...c, ...d); return k; };
                    const BUSY = {}, free = (k, s0, s1) => !(BUSY[k] || []).some(([a0, a1]) => s0 < a1 && s1 > a0), take = (k, s0, s1) => (BUSY[k] || (BUSY[k] = [])).push([s0, s1]);
                    for (const m of L0.slice().sort((x, y) => (x.front < 0) - (y.front < 0))) {   // 실제 건물 크기를 아는 가게 먼저, 모르는 가게(업종별 기본 크기)는 빈 자리로 밀어 넣음
                        const C2 = NETC.E[m.e].C, sdI = m.sd > 0 ? 1 : 0, hw2 = NETC.E[m.e].w / 2, key = m.e + ":" + m.sd, W2 = m.w / 2, H = m.h; let sc = clamp(m.s, 40, C2.L - 40), tries = 0;
                        if (m.front < 0) { while (!free(key, sc - W2 - 0.4, sc + W2 + 0.4) && tries++ < 10) sc += 4; if (!free(key, sc - W2 - 0.4, sc + W2 + 0.4) || sc > C2.L - 40) continue; }
                        const f0 = m.front < 0 ? hw2 + 6.5 : Math.max(hw2 + 3.8, m.slab ? m.front - m.dp : m.front), f1 = f0 + m.dp, i = clamp(Math.floor(sc / STEP), 0, C2.n - 2), tt = sc / STEP - i;
                        if (C2.lim[sdI][i] < f1 + 2) continue; take(key, sc - W2, sc + W2);
                        const px = C2.pts[i][0] + (C2.pts[i + 1][0] - C2.pts[i][0]) * tt, pz = C2.pts[i][1] + (C2.pts[i + 1][1] - C2.pts[i][1]) * tt, th = C2.th[i], nx = -Math.sin(th) * m.sd, nz = Math.cos(th) * m.sd, ux = -nz, uz = nx;   // n = 길에서 멀어지는 쪽 · u = 길에서 가게를 볼 때 오른쪽
                        const k = slot.get(keyOf2(m)), u0 = (k % NCOL) / NCOL, v1 = 1 - Math.floor(k / NCOL) / rows, v0 = v1 - 1 / rows, vb0 = v1 - (42 / 128) / rows, vb1 = v1 - (5 / 128) / rows, pt2 = (a, d, y) => [px + ux * a + nx * d, y, pz + uz * a + nz * d];
                        const face = (a0, a1, d, y0, y1, band) => { const q = quad(P, pt2(a0, d, y0), pt2(a1, d, y0), pt2(a1, d, y1), pt2(a0, d, y1)); U.push(u0, band ? vb0 : v0, u0 + 1 / NCOL, band ? vb0 : v0, u0 + 1 / NCOL, band ? vb1 : v1, u0, band ? vb1 : v1); I.push(q, q + 1, q + 2, q, q + 2, q + 3); };   // 가게 앞면 그림 (band = 간판 띠만)
                        const wallq = (A, B, y0, y1) => { const q = quad(WP, [A[0], y0, A[2]], [B[0], y0, B[2]], [B[0], y1, B[2]], [A[0], y1, A[2]]), L = Math.hypot(B[0] - A[0], B[2] - A[2]) / 16, h = (y1 - y0) / 6.4; WU.push(0, 0, L, 0, L, h, 0, h); WI.push(q, q + 1, q + 2, q, q + 2, q + 3); };   // 창문 있는 벽 (16m × 6.4m 무늬 반복)
                        const plain = (a, b2, c, d) => { const q = quad(BP, a, b2, c, d); BI.push(q, q + 1, q + 2, q, q + 2, q + 3); };
                        const box = (a0, a1, d0, d1, y0, y1, win) => { const c = [pt2(a0, d0, 0), pt2(a1, d0, 0), pt2(a1, d1, 0), pt2(a0, d1, 0)]; for (let e = 0; e < 4; e++) { const A = c[e], B = c[(e + 1) % 4]; if (win) wallq(A, B, y0, y1); else plain([A[0], y0, A[2]], [B[0], y0, B[2]], [B[0], y1, B[2]], [A[0], y1, A[2]]); } plain(pt2(a0, d0, y1), pt2(a1, d0, y1), pt2(a1, d1, y1), pt2(a0, d1, y1)); };
                        if (m.cat === "g" && !m.slab) {   // 주유소: 기둥 위 넓은 지붕(앞 테에 간판) + 주유기 + 뒤쪽 작은 가게
                            const cw = Math.max(6, W2), d0 = f0, d1 = f0 + 8; box(-cw, cw, d0, d1, 4.9, 5.5, false); face(-cw, cw, d0 - 0.03, 4.9, 5.5, true);
                            for (const a of [-cw + 1.2, cw - 1.2]) { box(a - 0.25, a + 0.25, d0 + 3.7, d0 + 4.3, 0, 4.9, false); box(a - 0.45, a + 0.45, d0 + 2.2, d0 + 2.9, 0, 1.6, false); }
                            box(-3.2, 3.2, d1 + 0.5, d1 + 4.5, 0, 3.4, false); face(-3.2, 3.2, d1 + 0.47, 0, 3.4, false); continue; }
                        const HS = Math.min(H, 4.4), tall = H > 6;   // HS = 가게 앞면 그림 높이
                        face(-W2, W2, f0, 0, HS, false);
                        const c0 = pt2(-W2, f0, 0), c1 = pt2(W2, f0, 0), c2 = pt2(W2, f1, 0), c3 = pt2(-W2, f1, 0);
                        for (const [A, B] of [[c1, c2], [c2, c3], [c3, c0]]) { if (tall) wallq(A, B, 0, H); else plain([A[0], 0, A[2]], [B[0], 0, B[2]], [B[0], H, B[2]], [A[0], H, A[2]]); }
                        plain(pt2(-W2, f0, H), pt2(W2, f0, H), pt2(W2, f1, H), pt2(-W2, f1, H));
                        if (H > HS + 0.1) { if (tall) { const top = /[dv]/.test(m.cat) ? 2.6 : 0; wallq(c0, c1, HS, H - top); if (top) { plain([c0[0], H - top, c0[2]], [c1[0], H - top, c1[2]], [c1[0], H, c1[2]], [c0[0], H, c0[2]]); const sw = Math.min(W2 - 0.6, 7); face(-sw, sw, f0 - 0.04, H - 2.3, H - 0.3, true); } }   // 백화점 · 영화관: 건물 꼭대기에 큰 간판
                            else plain([c0[0], HS, c0[2]], [c1[0], HS, c1[2]], [c1[0], H, c1[2]], [c0[0], H, c0[2]]); }
                    }
                    if (P.length) { const t1 = new T.CanvasTexture(draw(false)), t2 = new T.CanvasTexture(draw(true)); t1.colorSpace = t2.colorSpace = T.SRGBColorSpace; t1.anisotropy = t2.anisotropy = 8;
                        const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const fm = new T.Mesh(g, new T.MeshStandardMaterial({ map: t1, emissiveMap: t2, emissive: 0xffffff, emissiveIntensity: M.night ? 1 : 0.08, roughness: 0.8, side: T.DoubleSide })); tileAdd(fm, 1800);
                        const g2 = new T.BufferGeometry(); g2.setAttribute("position", new T.Float32BufferAttribute(BP, 3)); g2.setIndex(BI); g2.computeVertexNormals(); const bm2 = new T.Mesh(g2, new T.MeshStandardMaterial({ color: 0xa9a59c, roughness: 0.9, side: T.DoubleSide })); tileAdd(bm2, 1800); world3.shops = P.length / 12;
                        if (WP.length) { const wt = (em) => { const t = new T.CanvasTexture(cvs(256, 128, (g) => { const R2 = rngOf(4242); g.fillStyle = em ? "#000" : "#b9b5aa"; g.fillRect(0, 0, 256, 128); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const lit = R2() < 0.35; g.fillStyle = em ? (lit ? "#ffdf9c" : "#000") : "#46525e"; g.fillRect(x * 64 + 12, y * 64 + 14, 40, 30); if (!em) { g.fillStyle = "#8e8a80"; g.fillRect(x * 64 + 10, y * 64 + 44, 44, 3); } } })); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
                            const g3 = new T.BufferGeometry(); g3.setAttribute("position", new T.Float32BufferAttribute(WP, 3)); g3.setAttribute("uv", new T.Float32BufferAttribute(WU, 2)); g3.setIndex(WI); g3.computeVertexNormals(); const wm = new T.Mesh(g3, new T.MeshStandardMaterial({ map: wt(false), emissiveMap: wt(true), emissive: 0xffffff, emissiveIntensity: M.night ? 0.9 : 0, roughness: 0.9, side: T.DoubleSide })); wm.frustumCulled = false; scene.add(wm); } }
                }
                for (const c of [...scene.children]) if (!PRE.has(c)) drape(c); }
            else addCourse(C, { first: true });
            fitFar();
            // 비 · 먼지 입자
            world = { C, M, map, sun, sunOff, sky, ...world3 };
            if (M.rain || M.snow) { world.rain = GX.fall(M); scene.add(world.rain); }
            const puffTex = new T.CanvasTexture(cvs(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.5, "rgba(255,255,255,.4)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }));   // 연기·먼지: 둥글고 부드러운 뭉치
            { const N = 320, g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3).fill(-9999), 3)); world.dust = new T.Points(g, new T.PointsMaterial({ color: M.wet ? (M.night ? 0x6d7788 : 0xc6ced8) : /now$/.test(M.surf) ? (M.night ? 0x8b95aa : 0xf4f8ff) : { dirt: 0xd89a58, sand: 0xd9a878 }[M.surf] || 0xb8b0a0, size: M.wet ? 1.15 : 1.5, map: puffTex, transparent: true, opacity: M.wet ? 0.42 : /now$/.test(M.surf) ? 0.62 : 0.5, depthWrite: false })); GX.puff(world.dust.material); g.setAttribute("aL", new T.BufferAttribute(new Float32Array(N), 1)); world.dustP = Array.from({ length: N }, () => ({ life: 0, x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0 })); world.dustI = 0; world.dust.frustumCulled = false; scene.add(world.dust); }
            { const N = 260, g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3).fill(-9999), 3)); world.smoke = new T.Points(g, new T.PointsMaterial({ color: 0xe8e8ec, size: 2.0, map: puffTex, transparent: true, opacity: M.night ? 0.3 : 0.5, depthWrite: false })); GX.puff(world.smoke.material); g.setAttribute("aL", new T.BufferAttribute(new Float32Array(N), 1)); world.smokeP = Array.from({ length: N }, () => ({ life: 0, x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0 })); world.smokeI = 0; world.smoke.frustumCulled = false; scene.add(world.smoke); }
            { const N = 700, im = new T.InstancedMesh(new T.PlaneGeometry(0.32, 0.7).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: /now$/.test(M.surf) ? (M.night ? 0x39434f : 0x8fa2bd) : 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false }), N); const z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, z); im.frustumCulled = false; scene.add(im); world.skid = im; world.skidI = 0; }
            // 바퀴 자국 (눈 · 흙 · 모래 · 자갈길): 지나간 자리에 고무 무늬가 파인 자국이 이어짐
            { const tc = { snow: M.night ? 0x5a677c : 0x93a8c6, tougeSnow: 0x5a677c, dirt: 0x4a3018, sand: 0x8a5230, gravel: 0x4c463c }[M.surf]; if (tc !== undefined) { const N = 1500, im = new T.InstancedMesh(new T.PlaneGeometry(0.34, 1.12).rotateX(-Math.PI / 2), GX.trackMat(tc, M.night), N), z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, z); im.frustumCulled = false; im.receiveShadow = true; scene.add(im); world.trk = im; world.trkI = 0; } }
            // 가로등 빛줄기 (비 · 눈 · 안개 · 도시 밤): 가까운 14개만
            if (M.night && world.lamps && (map.free || world.lamps.length)) { const im = new T.InstancedMesh(GX.beamGeo().clone(), GX.beamMat(0xffc27a, M.rain || M.snow || M.fogF < 150 ? 0.32 : 0.13, M), 14); im.count = 0; im.frustumCulled = false; im.renderOrder = 4; (world.root || scene).add(im); world.lampB = im; }
            // 헤드라이트 (밤)
            if (M.night) { const sl = new T.SpotLight(0xfff0d0, 900, 110, 0.42, 0.55, 1.6); sl.target = new T.Object3D(); scene.add(sl); scene.add(sl.target); world.head = sl; if (map.mode === "touge" && !map.ghost) { const s2 = new T.SpotLight(0xfff0d0, 600, 80, 0.42, 0.55, 1.6); s2.target = new T.Object3D(); scene.add(s2); scene.add(s2.target); world.head2 = s2; } const pl = new T.PointLight(0xb0c0ff, 25, 14, 1.5); scene.add(pl); world.carLight = pl; }   // 내 차가 보이게 위에서 약한 빛
        }
        const START_S = 70;
        const cpS = (C) => [1, 2, 3].map((k) => START_S + (C.L - 12 - START_S) * k / 4);   // 고갯길 · 랠리 중간 체크포인트 3곳 (코스를 4등분)
        const simCache = {};
        function simGhost(C, lvl, gr, key) {
            const ck = key + "." + lvl + "." + gr; if (simCache[ck]) return simCache[ck];
            const m = MEDAL[lvl], d = [], dt = 0.05, mv = m.v * (C.map.city ? 1.5 : 1), vd = C.map.city ? mv * 1.33 : 40; let s = START_S - 2, v = 0, t = 0, n = 0;
            while (s < C.L - 12 && t < 1800) { if (n++ % 4 === 0) d.push(Math.round(s * 10) / 10, 0, 0); let kmax = 0; for (let a = 0; a <= 60; a += 6) kmax = Math.max(kmax, Math.abs(at(C, s + a).k)); const sg = C.slope ? clamp((at(C, s + 5).y - at(C, s - 5).y) / 10, -0.2, 0.2) : 0, vt = Math.min(mv * (1 - sg * 1.2), kmax > 1e-4 ? Math.sqrt(m.k * gr / kmax) : 99); v += clamp(vt - v, -14 * dt, Math.max(0.5 * dt, 7.5 * dt * (1 - v / vd) - 9.8 * sg * dt)); s += v * dt; t += dt; }
            d.push(Math.round(s * 10) / 10, 0, 0); return (simCache[ck] = { t, dt: 0.2, d, medal: lvl });
        }

        // ---------------------------------------------------- 자유 드라이브 (밤 드라이브): 갈림길에서 길 고르기
        let FREE0 = null;
        function freeInit(map) {
            if (!netCourses()) throw new Error("도로망 자료(seoul3d.js)가 없습니다");
            const fe = netFe(map);
            const cur = { id: fe, d: 1 }, F = { map, cur, t0: 0, off: 0, zp: false, lock: false, dist: 0, msgT: 0, done: 0, jobT: 0, job: null };
            freeJob(F, netEnd(cur)); F.nxt = freePick(F); FREE0 = F; ROAD_W = 15; ROAD_LN = 4; return netChain(F);
        }
        const JOBS = ["야식 치킨", "생일 케이크", "꽃다발", "서류 봉투", "따뜻한 국밥", "새벽 빵 상자", "수리 맡긴 라디오", "잠든 강아지 인형", "김밥 열 줄", "우산 세 개", "필름 카메라", "편지 한 통"];
        function netDist(to) {   // 목적지 교차점까지 길 따라 거리
            const n = NETC.N.nodes.length, d = new Array(n).fill(Infinity), G = NETC.G || (NETC.G = (() => { const g = Array.from({ length: n }, () => []); for (const e of NETC.E) { g[e.a].push([e.b, e.C.L]); g[e.b].push([e.a, e.C.L]); } return g; })()), hp = [[0, to]]; d[to] = 0;   // 가까운 교차점부터 넓혀 감
            while (hp.length) { const [w, u] = hp[0], z = hp.pop(); if (hp.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[c][0] >= z[0]) break; hp[i] = hp[c]; i = c; } hp[i] = z; }
                if (w > d[u]) continue; for (const [v, L] of G[u]) if (w + L < d[v]) { d[v] = w + L; let i = hp.length; hp.push(null); for (; i > 0;) { const q = (i - 1) >> 1; if (hp[q][0] <= d[v]) break; hp[i] = hp[q]; i = q; } hp[i] = [d[v], v]; } }
            return d;
        }
        function freeJob(F, from) {   // 새 배달: 길 따라 1.5km 넘게 떨어진 교차점 가운데 하나 (없으면 가장 먼 곳)
            // 첫 세 건은 1.5~3.5km, 그 뒤로는 2~6km (전에는 도시 끝까지라 평균 15km)
            const d0 = netDist(from), ids = d0.map((_, i) => i).filter((i) => isFinite(d0[i]) && i !== from), [lo, hi] = F.done < 3 ? [1500, 3500] : [2000, 6000], ce = NETC.E[F.cur.id], bk = netDist(F.cur.d > 0 ? ce.a : ce.b), ok = ids.filter((i) => d0[i] > lo && d0[i] < hi), fw = ok.filter((i) => bk[i] + ce.C.L > d0[i] + 1), far = fw.length ? fw : ok;   // 유턴 없이 갈 수 있는 곳을 먼저
            const node = far.length ? far[Math.floor(Math.random() * far.length)] : ids.sort((a, b) => Math.abs(d0[a] - hi) - Math.abs(d0[b] - hi))[0];
            const near = NETC.E.filter((e) => e.a === node || e.b === node).map((e) => e.name), nm = [...new Set(near)];
            const nd0 = NETC.N.nodes[node], lm = lmNear().map((m) => [Math.hypot(m.x - nd0[0], m.z - nd0[1]), m.name]).sort((a, b) => a[0] - b[0])[0];
            const km = d0[node] / 1000 + 0.4, lim = Math.round(25 + km * 62); F.job = { node, km, lim, left: lim, hp: 100, tip: 0, d: netDist(node), item: JOBS[Math.floor(Math.random() * JOBS.length)], name: lm && lm[0] < 350 ? `${lm[1]} 근처` : nm.length > 1 ? `${nm[0]} · ${nm[1]} 만나는 곳` : `${nm[0]} 끝` };
        }
        function freePick(F) {   // 다음 길: 길 안내(목적지까지 가장 가까운 길)에서 Z/X 로 왼쪽·오른쪽 옮긴 것
            const o = netOpts(F.cur), cost = (c) => NETC.E[c.id].C.L + F.job.d[netEnd(c)]; let g = 0; o.forEach((c, k) => { if (cost(c) < cost(o[g])) g = k; });
            F.guide = o[g]; return o[clamp(g + F.off, 0, o.length - 1)];
        }
        function freeTick(R, dt) {
            const F = R.free, me = R.me;
            F.dist += me.v * dt; if (F.msgT > 0) F.msgT -= dt; if (F.jobT > 0) F.jobT -= dt;
            const zx = (keys.x ? 1 : 0) - (keys.z ? 1 : 0); if (zx && !F.zp && !F.lock) { const n = netOpts(F.cur).length, g = netOpts(F.cur).findIndex((c) => c.id === F.guide.id && c.d === F.guide.d); F.off = clamp(g + F.off + zx, 0, n - 1) - g; } F.zp = !!zx;
            if (!F.lock) {
                const nx = freePick(F);
                if (nx.id !== F.nxt.id || nx.d !== F.nxt.d) { F.nxt = nx; R.C = netChain(F); for (const c of R.ai) if (c.s > F.sJ - 10) c.s = -999; }   // 갈림길 앞까지는 같은 길이라 s 는 그대로
                if (me.s > Math.min(F.sJ - 35, F.safe)) F.lock = true;
            }
            ROAD_W = NETC.E[(me.s < F.sJ ? F.cur : F.nxt).id].w;   // 지금 달리는 길의 실제 폭 (15m 또는 11m)
            const lanes = (sd, ln) => sd * (ROAD_W >= 15 ? (ln ? 5.6 : 1.9) : 2.75);
            for (const c of R.ai) {
                if (c.opp) {   // 마주 오는 차 (반대 차로 = 길 왼쪽 절반): 앞쪽 멀리서 나와 내 쪽으로 옴 · 지나치면 다시 앞에서
                    if (c.s > -100) {
                        let vt = c.vmax; for (const o of R.ai) if (o !== c && o.opp && o.ln === c.ln && o.s > -100) { const g = c.s - o.s; if (g > 0 && g < 8 + c.v * 1.3) vt = Math.min(vt, Math.max(0, o.v + (g - 7) * 0.6)); }
                        if (c.stopT > 0) { c.stopT -= dt; vt = 0; c.v = 0; if (c.stopT <= 0 && Math.abs(c.s - me.s) < 9 && Math.abs(c.lat - me.lat) < 2) c.s = -999; }   // 부딪히면 멈춰 섬 · 길을 안 비켜 주면 잠시 뒤 사라짐
                        c.brk = vt < c.v - 0.8; c.v += clamp(vt - c.v, -14 * dt, 5 * dt); if (c.s > -100) c.s -= c.v * dt; c.lat = lanes(-1, c.ln); if (c.s < me.s - 60 || c.s < 5) c.s = -999;
                        if (c.s > -100 && Math.abs(c.s - me.s) < 4.3 && Math.abs(c.lat - me.lat) < 1.9) { const sg = c.s >= me.s ? 1 : -1; if (sg > 0 && me.v > 2) { if (R.hitCd <= 0) { AUD.fx.hit(1); R.hitCd = 0.9; R.shake = 0.7; } me.v *= 0.1; } me.s = c.s - sg * 4.3; if (!(c.stopT > 0)) c.stopT = 2.5; c.v = 0; me.yaw = 0; me.lat += (me.lat < 1.9 ? 3.5 : -3.5) * dt; } }   // 정면으로 부딪힘
                    else if (R.phase !== "count" && Math.random() < dt * 0.8) { const p = me.s + 220 + Math.random() * 300; if (p < R.C.L - 40 && !R.ai.some((o) => o !== c && o.opp && Math.abs(o.s - p) < 22)) { c.s = p; c.v = c.vmax; c.stopT = 0; c.lat = lanes(-1, c.ln); } }
                    continue;
                }
                // 같은 방향 차: 뒤로 80m 넘게 처지거나 이어진 길 끝에 닿으면 앞쪽 멀리(150~450m)에서 다시 나옴
                if (c.s > -100 && (c.s < me.s - 80 || c.s > R.C.L - 15)) c.s = -999;
                if (c.s < -100 && R.phase !== "count" && Math.random() < dt * 0.8) { const p = me.s + 150 + Math.random() * 300; if (p < R.C.L - 40 && !R.ai.some((o) => o !== c && !o.opp && Math.abs(o.s - p) < (c.bus || o.bus ? 40 : 22))) { c.s = p; c.v = c.vmax * 0.8; c.lat = lanes(1, c.ln); } }
            }
            if (me.s > F.sB + 8) {   // 다음 길로 넘어감: 새 코스는 다음 길 시작점(sB)부터
                const nd = netEnd(F.cur); me.s -= F.sB; for (const c of R.ai) if (c.s > -100) c.s -= F.sB;
                F.cur = F.nxt; F.t0 = F.T; F.off = 0; F.lock = false; F.msgT = 3;
                if (nd === F.job.node) { F.done++; F.jobT = 5; const J = F.job, late = J.left < 0, base = 3000 + J.km * 1000, pay = Math.round((base * (late ? 0.5 : 1) + (late ? 0 : J.left * 50)) * J.hp / 100 / 100) * 100 + J.tip, V = DLV();
                    F.last = J.item; F.pay = pay; F.why = `${late ? "늦음 · 요금 절반" : `${Math.round(J.left)}초 남김`} · 화물 ${J.hp}%${J.tip ? " · 팁 " + won(J.tip) : ""}`; F.sum = (F.sum || 0) + pay; const r0 = dlvRank(V.w); V.n++; V.w += pay; V.b = Math.max(V.b, F.done); save("dlv", V); F.up = dlvRank(V.w) !== r0 ? dlvRank(V.w) : ""; AUD.fx.coin(); setTimeout(() => { if (alive) achCheck(); }, 5500); freeJob(F, netEnd(F.cur)); }   // 목적지 교차점을 지남 → 배달 끝, 다음 배달
                F.nxt = freePick(F); R.C = netChain(F);
            }
        }
        function freeHud(R) {
            const PT = port(), CX = PT ? W / 2 : W / 2 + 50, CO = PT ? 82 : 0, F = R.free, me = R.me, E = NETC.E, o = netOpts(F.cur), J = F.job, same = (a, b) => a.id === b.id && a.d === b.d;
            const mins = 30 + Math.floor(R.t / 2), clock = `오전 ${Math.floor(mins / 60) % 12 || 12}:${String(mins % 60).padStart(2, "0")}`;
            txt(E[F.cur.id].name, 10, 30, "#ffd479", 18, "left", PT ? W - 96 : 172); txt(`${clock} · 달린 거리 ${(F.dist / 1000).toFixed(2)}km`, 10, 60, "#cfe", 11);
            const left = J.d[netEnd(F.cur)] + Math.max(0, F.sJ - me.s);
            txt(`배달 ${F.done + 1} · ${J.item} · ${(left / 1000).toFixed(1)}km`, 10, 76, "#ff9ad0", 11, "left", 165); txt(J.name.length > 13 ? `→ ${J.name.slice(0, 12)}…` : `→ ${J.name}`, 10, 90, "#ff9ad0", 10);
            { const l = Math.ceil(J.left); txt(l >= 0 ? `남은 시간 ${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")}` : "늦음 · 요금 절반", 10, 104, l < 0 ? "#ff6b81" : l < 20 ? "#ffb86b" : "#fff", 11); txt(`화물 ${J.hp}%`, 108, 104, J.hp > 70 ? "#7ee0a0" : J.hp > 35 ? "#ffb86b" : "#ff6b81", 11); }
            { const w = carWorld(me); let b = null; for (const m of lmNear()) { const d = Math.hypot(m.x - w.x, m.z - w.z); if (d < 300 && (!b || d < b[0])) b = [d, m]; } if (b) txt(`근처: ${b[1].name} ${Math.round(b[0] / 10) * 10}m`, 10, 118, "#9fd8ff", 10); }
            if (R.grade > 0.025 || R.grade < -0.025) txt(R.grade > 0 ? `▲ 오르막 ${Math.round(R.grade * 100)}%` : `▼ 내리막 ${Math.round(-R.grade * 100)}%`, 10, 132, R.grade > 0 ? "#ffb86b" : "#7ee0a0", 11);
            if (F.jobT > 0) { txt(`배달 완료! ${F.last} +${won(F.pay)}`, CX, CO + 58, "#7ee0a0", 15, "center", 225); txt(F.why + (F.up ? ` · 등급 상승: ${F.up}` : ""), CX, CO + 74, F.up ? "#ffd479" : "#cfe", 11, "center", 225); }
            else if (R.say) txt(R.say.t, CX, CO + 70, R.say.col, 14, "center", 225); else if (F.msgT > 0) txt(E[F.cur.id].name, CX, CO + 70, "#ffd479", 16, "center");
            if (o.length > 0) {
                const d = Math.max(0, Math.round(F.sJ - me.s)), lab = (c) => (same(c, F.guide) ? "★ " : "") + (c.id === F.cur.id ? "↩ 유턴" : (c.ang < -0.45 ? "◀ " : c.ang > 0.45 ? "▶ " : "▲ ") + E[c.id].name);
                txt(`갈림길 ${d}m${F.lock ? " · 결정" : PAD ? " · ◀길 / 길▶ 단추" : " · [Z]◀ ▶[X] 길 바꾸기"}`, CX, CO + 92, "#fff", 10, "center");
                const GP = Math.min(90, (W - 8) / o.length); o.forEach((c, k) => { const sel = same(c, F.nxt); const x = CX + (k - (o.length - 1) / 2) * GP; if (sel) { hx.fillStyle = "#103a24cc"; hx.fillRect(x - GP / 2 + 2, CO + 97, GP - 4, 16); hx.strokeStyle = "#7ee0a0"; hx.lineWidth = 1; hx.strokeRect(x - GP / 2 + 2, CO + 97, GP - 4, 16); } txt(lab(c), x, CO + 109, sel ? "#7ee0a0" : "#c8c4d8", sel ? 12 : 11, "center", GP - 6); });
            }
        }
        function freeMap(R, tr) {   // 미니맵: 도로망 전체 + 지금 길 · 고른 다음 길 · 배달 목적지
            const F = R.free;
            const mx0 = R.me.wx, mz0 = R.me.wz;
            for (const e of NETC.E) { const b = e.bb || (e.bb = e.pts.reduce((q, p) => [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])], [1e9, 1e9, -1e9, -1e9])); if (b[0] > mx0 + 620 || b[2] < mx0 - 620 || b[1] > mz0 + 620 || b[3] < mz0 - 620) continue; hx.strokeStyle = e.id === F.cur.id ? "#ffd479" : e.id === F.nxt.id ? "#7ee0a0" : "#ddd8"; hx.lineWidth = e.id === F.cur.id || e.id === F.nxt.id ? 2.5 : 1.5; hx.beginPath(); for (let i = 0; i < e.pts.length; i += 3) { const [x, y] = tr(e.pts[i][0], e.pts[i][1]); i ? hx.lineTo(x, y) : hx.moveTo(x, y); } hx.stroke(); }
            for (const m of lmNear()) { const [mx, my] = tr(m.x, m.z); hx.fillStyle = { s: "#6aa8ff", l: "#e0a060", p: "#70d090", h: "#70d0d8" }[m.kind]; hx.fillRect(mx - 1, my - 1, 2.5, 2.5); }
            const nd = NETC.N.nodes[F.job.node]; let [x, y] = tr(nd[0], nd[1]); { const cx = W - 44, cy = 44, l = Math.hypot(x - cx, y - cy); if (l > 31) { x = cx + (x - cx) / l * 31; y = cy + (y - cy) / l * 31; } }   // 지도 밖이면 테두리에 방향만
            hx.fillStyle = "#ff5ab0"; hx.fillRect(x - 3, y - 3, 6, 6); hx.strokeStyle = "#fff"; hx.lineWidth = 1; hx.strokeRect(x - 3, y - 3, 6, 6);
        }
        const busGeo = {};
        function mkBus(col) {   // 시내버스: 모서리 둥근 차체 · 유리 띠 · 흰 줄 · 노선 표시 · 문 · 거울 (길이 10m)
            const night = world.M.night, g = new T.Group(), S = (o) => new T.MeshStandardMaterial(o), body = S({ color: col, roughness: 0.32, metalness: 0.1 }), white = S({ color: 0xe6e8ea, roughness: 0.4 }), dark = S({ color: 0x121418, roughness: 0.8 }), glass = S({ color: 0x0c1118, roughness: 0.08, metalness: 0.4 }), rim = S({ color: 0xb8bcc4, roughness: 0.35, metalness: 0.8 });
            const win = night ? new T.MeshBasicMaterial({ color: new T.Color(0xffdca0).multiplyScalar(0.55) }) : glass, sign = new T.MeshBasicMaterial({ color: new T.Color(0xffa030).multiplyScalar(night ? 1.6 : 0.9) }), hl = new T.MeshBasicMaterial({ color: new T.Color(0xfff6d8).multiplyScalar(night ? 5 : 1) });
            const B = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
            const slab = (key, w, y0, y1, r, len, m) => { const G = busGeo[key] || (busGeo[key] = (() => { const a = w / 2, s2 = new T.Shape(); s2.moveTo(-a, y0); s2.lineTo(a, y0); s2.lineTo(a, y1 - r); s2.quadraticCurveTo(a, y1, a - r, y1); s2.lineTo(-a + r, y1); s2.quadraticCurveTo(-a, y1, -a, y1 - r); s2.lineTo(-a, y0); const q = new T.ExtrudeGeometry(s2, { depth: len - 0.24, bevelEnabled: true, bevelSize: 0.0, bevelThickness: 0.12, bevelOffset: -0.06, bevelSegments: 3, curveSegments: 6 }); q.translate(0, 0, -(len - 0.24) / 2); return q; })()); const k = new T.Mesh(G.clone(), m); g.add(k); };
            slab("low", 2.56, 0.42, 1.62, 0.02, 10, body); slab("mid", 2.5, 1.5, 2.75, 0.05, 9.96, glass); slab("top", 2.56, 2.66, 3.24, 0.28, 10, body);
            B(2.6, 0.14, 9.7, white, 0, 1.32, 0); B(1.5, 0.22, 3.2, white, 0, 3.3, -1.2);
            for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { B(0.03, 0.86, 1.36, win, sd * 1.235, 2.14, -3.95 + k * 1.52); if (k) B(0.05, 1.1, 0.09, body, sd * 1.25, 2.14, -3.95 + (k - 0.5) * 1.52); }
            B(0.05, 2.0, 1.1, glass, 1.275, 1.62, 4.0); B(0.06, 2.0, 0.05, white, 1.28, 1.62, 4.0);
            B(1.5, 0.24, 0.05, sign, 0, 2.92, 5.0); B(1.0, 0.22, 0.05, sign, 0, 2.92, -5.0); B(1.9, 0.62, 0.04, night ? win : glass, 0, 2.18, -4.99); B(1.7, 0.4, 0.05, dark, 0, 0.98, -5.0); B(0.52, 0.12, 0.05, white, 0, 0.62, -5.02); B(2.5, 0.2, 0.16, dark, 0, 0.5, 4.98); B(2.5, 0.2, 0.16, dark, 0, 0.5, -4.98);
            for (const sd of [-1, 1]) { B(0.36, 0.2, 0.05, hl, sd * 0.9, 0.82, 5.0); B(0.1, 0.42, 0.2, dark, sd * 1.42, 2.35, 5.05); }
            const wg = new T.CylinderGeometry(0.5, 0.5, 0.32, 18).rotateZ(Math.PI / 2), rg = new T.CylinderGeometry(0.27, 0.27, 0.34, 8).rotateZ(Math.PI / 2), wheels = []; for (const sd of [-1, 1]) for (const z of [3.0, -2.7]) { B(0.04, 0.62, 1.24, dark, sd * 1.27, 0.72, z); const w = new T.Group(); w.add(new T.Mesh(wg, dark), new T.Mesh(rg, rim)); w.position.set(sd * 1.14, 0.5, z); g.add(w); wheels.push(w); }
            const tl = new T.Group(), tm = new T.MeshBasicMaterial({ color: 0xff2030 }); tm.userData.cl = true; for (const sd of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(0.2, 0.5, 0.05), tm); b.position.set(sd * 1.08, 1.05, -5.02); tl.add(b); } tl.material = tm; tl.name = "tail"; g.add(tl);
            for (const w of wheels) w.name = "wheel"; mergeParts(g, (q) => q.name === "wheel" || q.name === "tail");
            g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.userData = { wheels, tail: tl }; return g;
        }
        // ---------------------------------------------------- 경주 준비
        function setupRace(C, map, vs) {
            const M = world.M, gr = GRIP[M.surf] / 12, d = map.d, DF = DIFF[st.diff];
            const me = { s: START_S - 20, lat: LANES[1], yaw: 0, v: 0, steer: 0, slip: 0, drift: false, me: true, fin: 0, mesh: cloneCar(curCar().id, PAINT[st.paint][0]), lap: 0, st: carStats(curCar()) }; if (map.city) me.st = { ...me.st, vmax: me.st.vmax * 1.5, acc: me.st.acc * 1.15 };   // 고속화도로: 최고속 약 150~180km/h
            const ai = [];
            const pool = carPool(map.region || "rally").map((c) => c.id).filter((id) => id !== curCar().id), rnd = rngOf(map.seed + 1);
            const battle = map.mode === "touge" && !map.ghost && !map.free;
            if (map.ghost || map.free) { me.lat = map.free ? 1.9 : 0; me.s = map.free ? 30 : START_S - 2; }
            if (map.free) for (let k = 0; k < 12; k++) { const bus = k % 6 === 5, id = pool[((k % 3) * 3 + 1) % pool.length]; ai.push({ s: -999, lat: 1.9, lane: 1, ln: bus ? 1 : k % 2, v: 0, vmax: bus ? 12 + rnd() * 3 : 14 + rnd() * 9, kc: 30, mesh: bus ? mkBus(k === 5 ? 0x2a62c8 : 0x2e9a58) : trafficCar(id), fin: 0, tr: true, bus }); }   // 자유 드라이브: 같은 방향으로 가는 다른 차 10대(시속 50~83km) + 버스 2대
            if (map.free) for (let k = 0; k < 8; k++) { const id = pool[((k % 3) * 3 + 1) % pool.length]; ai.push({ s: -999, lat: -1.9, lane: 1, ln: k % 2, v: 0, vmax: 14 + rnd() * 8, kc: 30, mesh: trafficCar(id), fin: 0, tr: true, opp: true }); }   // 반대 차로: 마주 오는 차 8대
            else if (vs) {   // 온라인 대전: 상대 1명(고갯길) 또는 최대 5명(랠리). 부딪히지 않고 지나감 · 랠리는 상대 차를 반투명으로
                const GL = [-5, -3, -1, 1, 3, 5];   // 랠리 단체전 출발선: 거리가 같도록 한 줄로 나란히
                for (const q of vsP(vs)) { const mesh = cloneCar(q.opp.car, PAINT[PAINT[q.opp.paint] ? q.opp.paint : 0][0]); const mats = new Map(); mesh.traverse((o) => { const m = o.material; if (!m || Array.isArray(m)) return; if (!mats.has(m)) mats.set(m, m.clone()); o.material = mats.get(m); }); const tl = mesh.userData.tail; if (tl && mats.has(tl.material)) tl.material = mats.get(tl.material);   // 겹칠 때 비쳐 보이게 재질을 따로 둠
                    ai.push({ P: q, mats: [...mats.values()].map((m) => [m, m.opacity, m.transparent]), base: battle ? 1 : 0.5, s: START_S - 2, lat: vs.group ? GL[q.slot] || 0 : 2.4, lane: 2, v: 0, vmax: 40, carId: q.opp.car, mesh, fin: 0, rival: true, remote: true }); }
                me.s = START_S - 2;
                if (vs.group) me.lat = GL[vs.slot] || 0;
                else { me.lat = -2.4; if (vs.kind === "live" && !vs.host) { me.lat = 2.4; if (ai[0]) ai[0].lat = -2.4; } }
            }
            else if (battle) { ai.push({ s: START_S - 2, lat: 3, lane: 2, v: 0, vmax: (29 + d * 3.5) * DF.v * (map.city ? 1.5 : 1), kc: (12 + d * 5) * gr * DF.k, carId: pool[map.idx % pool.length], mesh: cloneCar(pool[map.idx % pool.length]), fin: 0, rival: true }); ai[0].lat = ROAD_W / 4; me.lat = -ROAD_W / 4; me.s = START_S - 2; }   // 고개 배틀: 라이벌과 나란히
            else if (!map.ghost) {
                for (let k = 0; k < 9; k++) {   // 랠리: 9대 + 나 = 10대, 2대씩 5줄, 나는 맨 뒤
                    const row = Math.floor(k / 2), lane = k % 2 ? 0 : 2;
                    ai.push({ s: START_S - 2 - row * 9, lat: lane ? 2.6 : -2.6, lane, v: 0, vmax: (26 + d * 3 + rnd() * 3.5) * DF.v, kc: (14 + d * 4 + rnd() * 2) * gr * DF.k, mesh: cloneCar(pool[(k * 2 + 1) % pool.length]), fin: 0, think: rnd(), g0: (4 - k) * 17 });
                }
                me.lat = -2.6; me.s = START_S - 2 - 4 * 9;
            }
            for (const c of [me, ...ai]) scene.add(c.mesh);
            if (M.night) {   // 전조등 빛줄기 (안개 · 비 · 눈에서 진함)
                const bm = GX.beamMat(0xfff0d0, M.fogF < 150 ? 0.6 : M.rain || M.snow ? 0.4 : 0.14, M), bg = GX.beamGeo().clone();
                for (const c of [me, ...ai]) for (const sd of [-0.62, 0.62]) { const b = new T.Mesh(bg, bm); b.name = "beam"; b.position.set(sd, 0.62, 2.0); b.rotation.x = 0.025; b.rotation.y = sd * 0.06; b.scale.set(1.9, 1.25, 17); b.renderOrder = 4; c.mesh.add(b); }
            }
            if (M.night && !battle && ai.length) { const htx = new T.CanvasTexture(cvs(32, 64, (g2) => { const gr2 = g2.createRadialGradient(16, 50, 0, 16, 40, 30); gr2.addColorStop(0, "rgba(255,240,200,.75)"); gr2.addColorStop(1, "rgba(255,230,180,0)"); g2.fillStyle = gr2; g2.fillRect(0, 0, 32, 64); })), hm = new T.MeshBasicMaterial({ map: htx, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 }), hg = new T.PlaneGeometry(3.6, 10).rotateX(-Math.PI / 2);
                for (const c of ai) { const b = new T.Mesh(hg, hm); b.position.set(0, 0.08, 6.6); b.renderOrder = 2; c.mesh.add(b); } }   // 밤 랠리: 상대 차 앞 땅에 헤드라이트 빛
            let ghost = null;
            if (map.ghost) { const gd = st.gsel === 4 ? topOf(map) || load(ghostKey(map), null) : st.gsel ? { ...simGhost(C, st.gsel, gr, ghostKey(map)), car: curCar().id } : load(ghostKey(map), null); if (ghostOk(gd) && MYCARS.some((c) => c.id === gd.car)) { const m = cloneCar(gd.car); m.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; if (gd.medal && o.material.color) o.material.color.setHex(MEDAL[gd.medal].c); } }); scene.add(m); ghost = { gd, mesh: m, s: 0, lat: 0, yaw: 0, v: 0, me: false }; } }
            confettiOff(); race = { C, map, me, ai, all: [me, ...ai], t: -3.5, phase: "count", hitCd: 0, finT: 0, rank: 0, beep: 4, camP: null, battle, shake: 0, skidT: 0, grip: gr, ghost, rec: [], recT: 0, free: map.free ? FREE0 : null };
            if (!map.free && !map.city && !map.tut) { const bk = "best." + (map.ghost ? "ghost." : "") + regK(map) + "." + map.idx + (map.rev ? "r" : ""), sp = load("split." + bk, null); race.cp = { s: cpS(C), i: 0, t: [], best: Array.isArray(sp) && sp.length === 3 && sp.every((v) => typeof v === "number" && v > 0) ? sp : null, bk, msgT: 0 }; }
            st.mode = "race"; applyPix(); clearOv();
            if (window.Chip) Chip.stop();
            if (vs) { race.vs = vs; vs.ready(); }
            race.eng = AUD.engine(CAR_ENG[curCar().id] || "na4", 0); race.reng = AUD.engine(ai[0] && ai[0].carId ? CAR_ENG[ai[0].carId] || "na4" : "na4", true); { const Q = world.M; AUD.loopsOn({ rain: Q.rain, wet: Q.wet, snow: Q.snow, night: Q.night, day: !Q.night, wall: map.mode === "touge" && !map.city, crowd: map.mode === "rally" && !map.ghost, city: Q.urban }); }
            bgmStart();
        }
        // ---------------------------------------------------- 매 프레임
        function loop(ts) {
            if (!alive) return;
            try {
                const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
                if (st.mode === "menu" && menu) { menu.ct = (menu.ct || 0) - dt; if (menu.ct <= 0) { menu.ct = 0.2; const h = UI && UI.hole(); if (h && h.join() + W + H !== menu.hk) menuCam(); } menu.a += dt * 0.5; menu.car.rotation.y = menu.a; GX.look.exp = 0.95; GX.look.bloom = 0.06; GX.look.vig = 0.3; GX.look.ao = 0.8; GX.look.thr = 1.4; GX.look.wet = 0; GX.look.spd = 0; GX.motion(null, [], 0, 0, false); GX.render(scene, cam); }
                padTick(); fresh(); if (TUT && st.mode !== "race") tutEnd(); if (st.mode === "race" && race) { if (race.vs) vsClock(race, dt); if (!st.paused) { step(dt); buzzTick(dt); place(dt); autoQ(dt); tutTick(dt); } GX.U.uT.value = (GX.U.uT.value + dt) % 1000; Object.assign(GX.look, world.look); GX.render(scene, cam); }
                drawHud(); if (UI) UI.sync();
                if (st.mode === "race" && race && race.vs && race.vs.newGame) { const V = race.vs; V.newGame = false; clearOv(); endSound(); newRace(V).catch((er) => { st.mode = "error"; st.err = String(er.message || er); }); }   // 한 판 더
                if (window.__racer3dTest) window.__racer3dTest.peek = peek;
            } catch (e) {   // 예외: 같은 오류를 매 프레임 되풀이하지 않게 멈추고 화면에 알림
                try { console.error(e); endSound(); } catch { /* 무시 */ }
                try { vsEnd(); } catch { /* 무시 */ } st.mode = "error"; dead = true; st.err = "게임 오류로 멈춤: " + String((e && e.message) || e) + " · [메뉴로]를 눌러 주세요 (또 멈추면 게임을 닫았다가 다시 열어 주세요)";
                try { clearOv(); drawHud(); } catch { /* 무시 */ }
                return;
            }
            raf = requestAnimationFrame(loop);
        }
        // 그래픽 장치 연결이 끊김 (드라이버 재시작 · 절전 등)
        glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!alive) return; try { endSound(); } catch { /* 무시 */ } try { vsEnd(); } catch { /* 무시 */ } glLost = true;   // 대전 중이면 상대에게 나갔다고 바로 알림
             st.mode = "error"; st.err = "그래픽 장치 연결이 끊겼습니다 (WebGL) · 게임을 닫았다가 다시 열어 주세요"; try { clearOv(); if (dead) drawHud(); } catch { /* 무시 */ } });
        // 연결이 돌아오면 안내를 바꾸고 Enter 를 다시 받음 (Enter → recover 가 메뉴를 처음부터 다시 만듦). 그 전에는 Enter 를 받지 않음
        glc.addEventListener("webglcontextrestored", () => { if (!alive || !glLost) return; glLost = false; if (!renderer) return; st.err = "그래픽 장치가 다시 연결되었습니다 · [메뉴로]를 눌러 주세요"; if (dead) { try { drawHud(); } catch { /* 무시 */ } } });
        // 오류 화면에서 Enter: 상태를 정리하고 메뉴를 다시 만듦. loop 가 멈춰 있었으면 다시 돌림 (화면이 실제로 다시 그려지게)
        function recover() {
            if (glLost || !renderer) return;   // 그래픽 연결이 끊긴 동안 · 3D 를 못 켠 경우는 받지 않음
            try { vsEnd(); } catch { /* 무시 */ }
            try { endSound(); clearOv(); for (const n in keys) keys[n] = false; buildMenu(); st.mode = "menu"; st.err = ""; }
            catch (e) { st.mode = "error"; st.err = "게임을 닫았다가 다시 열어 주세요 (" + String((e && e.message) || e) + ")"; try { drawHud(); } catch { /* 무시 */ } return; }
            if (dead) { dead = false; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
        }
        // 창이 숨겨지면 음악 예약을 멈추고, 돌아오면 지금 시각부터 다시 예약 (음이 몰려 나오지 않게)
        const onVis = () => AUD.music.hold(document.hidden);
        document.addEventListener("visibilitychange", onVis);
        // 도착한 상대 차가 설 자리: 도착선 뒤 두 줄(코스 끝 1.5m · 6.5m 앞) × 차로 방향 2.2m 간격. 도착 순서대로 앞줄부터, 가까운 칸으로.
        // 내 차가 서 있는(설) 자리와 겹치는 칸은 피함. 둘째 줄도 도착선보다 5.5m 뒤라 뒤에 오는 차의 도착을 막지 않음
        function parkSlot(R, c) {
            const half = world.M.touge ? ROAD_W / 2 - 1.2 : ROAD_W / 2 - 0.5, n = clamp(Math.floor(half * 2 / 2.2) + 1, 1, 6), me = R.me, used = R.used || (R.used = {});
            let best = null, bc = Infinity;
            for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
                const id = row * 10 + i, s = R.C.L - 1.5 - row * 5, lat = (i - (n - 1) / 2) * 2.2; if (used[id]) continue;
                const hit = Math.abs(lat - me.lat) < 2.1 && (Math.abs(s - me.s) < 4.6 || (me.fin && Math.abs(s - (R.C.L - 1)) < 4.6));   // 내 차 자리와 겹침
                const cost = row * 100 + Math.abs(lat - c.lat) + (hit ? 1000 : 0); if (cost < bc) { bc = cost; best = { id, s, lat }; }
            }
            if (!best) best = { id: -1, s: R.C.L - 1.5, lat: clamp(c.lat, -half, half) };   // 칸이 모자람 (10대까지는 생기지 않음)
            used[best.id] = 1; return best;
        }
        // 상대 차 속도 맞춤: 내 차와 너무 벌어지면 조금 늦추거나 당김 (g = 목표 간격 m, + 앞 · amp = 최대 비율 · w = 이만큼 벌어지면 최대)
        const PACE = { b: [{ g: -30, amp: 0.15 }, { g: 0, amp: 0.1 }, { g: 25, amp: 0.13 }], r: [{ g: -45, amp: 0.1 }, { g: 0, amp: 0.1 }, { g: 35, amp: 0.1 }], err: [0.05, 0.025, 0.01] };
        const paceOf = (R, c) => { if (c.tr || R.me.fin) return 1; const P = PACE[R.battle ? "b" : "r"][st.diff]; return 1 - clamp((c.s - R.me.s - P.g - (c.g0 || 0)) / (R.battle ? 80 : 130), -1, 1) * P.amp; };
        const say = (R, t, col, sec) => { R.say = { t, col: col || "#ffd479", T: sec || 2 }; };   // 화면 가운데 짧은 알림
        const DLV_R = [[0, "새내기"], [50000, "동네 배달원"], [200000, "단골 기사"], [600000, "베테랑"], [1500000, "서울의 전설"]], dlvRank = (w) => DLV_R.filter((a) => w >= a[0]).pop()[1], won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";
        const DLV = () => { const d = load("dlv", null); return d && typeof d === "object" && d.n >= 0 && d.w >= 0 && typeof d.n === "number" && typeof d.w === "number" ? { n: d.n, w: d.w, b: d.b > 0 && typeof d.b === "number" ? d.b : 0 } : { n: 0, w: 0, b: 0 }; };
        const RP = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], cupOf = (i) => { const c = Math.floor(i / 4), v = [0, 1, 2, 3].map((k) => load("rp." + (c * 4 + k), 0) | 0), t = v.reduce((a, b) => a + b, 0); return { c, t, n: v.every((x) => x) ? (t >= 90 ? "금컵" : t >= 70 ? "은컵" : t >= 50 ? "동컵" : "컵 없음") : `${v.filter((x) => x).length}/4 완주` }; };   // 랠리 컵: 맵 4개씩 묶어 맵마다 가장 좋은 점수를 더함
        const winKey = (m) => "win." + regK(m) + "." + m.idx + (m.rev ? "r" : "");
        function modeTick(R, dt, hc0, v0) {   // 모드마다 다른 점수 · 알림 (내 차 속도는 건드리지 않음)
            const me = R.me, hit = R.hitCd > hc0; if (R.say && (R.say.T -= dt) <= 0) R.say = null; if (R.phase !== "go") return;
            if (R.free) {   // 배달: 부딪히면 짐이 상하고, 시간이 가면 남은 시간이 줆
                const F = R.free, J = F.job; J.left -= dt; if (hit) { const d = Math.round(6 + Math.min(24, Math.max(0, v0 - me.v) * 1.5)); J.hp = Math.max(0, J.hp - d); F.combo = 0; say(R, `화물 -${d}%`, "#ff8aa8", 1.2); }
                if (F.comboT > 0 && (F.comboT -= dt) <= 0) F.combo = 0;
                for (const c of R.ai) { if (c.s < -100) { c.pds = null; continue; } const ds = c.s - me.s;   // 아슬아슬 비켜 가기
                    if (c.pds > 0 && c.pds < 12 && ds <= 0 && me.v > 15 && (c.opp || me.v - c.v > 5) && !(c.stopT > 0)) { const gap = Math.abs(c.lat - me.lat); if (gap > 1.9 && gap < (c.bus ? 3.3 : 3)) { F.combo = Math.min(5, (F.combo || 0) + 1); F.comboT = 7; const w = 300 * F.combo; J.tip += w; say(R, `아슬아슬! +${won(w)}${F.combo > 1 ? " ×" + F.combo : ""}`, "#7fe3f0", 1.4); AUD.fx.good(F.combo); if (c.opp && Math.random() < 0.5) AUD.fx.horn(-0.6); } }
                    c.pds = ds; }
                return;
            }
            if (R.map.mode === "touge" && !R.map.ghost) {   // 드리프트 점수: 각도 × 속도, 벽 · 차에 부딪히면 모으던 점수를 잃음
                const on = Math.abs(me.slip) > 0.14 && me.v > 8 && !me.fin; if (hit && R.dr > 0) { if (R.dr > 80) say(R, "드리프트 점수 날아감", "#ff8aa8", 1.2); R.dr = 0; }
                if (on) { R.dr = (R.dr || 0) + Math.abs(me.slip) * me.v * dt * 14 * (1 + Math.min(1, (R.drT || 0) / 4)); R.drT = (R.drT || 0) + dt; R.drE = 0.7; }
                else if (R.dr > 0 && ((R.drE -= dt) <= 0 || me.fin)) { R.drift = (R.drift || 0) + Math.round(R.dr); if (R.dr > 150) AUD.fx.good(R.dr > 600 ? 4 : 0); if (R.dr > 150) say(R, `드리프트 +${Math.round(R.dr)}`, "#ffd479", 1.4); R.dr = 0; R.drT = 0; }
            }
            if (R.ai.length && !me.fin) {
                if (R.battle) { const g = me.s - R.ai[0].s, L = g > 4 ? 1 : g < -4 ? -1 : 0; if (L && L !== R.lead) { if (R.lead) { say(R, L > 0 ? "추월!" : "추월당했다!", L > 0 ? "#7ee0a0" : "#ff6b81", 1.8); if (L > 0) AUD.fx.good(2); else AUD.fx.bad(); } R.lead = L; } }
                else { const k = 1 + R.ai.filter((c) => !c.gone && (c.fin || c.s > me.s)).length; if (k !== R.rkN) { R.rkN = k; R.rkT = 0; } else if ((R.rkT += dt) > 0.6 && k !== R.rkS) { if (R.rkS && R.t > 4 && k < R.rkS) AUD.fx.good(1); if (R.rkS && R.t > 4) say(R, `${k}위${k < R.rkS ? "로 올라섬" : "로 밀림"}`, k < R.rkS ? "#7ee0a0" : "#ff8aa8", 1.6); R.rkS = k; } }
            }
        }
        // 역전 부스터 (온라인 대전만): 상대보다 50m 넘게 뒤지면 켜지고, 거의 나란해지거나(3m) 앞지르면 꺼짐. R.bk = 세기: 0 → 1, 많이 뒤지면(200m) 1.5 까지, 부드럽게 오르내림
        const BOOST = { on: 50, off: 3, v: 0.28, acc: 0.8, grip: 0.2 };
        const vsP = (V) => V.peers || (V.opp ? [V] : []);   // 상대 목록: 랠리 단체전은 여럿, 1:1 은 대전 객체 자신
        function vsBoost(R, dt) {   // 기준: 아직 달리는 상대 중 가장 앞선 차
            const me = R.me, V = R.vs; let lead = null;
            for (const c of R.ai) if (!c.fin && !(c.P.lost && V.kind === "live") && (!lead || c.s > lead.s)) lead = c;
            const can = lead && R.phase === "go" && !me.fin, gap = can ? lead.s - me.s : 0;
            const on = can && (R.boost ? gap > BOOST.off : gap >= BOOST.on);
            if (on && !R.boost) { say(R, "부스터!", "#ffb14a", 1.6); AUD.fx.whoosh(1, 0); } else if (!on && R.boost && can) say(R, gap < 0 ? "역전!" : "따라잡았다!", "#7ee0a0", 1.6);
            R.boost = !!on; const top = on ? 1 + clamp((gap - BOOST.on) / 150, 0, 1) * 0.5 : 0, b0 = R.bk || 0; R.bk = b0 < top ? Math.min(top, b0 + dt / 0.5) : Math.max(top, b0 - dt / 0.35);
        }
        function flame(c, on) {   // 부스터 불꽃: 차 뒤 배기구 두 개
            let F = c.flame; if (!F) { if (!on) return; F = c.flame = new T.Group(); const g = new T.ConeGeometry(0.11, 1, 8, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5);
                for (const [x, col, k] of [[-0.5, 0xff7a1e, 1], [0.5, 0xff7a1e, 1], [-0.5, 0x9fd8ff, 0.5], [0.5, 0x9fd8ff, 0.5]]) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(x, 0.33, -2.05); m.userData.k = k; F.add(m); } c.mesh.add(F); }
            F.visible = !!on; if (on) for (const m of F.children) { const k = m.userData.k; m.scale.set(k, k, k * (0.8 + Math.random() * 0.7)); }
        }
        // 직접 대전은 실제 시간으로 견줌: 게임 시계는 한 번에 0.05초까지만 가서, 느린 기기나 창을 내린 사람의 기록이 짧아지는 것을 막음
        function vsClock(R, dt) {
            const V = R.vs, me = R.me; if (V.kind !== "live" || !V.started() || me.fin) return;
            const lag = V.elapsed() - 3.5 - R.t - dt; if (!(lag > 0.05)) return;
            if (lag < 1) { for (let q = lag; q > 0.001 && !me.fin; q -= 0.05) step(Math.min(0.05, q)); return; }   // 조금 밀림: 그만큼 더 달림
            if (R.phase === "go") for (let q = Math.min(5000, Math.floor(lag / 0.2)); q > 0; q--) R.rec.push(Math.round(me.s * 10) / 10, Math.round(me.lat * 100) / 100, 0);   // 많이 밀림(창을 내림): 차는 서 있고 시간만 흐름
            R.t += lag;
        }
        function vsTick(R, dt) {   // 상대 차: 직접 연결이면 받은 위치를 지금 시각까지 이어 그림, 기록 대전이면 저장된 주행을 재생
            const V = R.vs, me = R.me; if (!R.ai.length) return;
            if (V.kind === "live") {
                if (V.started() && (R.sendT = (R.sendT || 0) - dt) <= 0) { R.sendT = 0.05; V.send({ k: "p", t: Math.round(R.t * 1000) / 1000, s: Math.round(me.s * 100) / 100, l: Math.round(me.lat * 100) / 100, y: Math.round((me.yaw + me.slip) * 1000) / 1000, p: Math.round(me.slip * 1000) / 1000, v: Math.round(me.v * 100) / 100, b: R.boost ? 1 : 0 }); }
            }
            flame(me, R.boost);
            for (const c of R.ai) vsCarTick(R, c, dt);
            if (me.fin) { const rk = vsRank(R); if (R.rank !== rk && R.phase === "done") R.rank = rk; }
        }
        function vsCarTick(R, c, dt) {
            const V = R.vs, Q = c.P, me = R.me;
            if (V.kind === "live") {
                const p = Q.state; if (p) { const ahead = clamp(R.t - p.t, -0.2, 0.6), ts = clamp(p.s + p.v * ahead, 0, R.C.L - 1), k = Math.min(1, dt * 10), ol = c.lat;
                    c.s = Math.abs(ts - c.s) > 25 ? ts : c.s + p.v * dt + (ts - c.s - p.v * dt) * k; c.lat += (clamp(p.l, -45, 45) - c.lat) * k; c.dl = c.lat - ol; c.brk = p.v < c.v - 0.2; c.v = clamp(p.v, 0, 90); c.slip = clamp(p.p, -1, 1); }
                if (Q.fin && !c.fin && !c.bad) { if (V.check(Q, R.C.L)) c.fin = Q.fin; else { c.bad = true; if (!me.fin) say(R, V.group ? `${Q.opp.nick} 기록 무효` : "상대 기록 무효", "#ffd479", 2); } }   // 실제로 달린 기록만 인정
                c.gone = V.kind === "live" && Q.lost && !c.fin;
                if (Q.lost && !Q.fin && !c.lostSaid) { c.lostSaid = true; c.v = 0; say(R, V.group ? `${Q.opp.nick} ${Q.left ? "나감" : "연결 끊김"}` : "상대 연결이 끊겼습니다", "#ff8aa8", 3); }
            } else {
                const d = Q.rec.d, f = Math.max(0, R.t) / 0.2, i = Math.min(Math.floor(f), d.length / 3 - 2), t = clamp(f - i, 0, 1), a = i * 3, b = a + 3, os = c.s, ol = c.lat;
                c.s = d[a] + (d[b] - d[a]) * t; c.lat = d[a + 1] + (d[b + 1] - d[a + 1]) * t; c.dl = c.lat - ol; const nv = clamp((c.s - os) / Math.max(dt, 1e-3), 0, 90); c.brk = nv < c.v - 0.2; c.v = nv; c.slip = 0;
                if (!c.fin && R.t >= Q.rec.t) c.fin = Q.rec.t;
            }
            { const near = Math.abs(c.s - me.s) < 6 && Math.abs(c.lat - me.lat) < 2.2, op = near ? 0.3 : c.base;   // 상대 차: 겹치면 비치게 (랠리는 늘 반투명)
                if (op !== c.op) { c.op = op; for (const [m, o0, t0] of c.mats) { m.opacity = o0 * op; const tr = t0 || op < 1; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } } } }
            const ob = V.kind === "live" && !!Q.state && Q.state.b === 1 && !Q.lost && !c.fin; if (ob && !c.oppB && !me.fin) say(R, V.group ? `${Q.opp.nick} 부스터!` : "상대 부스터!", "#ff6b81", 1.4); c.oppB = ob; flame(c, ob);
        }
        const ms = (t) => Math.round(t * 1000), vsLost = (me, c) => !!(c && c.fin && ms(c.fin) < ms(me.fin));   // 1/1000초로 맞춰 견줌 (주고받은 기록이 반올림돼 있음)
        const vsRank = (R) => 1 + R.ai.filter((c) => vsLost(R.me, c)).length;
        function vsFinish(R) {   // 대전 도착: 기록 · 점수 저장 없이 승패만. 내 주행은 올려서 다른 사람이 겨룰 수 있게
            const me = R.me, V = R.vs; if (V.kind === "rec") for (const c of R.ai) c.fin = c.P.rec.t;   // 기록 대전은 상대 시간을 이미 앎 → 바로 승패
            R.rank = vsRank(R);
            V.send({ k: "f", t: Math.round(me.fin * 1000) / 1000 }); if (V.kind !== "rec") { save("vsN", (load("vsN", 0) | 0) + 1); setTimeout(() => { if (alive) achCheck(); }, 2200); }
            R.rec.push(Math.round(me.s * 10) / 10, Math.round(me.lat * 100) / 100, 0);
            R.drift = (R.drift || 0) + Math.round(R.dr || 0); R.dr = 0; bgmStop(); AUD.fx.jingle(R.rank);
            vsMod().upload(rkKey(R.map), V.nick, me.fin, curCar().id, R.rec).then((ok) => { R.upMsg = ok ? "내 주행을 올렸습니다" : ""; });
        }
        function vsResult(R) {   // [글, 색]
            const me = R.me, V = R.vs, c = R.ai[0];
            if (!c) return ["도착! " + fmtT(me.fin) + " · 첫 기록", "#ffd479"];
            if (V.group) { const k = vsRank(R); return [k === 1 ? `1위! 우승 (${R.all.length}명)` : `${k}위 / ${R.all.length}명`, k === 1 ? "#7ee0a0" : k <= 3 ? "#ffd479" : "#ff8aa8"]; }
            if (c.fin && ms(c.fin) === ms(me.fin)) return ["무승부! 똑같이 도착", "#ffd479"];
            if (c.fin) return !vsLost(me, c) ? [`이겼다! ${(c.fin - me.fin).toFixed(2)}초 빠름`, "#7ee0a0"] : [`졌다 · ${(me.fin - c.fin).toFixed(2)}초 느림`, "#ff8aa8"];
            if (c.bad) return ["이겼다! 상대 기록은 무효", "#7ee0a0"];
            if (V.left) return ["이겼다! 상대가 나감", "#7ee0a0"];
            if (V.lost) return ["도착! (상대 연결 끊김)", "#ffd479"];
            if (V.quiet(20000)) return ["도착! (상대 응답 없음)", "#ffd479"];
            return ["도착! 상대를 기다리는 중…", "#fff"];
        }
        function step(dt) {
            const hc0 = race.hitCd > 0 ? Math.max(0, race.hitCd - dt) : 0, v0 = race.me.v; step0(dt); if (race) modeTick(race, dt, hc0, v0);
        }
        function step0(dt) {
            const R = race, C = R.C, me = R.me; R.t += dt; if (R.hitCd > 0) R.hitCd -= dt;
            if (R.vs && R.phase === "count" && !R.vs.started()) { R.t = -3.5; R.beep = 4; }   // 상대가 준비할 때까지 기다림
            // 출발 신호: 화면에 3·2·1 이 뜨는 순간마다 짧은 음, 출발 때는 출발음만
            if (R.phase === "count") { const b = Math.ceil(-R.t); if (b < R.beep && b >= 1) { R.beep = b; AUD.fx.beep(false); } if (R.t >= 0) { R.phase = "go"; AUD.fx.beep(true); } }
            const go = R.phase !== "count";
            // 내 차
            if (R.vs) vsBoost(R, dt); const bk = R.bk || 0;
            const brk = go && !me.fin && (keys.ArrowDown || keys.s || GP.brk) ? 1 : 0, thr = go && !me.fin && (keys.ArrowUp || keys.w || GP.gas || (st.auto && PAD && !brk)) ? 1 : 0;
            const sIn = me.fin ? 0 : clamp(((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0) + (st.tilt ? st.axis || 0 : 0) + GP.x, -1, 1);
            me.steer += (sIn - me.steer) * Math.min(1, dt * (sIn ? 6 : 9));
            // 드리프트: 핸들을 꺾은 채 브레이크(↓)나 Space 를 톡 → 차 뒤가 미끄러짐. 핸들을 풀거나 느려지면 끝
            if (go && !me.fin && me.v > 14 && Math.abs(sIn) > 0.3 && (keys[" "] || GP.dr || brk)) me.drift = true;
            if (me.drift && ((!sIn && Math.abs(me.slip) < 0.1) || me.v < 9)) me.drift = false;
            me.slip += ((me.drift ? me.steer * me.st.slip : 0) - me.slip) * Math.min(1, dt * (me.drift ? 3.2 : 4));
            const offD = Math.abs(me.lat) - (ROAD_W / 2 + 0.3), off = offD > 0, vmax = off ? Math.max(8, 14 - offD * 0.15) : me.st.vmax * (1 + BOOST.v * bk);   // 랠리: 코스 밖은 자유롭게 가되 멀어질수록 느려짐
            let a = thr * me.st.acc * (1 + BOOST.acc * bk) * (me.v < 12 ? me.st.launch : 1) * (1 - me.v / vmax) - brk * (me.drift ? 3 : 20) - (thr ? 0 : 1.6) - (off ? 4 : 0) - 0.0005 * me.v * me.v - Math.abs(me.slip) * 4;
            if (me.fin) a = -6;
            if (C.rel || C.slope) { const g = (at(C, me.s + 4).y - at(C, me.s - 4).y) / 8; R.grade = (R.grade || 0) + (g - (R.grade || 0)) * Math.min(1, dt * 4); if (go && me.v > 0.4) a -= 9.8 * g * Math.cos(me.yaw); }   // 자유 드라이브 · 고갯길: 오르막은 느려지고 내리막은 빨라짐 (랠리 · 도시 고스트는 그대로)
            me.v = clamp(me.v + a * dt, 0, Math.max(40, me.st.vmax * 1.08) * (1 + BOOST.v * bk * 0.6));
            const here = at(C, me.s), maxA = 0.5 / (1 + me.v / 9);
            const grip = (me.drift ? 17 : 12) * R.grip * me.st.grip * (1 + BOOST.grip * bk) / Math.max(1, me.v), yawRate = clamp(me.v * Math.tan(me.steer * maxA) / 2.6 * (me.drift ? 1.5 : 1), -grip, grip);   // 타이어 한계: 빠를수록 덜 돎 (드리프트가 더 잘 돎)
            me.yaw = angD(me.yaw + (yawRate - here.k * me.v * Math.cos(me.yaw)) * dt);
            if (!sIn) me.yaw *= 1 - Math.min(1, dt * 0.9);   // 손을 놓으면 길 방향으로 조금씩 돌아옴 (오락실 느낌)
            me.yaw = clamp(me.yaw, -1.1, 1.1);
            me.s += me.v * Math.cos(me.yaw) * dt; me.lat += me.v * Math.sin(me.yaw) * dt;
            if (R.free) freeTick(R, dt);
            if (world.obs && !me.fin) for (const ob of world.obs) {   // 랠리 소품: 전봇대 · 나무 울타리는 막힘, 짚단 · 막이 띠는 한 번 치고 지나감
                if (Math.abs(ob.s - me.s) > ob.w + 1.7 || (ob.hit && !ob.hard)) continue; const dl = me.lat - ob.lat; if (Math.abs(dl) > 1.25) continue;
                if (ob.hard) { me.lat = ob.lat + (dl >= 0 ? 1.25 : -1.25); me.v *= ob.w > 1 ? Math.pow(0.97, dt * 60) : 0.45; } else { ob.hit = true; me.v *= 0.72; }
                if (R.hitCd <= 0) { AUD.fx.hit(ob.hard ? 1 : 0.5); R.hitCd = 0.5; R.shake = Math.max(R.shake || 0, ob.hard ? 0.5 : 0.25); } }
            if (R.free && R.free.C && !me.fin) {   // 자동차 전용 길: 가운데 분리대 · 옆 방호벽에 막힘 (벽이 그려진 구간에서만)
                const F = R.free, m = 7 * STEP, la = 2 * F.sJ - F.sB, ec = NETC.E[F.cur.id], en = NETC.E[F.nxt.id];
                const hc = HWRE.test(ec.name), hn = HWRE.test(en.name), nA = F.cur.d > 0 ? ec.a : ec.b, thru = hc && hn && NETC.UP[netEnd(F.cur)] && F.nxt.id !== F.cur.id, mU = 0;
                const rp = F.rampM, e = hc && me.s > (NETC.UP[nA] ? mU : m) - F.t0 && me.s < (rp ? la - 10 : la - (thru ? -40 : m) + F.T) ? ec : hn && me.s > (rp ? F.sB + 5 : F.sB + (thru ? -40 : NETC.UP[netEnd(F.cur)] ? mU : m) - F.T) && me.s < F.C.L - m ? en : null;
                const iy = clamp(Math.round(me.s / STEP), 0, F.C.n - 1);
                if (!e && (F.C.rel || F.C.y)[iy] < -1.5) { const side = (me.s < F.sJ ? ec : en).w / 2 - 0.9; if (Math.abs(me.lat) > side) { me.lat = Math.sign(me.lat) * side; R.scrapeT = 0.15; me.v *= Math.pow(0.992, dt * 60); if (R.hitCd <= 0 && me.v > 8) { AUD.fx.hit(0.4); R.hitCd = 0.9; } } }   // 지하차도 벽
                if (e) { const side = e.w / 2 - 0.9, mid = 1.75; let hit = false;
                    if (Math.abs(me.lat) < mid) { me.lat = (me.lat >= 0 ? 1 : -1) * mid; hit = true; } else if (Math.abs(me.lat) > side) { me.lat = Math.sign(me.lat) * side; hit = true; }
                    if (hit) { R.scrapeT = 0.15; me.v *= Math.pow(0.992, dt * 60); if (R.hitCd <= 0 && me.v > 8) { AUD.fx.hit(0.4); R.hitCd = 0.9; } } }
            }
            const wall = world.M.touge ? ROAD_W / 2 - 1.0 : ROAD_W / 2 + 40;   // 고갯길: 바위벽 · 가드레일 밖으로 못 나감 / 랠리: 40m 까지 자유
            if (Math.abs(me.lat) > wall) { me.lat = Math.sign(me.lat) * wall; R.scrapeT = 0.15; if (R.hitCd <= 0) { if (me.v > 8) { AUD.fx.hit(Math.min(1, me.v / 25)); R.shake = 0.5; } R.hitCd = 0.9; me.v *= world.M.touge ? 0.8 : 0.55; } if (Math.sign(me.yaw) === Math.sign(me.lat)) me.yaw *= -0.3; me.drift = false; }   // 벽에 한 번 부딪힐 때만 감속 (긁고 지나가면 그대로)
            if (Math.abs(me.slip) > 0.14 && me.v > 8) { emitSmoke(me); R.skidT -= dt; if (R.skidT <= 0) { R.skidT = 0.04; skid(me); } }
            if (off && me.v > 5) emitDust(me, 2); else if (world.M.dust && me.v > 12) emitDust(me, world.trk && /now$/.test(world.M.surf) ? 2 : 1); else if (world.M.wet && me.v > 11) emitDust(me, 1);
            // 상대 차
            if (R.vs) vsTick(R, dt);
            for (const c of R.ai) {
                if (c.remote || !go || (c.tr && c.s < -100) || c.opp) continue;
                if (c.fin) {   // 도착한 차: 도착선 뒤 정해진 자리(c.slot)까지 가서 멈춤 (차끼리 겹치지 않게)
                    const sl = c.slot, ds = Math.max(0, sl.s - c.s), el = sl.lat - c.lat;
                    c.v = Math.min(c.v + 6 * dt, ds * 5, 40); if (ds < 0.05) { c.v = 0; c.park = true; }   // park: 제자리에 섬
                    const mv = clamp(el, -Math.max(1.2, c.v * 0.45) * dt, Math.max(1.2, c.v * 0.45) * dt); c.lat += mv; c.dl = c.v > 3 ? mv : 0;
                    c.s = Math.min(sl.s, c.s + c.v * dt); continue;
                }
                let kmax = 0; for (let d = 0; d <= 60; d += 6) kmax = Math.max(kmax, Math.abs(at(C, c.s + d).k));
                let vt = Math.min(c.vmax, kmax > 1e-4 ? Math.sqrt(c.kc / kmax) : 99) * paceOf(R, c), sg = 0; if (C.slope) { sg = clamp((at(C, c.s + 5).y - at(C, c.s - 5).y) / 10, -0.2, 0.2); vt = Math.min(c.vmax * (1 - sg * 1.2), kmax > 1e-4 ? Math.sqrt(c.kc / kmax) : 99) * paceOf(R, c); } if (C.rel) vt *= clamp(1 - (at(C, c.s + 5).y - at(C, c.s - 5).y) / 10 * 1.2, 0.75, 1.12);
                if (c.tr) for (const o of R.all) { if (o === c || o.opp) continue; const ds = o.s - c.s, g = c.bus || o.bus ? 11 : 7; if (ds > 0 && ds < g + 5 + c.v * 1.3 && Math.abs(o.lat - c.lat) < 1.9) vt = Math.min(vt, Math.max(0, o.v + (ds - g) * 0.6)); }   // 앞차(내 차 포함)를 보고 줄임
                else {   // 가끔 실수: 코너에서 바깥으로 밀리며 늦어짐 (쉬움일수록 자주)
                    if (c.errT > 0) { c.errT -= dt; vt *= 0.72; } else if (kmax > 1 / 50 && c.v > 11 && R.t > 6 && Math.random() < PACE.err[st.diff] * dt) { c.errT = 1.5; c.errD = -Math.sign(at(C, c.s + 12).k) || 1; }
                    const kh = at(C, c.s).k, ld = c.v * c.v * Math.abs(kh) / c.kc, sl = ld > 0.5 || c.errT > 0 ? Math.sign(kh) * Math.min(0.42, Math.max(0, ld - 0.35) * (world.M.dust ? 0.75 : 0.5) + (c.errT > 0 ? 0.15 : 0)) : 0;
                    c.yaw = 0; c.slip = (c.slip || 0) + (sl - (c.slip || 0)) * Math.min(1, dt * 4);   // 코너에서 뒤가 미끄러짐 (보이는 것만)
                    if (Math.abs(c.s - me.s) < 90) { if ((world.M.dust || world.M.wet) && c.v > 12 && Math.random() < 0.5) emitDust(c, 1); if (Math.abs(c.slip) > 0.16 && c.v > 9 && !world.M.dust) { if (Math.random() < 0.6) emitSmoke(c); if ((c.skT = (c.skT || 0) - dt) <= 0) { c.skT = 0.06; skid(c); } } }
                }
                c.brk = vt < c.v - 0.8;
                c.v += clamp(vt - c.v, -14 * dt, Math.max(0.5 * dt, (R.map.city ? 9 : 7.5) * dt * (1 - c.v / (R.map.city ? 62 : 40)) - 9.8 * sg * dt));
                // 앞차 피하기 (차로 바꾸기)
                if (!c.tr) for (const o of R.all) { if (o === c) continue; const ds = o.s - c.s; if (ds > 0 && ds < 18 && Math.abs(o.lat - c.lat) < 2.6 && o.v < c.v) { const opts = (R.battle ? [0, 2] : [0, 1, 2]).filter((l) => l !== c.lane).sort((p, q) => Math.abs(p - c.lane) - Math.abs(q - c.lane)); for (const l of opts) if (!R.all.some((x) => x !== c && Math.abs(x.s - c.s) < 10 && Math.abs(x.lat - LANES[l]) < 2.4)) { c.lane = l; break; } } }
                let tl = c.tr ? (ROAD_W >= 15 ? (c.ln ? 5.6 : 1.9) : 2.75) : R.battle ? (c.lane ? 1 : -1) * ROAD_W / 4 : LANES[c.lane];
                if (!c.tr) { const hf = ROAD_W / 2 - 1.3, cl = !R.all.some((o) => o !== c && !o.fin && Math.abs(o.s - c.s) < 13), kk = at(C, c.s + 4 + c.v * 0.5).k; if (cl) tl = clamp((R.battle ? 0 : tl * 0.5) + clamp(kk * 110, -2.6, 2.6), -hf, hf); if (c.errT > 0) tl = c.errD * hf; }   // 둘레에 차가 없으면 코너 안쪽으로 파고듦
 c.dl = clamp(tl - c.lat, -2.4 * dt, 2.4 * dt); c.lat += c.dl;
                c.s += c.v * dt;
            }
            // 부딪힘 (s·lat 공간)
            for (let i = 0; i < R.all.length; i++) for (let j = i + 1; j < R.all.length; j++) {
                const p = R.all[i], q = R.all[j], ds = q.s - p.s, dl = q.lat - p.lat; if (p.opp || q.opp || p.remote || q.remote) continue;   // 마주 오는 차는 freeTick 에서 따로
                if (p.fin && q.fin && !p.me && !q.me) continue;   // 도착한 상대 차끼리는 제자리로 가는 중이라 밀지 않음
                if (Math.abs(ds) < 4.3 && Math.abs(dl) < 2.0) {
                    const [b, f] = ds > 0 ? [p, q] : [q, p];   // 뒤차, 앞차
                    if (!b.park) { const rel = b.v - f.v; if (rel > 0) { b.v = f.v; if ((b.me || f.me) && rel > 4 && R.hitCd <= 0) { AUD.fx.hit(Math.min(1, rel / 12)); R.hitCd = 0.9; R.shake = 0.35; } } }   // 세워 둔 상대 차(park)는 뒤차로 치지 않음: 속도·자리를 바꾸지 않음
                    const push = (2.0 - Math.abs(dl)) * 0.5 * Math.sign(dl || (p.me ? -1 : 1));
                    const pf = p.fin && !p.me, qf = q.fin && !q.me;   // 도착해 세워 둔 상대 차는 밀리지 않음 (대신 부딪힌 쪽이 다 밀림)
                    if (!pf) p.lat -= push * (qf ? 1 : p.me ? 0.3 : 0.7);
                    if (!qf) q.lat += push * (pf ? 1 : q.me ? 0.3 : 0.7);
                    if (Math.abs(ds) < 3.5 && !b.park) { b.s = f.s - 4.3; }
                }
            }
            // 고스트: 0.1초마다 내 위치 기록 · 저장된 최고 기록 재생
            if ((R.map.ghost || R.vs) && go) { R.recT -= dt; if (R.recT <= 0 && !me.fin) { R.recT += 0.2; R.rec.push(Math.round(me.s * 10) / 10, Math.round(me.lat * 100) / 100, Math.round((me.yaw + me.slip) * 1000) / 1000); }
                const G = R.ghost; if (G) { const d = G.gd.d, f = Math.max(0, R.t) / (G.gd.dt || 0.1), i = Math.min(Math.floor(f), d.length / 3 - 2), t = Math.min(1, f - i), a = i * 3, b = a + 3; G.ps = G.s; G.s = d[a] + (d[b] - d[a]) * t; G.lat = d[a + 1] + (d[b + 1] - d[a + 1]) * t; G.yaw = d[a + 2] + (d[b + 2] - d[a + 2]) * t; G.v = Math.max(0, (G.s - (G.ps || G.s)) / Math.max(dt, 1e-3)); } }
            // 도착
            if (R.cp && R.phase === "go" && R.cp.i < 3 && me.s >= R.cp.s[R.cp.i]) { const P = R.cp; P.t.push(R.t); P.i++; P.msgT = 3; AUD.fx.gate(); }   // 체크포인트 통과: 구간 기록
            if (R.cp && R.cp.msgT > 0) R.cp.msgT -= dt;
            for (const c of R.all) if (!R.free && !c.remote && !c.fin && c.s >= C.L - 12) { c.fin = R.t; c.place = R.all.filter((x) => x.fin).length; if (!c.me) c.slot = parkSlot(R, c); }
            if (me.fin && R.phase === "go") {
                R.phase = "done"; R.rank = me.place;
                if (R.vs) vsFinish(R); else {
                const kmh = Math.round(C.L / me.fin * 3.6), sc = Math.max(0, R.map.ghost ? kmh * 10 : ((R.battle ? 7 : R.all.length + 1) - R.rank) * 1000 + kmh * 10); api.score(sc); const nb = api.record(sc);
                const bk = "best." + (R.map.ghost ? "ghost." : "") + regK(R.map) + "." + R.map.idx + (R.map.rev ? "r" : ""); let lost = false;   // 최고 기록 · 메달 저장 실패 여부
                if (R.map.day) daySave(R.map, me.fin);
                if (R.map.ghost) { const og = ghostOk(load(ghostKey(R.map), null)); R.gdiff = R.ghost ? me.fin - R.ghost.gd.t : null; { let md = 0; for (let l = 1; l <= 3; l++) if (me.fin <= simGhost(R.C, l, R.grip, ghostKey(R.map)).t) md = l; R.medal = md; } if (!og || me.fin < og.t) { R.rec.push(Math.round(me.s * 10) / 10, Math.round(me.lat * 100) / 100, 0); const sv = saveGhost(ghostKey(R.map), { t: me.fin, car: curCar().id, dt: 0.2, at: Date.now(), d: R.rec }); R.newG = sv.ok; R.saveMsg = sv.ok ? (sv.cut ? `오래된 고스트 기록 ${sv.cut}개를 지우고 저장함` : "") : "기록 저장 실패(저장 공간 부족)" + (sv.cut ? ` · 오래된 고스트 기록 ${sv.cut}개를 지웠으나 모자람` : ""); }
                    const mk = "medal." + ghostKey(R.map); if (R.medal > (load(mk, 0) | 0) && !save(mk, R.medal)) lost = true; }   // 메달은 고스트 저장(옛 기록 정리) 뒤에 저장
                if (R.cp && R.cp.t.length === 3) { const bt = loadT(bk); if ((!bt || me.fin < bt) && !save("split." + bk, R.cp.t.map((v) => Math.round(v * 1000) / 1000))) lost = true; }   // 최고 기록일 때 구간 기록도 저장
                { const bt = loadT(bk); if ((!bt || me.fin < bt) && !save(bk, me.fin)) lost = true; }   // 최고 기록도 고스트 저장 뒤에
                if (lost) R.saveMsg = (R.saveMsg ? R.saveMsg + " · " : "") + "최고 기록·메달 저장 실패(저장 공간 부족)";
                if (R.battle) { if (R.rank === 1) { const o = load(winKey(R.map), 0) | 0; R.first = !o; if (st.diff + 1 > o) save(winKey(R.map), st.diff + 1); } R.drift = (R.drift || 0) + Math.round(R.dr || 0); R.dr = 0; const dk = "drift." + regK(R.map) + "." + R.map.idx + (R.map.rev ? "r" : ""); if (R.drift > (load(dk, 0) | 0)) { R.driftB = true; save(dk, R.drift); } }
                else if (!R.map.ghost && R.map.mode === "rally") { R.pt = RP[R.rank - 1] || 0; if (R.pt > (load("rp." + R.map.idx, 0) | 0)) save("rp." + R.map.idx, R.pt); R.cup = cupOf(R.map.idx); }
                if (!R.map.ghost) R.sumT = `${R.rank}위 · ${fmtT(me.fin)}` + (R.battle ? ` · 드리프트 ${R.drift.toLocaleString("ko-KR")}점${R.driftB ? " (최고)" : ""}${R.first ? " · 이 고개 첫 승리!" : ""}` : R.cup ? ` · +${R.pt}점 · 컵 ${R.cup.c + 1}: ${R.cup.t}/100점 (${R.cup.n})` : "");
                bgmStop(); AUD.fx.jingle(R.rank); if (!st.still && !(R.rank > 1)) confetti(); setTimeout(() => { if (alive) achCheck(); }, 2200);
                setTimeout(() => { if (alive && race === R && R.phase === "done" && !R.map.tut) rkShow(R.map, { t: me.fin, car: curCar().id, rec: R.map.ghost ? R.rec.slice() : null }); }, 1300);   // 온라인 순위 + 기록 올리기
                R.sum = R.map.ghost ? [`${R.medal ? MEDAL[R.medal].n + " · " : ""}${fmtT(me.fin)}`, `${R.medal ? MEDAL[R.medal].n : "메달 없음"}${R.gdiff == null ? "" : R.gdiff < 0 ? ` · 고스트보다 ${(-R.gdiff).toFixed(2)}초 빠름` : ` · 고스트보다 ${R.gdiff.toFixed(2)}초 느림`}${R.newG ? " · 내 최고 기록 저장" : ""}${R.saveMsg ? " · " + R.saveMsg : ""}`] : [`${R.rank}위 · ${fmtT(me.fin)}`, `평균 ${kmh}km/h${R.battle ? ` · 드리프트 ${R.drift.toLocaleString("ko-KR")}점${R.driftB ? "(최고)" : ""}` : R.cup ? ` · +${R.pt}점 · 컵 ${R.cup.c + 1}: ${R.cup.t}/100점 (${R.cup.n})` : ""}${nb ? " · 최고 점수!" : ""}${R.saveMsg ? " · " + R.saveMsg : ""}`]; rev++;
                }
            }
            if (me.s > C.L - 1) me.s = C.L - 1;
            // 소리: 내 엔진 · 가까운 상대 엔진 · 바람 · 타이어 · 벽 · 흙길
            const g0 = R.eng.gear(); R.eng.update(me.v, me.st.vmax, me.fin ? 0 : thr, 1, dt); if (R.eng.gear() > g0 && thr) AUD.fx.shift(); else if (R.eng.gear() < g0) AUD.fx.shift(true);
            let nc = null, nd = 1e9; for (const c of R.ai) { if (c.gone) continue; const d = Math.abs(c.s - me.s); if (d < nd) { nd = d; nc = c; } }
            if (nc) { const acc = nc.v - (nc.pv || 0); nc.pv = nc.v; const ah = nc.s >= me.s ? 1 : -1, cl = (me.v - (nc.opp ? -nc.v : nc.v)) * ah, sp = (nc.lat - me.lat) / Math.max(2.5, nd * 0.6); R.reng.update(nc.v, nc.vmax || 30, acc > 0.01 ? 1 : 0, 0.8 / (1 + (nd / 14) ** 2), dt, clamp(sp, -0.9, 0.9), clamp(1 + cl / 210, 0.84, 1.2)); }
            else R.reng.update(0, 30, 0, 0, dt, 0, 1);   // 남은 상대 차가 없으면 상대 엔진 소리를 끔
            for (const c of R.ai) { if (c.gone || c.s < -100) { c.wd = null; continue; } const d = c.s - me.s, rv = Math.abs(me.v - (c.opp ? -c.v : c.v)); if (c.wd && c.wd * d < 0 && Math.abs(d) < 12 && rv > 7 && Math.abs(c.lat - me.lat) < 6) AUD.fx.whoosh(clamp(rv / 38, 0.2, 1), Math.sign(c.lat - me.lat) * 0.8); c.wd = d; }   // 스쳐 지나가는 바람 소리
            R.scrapeT = (R.scrapeT || 0) - dt;
            const rl = C.rel ? C.rel[clamp(Math.round(me.s / STEP), 0, C.n - 1)] : 0, offN = Math.abs(me.lat) > ROAD_W / 2 + 0.3; if (offN !== !!R.offP) { R.offP = offN; if (me.v > 6) AUD.fx.bump(Math.min(1, me.v / 25)); }
            AUD.loopsSet(me.v, Math.abs(me.slip), R.scrapeT > 0, offN, /dirt|gravel|sand|snow/.test(world.M.surf), { brk, tunnel: clamp((-rl - 3.5) / 3, 0, 1), crowd: me.s < 150 ? 1 : me.s > C.L - 280 ? clamp((me.s - C.L + 280) / 120, 0, 1) : 0.05 });
            if (!R.free && !R.finS && !me.fin && C.L > 1800 && C.L - 12 - me.s < 900) { R.finS = true; AUD.music.final(); }   // 도착 900m 앞: 마지막 후렴
            if ((R.heatT = (R.heatT || 0) - dt) <= 0) { R.heatT = 0.5; AUD.music.heat(R.free ? (R.free.job.left < 25 ? 1 : clamp((me.v - 28) / 12, 0, 0.7)) : R.ai.length ? clamp(1.3 - nd / 30, 0, 1) : 0); }
            if (R.songT > 0) R.songT -= dt;
            if (R.shake > 0) R.shake = Math.max(0, R.shake - dt);
        }
        function emitDust(c, k) {
            const W2 = world; if (!W2.dust) return;
            for (let q = 0; q < k; q++) { const p = W2.dustP[W2.dustI++ % W2.dustP.length], h = at(race.C, c.s - 2.2), th = h.th + (c.yaw || 0), nx = -Math.sin(h.th), nz = Math.cos(h.th); p.x = h.x + nx * c.lat - Math.cos(th) * 0.5 + (Math.random() - 0.5) * 1.6; p.z = h.z + nz * c.lat - Math.sin(th) * 0.5 + (Math.random() - 0.5) * 1.6; p.y = h.y + 0.3; p.vx = (Math.random() - 0.5) * 2; p.vz = (Math.random() - 0.5) * 2; p.vy = 0.8 + Math.random(); p.life = 1.2; }
        }
        function rearWheels(c) {   // 뒷바퀴 두 개의 세상 위치 · 차 몸 방향
            const w = carWorld(c), hb = w.th + c.yaw + c.slip, fx = Math.cos(hb), fz = Math.sin(hb), sx = -fz, sz = fx;
            return { hb, y: w.y, p: [-1, 1].map((sd) => [w.x - fx * 1.4 + sx * sd * 0.8, w.z - fz * 1.4 + sz * sd * 0.8]) };
        }
        function emitSmoke(c) {
            const W2 = world, r = rearWheels(c);
            for (const [x, z] of r.p) { const p = W2.smokeP[W2.smokeI++ % W2.smokeP.length]; p.x = x; p.z = z; p.y = r.y + 0.3; p.vx = (Math.random() - 0.5) * 3; p.vz = (Math.random() - 0.5) * 3; p.vy = 0.6 + Math.random() * 1.2; p.life = 1.4; }
        }
        const _m4 = { m: null, q: null };
        function skid(c) {
            const W2 = world, T3 = T, r = rearWheels(c); if (!_m4.m) { _m4.m = new T3.Matrix4(); _m4.q = new T3.Quaternion(); }
            _m4.q.setFromAxisAngle(new T3.Vector3(0, 1, 0), Math.PI / 2 - r.hb);
            for (const [x, z] of r.p) { _m4.m.compose(new T3.Vector3(x, r.y + 0.04, z), _m4.q, new T3.Vector3(1, 1, 1)); W2.skid.setMatrixAt(W2.skidI++ % W2.skid.count, _m4.m); }
            W2.skid.instanceMatrix.needsUpdate = true;
        }
        const AIR = { m: null };
        function airTick(R, dt) {   // 바퀴 자국 · 가로등 빛줄기
            const W2 = world, me = R.me; if (!AIR.m) { AIR.m = new T.Matrix4(); AIR.q = new T.Quaternion(); AIR.p = new T.Vector3(); AIR.s = new T.Vector3(1, 1, 1); }
            if (W2.trk && dt > 0) { let ch = false;
                for (const c of R.all) { if (c.gone || c.v < 1 || Math.abs(c.s - me.s) > 70 || Math.abs(c.lat) > ROAD_W / 2 + 0.4) { c.tkS = null; continue; } if (c.tkS != null && Math.abs(c.s - c.tkS) < 1) continue; const jump = c.tkS == null || Math.abs(c.s - c.tkS) > 8, n = jump ? 1 : Math.min(4, Math.floor(Math.abs(c.s - c.tkS))), o = c.mesh, P0 = o.position, L0 = c.tkP || P0.clone();
                    for (let q = 1; q <= n; q++) for (const sd of [-0.78, 0.78]) { AIR.p.set(sd, 0.05, -1.35).applyQuaternion(o.quaternion).add(jump ? P0 : AIR.t || (AIR.t = new T.Vector3()).copy(L0).lerp(P0, q / n)); if (AIR.t) AIR.t = null; AIR.m.compose(AIR.p, o.quaternion, AIR.s); W2.trk.setMatrixAt(W2.trkI++ % W2.trk.count, AIR.m); }
                    c.tkS = c.s; (c.tkP || (c.tkP = new T.Vector3())).copy(P0); ch = true; }
                if (ch) W2.trk.instanceMatrix.needsUpdate = true; }
            if (W2.lampB && (W2.lbT = (W2.lbT || 0) - dt) <= 0) { W2.lbT = 0.25; const x = cam.position.x, z = cam.position.z, L = W2.lamps.map((l) => [l, (l.x - x) ** 2 + (l.z - z) ** 2]).filter((a) => a[1] < 16900).sort((a, b) => a[1] - b[1]).slice(0, 14); AIR.q.setFromAxisAngle(AIR.p.set(1, 0, 0), Math.PI / 2);
                L.forEach(([l], k) => { AIR.m.compose(AIR.p.set(l.x, l.y - 0.1, l.z), AIR.q, new T.Vector3(2.9, 2.9, 6.9)); W2.lampB.setMatrixAt(k, AIR.m); }); W2.lampB.count = L.length; W2.lampB.instanceMatrix.needsUpdate = true; }
        }
        const _v = { x: 0, y: 0, z: 0 };
        function carWorld(c) { const h = at(race.C, c.s), nx = -Math.sin(h.th), nz = Math.cos(h.th); _v.x = h.x + nx * c.lat; _v.z = h.z + nz * c.lat; _v.y = h.y; if (race.C.rel) { const k = 1 - inTun(race.C.rel[h.i]); if (k > 0) _v.y += k * (hq(_v.x, _v.z) - hq(h.x, h.z)); } return { x: _v.x, y: _v.y, z: _v.z, th: h.th, i: h.i }; }
        function place(dt) {
            const R = race, C = R.C;
            for (const c of R.all) {
                const w = carWorld(c), yaw = c.me ? c.yaw + c.slip : c.opp ? Math.PI : Math.atan2(c.dl || 0, Math.max(0.6 * dt, c.v * dt)) * (c.v > 1 ? 1 : 0) + (c.slip || 0);
                const hd = w.th + yaw, ahead = at(C, c.s + 2), behind = at(C, c.s - 2), pitch = Math.atan2(ahead.y - behind.y, 4);
                c.mesh.position.set(w.x, w.y, w.z); c.mesh.rotation.set(0, 0, 0); c.mesh.rotation.y = Math.PI / 2 - hd; if (C.rel) { const k = 1 - inTun(C.rel[w.i]); hq(w.x, w.z); const cx = Math.cos(hd), cz = Math.sin(hd), fw = pitch * Math.cos(hd - w.th) + k * (HGX * -Math.sin(w.th) + HGZ * Math.cos(w.th)) * Math.sin(hd - w.th); c.rx = (c.rx || 0) + (fw - (c.rx || 0)) * Math.min(1, dt * 14); c.mesh.rotateX(-c.rx); c.mesh.rotateZ(-Math.atan(k * (HGX * -cz + HGZ * cx))); } else c.mesh.rotateX(-pitch);
                for (const wh of c.mesh.userData.wheels) wh.rotation.x += c.v * dt / 0.35;
                if (c.me && c.mesh.userData.steer) { const a = clamp(-(c.steer * 0.42) + c.slip * 0.6, -0.55, 0.55); for (const w2 of c.mesh.userData.steer) w2.rotation.y += (a - w2.rotation.y) * Math.min(1, dt * 12); }   // 앞바퀴가 핸들 방향으로 꺾임 (미끄러질 때는 반대로)
                if (!c.mesh.userData.hq) for (const b of c.mesh.userData.tail.children) { if (b.userData.z0 == null) b.userData.z0 = b.position.z; const L = 1; b.scale.z = L; b.position.z = b.userData.z0 - (L - 1) * 0.02; }   // 미등 잔상은 빛 번짐이 대신함
                const bk = c.me ? keys.ArrowDown || keys.s : c.brk; c.mesh.userData.tail.material.color.setHex(bk ? 0xff4050 : world.M.night ? 0xc01020 : 0x701018); if (st.q) c.mesh.userData.tail.material.color.multiplyScalar(bk ? 5 : world.M.night ? 2.6 : 1);
                c.wx = w.x; c.wz = w.z; c.hd = hd - (c.slip || 0);
            }
            if (R.ghost) { const G = R.ghost, w = carWorld(G), hd = w.th + G.yaw, ah = at(C, G.s + 2), bh = at(C, G.s - 2); G.mesh.position.set(w.x, w.y, w.z); G.mesh.rotation.set(0, 0, 0); G.mesh.rotation.y = Math.PI / 2 - hd; G.mesh.rotateX(-Math.atan2(ah.y - bh.y, 4)); for (const wh of G.mesh.userData.wheels) wh.rotation.x += G.v * dt / 0.35; G.mesh.visible = R.t > 0 && Math.hypot(w.x - cam.position.x, w.z - cam.position.z) > 3.4; }
            const me = R.me, shk = st.still ? 0 : Math.min(1, (me.v / 32) ** 2) * 0.05 + R.shake * 0.35, sh3 = [0, 0, 0].map(() => (Math.random() - 0.5) * shk), w = { x: me.mesh.position.x, y: me.mesh.position.y, z: me.mesh.position.z }, dx = Math.cos(me.hd), dz = Math.sin(me.hd);
            me.mesh.visible = st.view !== 2;
            const aim = (p, l, z) => { for (let q = 0; q < 2; q++) { cam.position.set(p[0] + sh3[0] * q, p[1] + sh3[1] * q, p[2] + sh3[2] * q); cam.lookAt(l[0], l[1], l[2]); if (z) cam.rotateZ(z); if (!q) { cam.updateMatrixWorld(); calm = cam.matrixWorld.clone(); } } }; let calm = null;   // calm: 흔들림을 뺀 카메라 (속도 번짐 계산용 — 떨림이 번짐으로 커지지 않게)
            if (st.view !== 2) {
                // 카메라는 길을 따라 뒤에 둠 (굽이에서 산·벽을 가로지르지 않게), 차 방향은 조금만 섞음
                const near = st.view === 1, back = near ? 3.5 : 5, hgt = near ? 1.6 : 1.95;   // 멀리: 뒤 5m · 가까이: 화면 맨 아래에 후미등이 걸리는 자리
                if (dt > 0) { const a = (me.v - (R.pv === undefined ? me.v : R.pv)) / dt; R.pv = me.v; R.acc = (R.acc || 0) + (clamp(a, -20, 20) - (R.acc || 0)) * (1 - Math.exp(-dt * 3)); }
                const lag = st.still || near ? 0 : clamp((R.acc || 0) * 0.2, -0.4, 1.8);   // 치고 나갈 때 카메라가 조금 늦게 따라옴
                const bp = at(C, me.s - back - lag), bnx = -Math.sin(bp.th), bnz = Math.cos(bp.th);
                const pathP = { x: bp.x + bnx * me.lat * 0.85, z: bp.z + bnz * me.lat * 0.85 }, headP = { x: w.x - dx * (back + lag), z: w.z - dz * (back + lag) }, mixk = near ? 0.85 : 0.35;
                const tp = { x: pathP.x * (1 - mixk) + headP.x * mixk, y: Math.max(bp.y, w.y) + hgt, z: pathP.z * (1 - mixk) + headP.z * mixk };
                if (!R.camP) R.camP = { ...tp }; const f = near ? 1 : 1 - Math.exp(-dt * (9 + me.v * 0.25)); R.camP.x += (tp.x - R.camP.x) * f; R.camP.y += (tp.y - R.camP.y) * f; R.camP.z += (tp.z - R.camP.z) * f;
                const ap = at(C, me.s + (near ? 7 : 9));
                cam.fov = fovP(st.still ? (near ? 74 : 70) : (near ? 74 : Math.min(82, 64 + me.v * 0.36)) + 8 * (R.bk || 0)); const LK = [(w.x + dx * 5) * 0.6 + (ap.x - Math.sin(ap.th) * me.lat) * 0.4, w.y + (near ? 1.25 : 1.0), (w.z + dz * 5) * 0.6 + (ap.z + Math.cos(ap.th) * me.lat) * 0.4]; aim([R.camP.x, R.camP.y, R.camP.z], LK, 0);
            } else {
                cam.fov = fovP(72 + (st.still ? 0 : 8 * (R.bk || 0))); R.camP = null;
                const sd2 = Math.sin(me.slip) * 6;
                aim([w.x + dx * 0.1 + Math.sin(me.hd) * 0.38, w.y + 1.25, w.z + dz * 0.1 - Math.cos(me.hd) * 0.38], [w.x + dx * 20 - dz * sd2, w.y + 1.0 + (at(C, me.s + 20).y - at(C, me.s).y), w.z + dz * 20 + dx * sd2], R.free ? -me.steer * 0.08 * Math.min(1, me.v / 25) : 0);   // 핸들을 꺾으면 화면이 기울어짐
            }
            cam.updateProjectionMatrix(); if (world.sky) world.sky.position.copy(cam.position);
            if (world.stream && race && race.me) { world.stream(cam.position.x, cam.position.z, 1 / 60); }
            if (race && race.free && world.root && race.free.ramp !== world.rampOf) {   // 고가 ↔ 아랫길 갈아타는 길 (지금 고른 갈림길 것만 그림)
                world.rampOf = race.free.ramp; if (world.rampM) { world.root.remove(world.rampM); world.rampM.geometry.dispose(); world.rampM = null; }
                const Rp = world.rampOf; if (Rp) { const P = [], I = [], hw = 5.5;
                    Rp.forEach((p, i) => { const a = Rp[Math.max(0, i - 1)], b = Rp[Math.min(Rp.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * hw, nz = (b[0] - a[0]) / L * hw, y = (p[2] || 0) + 0.04;
                        const gl = hq(p[0] + nx, p[1] + nz), gr = hq(p[0] - nx, p[1] - nz);
                        P.push(p[0] + nx, y + gl, p[1] + nz, p[0] - nx, y + gr, p[1] - nz, p[0] + nx, gl, p[1] + nz, p[0] - nx, gr, p[1] - nz, p[0] + nx, y + gl + 0.8, p[1] + nz, p[0] - nx, y + gr + 0.8, p[1] - nz);
                        if (i) { const k = (i - 1) * 6, q = k + 6; I.push(k, q, k + 1, k + 1, q, q + 1, k, k + 2, q, k + 2, q + 2, q, k + 1, q + 1, k + 3, k + 3, q + 1, q + 3, k, q, k + 4, k + 4, q, q + 4, k + 1, k + 5, q + 1, k + 5, q + 5, q + 1); } });
                    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
                    world.rampM = new T.Mesh(g, GX.concrete(new T.MeshStandardMaterial({ color: 0x8e8f8c, side: T.DoubleSide }))); world.root.add(world.rampM); } }
            if (world.cull) { const far = world.M.fogF + 60; for (const [m, d] of world.cull) { const b = m.boundingSphere || m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - cam.position.x, b.center.z - cam.position.z) < (d || far) + b.radius; } }   // 멀리 있는 구역은 그리지 않음 (난간 240m · 다른 소품 330m · 나머지는 안개 끝)
            for (const c of R.ai) { if (c.gone || (c.tr && c.s < -100)) { c.mesh.visible = false; continue; } const p = c.mesh.position; if (c.tr) { const dd = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (dd > 280) { c.mesh.visible = false; continue; } const nearW = dd < 90; for (const wh of c.mesh.userData.wheels) wh.visible = nearW; } c.mesh.visible = st.view === 2 || Math.hypot(p.x - cam.position.x, p.y + 0.7 - cam.position.y, p.z - cam.position.z) > 3.4; }   // 카메라에 겹친 차는 잠깐 숨김
            if (world.sun && st.gfx) { const S = SHQ[st.q], tx = S[1] * 2 / S[0], o = world.sunOff, f = world.sunF || (world.sunF = (() => { const d = o.clone().normalize(), r = new T.Vector3(0, 1, 0).cross(d).normalize(); return { r, u: d.clone().cross(r) }; })()), c = new T.Vector3(w.x + dx * S[1] * 0.55, w.y, w.z + dz * S[1] * 0.55), a = c.dot(f.r), b = c.dot(f.u); c.addScaledVector(f.r, Math.round(a / tx) * tx - a).addScaledVector(f.u, Math.round(b / tx) * tx - b); world.sun.position.copy(c).add(o); world.sun.target.position.copy(c); }
            if (world.carLight) world.carLight.position.set(w.x, w.y + 4, w.z);
            if (world.head2 && R.ai[0]) { const c = R.ai.find((o) => !o.gone); world.head2.visible = !!c; if (c) { const cx = Math.cos(c.hd), cz = Math.sin(c.hd), py = c.mesh.position.y; world.head2.position.set(c.wx + cx * 1.8, py + 1, c.wz + cz * 1.8); world.head2.target.position.set(c.wx + cx * 30, py, c.wz + cz * 30); } }
            if (world.lampL) { const L = R.free ? world.lamps.filter((l) => Math.abs(l.x - w.x) < 70 && Math.abs(l.z - w.z) < 70).map((l) => [l, (l.x - w.x - dx * 25) ** 2 + (l.z - w.z - dz * 25) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 3).map((a) => a[0]) : world.lamps.filter((l) => l.s > me.s - 25).slice(0, 3); world.lampL.forEach((pl, k) => { const l = L[k]; if (l) { pl.position.set(l.x, l.y - 0.5, l.z); pl.intensity = 220; } else pl.intensity = 0; }); }
            if (world.head) { world.head.position.set(w.x + dx * 1.8, w.y + 1.0, w.z + dz * 1.8); world.head.target.position.set(w.x + dx * 30, w.y, w.z + dz * 30); }
            if (world.rain) world.rain.userData.tick(cam, dt);
            GX.look.spd = st.mb && !st.still && st.q > 0 && R.phase !== "done" ? Math.max(clamp((me.v - 28) / 20, 0, 1), clamp(R.bk || 0, 0, 1) * 0.8) : 0;   // 시속 100km 부터 속도선, 170km 에서 가장 진함
            airTick(R, dt);
            GX.motion(calm, [me.mesh, ...R.ai.filter((c) => c.mesh.visible && !c.gone && Math.abs(c.s - me.s) < 90).sort((a, b) => Math.abs(a.s - me.s) - Math.abs(b.s - me.s)).slice(0, 5).map((c) => c.mesh)], dt, me.v, !!st.mb && !st.still && st.q > 0);
            if (world.smoke) { const a = world.smoke.geometry.attributes.position, aL = world.smoke.geometry.attributes.aL; world.smokeP.forEach((p, i) => { aL.array[i] = Math.max(0, p.life / 1.4); if (p.life > 0) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; a.setXYZ(i, p.x, p.y, p.z); } else a.setXYZ(i, 0, -9999, 0); }); aL.needsUpdate = true; a.needsUpdate = true; }
            if (world.dust) { const a = world.dust.geometry.attributes.position, aL = world.dust.geometry.attributes.aL; world.dustP.forEach((p, i) => { aL.array[i] = Math.max(0, p.life / 1.2); if (p.life > 0) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; a.setXYZ(i, p.x, p.y, p.z); } else a.setXYZ(i, 0, -9999, 0); }); aL.needsUpdate = true; a.needsUpdate = true; }
        }

        // ---------------------------------------------------- 화면 위 글자 · 계기판 · 미니맵
        const fmtT = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, "0")}`; };
        function txt(s, x, y, col, size, align, mw) {   // 글씨 (가장 작은 크기 11 · mw = 넘치면 이 폭 안으로 좁힘)
            hx.font = `bold ${Math.max(11, size || 11)}px sans-serif`; hx.textAlign = align || "left"; hx.fillStyle = "#000a";
            if (!mw && align === "center") mw = W - 12; if (mw) { hx.fillText(s, x + 0.7, y + 0.7, mw); hx.fillStyle = col || "#fff"; hx.fillText(s, x, y, mw); } else { hx.fillText(s, x + 0.7, y + 0.7); hx.fillStyle = col || "#fff"; hx.fillText(s, x, y); }
        }
        function drawHud() {
            hx.setTransform(HK, 0, 0, HK, 0, 0); hx.imageSmoothingEnabled = false; hx.clearRect(0, 0, W, H);
            { const on = st.mode === "race" && race && race.free && world && world.M.night, bl = false;   // 자유 드라이브(밤): 빛 번짐(가장 낮은 화질에서는 끔) + 화면 가장자리 어둡게
              if (bl) { fxx.filter = "brightness(0.7) contrast(2.6) saturate(1.4)"; fxx.drawImage(glc, 0, 0, 120, 68); }
              if ((fxc.style.display !== "none") !== !!bl) fxc.style.display = bl ? "block" : "none";
              if (on && !st.q) { const g = hx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); g.addColorStop(0, "rgba(8,2,20,0)"); g.addColorStop(1, "rgba(8,2,20,.6)"); hx.fillStyle = g; hx.fillRect(0, 0, W, H); } }
            if (st.mode === "load" || st.mode === "error" || st.mode === "gen") {
                hx.fillStyle = st.mode === "gen" ? "#0008" : "#14121b"; hx.fillRect(0, 0, W, H);
                txt(st.mode === "error" ? st.err : st.msg, W / 2, H / 2, st.mode === "error" ? "#ff6b81" : "#fff", 12, "center", W - 24); return;
            }
            if (st.mode === "menu" && UI && !st.pk && needS()) { hx.fillStyle = "#0008"; hx.fillRect(0, 0, W, H); txt("서울 지도 받는 중... (처음 한 번 · 약 4MB)", W / 2, H / 2, "#fff", 12, "center", W - 24); return; }
            if (st.mode === "menu") { if (!UI) txt("화면을 만드는 중...", W / 2, H / 2, "#fff", 12, "center"); return; }
            if (!race) return;
            const R = race, me = R.me, C = R.C, PT = port(), CO = PT ? (R.free ? 128 : 74) : 0, RW = PT ? 138 : 220, BY = PT && PAD ? PAD.h() / (wrap.clientWidth / W) : 0;   // CO: 세로 화면에서 가운데 글씨를 왼쪽 위 숫자판 아래로 내리는 거리 · BY: 세로 화면 터치 단추 높이
            if (R.phase === "done" && !R.vs) { if (C.real) txt("© OpenStreetMap contributors", 6, H > W ? 14 : H - 5, "#ffffffaa", 11, "left", 205); return; }   // 세로 화면은 아래 단추에 가려지므로 위에. 결과 카드(UI)만 보임
            const PL = PAD && !PT ? 150 : 0;   // 가로 터치: 오른쪽 아래 단추를 피하는 폭
            { const L = R.free ? [6, 12, Math.min(182, W - 90), 126] : [6, 6, 108, 88]; hx.fillStyle = "rgba(10,12,24,.42)"; hx.beginPath(); hx.roundRect(L[0], L[1], L[2], L[3], 7); hx.fill(); }
            // 속도선 (빠를수록 화면 가장자리에 흰 줄)
            if (R.boost && !me.fin) txt("▲ 부스터 ▲", PT ? W - 10 : W - (PL ? PL - 14 : 66), PT ? H - BY - 24 : H - 44, Math.floor(R.t * 8) % 2 ? "#ffd479" : "#ff8a2a", 13, "right");
            if (me.v > 23 && R.phase !== "count") { const a = Math.min(0.5, (me.v - 23) / 16); hx.strokeStyle = R.boost ? `rgba(255,170,80,${a + 0.2})` : `rgba(255,255,255,${a})`; hx.lineWidth = 1; for (let i = 0; i < 18; i++) { const an = Math.random() * Math.PI * 2, r0 = 150 + Math.random() * 60, r1 = r0 + 30 + Math.random() * 60; hx.beginPath(); hx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0 * 0.6); hx.lineTo(W / 2 + Math.cos(an) * r1, H / 2 + Math.sin(an) * r1 * 0.6); hx.stroke(); } }
            if (st.view === 2) drawCockpit(me);
            // 순위
            const rank = 1 + R.ai.filter((c) => !c.gone && ((c.fin && (!me.fin || c.fin < me.fin)) || (!c.fin && !me.fin && c.s > me.s))).length;
            const fr = R.vs ? R.rank || 1 : me.place;   // 대전은 승패로 정한 순위 (도착 신호가 늦게 올 수 있어서)
            if (R.free) freeHud(R); else if (!R.map.ghost) { txt(`${me.fin ? fr : rank}`, 10, 30, "#ffd479", 26); txt(`/${R.all.length}위`, (me.fin ? fr : rank) >= 10 ? 44 : 30, 30, "#fff", 11); } else txt("타임어택", 10, 28, "#c8b0ff", 14);
            if (R.ai[0] && !R.ai[0].gone && (R.battle || R.vs) && !(R.vs && R.vs.group) && R.phase !== "count" && !me.fin) { const gap = R.ai[0].s - me.s, ahead = gap < 0; const who = R.vs && R.vs.opp ? R.vs.opp.nick : "라이벌"; txt(ahead ? `${who}보다 ${Math.round(-gap)}m 앞` : `${who}까지 ${Math.round(gap)}m`, W / 2, CO + 46, ahead ? "#7ee0a0" : "#ff6b81", 11, "center"); }
            if (R.ghost && R.phase !== "count" && !me.fin) { const gap = R.ghost.s - me.s; txt(gap > 0 ? `고스트까지 ${Math.round(gap)}m` : `고스트보다 ${Math.round(-gap)}m 앞`, W / 2, CO + 46, gap > 0 ? "#ff6b81" : "#7ee0a0", 11, "center"); } else if (R.map.ghost && !R.map.tut && !R.ghost && R.phase !== "count" && !me.fin) txt("내 기록 없음 · 이번 판이 고스트가 됨", W / 2, CO + 46, "#cfe", 11, "center");
            if (RADIO.el) RADIO.el.muted = !!st.paused || !!(window.Chip && Chip.isMuted && Chip.isMuted());
            const NX = PAD ? W / 2 : W - 8, NY = PAD ? (PT ? H - BY - 62 : H - 44) : 108, NA = PAD ? "center" : "right", NW = PAD ? 170 : RW;
            if (st.volT > 0) { st.volT -= 1 / 60; txt("♪ " + st.volS, NX, NY + (PAD ? -14 : 14), "#cfe", 11, NA, NW); }
            if (st.radioErr > 0) { st.radioErr -= 1 / 60; txt(st.radioMsg || "라디오를 틀 수 없음", NX, NY, "#ff8a8a", 11, NA, PAD || PT ? NW : 300); } else if (R.songT > 0) txt(st.snd === "radio" ? "라디오 · " + RADIO.name : "♪ " + AUD.music.name(), NX, NY, "#ffd479", 11, NA, NW);
            if (!R.battle && !me.fin && Math.abs(me.lat) > ROAD_W / 2 + 0.3 && Math.floor(R.t * 3) % 2) txt("코스 이탈 · 감속", W / 2, CO + 138, "#ffb86b", 13, "center");
            txt(fmtT(Math.max(0, me.fin || R.t)), 10, 46, "#fff", 11);
            if (!R.free) txt(`남은 ${Math.max(0, (C.L - 12 - me.s) / 1000).toFixed(2)}km`, 10, 60, "#cfe", 11);
            if (st.view !== 2) { const x = BY ? 58 : W - (PL ? PL + 20 : st.keyHelp && !PT ? 176 : 96), y = BY ? H - BY - 8 : H - 12; txt(`${Math.round(me.v * 3.6)}`, x, y, "#fff", 26, "right"); txt("km/h", x + 4, y, "#c8c4d4", 11); }   // 속도: 오른쪽 아래 구석([☰ 메뉴] 손잡이 자리)을 피해 왼쪽으로 옮김
            if (C.slope && !R.free && !me.fin && Math.abs(R.grade || 0) > 0.025) txt(R.grade > 0 ? `▲ 오르막 ${Math.round(R.grade * 100)}%` : `▼ 내리막 ${Math.round(-R.grade * 100)}%`, 10, 88, R.grade > 0 ? "#ffb86b" : "#7ee0a0", 11);
            if (!R.free && R.say) txt(R.say.t, W / 2, CO + 112, R.say.col, 15, "center");
            if (R.battle) { txt(`드리프트 ${((R.drift || 0) + Math.round(R.dr || 0)).toLocaleString("ko-KR")}점`, 10, 74, R.dr > 0 ? "#ffd479" : "#b4aec6", 11); }
            else if (R.ai.length && !R.free && R.phase === "go" && !me.fin) { let f = null, b = null; for (const c of R.ai) if (!c.fin && !c.gone) { const d = c.s - me.s; if (d > 0 && (f == null || d < f)) f = d; if (d <= 0 && (b == null || -d < b)) b = -d; } txt([f != null ? `앞차 ${Math.round(f)}m` : "맨 앞", b != null ? `뒤차 ${Math.round(b)}m` : ""].filter(Boolean).join(" · "), 10, 74, "#ffd479", 11); }
            // 코너 안내 (페이스노트)
            const pn = pacenote(C, me.s);
            if (pn.g && !me.fin && R.phase !== "count") {
                const col = pn.g <= 2 ? "#ff6b81" : pn.g <= 4 ? "#ffb86b" : "#7ee0a0", x = W / 2;
                hx.fillStyle = "#0008"; hx.fillRect(x - 34, 6, 68, 24); hx.fillStyle = col; hx.beginPath();
                if (pn.dir > 0) { hx.moveTo(x + 4, 10); hx.lineTo(x + 18, 18); hx.lineTo(x + 4, 26); } else { hx.moveTo(x - 4, 10); hx.lineTo(x - 18, 18); hx.lineTo(x - 4, 26); } hx.fill();
                txt(String(pn.g), pn.dir > 0 ? x - 14 : x + 14, 26, col, 16, "center");
                if (pn.g <= 2 && Math.floor(R.t * 4) % 2) {   // 헤어핀 직전 큰 경고
                    const ar = pn.dir > 0 ? "▶▶▶" : "◀◀◀"; txt(pn.g === 1 ? `${ar} 헤어핀` : `${ar} 급커브`, W / 2, CO + 78, "#ff6b81", 20, "center");
                }
            }
            // 카운트다운
            if (R.phase === "count") { const b = Math.ceil(-R.t); txt(b > 0 && b <= 3 ? String(b) : "", W / 2, H / 2, "#ffd479", 40, "center"); }
            else if (R.t < 1) txt("출발!", W / 2, H / 2, "#7ee0a0", 30, "center");
            if (R.vs) {
                const V = R.vs, G = !!V.group;
                if (R.phase !== "done") vsTags(R);
                if (R.phase === "count" && !V.started()) txt(V.lost ? "상대 연결이 끊겼습니다" : "상대를 기다리는 중…", W / 2, H / 2, "#fff", 14, "center");
                else if (R.phase === "count") txt(!R.ai.length ? "아직 겨룰 기록이 없음 · 첫 기록을 남기세요" : G ? `${R.all.length}명 대전${V.kind === "rec" ? " (다른 사람 기록)" : ""}` : `상대: ${V.opp.nick}${V.kind === "rec" ? " (기록 " + fmtT(V.rec.t) + ")" : ""}`, W / 2, CO + 150, "#7fe3f0", 13, "center");
                if (R.phase === "done") {
                    const [t, col] = vsResult(R); txt(t, W / 2, CO + 90, col, 24, "center"); const c = R.ai[0], sure = !G && c && (c.fin || V.left); if (sure && !R.tal) { R.tal = true; const d = c.fin ? ms(c.fin) - ms(me.fin) : 1; V.w = (V.w || 0) + (d > 0 ? 1 : 0); V.l = (V.l || 0) + (d < 0 ? 1 : 0); }
                    const ask = V.kind === "live" && V.lost ? "상대 연결이 끊겼습니다" : V.meAgain ? (V.kind === "live" ? (G ? `다른 사람의 대답을 기다리는 중 ${V.agN}/${V.agM}명` : "상대의 대답을 기다리는 중…") : "기록을 불러오는 중…") : V.peerAgain ? (G ? `한 판 더 하자는 사람 ${V.agN}/${V.agM}명` : "상대가 한 판 더 하자고 합니다!") : "", askC = V.peerAgain && !V.meAgain ? "#ffd479" : "#cfe";
                    if (G) { const y = vsTable(R, CO + 104); txt(ask, W / 2, y + 6, askC, 12, "center"); if (R.upMsg) txt(R.upMsg, W / 2, y + 20, "#9fd", 11, "center"); }
                    else { txt(`내 기록 ${fmtT(me.fin)}` + ((V.w || 0) + (V.l || 0) > 1 ? ` · ${V.w || 0}승 ${V.l || 0}패` : ""), W / 2, CO + 112, "#cfe", 12, "center"); txt(ask, W / 2, CO + 146, askC, 12, "center"); if (R.upMsg) txt(R.upMsg, W / 2, CO + 128, "#9fd", 11, "center"); }
                }
                if (R.phase === "go" && V.quiet() && (G || !(R.ai[0] && R.ai[0].fin))) txt("상대 신호를 기다리는 중…", W / 2, CO + 132, "#ffb86b", 11, "center");
            }
            if (R.cp && R.cp.msgT > 0 && R.cp.i) { const P = R.cp, k = P.i - 1, t = P.t[k], d = P.best ? t - P.best[k] : null; txt(`체크포인트 ${P.i}/3  ${fmtT(t)}`, W / 2, CO + 74, "#7fc8ff", 16, "center"); if (d != null) txt(`${d <= 0 ? "-" : "+"}${Math.abs(d).toFixed(2)}초 (최고 기록 구간 대비)`, W / 2, CO + 92, d <= 0 ? "#7ee0a0" : "#ff8aa8", 13, "center"); }
            if (st.keyHelp && !PT) { const L = [["↑ ↓", "가속 · 브레이크"], ["← →", "핸들"], ["Space", "드리프트"], ...(R.free ? [["Z X", "갈림길 좌 · 우"]] : []), ["C", "시점"], ["R", "길 가운데로"], ["B", R.map.city ? "라디오 · 음악 · 끔" : "음악 켬 · 끔"], ["- =", "음악 크기"], ["9 0", "효과음 크기"], ["N", R.map.city ? "다음 방송" : "다음 곡"], ["Q", "메뉴로"], ["H", "이 설명 숨김"]];
                hx.fillStyle = "#0008"; hx.fillRect(W - 132, 113, 128, L.length * 12 + 4); L.forEach(([a, b], k) => { txt(a, W - 129, 124 + k * 12, "#ffd479", 11); txt(b, W - 7, 124 + k * 12, "#e8e4f0", 11, "right", 84); }); }
            else if (!PAD) txt("H 단축키", W - 7, 124, "#ffffff88", 11, "right");
            { const now = performance.now(); FPSM.n++; if (now - FPSM.t > 500) { FPSM.v = Math.round(FPSM.n * 1000 / (now - FPSM.t)); FPSM.n = 0; FPSM.t = now; } if (!PAD) txt(`${FPSM.v} fps`, PT ? W - 6 : W / 2, H - 5, "#ffffff77", 8, PT ? "right" : "center"); }   // 화면 아래 가운데: 1초에 그리는 장 수
            drawMinimap(R);
            if (C.real) txt(C.rel ? "© OpenStreetMap contributors · Copernicus DEM (DLR · Airbus)" : "© OpenStreetMap contributors", 6, H - 5, "#ffffffaa", 11, "left", 205);   // 왼쪽 아래 (오른쪽 아래는 [☰ 메뉴] 손잡이에 가려짐)
            if (!R.free) txt(`${C.startName || "출발"} → ${C.endName || "도착"}`, W - 8, 94, "#ddd", 11, "right", PT ? RW : 200);
            
        }
        const TAGV = { v: null };
        function vsTags(R) {   // 상대 차 위에 닉네임
            const v = TAGV.v || (TAGV.v = new T.Vector3()), used = [];
            for (const c of R.ai) {
                if (Math.abs(c.s - R.me.s) > 120 || !c.mesh.visible) continue; v.set(c.wx, c.mesh.position.y + 1.9, c.wz).project(cam); if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.9) continue;
                const x = (v.x + 1) / 2 * W; let y = (1 - v.y) / 2 * H; while (used.some((u) => Math.abs(u[0] - x) < 44 && Math.abs(u[1] - y) < 11)) y -= 11; used.push([x, y]);
                if (R.say && Math.abs(x - W / 2) < 90 && Math.abs(y - (port() ? 182 : 108)) < 14) continue;   // 가운데 알림 글씨와 겹치면 잠깐 숨김
                txt(c.P.opp.nick, x, y, "#ffffffdd", 11, "center", 80);
            }
        }
        function vsTable(R, top) {   // 랠리 단체전 순위표 (돌려주는 값: 표 아래 y)
            const me = R.me, V = R.vs;
            const rows = [{ n: "나", t: me.fin, s: me.s, me: true }, ...R.ai.map((c) => ({ n: c.P.opp.nick, t: c.fin, s: c.s, out: !c.fin && (c.P.left ? "나감" : c.P.lost && V.kind === "live" ? "연결 끊김" : "") }))];
            rows.sort((a, b) => (!a.out !== !b.out ? (a.out ? 1 : -1) : a.t && b.t ? a.t - b.t : a.t ? -1 : b.t ? 1 : b.s - a.s));
            hx.fillStyle = "#000a"; hx.fillRect(W / 2 - 92, top - 2, 184, rows.length * 13 + 6);
            rows.forEach((r, i) => { const y = top + 10 + i * 13, col = r.me ? "#ffd479" : r.out ? "#8a8698" : "#e8e4f0"; txt(`${i + 1}. ${r.n}`, W / 2 - 84, y, col, 11, "left", 100); txt(r.t ? fmtT(r.t) : r.out || `남은 ${Math.max(0, Math.round(R.C.L - 12 - r.s))}m`, W / 2 + 84, y, col, 11, "right", 80); });
            return top + rows.length * 13 + 12;
        }
        function drawMinimap(R) {
            const cx = W - 44, cy = 44, rad = 36, sc = 0.06, me = R.me, C = R.C;
            hx.save(); hx.beginPath(); hx.arc(cx, cy, rad, 0, Math.PI * 2); hx.fillStyle = "#0009"; hx.fill(); hx.clip();
            const a = -me.hd - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
            const tr = (x, z) => { const dx = (x - me.wx) * sc, dz = (z - me.wz) * sc; return [cx + dx * ca - dz * sa, cy + dx * sa + dz * ca]; };
            if (R.free) freeMap(R, tr); else { hx.strokeStyle = "#ddd"; hx.lineWidth = 2; hx.beginPath(); const i0 = Math.max(0, Math.floor(me.s / STEP) - 120), i1 = Math.min(C.n - 1, Math.floor(me.s / STEP) + 160);
            for (let i = i0; i <= i1; i += 2) { const [x, y] = tr(C.pts[i][0], C.pts[i][1]); i === i0 ? hx.moveTo(x, y) : hx.lineTo(x, y); } hx.stroke();
            const fp = C.pts[C.n - 1], [fx, fy] = tr(fp[0], fp[1]); hx.fillStyle = "#fff"; hx.fillRect(fx - 2, fy - 2, 4, 4); }
            for (const c of R.ai) { if (c.gone) continue; const [x, y] = tr(c.wx, c.wz); hx.fillStyle = "#ff6b81"; hx.fillRect(x - 2, y - 2, 4, 4); }
            hx.fillStyle = "#7ee0a0"; hx.beginPath(); hx.moveTo(cx, cy - 5); hx.lineTo(cx + 4, cy + 4); hx.lineTo(cx - 4, cy + 4); hx.fill();
            hx.restore(); hx.strokeStyle = "#fff8"; hx.lineWidth = 1; hx.beginPath(); hx.arc(cx, cy, rad, 0, Math.PI * 2); hx.stroke();
        }
        // ---------------------------------------------------- 운전석 픽셀 그림 (처음 한 번 그려 두고 씀)
        let CK = null;
        function mkC(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); return [c, g]; }
        const hex = (n) => "#" + n.toString(16).padStart(6, "0");
        function px(g, x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
        const dith = (x, y, t) => t > [0.06, 0.56, 0.31, 0.81, 0.19, 0.69, 0.44, 0.94][(x & 1) * 4 + (y & 3)];   // 2x4 점묘 (픽셀 그림 느낌의 단계 섞기)
        function shade(pal, t, x, y) { const f = clamp(t, 0, 0.999) * (pal.length - 1), i = Math.floor(f); return pal[dith(x, y, f - i) ? i + 1 : i]; }
        function buildCockpit() {
            const W = 480, H = 270;   // 그림 자체의 크기
            const LEA = ["#0c0c10", "#17171d", "#23232b", "#30303a", "#44444f", "#5c5c6a"];   // 가죽
            const MET = ["#2a2c33", "#4a4e58", "#6e7380", "#9aa0ad", "#c9cdd6"];             // 쇠
            const GLV = ["#0a0a0c", "#151518", "#222227", "#33333a", "#4a4a54"];             // 장갑
            const DASH = ["#0b0c10", "#121319", "#181a21", "#20232c", "#2a2e39"];
            // 창틀 · 백미러
            const [fr, fg] = mkC(W, H);
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                const L = 46 - y * 0.2, inL = x < L, inR = x > W - L, top = y < 9;
                if (inL || inR || top) { const e = inL ? L - x : inR ? x - (W - L) : 9 - y; px(fg, x, y, e < 1.5 ? "#3a3e4a" : shade(DASH, 0.15 + (top ? 0.1 : (inL ? x / L : (W - x) / L) * 0.4), x, y)); }
            }
            for (let y = 9; y < 14; y++) for (let x = 236; x < 244; x++) px(fg, x, y, shade(MET, 0.3, x, y));   // 거울 받침
            for (let y = 13; y < 33; y++) for (let x = 196; x < 284; x++) {
                const r = Math.min(x - 196, 283 - x, y - 13, 32 - y); if (r < 0 || (r < 2 && Math.min(x - 196, 283 - x) < 2 && Math.min(y - 13, 32 - y) < 2)) continue;
                px(fg, x, y, r < 2 ? "#1c1d24" : shade(["#0d1424", "#16203a", "#243252", "#3a4a70"], (32 - y) / 22 * 0.5 + ((x - y) % 23 < 3 ? 0.35 : 0), x, y));   // 어두운 거울 + 비스듬한 반사
            }
            // 계기판
            const DY = 168, [dc, dg] = mkC(W, H - DY);
            const topY = (x) => 212 - 22 * Math.exp(-(((x - 240) / 78) ** 2)) - 6 * ((x - 240) / 240) ** 2 * -1;
            for (let y = DY; y < H; y++) for (let x = 0; x < W; x++) {
                const t0 = topY(x); if (y < t0) continue; const d = y - t0;
                let c = d < 1 ? "#4a4f5c" : d < 3 ? "#2e323d" : shade(DASH, 0.75 - Math.min(0.7, d / 70), x, y);
                if (d > 10 && d < 12 && x % 4 < 2) c = "#262a33";   // 박음질
                // 송풍구
                for (const vx of [58, 380]) if (x >= vx && x < vx + 42 && y >= 228 && y < 246) c = (y - 228) % 4 < 2 ? "#08090b" : shade(MET, 0.25 + (x - vx) / 160, x, y);
                px(dg, x, y - DY, c);
            }
            // 계기 바늘판 두 개 (회전계 · 속도계)
            const dial = (cx, cy, R, max, red, step, lab) => {
                for (let y = -R - 3; y <= R + 3; y++) for (let x = -R - 3; x <= R + 3; x++) { const d = Math.hypot(x, y); if (d > R + 2.5) continue; px(dg, cx + x, cy + y - DY, d > R ? (d > R + 1.5 ? "#4a4f5c" : "#7a808e") : shade(["#030305", "#08090d", "#0f1118"], 1 - d / R, x, y)); }
                const a0 = Math.PI * 0.75, span = Math.PI * 1.5;
                for (let v = 0; v <= max + 1e-6; v += step / 2) {
                    const a = a0 + v / max * span, big = Math.abs(v / step - Math.round(v / step)) < 1e-6, r1 = R - (big ? 5 : 3);
                    for (let r = r1; r <= R - 1; r += 0.5) px(dg, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r - DY), v >= red ? "#ff4050" : big ? "#f4f4f4" : "#9aa0ad");
                    if (big) { dg.font = "6px monospace"; dg.textAlign = "center"; dg.fillStyle = v >= red ? "#ff6070" : "#c9cdd6"; dg.fillText(String(Math.round(v)), cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R - 10) + 2 - DY); }
                }
                dg.font = "5px monospace"; dg.fillStyle = "#7a808e"; dg.fillText(lab, cx, cy + 10 - DY);
            };
            const D1 = { x: 196, y: 214, R: 22 }, D2 = { x: 284, y: 214, R: 22 };
            dial(D1.x, D1.y, D1.R, 9, 7.5, 1, "rpm"); dial(D2.x, D2.y, D2.R, 240, 999, 40, "km/h");
            for (let y = 205; y < 223; y++) for (let x = 226; x < 254; x++) px(dg, x, y - DY, x === 226 || x === 253 || y === 205 || y === 222 ? "#3a3e4a" : "#061008");   // 가운데 단수 화면
            // 핸들 (+ 장갑) — 가운데 기준 그림, 매 프레임 돌려서 그림
            const S = 150, c0 = S / 2, RO = 66, RI = 55, [wc, wg] = mkC(S, S);
            for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
                const X = x - c0 + 0.5, Y = y - c0 + 0.5, d = Math.hypot(X, Y), a = Math.atan2(Y, X);
                if (d >= RI && d <= RO) {   // 테 (가죽): 안팎 둥근 음영 + 왼쪽 위에서 빛
                    const t = (d - RI) / (RO - RI), round = Math.sin(t * Math.PI), lit = 0.5 - 0.5 * Math.sin(a + Math.PI * 0.75);
                    let c = shade(LEA, round * 0.55 + lit * 0.35 * round + 0.05, x, y);
                    if (Math.abs(t - 0.5) < 0.09 && Math.floor((a + 4) * 60 / 2.2) % 2) c = "#5a5a66";   // 박음질
                    if (Math.abs(angD(a + Math.PI / 2)) < 0.07) c = round > 0.3 ? "#e03040" : "#901820";   // 맨 위 빨간 표시
                    px(wg, x, y, c); continue;
                }
                const hs = Math.abs(Y - 4) < 7 - Math.abs(X) * 0.03 && Math.abs(X) > 16 && d < RI + 1, bs = Math.abs(X) < 9 - (Y - 18) * 0.06 && Y > 16 && d < RI + 1;
                if (hs || bs) { const e = hs ? (7 - Math.abs(Y - 4)) / 7 : (9 - Math.abs(X)) / 9; px(wg, x, y, e < 0.2 ? "#1a1b20" : shade(MET, 0.25 + e * 0.55 + (Y < 0 ? 0.1 : 0), x, y)); continue; }
                if (d < 22) { const lit = 0.5 - 0.35 * (X + Y) / 22; let c = d > 20 ? "#1a1b20" : shade(LEA, 0.25 + lit * 0.35, x, y); if (d < 7 && Math.abs(X) + Math.abs(Y) < 7) c = shade(MET, 0.5 + (Math.abs(X) + Math.abs(Y) < 4 ? 0.4 : 0), x, y); px(wg, x, y, c); }   // 가운데 (마름모 무늬, 상표 아님)
            }
            const glove = (hx0, hy0, side) => {   // 테를 감싼 장갑: 손등 + 손가락 4개 + 손목 띠
                for (let y = -16; y <= 18; y++) for (let x = -11; x <= 11; x++) {
                    const X = x * side, inBack = ((X + 1) / 10) ** 2 + ((y + 2) / 13) ** 2 < 1, fy = Math.floor((y + 10) / 5), inF = X > 2 && X < 12 && y > -12 && y < 10 && fy >= 0 && fy < 4 && (y + 10) % 5 !== 4;
                    const cuff = y > 10 && y < 18 && Math.abs(X + 1) < 8;
                    if (!inBack && !inF && !cuff) continue;
                    let c;
                    if (cuff) c = y < 13 ? "#c02838" : shade(GLV, 0.3, x, y);
                    else if (inF && !inBack) c = shade(GLV, 0.35 + ((y + 10) % 5 === 0 ? 0.4 : 0) - (X - 2) * 0.02, x, y);
                    else { const lit = 0.55 - (X * 0.03 + y * 0.03); c = shade(GLV, lit, x, y); if (Math.abs(y + 6) < 1 && X > -4 && X < 6) c = "#3d3d46"; if (y > -12 && y < 0 && Math.abs(X + 4) < 1) c = "#505060"; }   // 손등 주름 · 이음선
                    px(wg, Math.round(c0 + hx0 + x), Math.round(c0 + hy0 + y), c);
                }
            };
            const HA = 0.55, HX = Math.round((RO - 5) * Math.cos(HA)), HY = -Math.round((RO - 5) * Math.sin(HA)); glove(-HX, HY, 1); glove(HX, HY, -1);   // 10시 · 2시 잡기
            CK = { fr, dc, DY, wc, S, D1, D2, RO, HX, HY };
        }
        function drawCockpit(me) {
            if (!CK) buildCockpit();
            const FW = W, FH = H, PT = port(), k = PT ? 0.86 : 1, lift = PT && PAD ? PAD.h() / (wrap.clientWidth / FW) : 0, bx0 = FW / 2 - 240 * k, by0 = FH - 270 * k - lift;
            if (!PT) hx.drawImage(CK.fr, 0, 0, FW, FH);
            hx.fillStyle = "#101218"; if (lift) hx.fillRect(0, FH - lift - 1, FW, lift + 1);
            if (bx0 > 0) { hx.drawImage(CK.dc, 0, 0, 2, 270 - CK.DY, 0, by0 + CK.DY * k, bx0 + 1, (270 - CK.DY) * k); hx.drawImage(CK.dc, 478, 0, 2, 270 - CK.DY, FW - bx0 - 1, by0 + CK.DY * k, bx0 + 1, (270 - CK.DY) * k); }
            hx.save(); hx.beginPath(); hx.rect(0, 0, FW, FH - lift); hx.clip(); hx.translate(bx0, by0); hx.scale(k, k); drawDash(me); hx.restore();
        }
        function drawDash(me) {
            const W = 480, H = 270; hx.drawImage(CK.dc, 0, CK.DY);
            const E = race && race.eng && race.eng.gear ? race.eng : null, gear = E ? E.gear() - 1 : Math.min(4, Math.floor(me.v / 8.5)), rpm = E ? E.rpm() / E.red : 0.12 + (me.v - gear * 8.5) / 8.5 * 0.8;
            const needle = (D, f, col) => { const a = Math.PI * 0.75 + clamp(f, 0, 1) * Math.PI * 1.5; hx.fillStyle = col; for (let r = 0; r < D.R - 3; r += 0.5) hx.fillRect(Math.round(D.x + Math.cos(a) * r), Math.round(D.y + Math.sin(a) * r), 1, 1); hx.fillStyle = "#30333c"; hx.fillRect(D.x - 2, D.y - 2, 4, 4); };
            needle(CK.D1, rpm * 7.6 / 9 + 0.08, "#ff5a40"); needle(CK.D2, me.v * 3.6 / 240, "#ff5a40");
            hx.font = "bold 13px monospace"; hx.textAlign = "center"; hx.fillStyle = rpm > 0.88 ? "#ff6070" : "#7ee0a0"; hx.fillText(String(gear + 1), 240, 219);
            if (rpm > 0.9) { hx.fillStyle = Math.floor(performance.now() / 80) % 2 ? "#ff3040" : "#601018"; hx.fillRect(228, 199, 24, 3); }   // 변속 신호등
            // 팔 (소매) → 돌아간 손 위치까지
            const cx = W / 2, cy = 292, an = me.steer * 1.5 + (me.slip || 0) * 0.8, hand = (sd) => { const x = sd * CK.HX, y = CK.HY; return [cx + x * Math.cos(an) - y * Math.sin(an), cy + x * Math.sin(an) + y * Math.cos(an)]; };
            for (const sd of [-1, 1]) {
                const [hxp, hyp] = hand(sd), bx = cx + sd * 120, by = H + 40, ux = hxp - bx, uy = hyp - by, L = Math.hypot(ux, uy), nx = -uy / L, ny = ux / L;
                for (let k = -13; k <= 13; k++) { const t = k / 13, col = Math.abs(t) < 0.12 ? "#d8d8e0" : shade(["#0e1630", "#18244a", "#233466", "#2e4380"], 0.6 - t * sd * 0.4, k, 0); hx.strokeStyle = col; hx.lineWidth = 1.4; hx.beginPath(); hx.moveTo(Math.round(bx + nx * k * 1.3), Math.round(by + ny * k * 1.3)); hx.lineTo(Math.round(hxp + nx * k * 0.6), Math.round(hyp + 14 + ny * k * 0.6)); hx.stroke(); }   // 가운데 흰 줄무늬 소매
            }
            hx.save(); hx.translate(cx, cy); hx.rotate(an); hx.drawImage(CK.wc, -CK.S / 2, -CK.S / 2); hx.restore();
        }

        // ---------------------------------------------------- 키
        // 글자·숫자 키는 자판 위치(e.code)로 읽음 → 한글 입력 상태(e.key 가 "ㅂ"·"Process")에서도 동작. 그 밖(방향키·Enter·Space 등)은 e.key 그대로
        const keyOf = (e) => { const c = typeof e.code === "string" ? e.code : "", k = typeof e.key === "string" ? e.key : ""; return /^Key[A-Z]$/.test(c) ? c.slice(3).toLowerCase() : /^Digit[0-9]$/.test(c) ? c.slice(5) : k.length === 1 ? k.toLowerCase() : k; };
        function key(e) {
            if (e && e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;   // 닉네임 적는 중
            const k = keyOf(e);
            if (e.repeat && !/^(Arrow|[-=90]$)/.test(k)) { if (k === " ") e.preventDefault(); return; }   // 누르고 있어도 한 번만 (Enter 로 화면을 연달아 건너뛰지 않게)
            if (RK.el && (k === "Escape" || k === "q" || k === "Backspace") && (st.mode === "menu" || k === "Escape") && !(UI && UI.sheet())) { e.preventDefault(); rkHide(); return; }   // 순위판부터 닫음
            if (RK.el && st.mode === "menu" && st.pk) return;   // 첫 화면에서 순위판이 열려 있으면 다른 키는 받지 않음
            if (st.mode === "menu" && VSM && VSM.isOpen()) { if (k === "o" || k === "q" || k === "Escape") { e.preventDefault(); VSM.close(); } return; }   // 대전 창이 열려 있으면 다른 키는 받지 않음
            if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) e.preventDefault();
            if (k === "Escape" && UI && (st.mode === "race" || UI.sheet())) { e.preventDefault(); UI.open(UI.sheet() ? "" : race && race.phase !== "done" ? "pause" : ""); return; }
            if (UI && UI.sheet() && st.mode === "menu") { if (k === "q" || k === "Enter") UI.open(""); return; }   // 설정 · 코스 목록이 열려 있으면 다른 키는 받지 않음
            if (st.mode === "menu" && !st.pk && needS() && k !== "q" && k !== "Backspace") return;   // 서울 지도를 받는 동안은 뒤로만
            rev++; keys[k] = true;
            if (k === "h") { st.keyHelp = !st.keyHelp; save("keyHelp", st.keyHelp); }
            if (k === "c") { st.view = (st.view + 1) % 3; save("view", st.view); if (race) race.camP = null; }
            if (k === "p") setOpt("q", (st.q + 1) % QN.length);
            if (k === "b") setOpt("snd", cityNow() ? { radio: "music", music: "off", off: "radio" }[st.snd] : st.snd === "music" ? "off" : "music");
            if (k === "n" && st.mode === "race" && race && race.phase !== "done") { if (st.snd === "radio") radioOn(true); else if (st.snd === "music") playSong(); }
            if (["-", "=", "9", "0"].includes(k)) { const f = k === "-" || k === "=" ? "vm" : "vs"; st[f] = clamp(st[f] + (k === "=" || k === "0" ? 1 : -1), 0, 10); save(f, st[f]); setVol(); st.volT = 1.6; st.note = st.volS = `${f === "vm" ? "음악" : "효과음"} 크기 ${st[f] * 10}%`; if (f === "vs") AUD.fx.ui(0); }
            if (st.mode === "menu") { if (/^Arrow/.test(k)) AUD.fx.ui(0); else if (k === "Enter" || k === " ") AUD.fx.ui(1); }
            if (st.mode === "menu" && st.pk) {
                const pk = st.pk, n = (pk.lv === 2 ? PTYPE[pk.md] : PICK[pk.lv]).o.length;
                if (k === "ArrowUp" || k === "ArrowLeft") pk.i = (pk.i + n - 1) % n;
                if (k === "ArrowDown" || k === "ArrowRight") pk.i = (pk.i + 1) % n;
                if (k === "d" && pk.lv === 2) { st.diff = (st.diff + 1) % 3; save("diff", st.diff); }
                if ((k === "q" || k === "Backspace") && pk.lv) { if (pk.lv === 2 && pk.md === 0) { pk.i = pk.rg; pk.lv = 1; } else { pk.i = pk.md || 0; pk.lv = 0; } }
                if (k === "Enter" || k === " ") {
                    if (pk.lv === 0) { pk.md = pk.i; if (pk.i === 0) { pk.lv = 1; pk.i = /jp/.test(st.gm) ? 1 : 0; } else { pk.lv = 2; pk.i = st.gm[0] === "g" ? 1 : 0; } }
                    else if (pk.lv === 1) { pk.rg = pk.i; pk.lv = 2; pk.i = st.gm[0] === "g" ? 1 : 0; }
                    else { st.pk = null; setMode(pk.md === 0 ? [["kr", "gkr"], ["jp", "gjp"]][pk.rg][pk.i] : pk.md === 1 ? ["rally", "grally"][pk.i] : ["city", "gcity"][pk.i]); }
                }
            } else if (st.mode === "menu") {
                if (k === "q" || k === "Backspace") { rkHide(); const m = curMap(); st.pk = { lv: 2, i: m.ghost ? 1 : 0, md: m.city ? 2 : m.mode === "rally" ? 1 : 0, rg: m.region === "jp" ? 1 : 0 }; }
                if (k === "o" && vsOk(curMap())) vsOpen();
                if (k === "l" && !curMap().free) { if (RK.el) rkHide(); else rkShow(curMap(), null); }
                if (k === "u" && curMap().road && !curMap().city) setOpt("up", st.up ? 0 : 1);
                if (k === "t" && curMap().city) setOpt("cwx", (st.cwx + 1) % CWX.length);
                if (k === "ArrowRight" || k === "ArrowLeft") setMap((st.mapI[st.gm] + (k === "ArrowRight" ? 1 : MAPS[st.gm].length - 1)) % MAPS[st.gm].length);
                if (k === "d" && !curMap().ghost) { st.diff = (st.diff + 1) % 3; save("diff", st.diff); }
                if (k === "f") setOpt("paint", (st.paint + 1) % PAINT.length);
                if (k === "t" && curMap().mode === "rally") setOpt("rn", st.rn ? 0 : 1);
                if (k === "t" && curMap().mode === "touge" && !curMap().city) setOpt("wx", (st.wx + 1) % WX.length);
                if (k === "g" && curMap().ghost) { st.gsel = (st.gsel + 1) % 5; save("gsel", st.gsel); }
                if (k === "v") stepCar(1);
                if (k === "Enter" || k === " ") { st.note = ""; newRace().catch((er) => { st.mode = "error"; st.err = String(er.message || er); }); }
            } else if (st.mode === "race") {
                if (k === "Enter" && race && race.phase === "done") { vsEnd(); clearOv(); endSound(); buildMenu(); st.mode = "menu"; }
                if (k === "o" && race && race.phase === "done" && race.vs && race.vs.again) { AUD.fx.ui(1); race.vs.again(); }
                if (k === "r" && race && race.phase === "done" && !race.vs) retry();
                else if (k === "r" && race && race.phase === "go") { const me = race.me; me.lat = race.free ? 1.9 : LANES[1]; me.slip = 0; me.drift = false; me.yaw = 0; me.v = Math.min(me.v, 5); }   // 길 가운데로 되돌리기
                if (k === "q") { vsEnd(); clearOv(); endSound(); buildMenu(); st.mode = "menu"; }
            } else if (st.mode === "error" && k === "Enter") recover();
            menuBgm();
        }
        // ---- 게임패드 (표준 배치): 왼쪽 스틱 · 십자 = 핸들, RT · A = 가속, LT · X = 브레이크, B = 드리프트, LB · RB = 갈림길, Y = 시점, Start = 일시정지
        const GP = { on: false, x: 0, gas: 0, brk: 0, dr: 0, was: [] };
        // 빠르게 두 번 누르기: 화면이 바뀐 뒤 0.35초 안의 누름은 새 화면의 단추로 보지 않음
        let scr = [], scrAt = -1e9, scrSee = 0; const fresh = (at) => {
            const k = [st.mode, st.pk ? st.pk.lv + ":" + st.pk.md : "", UI ? UI.sheet() : "", !!RK.el, VSM ? VSM.isOpen() : null, !!race && race.phase === "done"], now = performance.now();
            if (k.some((x, i) => x !== scr[i])) { scrAt = now - scrSee < 1000 ? now : -1e9; scr = k; } scrSee = now; return (at || now) - scrAt < 350;   // at = 손가락이 닿은 시각 (느린 기기에서는 누름이 늦게 처리됨)
        };
        const freshClick = (e) => { if (e.detail && fresh(e.timeStamp)) { e.stopPropagation(); e.preventDefault(); } else setTimeout(() => { if (alive) fresh(); }, 0); };   // 한동안 살펴보지 못했으면(그리기가 멈춘 화면) 막지 않음
        el.addEventListener("click", freshClick, true);
        // 도착 색종이: 화면 위에 잠깐 흩날림 (순위 창보다 아래)
        let KF = null; const confettiOff = () => { if (KF) { cancelAnimationFrame(KF.raf); KF.c.remove(); KF = null; } };
        function confetti() {
            confettiOff(); const c = document.createElement("canvas"), g = c.getContext("2d"); if (!g) return; const w = (c.width = el.clientWidth || 640), h = (c.height = el.clientHeight || 360);
            c.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:40"; if (getComputedStyle(el).position === "static") el.style.position = "relative"; el.appendChild(c);
            const col = ["#ff5d6c", "#ffd479", "#6ee7a0", "#5ab8ff", "#c98bff", "#ffffff"], s = Math.max(1, Math.min(w, h) / 360), P = Array.from({ length: 160 }, (_, i) => ({ x: Math.random() * w, y: -Math.random() * h * 0.9, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, a: Math.random() * 6, va: 4 + Math.random() * 8, c: col[i % col.length] }));
            const t0 = performance.now(); let last = t0; const me = (KF = { c, raf: 0 });
            const draw = (now) => { if (KF !== me) return; const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), age = (now - t0) / 1000; last = now; if (age > 4 || !alive) return confettiOff(); g.clearRect(0, 0, w, h); g.globalAlpha = clamp(4 - age, 0, 1);
                for (const p of P) { p.x += (p.vx + Math.sin(p.a) * 40) * dt; p.y += p.vy * s * dt; p.a += p.va * dt; g.fillStyle = p.c; g.fillRect(p.x, p.y, 8 * s, 4 * s * Math.max(0.15, Math.abs(Math.cos(p.a)))); } me.raf = requestAnimationFrame(draw); };
            me.raf = requestAnimationFrame(draw);
        }
        function padTick() {
            let p = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected && q.mapping === "standard") { p = q; break; } } catch { /* 막힌 브라우저 */ }
            if (!p) { if (GP.on) { Object.assign(GP, { on: false, x: 0, gas: 0, brk: 0, dr: 0, was: [], pad: null }); rev++; } return; }
            const b = p.buttons.map((q) => q.value > 0.4 || q.pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0, tap = (k) => { const e = { key: k, code: "", target: null, preventDefault() {} }; key(e); keyup(e); };
            if (!GP.on) { GP.on = true; rev++; GP.was = b.slice(); if (UI) UI.toast("게임패드를 연결했습니다"); } GP.pad = p;
            const dir = [b[12] || ay < -0.6, b[13] || ay > 0.6, b[14] || ax < -0.6, b[15] || ax > 0.6], now = b.concat(dir), was = GP.was, hit = (i) => now[i] && !was[i], n = b.length; GP.was = now; if (was.length !== now.length || document.hidden) return;
            const run = st.mode === "race" && race && race.phase !== "done" && !st.paused, dz = Math.abs(ax) < 0.12 ? 0 : (ax - Math.sign(ax) * 0.12) / 0.88;
            GP.x = run ? (b[14] ? -1 : b[15] ? 1 : Math.sign(dz) * Math.pow(Math.abs(dz), 1.4)) : 0; GP.gas = run && (b[7] || b[0]) ? 1 : 0; GP.brk = run && (b[6] || b[2]) ? 1 : 0; GP.dr = run && b[1] ? 1 : 0;
            if (run) { if (hit(3)) tap("c"); if (hit(4)) tap("z"); if (hit(5)) tap("x"); if (hit(9)) tap("Escape"); return; }
            const sh = UI ? UI.sheet() : ""; if (hit(0) && fresh() && !st.paused) return;
            if (st.mode === "race" && st.paused) { if (hit(0) || hit(1) || hit(9)) tap("Escape"); else if (hit(8)) { UI.open(""); tap("q"); } return; }
            if (st.mode === "race") { if (hit(0)) tap("Enter"); else if (hit(2)) tap("r"); else if (hit(3)) tap("o"); return; }
            if (st.mode === "menu" && sh === "day" && hit(0)) { UI.open(""); return dayGo(); }
            if (hit(0)) tap("Enter"); else if (hit(1)) tap("q"); else if (hit(3) && st.mode === "menu" && st.pk && !sh) UI.open("day");
            else ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].forEach((k, i) => { if (hit(n + i)) tap(k); });
        }
        // 진동: 휴대폰(되는 기기만) · 게임패드
        function buzz(ms, pw) {
            if (!st.buzz || st.paused) return; try { if (GP.pad && GP.pad.vibrationActuator) GP.pad.vibrationActuator.playEffect("dual-rumble", { duration: ms, strongMagnitude: pw, weakMagnitude: pw * 0.7 }).catch(() => {}); else if (isTouch() && navigator.vibrate) navigator.vibrate(Math.round(ms * (0.3 + pw * 0.5))); } catch { /* 무시 */ }
        }
        function buzzTick(dt) { const R = race; if (!R || R.phase !== "go" || R.me.fin) return; if ((R.shake || 0) > (R.bz0 || 0) + 0.1) buzz(160, 0.9); else if (R.hitCd > (R.bz1 || 0) + 0.3) buzz(110, 0.6); else if ((R.bzT = (R.bzT || 0) - dt) <= 0 && Math.abs(R.me.slip) > 0.14 && R.me.v > 8) { R.bzT = 0.14; buzz(60, 0.2); } R.bz0 = R.shake || 0; R.bz1 = R.hitCd; }
        function setOpt(n, v) {   // 설정 하나를 정해 저장하고 바로 적용
            rev++;
            if (n === "snd") { st.snd = v; if (st.snd === "radio" && !navigator.onLine) { st.snd = "music"; st.radioErr = 3; st.radioMsg = "인터넷이 안 됨 → 게임 음악"; if (UI) UI.toast(st.radioMsg); } save(sndKey(), st.snd); bgmStop(); st.note = "배경 소리: " + { music: "게임 음악", radio: "라디오 (온라인)", off: "끔" }[st.snd]; if (st.mode === "race" && race && race.phase !== "done") { bgmStart(); if (st.paused) hush(true); } else menuBgm(); return; }
            if (n === "tilt") { if (PAD) PAD.tilt(!!v); return; }
            if (n === "auto") { st.auto = !!v; save("autoGas", st.auto); rev++; return; }
            if (n === "full") { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); return; }
            if (n === "up" || n === "rn" || n === "keyHelp" || n === "mb") v = !!v;
            st[n] = v; save(n === "q" ? "q2" : n, v);
            if (n === "q") { st.qSet = true; applyPix(); } else if (n === "view") { if (race) race.camP = null; } else if (n === "paint") setCarMenu(); else if (n === "up" || n === "rn" || n === "wx" || n === "cwx") buildMenu();
        }
        function stepCar(d) { const P = carPool(st.gm), i = P.indexOf(curCar()); st.carId[st.gm] = P[(i + d + P.length) % P.length].id; save("carId", st.carId); setCarMenu(); }
        function retry() { if (!race || race.vs || st.mode !== "race") return; clearOv(); endSound(); newRace().catch((er) => { st.mode = "error"; st.err = String(er.message || er); }); }
        const hush = (on) => { if (on) AUD.setVol(0, 0); else setVol(); AUD.music.hold(on || document.hidden); };   // 멈춘 동안 소리를 끔
        function setPaused(on) { on = !!on && st.mode === "race" && !!race && !race.vs && race.phase !== "done"; for (const n in keys) keys[n] = false; if (on === !!st.paused) return; st.paused = on; hush(on); }
        const QN2 = (m) => m.name.replace(/ \(.*\)$/, "");
        function drawCourse() {   // 코스 모양 (출발 초록 · 도착 흰색)
            const map = curMap(), NC = map.free && netCourses(), C = NC ? null : preview(map), key = (NC ? "n" + netFe(map) : regK(map) + map.idx + (map.rev ? "r" : "")) + port();
            if (drawCourse.k === key) return drawCourse.c; const cv = document.createElement("canvas"), w = 600, h = port() ? 220 : 290, g = cv.getContext("2d"); cv.width = w; cv.height = h; cv.className = "map"; cv.setAttribute("aria-hidden", "true");
            let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; const box = (p) => { x0 = Math.min(x0, p[0]); z0 = Math.min(z0, p[1]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[1]); };
            if (NC) for (const e of NC.E) e.pts.forEach(box); else C.pts.forEach(box);
            const sc = Math.min((w - 40) / (x1 - x0 || 1), (h - 36) / (z1 - z0 || 1)), X = (p) => w / 2 + (p[0] - (x0 + x1) / 2) * sc, Z = (p) => h / 2 + (p[1] - (z0 + z1) / 2) * sc, dot = (p, col) => { g.fillStyle = col; g.strokeStyle = "#0e1120"; g.lineWidth = 3; g.beginPath(); g.arc(X(p), Z(p), 9, 0, 7); g.fill(); g.stroke(); };
            g.lineJoin = g.lineCap = "round";
            if (NC) { const fe = netFe(map); for (const e of NC.E) { const on = e.id === fe; g.strokeStyle = on ? "#7ee0a0" : "#aab0c8"; g.lineWidth = on ? 6 : 1.6; g.beginPath(); e.pts.forEach((p, i) => (i % 3 && i < e.pts.length - 1 ? 0 : i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p)))); g.stroke(); } dot(NC.E[fe].pts[0], "#7ee0a0"); }
            else { g.beginPath(); C.pts.forEach((p, i) => (i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p)))); g.strokeStyle = "#3b4362"; g.lineWidth = 11; g.stroke(); g.strokeStyle = "#f3f4fa"; g.lineWidth = 4; g.stroke(); dot(C.pts[C.n - 1], "#ffffff"); dot(C.pts[0], "#7ee0a0"); }
            drawCourse.k = key; return (drawCourse.c = cv);
        }
        const bestOf = (m) => loadT("best." + (m.ghost ? "ghost." : "") + regK(m) + "." + m.idx + (m.rev ? "r" : ""));
        function mkUI() {   // 메뉴 · 설정 · 결과 화면 (ui3d.js) 에 상태와 동작을 넘겨줌
            if (UI || !alive || !window.R3D_UI) return;
            const race0 = () => (st.mode === "race" ? race : null);
            UI = window.R3D_UI({
                wrap, st, touch: isTouch(), canFull: !!document.documentElement.requestFullscreen, key: (k) => { const e = { key: k, code: "", target: null, preventDefault() {} }; key(e); keyup(e); }, beep: () => AUD.fx.ui(0), set: setOpt, retry, paused: setPaused,
                screen: () => (st.mode === "menu" ? (st.pk ? "home" : needS() ? (seoulGo(), "gen") : "course") : st.mode === "race" ? (race && race.phase === "done" ? "done" : "race") : st.mode === "error" ? (glLost || !renderer ? "" : "error") : st.mode === "gen" ? "gen" : ""),
                rev: () => { const R = race0(), V = R && R.vs; return [rev, st.gm, st.mapI[st.gm], st.pk ? st.pk.lv + "." + st.pk.i : "", curCar().id, st.snd, st.view, st.q, st.vm, st.vs, !!st.tilt, !!st.auto, R ? !!R.sum : "", V ? [V.kind, V.lost, V.meAgain, V.left].join() : ""].join(); },
                pick: () => (st.pk.lv === 2 ? PTYPE[st.pk.md] : PICK[st.pk.lv]), last: () => (load("gm", null) ? QN2(curMap()) + " · " + MODE_N[st.gm].split(" · ").slice(0, 3).join(" · ") : ""), resume: () => { st.pk = null; AUD.fx.ui(1); setMode(st.gm); menuBgm(); },
                canVs: !!(window.R3D_VS && window.RTCPeerConnection), rooms: () => vsOpen(true),
                closeNet: () => { rkHide(); if (VSM) VSM.close(); },
                day: () => { const D = dayInfo(), b = bestOf(D.map); return { name: D.label, env: D.env, car: D.car.name, best: b ? "내 기록 " + fmtT(b) : "아직 안 달림", done: !!dayLog()[dayN(0)], run: dayRun(dayLog()), week: [6, 5, 4, 3, 2, 1, 0].map((i) => { const k = dayN(i), t = dayLog()[k]; return [+k.slice(2, 4) + "/" + +k.slice(4), t ? fmtT(t) : ""]; }) }; }, dayGo, dayShare, weekShow, ach: achList, achCheck, pad: () => GP.on, dayRank: () => rkShow(dayInfo().map, null), get tutNew() { return !load("tut", 0); }, tutGo, bkOut, bkIn,
                course() {
                    const map = curMap(), E = envOf(map), NC = map.free && netCourses(), C = NC ? null : preview(map), L = [], n = MAPS[st.gm].length, md = MODE_N[st.gm].split(" · "), b = bestOf(map);
                    if (NC) { let l = 0; for (const e of NC.E) l += e.C.L; const V = DLV(); L.push([`실제 도로 ${new Set(NC.E.map((e) => e.name)).size}개 · ${(l / 1000).toFixed(0)}km 이어짐`], ["제한 시간 안에 짐을 안 다치게 배달하기"], [V.n ? `${dlvRank(V.w)} · 배달 ${V.n}건 · ${won(V.w)}` : "아직 배달 기록 없음", "gold"]); }
                    else if (C.real) { const rw = window.R3D_ROADS[map.road] || {}; L.push([`실제 도로 ${(C.L / 1000).toFixed(1)}km · 높이차 ${Math.round(C.y[0] - Math.min(...C.y))}m`]); if (rw.w) L.push([`길 폭 ${rw.w}m · ${rw.ln ? rw.ln + "차로" : "차로 수 자료 없음(2차로로 계산)"}${rw.ow ? " · 일방통행" : ""}`]); if (map.note) L.push([map.note]); }
                    else L.push([map.road ? "실제 도로 자료 준비 중 · 지금은 임시 코스" : `${E.name}${E.name.includes("길") ? "" : " · " + SURF_N[E.surf]} · ${(map.len / 1000).toFixed(1)}km`]);
                    if (map.ghost) { const gr = GRIP[E.surf] / 12, k = ghostKey(map), mm = load("medal." + k, 0); L.push([MEDAL.slice(1).map((m, i) => m.n[0] + " " + fmtT(simGhost(C, i + 1, gr, k).t).slice(0, -3)).join(" · ") + (mm && MEDAL[mm] ? ` · 딴 메달: ${MEDAL[mm].n}` : ""), "gold"]); }
                    else if (map.mode === "touge" && !map.free) { const w = load(winKey(map), 0) | 0, L0 = MAPS[st.gm], c = L0.filter((m) => load(winKey({ ...m, rev: false }), 0) | 0 || load(winKey({ ...m, rev: true }), 0) | 0).length; L.push([(w ? `이김 (${DIFF[clamp(w - 1, 0, 2)].n})` : "아직 못 이김") + ` · 이긴 고개 ${c}/${L0.length}`, w ? "ok" : ""]); }
                    else if (map.mode === "rally") { const c = cupOf(map.idx), p = load("rp." + map.idx, 0) | 0; L.push([`컵 ${c.c + 1} · ${c.t}/100점 · ${c.n}${p ? ` · 이 맵 ${p}점` : ""}`]); }
                    if (C && C.real || NC) L.push(["© OpenStreetMap contributors · Open-Meteo"]);
                    return { name: QN2(map), i: st.mapI[st.gm] + 1, n, mode: [md.length > 2 ? md.slice(0, 2).join(" · ") : md[0], md[md.length - 1]], stars: NC ? "" : "★".repeat(1 + Math.round(map.d * 4)) + "☆".repeat(4 - Math.round(map.d * 4)), best: NC ? "" : b ? "최고 " + fmtT(b) : "기록 없음", lines: L, rank: !map.free, vs: vsOk(map) };
                },
                car() { const c = curCar(), S = carStats(c), P = carPool(st.gm); return { name: c.name, i: P.indexOf(c) + 1, n: P.length, kind: c.kind || "", drive: c.drive ? DRIVE_N[c.drive] : "", paints: PAINT, bars: [["가속", (S.acc * S.launch - 7) / 6], ["최고속", (S.vmax - 27) / 6], ["접지", (S.grip - 0.9) / 0.2], ["드리프트", S.slip / 0.7]].map(([n, f]) => [n, clamp(f, 0.05, 1)]) }; },
                opts() {
                    const m = curMap(), O = [], sn = (id) => ENVS[id].name.split(" · ").pop();
                    if (!m.ghost && !m.free) O.push({ k: "diff", label: "난이도", cur: st.diff, items: DIFF.map((d, i) => [i, d.n]) });
                    if (m.ghost) O.push({ k: "gsel", label: "겨룰 상대", cur: st.gsel, items: [[0, "내 기록"], [1, "동"], [2, "은"], [3, "금"], [4, "온라인 1등"]] });
                    if (m.road && !m.city) O.push({ k: "up", label: "방향", cur: st.up ? 1 : 0, items: [[0, "내리막"], [1, "오르막"]] });
                    if (m.city) O.push({ k: "cwx", label: "날씨", cur: st.cwx, items: [[0, "밤"], [1, "비"], [2, "새벽"], [3, "노을"]] });
                    else if (m.mode === "rally") O.push({ k: "rn", label: "시간", cur: st.rn ? 1 : 0, items: [[0, "낮"], [1, "밤"]] });
                    else if (m.mode === "touge") O.push({ k: "wx", label: "날씨", cur: st.wx, items: WX.map((w, i) => [i, w ? sn(w) : "기본 (" + sn(m.env) + ")"]) });
                    return O;
                },
                inc(n, d) { if (n === "car") stepCar(d); else if (n === "wx") setOpt("wx", (st.wx + d + WX.length) % WX.length); else if (n === "vm" || n === "vs") { st[n] = clamp(st[n] + d, 0, 10); save(n, st[n]); rev++; if (!st.paused) setVol(); } },
                list: () => MAPS[st.gm].map((m0, i) => { const m = st.up && m0.road && !m0.city ? { ...m0, rev: true } : m0, b = bestOf(m), p = m.mode === "rally" && !m.ghost ? load("rp." + m.idx, 0) | 0 : 0, md = m.ghost ? load("medal." + ghostKey(m), 0) : 0, w = m.mode === "touge" && !m.ghost && !m.free && load(winKey(m), 0) | 0; return { name: QN2(m0), on: i === st.mapI[st.gm], done: !!(w || p || md), note: m.free ? "" : (w ? "이김 · " : p ? p + "점 · " : md && MEDAL[md] ? MEDAL[md].n[0] + " · " : "") + (b ? fmtT(b) : "-") }; }),
                goMap: (i) => setMap(i), mapCanvas: drawCourse, snds: () => (cityNow() ? [["radio", "라디오"], ["music", "음악"], ["off", "끔"]] : [["music", "음악"], ["off", "끔"]]),
                pausePos: () => { const k = wrap.clientWidth / W; return port() ? `left:8px;top:${Math.round((race && race.free ? 144 : 100) * k)}px` : `right:${Math.round(88 * k)}px;top:${Math.round(8 * k)}px`; },
                pauseInfo: () => { const R = race || {}; return { live: !!R.vs, retry: !R.vs && !R.free, next: st.snd !== "off" }; },
                result() { const R = race, V = R.vs; return { sum: V ? null : R.sum || ["도착!"], vs: !!V, retry: !V, again: !!V && !(V.kind === "live" && V.lost) && !V.meAgain }; },
            });
            UI.sync(true); if (menu) menuCam();
        }
        function setMode(m) { st.gm = m; save("gm", m); buildMenu(); }
        function setMap(i) { st.mapI[st.gm] = i; save("mapI", st.mapI); rev++; buildMenu(); if (RK.el && RK.map !== curMap()) rkShow(curMap(), null); }
        function endSound() { setPaused(false); bgmStop(); AUD.loopsOff(); if (race) { race.eng && race.eng.off(); race.reng && race.reng.off(); } }
        function keyup(e) { if (e && e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; keys[keyOf(e)] = false; }
        // ---------------------------------------------------- 터치 조작 (휴대폰 · 태블릿): 화면 단추 + 기울여 핸들 — 화면(모드 고르기 · 맵 · 달리기 · 도착)마다 맞는 단추만
        const FPSM = { n: 0, t: 0, v: 0 };
        let PAD = null; const isTouch = () => !!(window.__touch || (window.matchMedia && matchMedia("(pointer: coarse)").matches));
        function mkPad() {
            if (!isTouch()) return;
            const root = document.createElement("div"); root.className = "r3dpad";
            const B = (k, t, css, x) => `<button data-k="${k}" ${x || ""} style="${css || ""}">${t}</button>`;
            root.innerHTML = `<style>
.r3dpad{position:absolute;inset:0;z-index:39;pointer-events:none;touch-action:none;display:none;--m:max(12px,env(safe-area-inset-left));--mr:max(12px,env(safe-area-inset-right));--mb:max(24px,env(safe-area-inset-bottom));--s:78px}
.r3dpad[data-s=race]{display:block}
.r3dpad button{position:absolute;pointer-events:auto;touch-action:none;border:2px solid rgba(255,255,255,.42);background:rgba(14,17,32,.5);color:#fff;font:800 16px/1.15 "Pretendard","Malgun Gothic",system-ui,sans-serif;border-radius:18px;-webkit-tap-highlight-color:transparent;padding:0;white-space:nowrap;user-select:none;-webkit-user-select:none}
.r3dpad button.on{background:rgba(255,212,121,.85);color:#1a1d2a}.r3dpad .gas{background:rgba(54,194,117,.62);font-size:21px}.r3dpad .st{font-size:30px;width:var(--s);height:var(--s);bottom:var(--mb)}
.r3dpad .l{left:var(--m)}.r3dpad .r{left:calc(var(--m) + var(--s) + 10px)}.r3dpad .fk{bottom:calc(var(--mb) + var(--s) + 10px);width:var(--s);height:46px;font-size:14px}
.r3dpad .gas{right:var(--mr);bottom:var(--mb);width:88px;height:104px}.r3dpad .brk{right:calc(var(--mr) + 98px);bottom:var(--mb);width:74px;height:74px}.r3dpad .dr{right:var(--mr);bottom:calc(var(--mb) + 114px);width:88px;height:52px;font-size:15px}
.r3dpad.port{--mb:max(24px,env(safe-area-inset-bottom));--m:10px;--mr:10px;--s:min(20vw,92px)}.r3dpad.port .gas{width:min(23vw,104px);height:112px}.r3dpad.port .brk{right:calc(var(--mr) + min(23vw,104px) + 8px);width:min(20vw,92px);height:78px}.r3dpad.port .dr{bottom:calc(var(--mb) + 120px);width:min(30vw,120px)}
.r3dpad:not(.port){--s:min(24vh,96px)}.r3dpad .fk{height:58px;font-size:16px}.r3dpad .fk.dim{opacity:.4}.r3dpad .fk.near{border-color:#7ee0a0;background:rgba(16,58,36,.78)}
.r3dpad.auto .brk{right:var(--mr);width:88px;height:104px;font-size:19px}.r3dpad.auto.port .brk{right:var(--mr);width:min(23vw,104px);height:112px}
.r3dpad [hidden]{display:none!important}</style>
${B("ArrowLeft", "◀", "", 'class="st l" data-hold data-if=keys aria-label="왼쪽"')}${B("ArrowRight", "▶", "", 'class="st r" data-hold data-if=keys aria-label="오른쪽"')}
${B("ArrowUp", "가속", "", 'class="gas" data-hold data-if=gas')}${B("ArrowDown", "브레<br>이크", "", 'class="brk" data-hold')}${B(" ", "드리프트", "", 'class="dr" data-hold')}
${B("z", "◀ 길", "", 'class="fk l" data-if=free')}${B("x", "길 ▶", "", 'class="fk r" data-if=free')}`;
            wrap.appendChild(root);
            const ev = (k) => ({ key: k, code: "", target: null, preventDefault() {} }), ups = [], q = (s) => root.querySelector(s);
            // 누른 채 밀기: ◀ ↔ ▶ 는 손가락이 옮겨 간 쪽으로 바뀌고, 가속에서 드리프트 단추로 올리면 둘 다 눌림
            const press = (b, on) => { b.busy = on; b.classList.toggle("on", on); (on ? key : keyup)(ev(b.dataset.k)); };
            const over = (b, e) => { if (b.hidden) return false; const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
            root.querySelectorAll("button[data-k]").forEach((b) => {
                const hold = "hold" in b.dataset, fingers = new Map();   // 이 단추에서 시작한 손가락 → 지금 누르고 있는 단추
                const drop = (id) => { const f = fingers.get(id); if (!f) return; fingers.delete(id); if (f.extra) press(f.extra, false); press(f.cur, false); };
                b.addEventListener("pointerdown", (e) => { e.preventDefault(); const id = e.pointerId; if (b.busy) return; drop(id); try { b.setPointerCapture(id); } catch { /* 무시 */ } fingers.set(id, { cur: b, extra: null }); press(b, true); if (!hold) setTimeout(() => drop(id), 120); });
                b.addEventListener("pointermove", (e) => {
                    const f = fingers.get(e.pointerId); if (!f) return;
                    if (b.classList.contains("st")) { const t = [...root.querySelectorAll(".st")].find((x) => x !== f.cur && !x.busy && over(x, e)); if (t) { press(f.cur, false); f.cur = t; press(t, true); } }
                    else if (b.classList.contains("gas")) { const d = q(".dr"), on = over(d, e); if (on && !f.extra && !d.busy) { f.extra = d; press(d, true); } else if (!on && f.extra) { press(f.extra, false); f.extra = null; } }
                });
                ups.push(() => [...fingers.keys()].forEach(drop)); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, (e) => drop(e.pointerId));
                b.addEventListener("contextmenu", (e) => e.preventDefault());
            });
            // 기울여 핸들: 휴대폰을 운전대처럼 돌림 — 가로 · 세로 어느 쪽으로 들어도 됨 (중력 방향으로 각도를 잼 · 3° 까지는 0, 25° 에서 끝까지)
            const onMo = (e) => { const g = e.accelerationIncludingGravity; if (!g || g.x == null) return; const so = screen.orientation, an = so && typeof so.angle === "number" ? so.angle : typeof window.orientation === "number" ? (window.orientation + 360) % 360 : port() ? 0 : 90; let [up, sd] = { 0: [g.y, -g.x], 90: [g.x, g.y], 180: [-g.y, g.x], 270: [-g.x, -g.y] }[an] || [g.x, g.y]; if (up < 0) { up = -up; sd = -sd; } const d = Math.atan2(sd, up) * 57.3, a = Math.abs(d); st.axis = a < 3 ? 0 : Math.sign(d) * Math.min(1, (a - 3) / 22); };
            const tiltSet = (on) => { st.tilt = on; save("tilt", on); st.axis = 0; rev++; removeEventListener("devicemotion", onMo); if (on) addEventListener("devicemotion", onMo); last = ""; };
            const tilt = (on) => { if (!on) return tiltSet(false); const D = window.DeviceMotionEvent; if (!D) { if (UI) UI.toast("이 기기는 기울기 센서를 쓸 수 없음"); return; } if (D.requestPermission) D.requestPermission().then((r) => { tiltSet(r === "granted"); if (r !== "granted" && UI) UI.toast("기울기 센서 사용이 허락되지 않았습니다"); }).catch(() => tiltSet(false)); else tiltSet(true); };
            let last = "", ph = 0; const blur = () => ups.forEach((f) => f());
            const sync = () => {
                const s = st.mode === "race" && race && race.phase !== "done" && !(UI && UI.sheet()) ? "race" : "", F = { free: !!(race && race.free), keys: !st.tilt, gas: !st.auto }, kk = s + port() + JSON.stringify(F);
                if (s && F.free) {   // 갈림길 단추: 고를 길이 없으면 흐리게, 250m 안이면 초록
                    const R = race.free, pick = netOpts(R.cur).length > 1 && !R.lock, near = pick && R.sJ - race.me.s < 250;
                    root.querySelectorAll(".fk").forEach((b) => { b.classList.toggle("dim", !pick); b.classList.toggle("near", near); });
                }
                if (kk === last) return; last = kk; blur(); root.dataset.s = s; root.classList.toggle("port", port()); root.classList.toggle("auto", !!st.auto); ph = 0;
                root.querySelectorAll("[data-if]").forEach((b) => { b.hidden = !F[b.dataset.if]; });
            };
            // 저장해 둔 기울이기 다시 켜기. 허락을 묻는 브라우저(아이폰 · 새 크롬)는 바로 안 되면 처음 화면을 누를 때 다시 물음
            let retryTilt = null;
            if (load("tilt", false) === true && window.DeviceMotionEvent) {
                const D = window.DeviceMotionEvent, ask = () => D.requestPermission().then((r) => { if (r === "granted" && PAD && load("tilt", false) === true) tiltSet(true); });
                if (!D.requestPermission) tiltSet(true);
                else ask().catch(() => { retryTilt = () => { removeEventListener("click", retryTilt, true); ask().catch(() => { /* 무시 */ }); }; addEventListener("click", retryTilt, true); });
            }
            sync(); const iv = setInterval(sync, 150); addEventListener("blur", blur);
            PAD = { tilt, h: () => ph || (ph = Math.max(120, (root.querySelector(".gas").getBoundingClientRect().height || 112) + 24, race && race.free ? (root.querySelector(".st").getBoundingClientRect().height || 78) + 84 : 0)), off() { clearInterval(iv); if (retryTilt) removeEventListener("click", retryTilt, true); removeEventListener("blur", blur); removeEventListener("devicemotion", onMo); root.remove(); PAD = null; } };
        }
        function peek() {
            const R = race; return { mode: st.mode, view: st.view, gm: st.gm, mapI: st.mapI[st.gm], sprites: ATL.count, msg: st.msg, err: st.err, note: st.note || "", snd: st.snd, radio: { busy: RADIO.busy, on: !!RADIO.el, msg: st.radioErr > 0 ? st.radioMsg || "" : "" },
                race: R && { t: +R.t.toFixed(2), phase: R.phase, L: Math.round(R.C.L), map: R.map.name, me: { slip: +R.me.slip.toFixed(2), drift: R.me.drift, s: +R.me.s.toFixed(1), lat: +R.me.lat.toFixed(2), v: +R.me.v.toFixed(1), yaw: +R.me.yaw.toFixed(3) }, ai: R.ai.map((c) => ({ s: Math.round(c.s), v: +c.v.toFixed(1), lane: c.lane })), rank: R.rank },
                draw: renderer && renderer.info.render };
        }
        mkPad();
        return {
            key, keyup,
            ui() { const m = (st.mode === "race" && race ? race.map : curMap()) || {}; return { mode: st.mode, pick: st.mode === "menu" && !!st.pk, done: !!(st.mode === "race" && race && race.phase === "done"), free: !!m.free, city: !!m.city, ghost: !!m.ghost, road: !!m.road }; },   // 껍데기(터치 단추)가 지금 화면을 알 수 있게
            buttons: [
                { label: "출발/메뉴", key: "Enter", title: "Enter" },
                { label: "시점 바꾸기", key: "c", title: "C" },
                { label: "음악", key: "b", title: "B", on: () => st.snd !== "off" },
            ],
            choice: { label: "모드", items: ["한국 고갯길 배틀", "한국 고갯길 고스트", "일본 고갯길 배틀", "일본 고갯길 고스트", "랠리 10대", "랠리 고스트", "밤 드라이브 자유", "밤 드라이브 고스트"], get: () => MODES.indexOf(st.gm), set: (i) => { if (st.mode === "menu") { st.pk = null; setMode(MODES[i]); } void (MODES[i]); } },
            choice2: { label: "맵", items: Array.from({ length: 40 }, (_, i) => `${i + 1}번`), get: () => st.mapI[st.gm], set: (i) => { if (st.mode === "menu") setMap(i % MAPS[st.gm].length); } },
            stop() { vsEnd(); rkHide(); confettiOff(); if (UI) { UI.off(); UI = null; } if (PAD) PAD.off(); alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", onVis); el.style.background = elBg; el.removeEventListener("click", freshClick, true); endSound(); AUD.close(); disposeWorld(); if (renderer) { try { if (GX) GX.free(); } catch { /* 무시 */ } renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* 무시 */ } } },
        };
    }

    function icon(ctx, s) {   // 목록 아이콘: 뒤에서 본 3D 차와 길
        const u = s / 16; ctx.fillStyle = "#7cb8ff"; ctx.fillRect(0, 0, s, s * 0.45); ctx.fillStyle = "#6cc24a"; ctx.fillRect(0, s * 0.45, s, s * 0.55);
        ctx.fillStyle = "#555a66"; ctx.beginPath(); ctx.moveTo(s * 0.42, s * 0.45); ctx.lineTo(s * 0.58, s * 0.45); ctx.lineTo(s, s); ctx.lineTo(0, s); ctx.fill();
        ctx.fillStyle = "#ff6b81"; ctx.fillRect(5 * u, 9 * u, 6 * u, 4 * u); ctx.fillStyle = "#2a2635"; ctx.fillRect(6 * u, 8 * u, 4 * u, 2 * u); ctx.fillStyle = "#111"; ctx.fillRect(4 * u, 12 * u, 2 * u, 2 * u); ctx.fillRect(10 * u, 12 * u, 2 * u, 2 * u); ctx.fillStyle = "#ffd479"; ctx.fillRect(5 * u, 11 * u, u, u); ctx.fillRect(10 * u, 11 * u, u, u);
    }
    if (window.GameHub) GameHub.register({
        id: "racer3d", name: "3D 레이서", group: "액션", icon, start,
        desc: "3D 레이싱 — 고갯길(한국 20 · 일본 20) · 랠리 20맵 · 밤 드라이브(서울 25개 구 실제 도로) × 겨루기 / 고스트 타임어택 · 드리프트 · 차 뒤 시점 · 운전석 시점",
        help: "모드 3개 × 방식 2개: 고갯길(한국 20 · 일본 20, 실제 고갯길) · 랠리(흙길·눈길 20맵) · 밤 드라이브(서울 25개 구 실제 도로) × 겨루기(고갯길은 1:1 라이벌 배틀, 랠리는 10대 레이스, 밤 드라이브는 자유 드라이브) / 고스트 타임어택(혼자 달리기 · 내 최고 기록이나 메달 고스트와 겨룸)\n모든 메뉴는 화면의 카드와 단추를 눌러서 할 수 있고, 가로 화면과 세로 화면에 맞춰 배치가 바뀜 · 달리는 중 Ⅱ 단추로 일시정지 (온라인 대전은 멈추지 않음)\n휴대폰: ◀ ▶ 는 손가락을 밀어 바꿀 수 있고, 가속에서 드리프트 단추로 올리면 함께 눌림 · 설정의 [가속 → 자동]을 고르면 브레이크만 누르면 됨\n메뉴 키: 시작하면 모드 → 고갯길은 지역(한국 / 일본) → 방식을 [↑ ↓] · [Enter] 로 고름 · [Q] 모드 메뉴로 · [← →] 맵 · [V] 차 · [F] 차 색 · [C] 시점 · [P] 화질 (굵은 픽셀 · 가볍게 · 선명 · 최고) · [B] 배경 소리 (고갯길·랠리: 게임 음악 / 끔 · 밤 드라이브: 라디오(온라인) / 끔) · [U] 고갯길 오르막/내리막 · [T] 시간·날씨 · [D] 난이도 · [G] 고스트 종류 · Enter 출발\n달리기: ↑/W 가속 · ↓/S 브레이크 · ←→/A D 핸들 · C 시점 바꾸기 · R 길 가운데로 · Q 메뉴 · B 배경 소리 켬/끔 · N 다음 곡 / 다음 방송 · H 오른쪽 단축키 설명 보이기/숨기기 · Z X 자유 드라이브 갈림길 방향 · 도착 뒤 R 다시 달리기\n드리프트: 핸들을 꺾은 채 ↓ 또는 Space 를 톡 → 뒤가 미끄러짐, 핸들을 풀면 끝 (눈길·모래길은 더 미끄러움)\n위쪽 가운데 숫자는 앞 굽이의 급한 정도 (1 헤어핀 ~ 6 완만)\n라디오는 인터넷에 연결되어 있고 [B] 로 고를 때만 나감 (방송 목록: Radio Browser) · 그 밖에는 인터넷을 쓰지 않음\n그래픽: three.js (MIT) · 차: Blender로 만든 새 디자인 20대 · 도로·건물 © OpenStreetMap contributors · 표고 Open-Meteo · 배경 그림은 코드로 그린 것 · 온라인 순위: 맵 화면에서 [L], 코스를 끝까지 달리면 닉네임을 적어 기록을 올릴 수 있음 (인터넷이 될 때만, Firebase)",
    });
})();
