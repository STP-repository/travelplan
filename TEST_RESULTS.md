# 테스트 결과

2026-12-09, Windows, Node 26.3.0, 로컬 루프백 서버.

| 테스트 | 명령 | 결과 | 근거 |
|---|---|---|---|
| S1 | npm test | 1개 통과 | SQLite 임시 파일, HTTP 접근 제어·충돌·확정본·라이브·철회·재시작. 첫 실행은 샌드박스의 루프백 제한, 권한 실행 후 테스트 GET 인수 오류가 발생해 수정하고 다시 통과. |
| U1–U2 | npm run test:ui -- --workers=3 | 20개 통과 | Edge 19개 화면 크기와 분리된 브라우저 세션 공유 1개. 27.7초는 전체 테스트 실행 시간. 파비콘 응답과 언어 버튼 대비 수정 후 재검증. |
| 기타 | 미실행 | 미검증 | 전체 수용 기준, 외부 API, 실물 스마트폰, 브라우저 확대, PDF, 운영 성능 및 배포. |

## 후속 개발 검증 — 2026-12-09

- npm test — 5개 통과. 공유 HTTP 통합 1개, 통제된 공급자 테스트 4개.
- OPEN_METEO_EVALUATION=1 환경에서 npm run test:ui -- --workers=3 — Edge 24개 통과. 전체 회귀, 서울 실제 검색 및 예보 2개, 네트워크 차단과 재연결 1개, KO/EN 인쇄 1개.
- 실제 서울 지명 조회 첫 검사에서 짧은 한글 지명이 검색되지 않았다. 공급자에 등록된 서울특별시로 검색하도록 수정했다. 이후 한 날짜 24시간의 동일 레이블을 겨냥한 테스트 선택자 범위를 열린 시간 카드로 제한하고 전체 회귀 통과.
- 예보 지역명 중복 표시 수정 후 OPEN_METEO_EVALUATION=1 환경에서 npm run test:ui -- --workers=3 weather.spec.mjs — 2개 통과.
- 서울·도쿄·파리 공급자 단독 확인 — 각 도시 현지 날짜의 시간별 예보 24개와 일출/일몰 일자 1개. 비상용 평가 연결이며 운영 인증·과금·지역 전체 표본 및 성능 목표 검증은 남음.
- KO/EN PDF 각 A4 2쪽, 모든 페이지를 pdftoppm으로 렌더링해 페이지 번호, 12건의 장소와 날짜·시간, 한영 글꼴, 페이지 나눔을 육안 확인. qa-evidence/print.

## 장소·경로·추천 검증 — 2026-12-09

- npm test — 10개 통과. Maps 요청 계약과 입력/단위 검증 3개, AI 구조 및 후보 필터 2개, 기존 공유·날씨 5개.
- npm run test:ui -- --workers=3 — 26개 통과. Edge 31.1초는 전체 검사 실행 시간. 장소·지도 및 추천 UI 각각 1개를 추가했으며 양 테스트는 통제 응답이다. 기존 공유, 오프라인, 인쇄 및 지정 화면 크기의 회귀 포함.
- 현재 환경에 GOOGLE_MAPS_SERVER_KEY, GOOGLE_MAPS_EMBED_KEY, OPENAI_API_KEY, OPENAI_TRIP_MODEL 또는 .env가 확인되지 않았다. 실제 Maps·AI 실연동, 상용 사용량과 운영 배포는 미실행이다.

## 일정 초안·예보 예약·경비 — 2026-12-09

- npm test — 17개 통과. 영업시간 및 이동 제약, 기존 일정과 겹치는 시간, 예약 스케줄과 복원, 입력 경비 및 기준 환율 파싱 검증 포함.
- npm run test:ui -- --workers=3 — Edge 29개 통과. 하루 초안 미리보기와 다른 날짜 보존, 재확인 설정 표시, 경비 합계 및 환산을 추가했다. AI·Maps·경비 브라우저 환율 응답 및 예약 표시 응답은 통제 상태다.
- OPEN_METEO_EVALUATION=1 node test/weather-monitor.live.mjs — 통과. 브라우저 없이 서울 당일 Open-Meteo 평가 예보 1일 기록을 서버가 조회하고 저장했다.
- node로 budget.mjs의 makeRateProvider('EUR','KRW') 경로를 실행했다. Frankfurter의 실제 EUR→KRW 기준 환율을 기준일 2026-12-09, 양의 환율로 확인했다.
- 운영 Google/OpenAI·상용 예보 및 공개 URL, 장기 운영 스케줄, 전 기기 검증은 미실행이다.

- node test/home-performance.mjs — 4개 시나리오 각 20회, 실패 0. 로컬 홈 최초 LCP p95 데스크톱 92ms 및 제한 모바일 904ms. 자세한 조건은 PERFORMANCE_REPORT.md.

## 날씨 대체 방문·공유 후속 — 2026-12-09

- npm test — 20개 통과. 날씨 보호·승인·구간 경로·권한·버전·복원 및 승인권 없는 링크 거부, QR 서버 호출 권한, 관리 ID 접근과 시간 경계 만료를 검증했다.
- 실제 운영 Google과 OpenAI의 키, 공개 HTTPS 주소는 미설정이다. 날씨 대안의 Google 응답과 WMO 사례 검증은 테스트용 응답이다.

- npm run test:ui -- --workers=3 — Edge 31개 통과, 37.2초는 전체 검사 시간. QR PNG를 해독해 실제 로컬 공유 주소를 대조했고, 별도 컨텍스트 접속, PNG 다운로드, 권한 변경의 열려 있는 화면 반영, 철회를 확인했다. 날씨 대안 브라우저는 통제 응답을 사용했다.

## R14/R15 카테고리·날짜별 설정, R09 일정 관리 — 2026-12-09

- npm test — 31개 통과. R14.1/R14.2 카테고리 키 유효성(parseDayProfile 통과), 기존 플래너 제약 모두 유지.
- npm run test:ui -- --workers=3 — Edge 34개 통과, 43.8초. R14.3 그룹 UI(검색·초기화·그룹 접기/펼치기), 날짜별 설정 저장·재로드 회귀 포함. :scope > summary 셀렉터 수정 후 strict mode 오류 해소.
- 실제 계정 로그인(Cloudflare Access), 운영 Google/OpenAI 키, 공개 URL은 미검증.
