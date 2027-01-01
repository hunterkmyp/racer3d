// 온라인 기능 설정 (비워 두면 예전처럼 동작). 여기 적는 값은 공개돼도 되는 것만: 비밀 키(API Token · Secret)는 절대 적지 않음
window.R3D_ONLINE = {
    // 대전 중계 서버(TURN) 표를 내주는 주소. 만드는 법: tools-online/README.md
    ice: "",
    // 익명 로그인: Firebase 웹 API 키. 채우면 코스마다 한 브라우저에 기록 하나만 올라감 (콘솔에서 익명 로그인을 켠 뒤 채우고, 이어서 FIRESTORE-RULES-LOGIN.txt 를 게시)
    authKey: "",
    // Firebase App Check (정식 웹에서 온 요청인지 확인). siteKey = reCAPTCHA Enterprise 사이트 키, appId · apiKey = Firebase 웹 앱 설정 값
    appCheck: { siteKey: "", appId: "", apiKey: "" },
};
