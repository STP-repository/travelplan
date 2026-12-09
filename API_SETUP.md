# API 설정

현재 수동 일정과 초대 공유는 외부 키 없이 실행된다. Google Maps URL로 길찾기를 열 수 있다. Places와 Routes 응답은 화면에서 조회할 때만 사용하며 SQLite 및 오프라인 사본에 공급자 이름·주소·경로를 기록하지 않는다. 일정에 저장하는 Google 값은 Place ID다. 지명 검색과 예보는 Open-Meteo가 설정된 경우 서버를 통해 호출한다.

- Google Places API (New) Text Search는 서버 키와 필드 마스크가 필요하다. 필드에 따라 과금되는 SKU가 다르다. Maps JavaScript용 공개 키와 서버 키를 분리하고 API 및 허용 도메인·서버 제한과 프로젝트 쿼터를 설정한다. 서버에 GOOGLE_MAPS_SERVER_KEY를 설정하고 Places API (New)와 Routes API를 켠다. 서버 키는 허용 API 및 지원되는 서버 제한을 적용한다. 구간 지도에는 GOOGLE_MAPS_EMBED_KEY를 별도로 설정하고 Maps Embed API와 운영·개발 URL의 HTTP 리퍼러를 제한한다. 이 값은 iframe에 표시되는 공개용 키다. 지도 및 경로 운영 인증은 미검증이다. [Text Search](https://developers.google.com/maps/documentation/places/web-service/text-search) [가격](https://developers.google.com/maps/billing-and-pricing/pricing) [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
- Open-Meteo 평가용 무료 엔드포인트와 상용 라이선스 조건은 구분한다. 비상용 평가 서버는 OPEN_METEO_EVALUATION=1로 명시적으로 켠다. 상용 환경은 서버의 OPEN_METEO_API_KEY에 승인된 키를 넣으면 고객 엔드포인트를 사용한다. 서버 프로세스당 평가 요청 분당 30건, 키 사용 시 120건과 동시 요청 8건을 제한하고 진행 중 동일 요청을 합친다. 제품의 상용 구독, 공식 기상특보 및 자동 서버 재확인은 남아 있다. [Forecast API](https://open-meteo.com/en/docs) [이용 조건 및 가격](https://open-meteo.com/en/pricing)
- - OpenAI 후보 추천은 OPENAI_API_KEY 및 OPENAI_TRIP_MODEL이 모두 필요하다. 해당 프로젝트에서 Structured Outputs를 지원하는 모델 ID와 예산 제한을 설정하고, 지명 확인용 Open-Meteo도 설정한다. 키·모델은 서버 환경변수 또는 비공개 .env로만 넣는다. 요청당 출력 토큰을 1,500개로 제한하며 프로세스당 분당 8회 및 동시 2회를 제한한다. [Responses API](https://platform.openai.com/docs/api-reference/responses/create) [API 가격](https://openai.com/api/pricing/)
- 미디어, 환율, 추가 교통, 공식 특보, 카카오톡은 별도 연결이 남았다.
- 단계별 확인. 승인된 운영 Google 프로젝트와 OpenAI 프로젝트를 준비한다. 루트 .env.example을 .env로 복사해 값을 입력하고 npm start로 다시 실행한다. 값은 채팅이나 저장소에 넣지 않는다. AI 후보 조회, Place ID 선택, 상세 조회, 같은 날짜 두 장소의 구간 계산 및 지도 열기를 실제 공급자로 검증한다.
- 적용 전 이용 조건을 확인한다. [Places 표시·저장 정책](https://developers.google.com/maps/documentation/places/web-service/policies) [Routes](https://developers.google.com/maps/documentation/routes/reference/rest/v2/TopLevel/computeRoutes) [지도 표시](https://developers.google.com/maps/documentation/embed/embedding-map)

## 일정 초안, 예보 예약 및 경비

- 하루 초안은 위 Google/OpenAI 설정이 모두 필요하다. 기존 경로 요청과 같은 Maps 서버 키를 사용한다. 초안용 Google Text Search는 일반 및 날짜별 영업시간을 요청하므로 Enterprise SKU 과금 조건을 확인한다. 한 번에 초안 1일 및 장소 최대 5개를 검토한다. 장소당 최대 두 경로 조회를 시도하며 모든 호출은 프로세스별 할당을 공유한다. [Google 필드별 SKU](https://developers.google.com/maps/documentation/places/web-service/data-fields)
- 서버 예보 재확인은 저장한 위치가 있는 일정의 소유자가 켠다. 서비스 프로세스와 영속 SQLite가 실행 중이어야 하며, 재시작 때 기한이 된 작업을 재개한다. 조회 결과는 일정 변경과 분리된 강수 요약으로 표시한다. 운영 환경은 Open-Meteo 상용 계약 또는 적법한 자체 호스팅을 설정한다.
- 경비 화면은 여행자가 입력한 금액과 상태를 사용한다. Frankfurter v2 기준 환율을 비교 표시에만 적용하며 환율 관측일을 표시한다. 계정 또는 키는 필요 없다. [Frankfurter API](https://frankfurter.dev/)

## 공유 운영 및 날씨 대체

- 배포할 때 PUBLIC_BASE_URL에 루트 경로의 실제 HTTPS 운영 주소를 설정한다. QR은 이 주소와 초대 토큰을 서버 안에서 인코딩한다. 개발 환경에서 허용하는 루프백 주소는 별도 환경변수 없이 사용할 수 있다. QR을 제공자에게 보내지 않는다.
- 강수에 따른 대체 장소 검토는 Google Places와 Routes를 사용한다. Open-Meteo 설정과 저장 위치가 필요하다. 날짜/장소 범위 및 영업시간, 사용자가 고른 교통수단을 활용하며 선택 및 승인은 소유자가 수행한다.
