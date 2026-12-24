# 3D 레이서

실제 고갯길(한국 20 · 일본 20) · 랠리 20맵 · 서울 강동구 밤 도로 3개를 달리는 3D 레이싱 게임입니다. PC(키보드 · 마우스)와 휴대폰(터치)에서 하며, 가로 화면과 세로 화면에 맞춰 배치가 바뀝니다.

- 하러 가기: https://hunterkmyp.github.io/racer3d/
- 조작 설명: [설정] → [게임 방법]
- 그래픽 라이브러리: three.js (MIT) — `games/racer3d/LICENSE-three.txt`
- 도로 · 건물: © OpenStreetMap contributors (ODbL 1.0) · 표고: Open-Meteo (CC BY 4.0) — 출처 전체는 `games/racer3d/CREDITS.md`
- 차 20대: Blender 스크립트로 만든 새 디자인 (실제 차종 아님) · 소리 · 음악: 게임 안에서 코드로 만듦
- 라디오: 온라인일 때 고르면 Radio Browser 공개 목록의 방송을 틂
- 온라인 순위: 코스마다 상위 10명 (Firebase Cloud Firestore). 맵 화면에서 `L`, 코스를 끝까지 달리면 닉네임을 적어 기록을 올림

## 온라인 대전
- 고갯길: 1:1 (방 번호 · 빠른 대전 · 다른 사람 기록)
- 랠리: 최대 6명. 방장이 [출발]을 누르면 시작하고, 빠른 대전은 두 명 이상 모이면 잠시 뒤 자동 출발
- 랠리 방장이 나가면 남은 사람은 각자 완주만 함
