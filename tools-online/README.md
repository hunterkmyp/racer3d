# 온라인 기능 켜기 (선택)

둘 다 켜지 않아도 게임은 그대로 됩니다. 값은 `games/racer3d/online.js` 에 적습니다. **비밀 키(API Token · Secret)는 이 저장소에 절대 적지 않습니다.**

## 1. 대전 중계 서버 (TURN) — 직접 연결이 막힌 통신망에서도 대전
1. Cloudflare 에 가입하고 Realtime → TURN 에서 TURN 키를 만듭니다. `Token ID` 와 `API Token` 이 나옵니다.
2. Workers 에서 새 Worker 를 만들고 `turn-worker.js` 내용을 붙여 넣어 배포합니다.
3. Worker 설정의 Secret 에 `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` 을 넣습니다.
4. Worker 주소(`https://….workers.dev`)를 `online.js` 의 `ice` 에 적습니다.

## 2. Firebase App Check — 게임을 거치지 않은 대량 요청 막기
1. Google Cloud 의 reCAPTCHA Enterprise 에서 웹사이트 키를 만듭니다. 도메인은 `hunterkmyp.github.io`, 체크박스는 끕니다.
2. Firebase 콘솔(racer3d-41fe2) → 프로젝트 설정에서 웹 앱을 등록하고, App Check 에 그 앱과 사이트 키를 등록합니다.
3. 사이트 키 · `appId` · `apiKey` 를 `online.js` 에 적고 배포합니다. (이 세 값은 공개돼도 되는 값)
4. App Check 화면에서 Firestore 요청이 "확인됨"으로 잡히는 것을 본 **뒤에** 적용(Enforce)을 켭니다. 먼저 켜면 순위와 대전이 모두 막힙니다.

## 3. 익명 로그인 — 한 브라우저가 순위를 채우지 못하게
1. Firebase 콘솔(racer3d-41fe2) → Authentication → 로그인 방법에서 **익명**을 켭니다.
2. 프로젝트 설정의 웹 API 키를 `online.js` 의 `authKey` 에 적고 배포합니다. (공개돼도 되는 값)
3. 배포가 끝나면 바로 `FIRESTORE-RULES-LOGIN.txt` 전체를 규칙에 게시합니다. 2번 없이 3번만 하면 기록이 올라가지 않습니다.
