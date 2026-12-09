# 테스트 사례

- S1 — 잘못된 날짜 및 중복 시각 거부, 비인증 조회 거부, 보기 권한 변경 금지, 편집 권한 및 공유 생성 금지, 버전 충돌, 라이브/확정본, DB 재시작, 공유 취소. test/share.test.mjs.
- U1 — 제20장 해상도 13개 및 스마트폰 가로 6개, KO/EN, 긴 입력과 일정, 공유 링크 생성, 가로 넘침·부모 이탈·텍스트 잘림·콘솔 오류 검증. test/layout.spec.mjs.
- U2 — Axe 검사 및 실제 캡처 근거로 가독성·접근성 확인. 브라우저 확대, 실제 스마트폰, 미디어·지도·PDF·오프라인·기타 화면은 R18 전 항목을 구현한 뒤 개별 검사한다.

- W1 — 공급자 응답 검증, 중복 호출 병합, DST 반복 시각, 미확인과 0, 예보 범위 밖, 한도 및 설정 오류. test/weather.test.mjs.
- W2 — Edge 320/1440px에서 지명 선택·저장·예보 조회·KO/EN 전환. test/weather.spec.mjs. 기본은 통제 응답, OPEN_METEO_EVALUATION=1로 실제 API 사용.
- O1 — Edge 모바일 뷰포트에서 명시적 오프라인 저장, 네트워크 단절 후 새 탭 열기, 연결 복원과 최신 일정 표시, 사본 삭제. test/offline.spec.mjs.

- P1 — 12개 장소를 포함한 KO/EN 일정의 인쇄 동작 및 A4 PDF 생성. test/print.spec.mjs. Poppler로 전 페이지 렌더링을 별도 검수한다.

- M1 — Maps 요청의 필드 마스크와 인증 헤더, 영구 폐업 제외, 출처, 선택 교통수단, 미지원과 인증 미설정, 공급자 값의 숫자 단위. test/maps.test.mjs.
- M2 — 장소 ID만 영구 저장하고 상세를 다시 조회, 구간 모드, 지도 iframe, 공식 외부 길찾기 및 한영 전환. test/maps.spec.mjs. 통제 응답.
- A1 — AI 응답 스키마, 지명·국가 대조, 후보 제외·중복·지역 범위, 예보 요약, 키 미설정 및 거절. test/suggestions.test.mjs.
- A2 — 자동 및 맞춤 후보, 조건 유지, 후보 재검색 및 위치 전달. test/suggestions.spec.mjs. 통제 응답.

- D1 — 같은 날의 겹치는 시간·휴무·영업 공백·현지 주간 경계·장소 반복·이동시간 부족 검사. test/planner.test.mjs, test/share.test.mjs.
- D2 — 초안 생성, 제외 사유, 한영 전환, 다른 날짜 일정 보존 및 장소 ID 기반 저장. test/planner.spec.mjs. 지도·AI 통제 응답.
- W3 — 현지 날짜 7·3·1일 전 및 여행 중 간격, 재시작 복원, 중복 방지, 소유 권한, 실시간/확정 공유와 실패 재시도. test/weather-monitor.test.mjs, test/weather-monitor.spec.mjs.
- W4 — OPEN_METEO_EVALUATION=1 node test/weather-monitor.live.mjs. 서버에서 실제 평가 예보를 사용하며 브라우저를 요구하지 않는다.
- C1 — 0과 미입력, 여행 인원·통화·기준 환율 확인과 중복 조회 제거. test/budget.test.mjs.
- C2 — 확인·예상 및 미입력 경비 차이, 1인 및 전체 소계, 예산 초과, 환율 기준일과 한영 전환. test/budget.spec.mjs. 환율 응답은 통제.

- P2 — node test/home-performance.mjs. 신규 및 재사용 Edge 컨텍스트 각각 20회와 데스크톱·제한 모바일을 구분한 홈 LCP 실험. qa-evidence/home-performance.json.

- W5 — 시간대 강수 및 위험 코드, 고정·예약·완료 상태, 양쪽 경로 검증, 승인 버전 충돌, 변경 이력, 라이브·확정본 및 마지막 변경 복원. test/weather-swap.test.mjs, test/weather-swap.spec.mjs.
- S2 — 생성된 PNG QR 해독, URL 대조, 다른 세션으로 접근, 발급자 화면 새로고침 후 권한과 공유 방식 바꾸기, 링크 철회, 다운로드 확인. test/share-qr.spec.mjs 및 test/share.test.mjs.

- S3 — test/share-expiry.test.mjs에서 모의 서버 시계로 만료 직전 및 만료 경계 접근, QR 조회와 권한 수정 거부를 검사한다.
