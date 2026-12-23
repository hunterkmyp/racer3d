# racer3d 재료 출처
- three3d.js: three.js 0.170.0 + GLTFLoader (MIT License, LICENSE-three.txt)
- cars_hq.js: 차 20대 — Blender 5.0 스크립트(racer-src/blender/blcar.py)로 직접 만든 새 디자인, 실제 차종 아님
- roads3d.js: 고갯길 실제 도로 모양 © OpenStreetMap contributors (ODbL 1.0, https://www.openstreetmap.org/copyright) · 표고 Open-Meteo Elevation API (Copernicus DEM GLO-90, CC BY 4.0) · 2026-11-26~27 받음
- 나무 · 바위 · 하늘 · 길 무늬 · 음악 · 효과음 · 엔진음: 코드로 직접 만든 것
- cars3d.js (Kenney Car Kit, CC0) 는 이제 쓰지 않음

## 밤 드라이브 (2026-11-29)
- 서울 강동구 도로 3개(올림픽대로 · 천호대로 · 양재대로)의 모양과 길가 건물 윤곽 · 높이: © OpenStreetMap contributors (ODbL 1.0). 건물은 길 기준 상자로 줄여 넣었고, 자료가 빈 구간은 게임이 만든 건물로 채움.
- 라디오 (온라인일 때 · [B] 로 고를 때만): 방송 목록은 Radio Browser (api.radio-browser.info, 공개 커뮤니티 목록). 방송 소리는 각 방송국 서버에서 바로 받아 틀며, 게임에 저장하지 않음.

## 자유 드라이브 (2026-12-04)
- 서울 강동구 · 송파구 · 광진구 도로망(도로 25개 · 길 98구간 · 약 95km)의 모양과 길가 건물 4,263채의 윤곽 · 높이: © OpenStreetMap contributors (ODbL 1.0, https://www.openstreetmap.org/copyright) · 2026-12-11 받음. 건물은 길 기준 상자로 줄여 넣음.

## 도시 꾸밈 (2026-12-10) — `city3d.js`
- 건물 겉면 그림 4종(위층 · 1층 가게 · 밤 불빛)과 길가 소품 모형(난간 · 신호등 · 전봇대 · 버스 정류장 · 입간판 · 자판기 · 반사경 · 시선유도봉 · 짚단 · 나무 울타리 · 막이 띠): Blender 5.0 스크립트로 직접 만들어 구움. 받아 온 그림 · 모형 · 스캔 없음. 가게 이름은 일반 낱말(분식 · 약국 등)이며 실제 상표가 아님.
- 간판 글자 글꼴: Noto Sans CJK (SIL Open Font License 1.1) — 글자를 그림으로 구워 넣음.

## 이름난 곳 안내판 (2026-12-10)
- 강동 · 송파 · 광진의 역 · 유적 · 박물관 · 공원 · 병원 · 도서관 · 다리 · 구청 85곳의 이름과 자리: © OpenStreetMap contributors (ODbL 1.0) · 2026-12-10 받음 (`roads3d.js`의 `R3D_LM`). 상점 · 회사 이름은 넣지 않음.

## 길가 가게 간판 (2026-12-10)
- 가게 2,021곳의 자리 · 업종과 그 가게가 든 건물의 대략적인 크기(윤곽 · 층수)(편의점 · 식당 · 카페 · 은행 · 주유소 등): © OpenStreetMap contributors (ODbL 1.0) · 2026-12-10 받음 (`roads3d.js`의 `R3D_SHOP`). 실제 가게 이름 · 상표는 받지 않았고, 간판 이름은 모두 게임에서 지어낸 것. 가게는 1층 건물로 세움 (모양은 실제 건물과 다름).

## v54 추가
- 한강·호수 물 면: OpenStreetMap(© OpenStreetMap contributors, ODbL) natural=water 테두리를 단순화해 사용 (14개 면)
- 이름난 곳 169곳: 상호·상표가 들어간 이름은 지어낸 이름으로 바꿈 (예: 잠실 초고층 타워, 호수 섬 놀이공원). 모형은 생김새만 흉내 낸 것이며 실제 상표·로고는 쓰지 않음

## v57 추가
- 도로망을 잠실 · 삼성동 쪽으로 넓힘 (테헤란로 · 영동대로 · 봉은사로 · 삼성로 추가, 길 116구간). 도로 · 건물 · 가게 · 이름난 곳: © OpenStreetMap contributors (ODbL) · 2026-12-11 받음
- 올림픽 주경기장 모형: 생김새만 흉내 낸 것

## v58 추가
- 도로망을 강남 · 성동 · 중랑 쪽으로 넓힘 (도로 38개, 길 205구간). 도로 · 건물 · 가게 · 이름난 곳 · 물: © OpenStreetMap contributors (ODbL) · 2026-12-11 받음

## v59 추가
- 도로망을 서초 · 동대문 쪽으로 넓힘 (도로 50개). 도로 · 건물 · 가게 · 이름난 곳 · 물: © OpenStreetMap contributors (ODbL) · 2026-12-11 받음

## v60 추가
- 도로망을 용산 · 중구 · 동작 쪽으로 넓힘 (도로 62개). 도로 · 건물 · 가게 · 이름난 곳 · 물: © OpenStreetMap contributors (ODbL) · 2026-12-11 받음
- 남산 전망 타워 모형: 생김새만 흉내 낸 것

## v61 추가
- 도로망을 종로 · 마포 · 서대문 · 영등포 · 성북 쪽으로 넓힘 (도로 77개). 도로 · 건물 · 가게 · 이름난 곳 · 물: © OpenStreetMap contributors (ODbL) · 2026-12-11 받음

## v62 추가
- 도로망을 강북 · 도봉 · 노원 · 은평 쪽으로 넓힘 (도로 94개). 도로 · 건물 · 가게 · 이름난 곳 · 물: © OpenStreetMap contributors (ODbL) · 2026-12-11 받음

## v64 추가
- 도로망을 강서 · 양천 · 구로 · 금천 · 관악 쪽으로 넓혀 서울 25개 구 전체 (도로 113개). © OpenStreetMap contributors (ODbL) · 2026-12-12 받음

## v65 추가
- 도시고속도로(동부간선 · 내부순환 · 서부간선 · 북부간선 · 강남순환 · 분당수서 · 경부고속도로 서울 구간 등)와 작은 길(tertiary 1.5km 넘는 길 180개) 추가 — 도로 223개
- `alley3d.js`: 동네 골목 · 작은 길 약 4만9천 개(OSM residential · unclassified · living_street · tertiary) — 보이기만 하는 옆길
- `bg3d.js`: 큰길에서 60m 넘게 떨어진 OSM 건물 약 19만 채(돌린 네모 상자)
- 모두 © OpenStreetMap contributors (ODbL) · 2026-12-12 받음

## v71 추가
- 동네 길: 이름 있는 작은 길(tertiary · unclassified · residential) 중 합친 길이 1km 넘는 길을 달릴 수 있는 길로 추가 — 도로 541개 · 길 2,259구간
- 지하차도: OSM tunnel=yes 길 432개 자리
- 빈 동네 채우기: OSM 땅 용도(주거 · 상업 · 공업) 안에서 건물이 그려지지 않은 곳에 지어낸 상자 건물을 놓음 (실제 건물 아님)
- 모두 © OpenStreetMap contributors (ODbL) · 2026-12-13 받음

## 그래픽 (v72)
- `gfx3d.js`: 하늘 · 길 · 땅 · 벽 · 창문 · 나뭇잎 무늬와 후처리는 모두 코드로 직접 만든 것 (받아 온 그림 없음).

## 차 모델 v3 (v73)
- `cars3.js`: 차 20대는 곡면을 계산으로 만든 새 디자인 (받아 온 모델 없음 · 실제 차종 · 이름 · 상표 아님). 옛 모델 파일 `cars_hq.js`는 이제 쓰지 않음.

## v75 추가
- `terrain3d.js`: 서울 땅 높이판(50m 칸)과 산 터널 132개의 자리. 높이는 Copernicus DEM GLO-30 에서 건물 높이를 걷어 내고 길을 따라 다듬은 것 — © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved · 2026-12-22 받음. 터널 자리: © OpenStreetMap contributors (ODbL)

## v76 추가
- `sound3d.js`: 엔진음 · 효과음 · 주변 소리 · 배경음악 17곡(유로비트 8 · 기타 록 4 · 신스웨이브 4 · 메뉴 1)을 모두 코드로 계산해 만듦. 녹음 · 받아 온 소리 파일 없음, 선율은 새로 지은 것

## 온라인 대전
- 상대 찾기 · 주행 저장: Cloud Firestore (racer3d-41fe2)
- 직접 연결: WebRTC, 주소 확인에 Google 공개 STUN 서버(stun.l.google.com) 사용
