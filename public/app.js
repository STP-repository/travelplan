import { initMultiDay } from './multi-day.js';
import { addTripBulkDelete } from './trip-bulk-delete.js';
const messages = {
  ko: {title:'여행 일정',intro:'여행 날짜와 방문 장소를 기록하고 동행자에게 공유하세요.',editor:'일정 편집',destination:'여행지',start:'시작일',end:'종료일',add:'방문 장소 추가',save:'저장',schedule:'저장한 일정',print:'인쇄 / PDF 저장',sharing:'공유 링크',access:'권한 및 갱신 방식',view:'보기 · 실시간',edit:'공동 편집 초대 · 실시간',snapshot:'보기 · 공유 시점 보존',hours:'만료까지 시간',makeLink:'링크 생성',date:'날짜',time:'시간',name:'장소 이름',notes:'메모',remove:'장소 삭제',empty:'저장한 일정이 여기에 표시됩니다.',saved:'일정을 저장했습니다.',readOnly:'보기 전용 링크입니다.',conflict:'다른 사람이 먼저 수정했습니다. 입력 내용을 보관했으니 새로고침 전에 복사하세요.',invalid:'여행 날짜와 방문 장소 정보를 확인하세요.',duplicateTime:'같은 날짜와 시간에 방문 장소가 두 개 있습니다.',unavailable:'일정을 열 수 없습니다. 링크가 만료되었거나 취소되었을 수 있습니다.',error:'요청을 처리할 수 없습니다. 다시 시도하세요.',copy:'복사',sms:'문자',email:'이메일',device:'기기 공유',revoke:'공유 취소',revoked:'공유를 취소했습니다.',copied:'링크를 복사했습니다.',directions:'Google 지도 길찾기',updated:'새 일정이 있습니다. 입력 내용을 보존하려면 새로고침 전에 복사하세요.',offline:'연결이 끊겼습니다. 이 화면은 마지막으로 불러온 일정입니다.'},
  en: {title:'Your travel itinerary',intro:'Record your travel dates and stops, then share the itinerary with your companions.',editor:'Edit itinerary',destination:'Destination',start:'Start date',end:'End date',add:'Add a stop',save:'Save',schedule:'Saved itinerary',print:'Print / Save as PDF',sharing:'Share links',access:'Access and updates',view:'View · live updates',edit:'Invite to edit · live updates',snapshot:'View · keep this version',hours:'Hours until expiry',makeLink:'Create link',date:'Date',time:'Time',name:'Place name',notes:'Notes',remove:'Remove stop',empty:'Your saved itinerary will appear here.',saved:'Itinerary saved.',readOnly:'This link grants view access.',conflict:'Someone saved a newer version. Copy your changes before reloading.',invalid:'Check the trip dates and stop details.',duplicateTime:'Two stops have the same date and time.',unavailable:'This itinerary is unavailable. The link may have expired or been revoked.',error:'The request failed. Please try again.',copy:'Copy',sms:'Text message',email:'Email',device:'Share on device',revoke:'Revoke link',revoked:'Link revoked.',copied:'Link copied.',directions:'Directions in Google Maps',updated:'A newer itinerary is available. Copy your changes before reloading.',offline:'You are offline. This screen shows the last loaded itinerary.'},
};
Object.assign(messages.ko, {
  searchDestination:'지도에서 여행지 찾기',searching:'여행지를 찾는 중입니다.',noDestinations:'일치하는 여행지가 없습니다.',
  weatherSetup:'여행지 검색과 예보 공급자 설정이 필요합니다.',weatherBusy:'검색 또는 예보 요청이 많습니다. 잠시 후 다시 시도하세요.',
  weatherError:'공급자가 응답하지 않았습니다. 잠시 후 다시 시도하세요.',weather:'여행지 시간대별 예보',
  loadWeather:'예보 확인',loadingWeather:'예보를 불러오는 중입니다.',noForecast:'여행 기간에 이용 가능한 예보가 없습니다.',
  checkedAt:'조회 시각',weatherSource:'Open-Meteo 예보',geocodingSource:'GeoNames 지명 데이터',temperature_2m:'기온',
  apparent_temperature:'체감 온도',relative_humidity_2m:'습도',precipitation_probability:'강수확률',
  precipitation:'강수량',snowfall:'적설량',wind_speed_10m:'풍속',wind_gusts_10m:'돌풍',visibility:'가시거리',uv_index:'자외선 지수',
  sunrise:'일출',sunset:'일몰',unknown:'미확인',forecastCoverage:'예보가 제공되는 날짜만 표시합니다.',
});
Object.assign(messages.en, {
  searchDestination:'Find destination on map data',searching:'Searching destinations…',noDestinations:'No matching destinations.',
  weatherSetup:'Configure a provider for destination search and forecasts.',weatherBusy:'Too many search or forecast requests. Try again shortly.',
  weatherError:'The provider did not respond. Try again shortly.',weather:'Hourly destination forecast',
  loadWeather:'Check forecast',loadingWeather:'Loading forecast…',noForecast:'No forecast is available for these travel dates.',
  checkedAt:'Checked at',weatherSource:'Open-Meteo forecast',geocodingSource:'GeoNames place data',temperature_2m:'Temperature',
  apparent_temperature:'Feels like',relative_humidity_2m:'Humidity',precipitation_probability:'Precipitation chance',
  precipitation:'Precipitation',snowfall:'Snowfall',wind_speed_10m:'Wind speed',wind_gusts_10m:'Wind gusts',visibility:'Visibility',uv_index:'UV index',
  sunrise:'Sunrise',sunset:'Sunset',unknown:'Unavailable',forecastCoverage:'Only dates with available forecasts are shown.',
});
Object.assign(messages.ko, {
  keepOffline:'이 기기에 오프라인 저장',removeOffline:'이 기기에서 오프라인 사본 삭제',
  offlineOwner:'인터넷 연결 없이 열람 중입니다. 다시 연결하면 최신 일정을 확인합니다.',
  offlineSaved:'이 기기에 저장한 시각',offlineRemoved:'이 기기에서 오프라인 사본을 삭제했습니다.',
  offlineError:'이 브라우저에 오프라인 사본을 저장하지 못했습니다.',
});
Object.assign(messages.en, {
  keepOffline:'Keep offline on this device',removeOffline:'Remove offline copy from this device',
  offlineOwner:'Viewing the offline copy. Reconnect to check for the latest itinerary.',
  offlineSaved:'Saved on this device at',offlineRemoved:'Offline copy removed from this device.',
  offlineError:'This browser could not keep an offline copy.',
});
Object.assign(messages.ko,{
  placeQuery:'Google Maps 장소 검색어',findPlace:'장소 검색',linkedPlace:'Google Maps 장소가 연결되었습니다.',
  clearPlace:'장소 연결 해제',savedPlace:'연결한 방문 장소',placeDetails:'실제 장소 정보 조회',
  noPlaces:'일치하는 영업 장소가 없습니다.',missingPlace:'이 장소의 최신 정보를 확인할 수 없습니다.',
  mapsSetup:'서버에 Google Maps API 키를 설정해야 합니다.',mapsBusy:'지도 요청이 많습니다. 잠시 후 다시 시도하세요.',
  mapsError:'지도 공급자의 응답을 확인할 수 없습니다.',routeMode:'구간 이동수단',calculateRoute:'다음 장소까지 이동시간 확인',
  drive:'자동차',walk:'도보',cycle:'자전거',transit:'대중교통',minutes:'분',
  currentEstimate:'조회 시점의 거리와 예상 소요시간',noRoute:'이 구간과 이동수단의 경로를 제공자가 반환하지 않았습니다.',
  temporarilyClosed:'임시 휴업으로 표시된 장소',permanentlyClosed:'폐업으로 표시된 장소',
  placeLabelHint:'장소 이름은 직접 정할 수 있습니다.',
});
Object.assign(messages.en,{
  placeQuery:'Google Maps place search',findPlace:'Search for a place',linkedPlace:'A Google Maps place is linked.',
  clearPlace:'Unlink place',savedPlace:'Linked stop',placeDetails:'Look up place details',
  noPlaces:'No matching places are listed as available.',missingPlace:'Current information for this place is unavailable.',
  mapsSetup:'Set the Google Maps API key on the server.',mapsBusy:'Too many map requests. Try again shortly.',
  mapsError:'The map provider response was unavailable.',routeMode:'Travel mode for this leg',calculateRoute:'Check travel time to next stop',
  drive:'Driving',walk:'Walking',cycle:'Cycling',transit:'Public transit',minutes:'min',
  currentEstimate:'Current distance and estimated duration',noRoute:'The provider returned no route for this leg and travel mode.',
  temporarilyClosed:'Listed as temporarily closed',permanentlyClosed:'Listed as permanently closed',
  placeLabelHint:'You can enter your own name for the stop.',
});
Object.assign(messages.ko,{
  showMap:'구간 지도 열기',embedSetup:'지도 표시용 공개 키 설정이 필요합니다.',closeMap:'구간 지도 닫기',
  recommendTitle:'AI 여행지 후보 찾기',recommendMode:'추천 방식',recommendAuto:'AI 자동 추천',recommendCustom:'조건 맞춤 추천',
  recommendScope:'추천 지역',recommendGlobal:'국내와 해외',recommendKorea:'대한민국',recommendOverseas:'해외',
  recommendOrigin:'출발 지역 (선택)',recommendPreference:'여행 조건과 요청',recommendSubmit:'여행지 후보 검색',
  recommendNext:'이 후보들을 제외하고 다시 검색',recommendCancel:'검색 취소',recommendUse:'이 여행지 선택',
  recommendReview:'아래 설명은 AI가 제안한 방문 아이디어입니다. 여행지 위치만 확인했습니다.',
  candidateForecast:'여행 기간 예보',candidateDays:'예보 일수',candidateRain:'시간대별 최고 강수확률',candidateNoForecast:'여행 기간 예보를 확인할 수 없습니다.',
  recommendEmpty:'위치를 확인한 후보가 없습니다. 검색 조건을 바꿔 보세요.',recommendPartial:'일부 후보의 위치를 확인하지 못했습니다.',
  recommendInput:'여행 날짜를 입력하고, 조건 맞춤 추천에서는 여행 조건을 작성하세요.',
  aiSetup:'서버에 OpenAI API 키와 모델을 설정해야 합니다.',aiBusy:'AI 요청이 많습니다. 잠시 후 다시 시도하세요.',
  aiError:'AI 추천 응답을 확인할 수 없습니다.',aiGeoError:'여행지 위치를 확인할 수 없습니다.',
});
Object.assign(messages.en,{
  showMap:'Open route map',embedSetup:'Configure a browser key to display the map.',closeMap:'Close route map',
  recommendTitle:'Find AI destination ideas',recommendMode:'Recommendation mode',recommendAuto:'Automatic AI suggestions',recommendCustom:'Suggestions based on preferences',
  recommendScope:'Search area',recommendGlobal:'Korea and abroad',recommendKorea:'South Korea',recommendOverseas:'Outside South Korea',
  recommendOrigin:'Starting area (optional)',recommendPreference:'Travel preferences and requests',recommendSubmit:'Find destination ideas',
  recommendNext:'Search again without these ideas',recommendCancel:'Cancel search',recommendUse:'Select this destination',
  recommendReview:'These are AI travel ideas. Only the locations have been checked.',
  candidateForecast:'Forecast for travel dates',candidateDays:'Days covered',candidateRain:'Highest hourly chance of precipitation',candidateNoForecast:'Forecast is unavailable for these travel dates.',
  recommendEmpty:'No locations could be confirmed. Try changing the search conditions.',recommendPartial:'Some proposed locations could not be checked.',
  recommendInput:'Enter travel dates and add preferences when using a custom search.',
  aiSetup:'Configure the OpenAI API key and model on the server.',aiBusy:'Too many AI requests. Try again shortly.',
  aiError:'The AI recommendation response was unavailable.',aiGeoError:'Destination locations could not be checked.',
});
Object.assign(messages.ko,{
  endTime:'방문 종료 시각 (선택)',overlappingTime:'같은 날짜의 방문 시간이 겹칩니다.',
  draftTitle:'하루 일정 초안 만들기',draftDate:'일정을 만들 날짜',draftFirst:'첫 방문 가능 시각',draftLast:'마지막 방문 종료 시각',
  draftMode:'현지 이동수단',draftChooseMode:'이동수단 선택',draftMaximum:'최대 방문 장소 수 (1~5)',
  draftPreferences:'활동·식사·시간대 요청 (선택)',draftGenerate:'장소와 이동시간을 확인해 초안 만들기',draftApply:'편집기에 초안 추가',
  draftInput:'검색에서 여행지를 선택하고 날짜, 방문 가능 시각, 이동수단, 장소 수를 입력하세요.',
  draftExisting:'이 날짜에 방문 장소가 있습니다. 일정이 비어 있는 날짜를 선택하세요.',
  draftChanged:'여행 조건이 바뀌었습니다. 현재 조건으로 초안을 다시 만드세요.',
  draftReview:'예상 이동시간과 제공된 영업시간을 확인했습니다. 예약·휴일·입장 조건은 방문 전 확인하세요.',
  draftEmpty:'조건을 확인할 수 있는 장소를 찾지 못했습니다.',draftAdded:'초안을 편집기에 추가했습니다. 확인 후 일정을 저장하세요.',
  draftInvalidSlot:'요청 시간 안에 배치할 수 없는 제안을 제외했습니다.',
  draftAiFallback:'AI 설계를 불러오지 못해 장소 검색으로 가능한 일정만 구성했습니다. 사용자 조건을 다시 확인해 주세요.',
  draftLodgingPending:'숙소 후보입니다. 객실, 가격, 예약 가능 여부와 입·퇴실 시간은 미확인입니다.',
  draftLodgingMissing:'숙소를 확인하지 못했습니다. 숙박 일정은 미확정입니다.',
  draftNoPlace:'선택 지역에서 장소를 확인하지 못했습니다.',draftNoHours:'방문 시간 전체의 영업을 확인하지 못했습니다.',
  draftPlaceError:'장소 조회에 실패했습니다.',draftNoTransfer:'지정한 이동수단의 경로를 확인하지 못했거나 이동할 시간이 부족합니다.',
  draftActivityConflict:'요리·휴식 등 계획한 활동이 다른 일정이나 가능 시간과 충돌했습니다.',
  draftCookingNeedsCheck:'캠핑 요리는 계획 활동입니다. 캠핑장의 취사 허용 범위와 장비 규정을 확인하세요.',
  datedHours:'해당 날짜의 영업시간에 포함됩니다.',usualHours:'통상 영업시간에 포함됩니다. 휴일에는 달라질 수 있습니다.',
});
Object.assign(messages.en,{
  endTime:'Visit end time (optional)',overlappingTime:'Visit times overlap on the same date.',
  draftTitle:'Build a one-day itinerary draft',draftDate:'Date to plan',draftFirst:'Earliest visit start',draftLast:'Latest visit end',
  draftMode:'Local travel mode',draftChooseMode:'Choose a travel mode',draftMaximum:'Maximum number of stops (1–5)',
  draftPreferences:'Activity, meal and timing requests (optional)',draftGenerate:'Check places and routes to build a draft',draftApply:'Add draft to editor',
  draftInput:'Select a destination from search, then enter the date, available times, travel mode and stop count.',
  draftExisting:'This date already has stops. Choose a date with an empty itinerary.',
  draftChanged:'Your travel details changed. Create a new draft for the current conditions.',
  draftReview:'Travel estimates and published opening hours were checked. Confirm reservations, holiday hours and entry requirements before visiting.',
  draftEmpty:'No stops could be checked against these conditions.',draftAdded:'The draft is in the editor. Review it and save the itinerary.',
  draftInvalidSlot:'A suggested stop fell outside your timing constraints and was skipped.',
  draftAiFallback:'AI planning was unavailable. Review your requirements against the partial itinerary built from place search.',
  draftLodgingPending:'Lodging candidates. Rooms, rates, availability and check-in or checkout times are unverified.',
  draftLodgingMissing:'No lodging was confirmed. The overnight plan is incomplete.',
  draftNoPlace:'No place could be confirmed in the selected area.',draftNoHours:'Opening hours could not be confirmed for the full visit.',
  draftPlaceError:'The place lookup failed.',draftNoTransfer:'The route could not be confirmed for this mode, or there was not enough time.',
  draftActivityConflict:'A planned activity conflicted with another activity or with the available time.',
  draftCookingNeedsCheck:'Cooking is provisional. Check the campsite’s cooking and equipment rules.',
  datedHours:'Within published opening hours for this date.',usualHours:'Within regular opening hours. Holiday hours may differ.',
});
Object.assign(messages.ko,{
  weatherWatch:'서버 예보 재확인',watchInterval:'여행 중 확인 간격',watchOff:'재확인 끄기',
  watch3:'3시간',watch6:'6시간',watch12:'12시간',watch24:'24시간',watchSave:'재확인 설정 저장',
  watchPending:'첫 예보 확인을 기다리는 중입니다.',checked:'예보를 확인했습니다.',
  outsideForecast:'해당 여행 날짜의 예보가 아직 없습니다.',ended:'여행 기간이 끝났습니다.',
  weatherFailed:'최근 확인에 실패했습니다.',weatherNoLocation:'일정을 저장할 때 검색에서 선택한 위치가 필요합니다.',
});
Object.assign(messages.en,{
  weatherWatch:'Scheduled forecast checks',watchInterval:'Check interval during trip',watchOff:'Turn checks off',
  watch3:'3 hours',watch6:'6 hours',watch12:'12 hours',watch24:'24 hours',watchSave:'Save check schedule',
  watchPending:'Waiting for the first forecast check.',checked:'Forecast checked.',
  outsideForecast:'No forecast is available for these trip dates yet.',ended:'Travel dates have ended.',
  weatherFailed:'The most recent check failed.',weatherNoLocation:'Save a destination selected from search before enabling checks.',
});
Object.assign(messages.ko,{
  budgetSetup:'여행 예산 설정',budgetTitle:'여행 경비',budgetCurrency:'경비 통화 코드',budgetPeople:'여행 인원',
  budgetCeiling:'여행 전체 예산 (선택)',costEditor:'방문 경비 입력',costAmount:'경비 금액',costUnit:'계산 기준',
  costKind:'경비 구분',costCertainty:'가격 상태',food:'식비',hotel:'숙박',transport:'교통',admission:'입장료',activity:'체험',other:'기타',
  person:'1인 비용',party:'전체 비용',estimated:'예상',confirmed:'확인',
  budgetInvalid:'경비 통화, 인원 및 금액을 확인하세요. 금액은 소수점 이하 최대 세 자리까지 입력할 수 있습니다.',
  budgetSubtotal:'입력 경비 소계',budgetPerPerson:'1인당 소계',budgetMissing:'비용 미입력 일정 수',budgetNoData:'입력한 경비가 없습니다.',
  budgetEstimated:'예상 금액 소계',budgetConfirmed:'확인 금액 소계',budgetOver:'입력한 경비 소계가 여행 예산을 초과했습니다.',
  budgetPartial:'입력된 경비만 반영됩니다. 미확인 경비는 무료로 계산하지 않습니다.',
  convertCurrency:'환산할 통화 코드',convertBudget:'기준 환율로 환산',rateError:'해당 통화의 기준 환율을 조회할 수 없습니다.',rateDate:'환율 기준일',
});
Object.assign(messages.en,{
  budgetSetup:'Set trip budget',budgetTitle:'Trip expenses',budgetCurrency:'Expense currency code',budgetPeople:'Travelers',
  budgetCeiling:'Total trip budget (optional)',costEditor:'Enter stop expense',costAmount:'Expense amount',costUnit:'Pricing basis',
  costKind:'Expense category',costCertainty:'Price status',food:'Meals',hotel:'Lodging',transport:'Transport',admission:'Admission',activity:'Activities',other:'Other',
  person:'Per person',party:'Entire group',estimated:'Estimated',confirmed:'Confirmed',
  budgetInvalid:'Check the currency, traveler count and amounts. Amounts can have up to three decimal places.',
  budgetSubtotal:'Recorded expenses subtotal',budgetPerPerson:'Subtotal per traveler',budgetMissing:'Stops without an expense',budgetNoData:'No expenses have been entered.',
  budgetEstimated:'Estimated expense subtotal',budgetConfirmed:'Confirmed expense subtotal',budgetOver:'The subtotal of recorded expenses exceeds the trip budget.',
  budgetPartial:'The totals include recorded expenses only. Stops without an entered amount are excluded.',
  convertCurrency:'Currency code to convert to',convertBudget:'Convert using a reference rate',rateError:'The reference rate for this currency is unavailable.',rateDate:'Reference rate date',
});
Object.assign(messages.ko,{
  protection:'일정 보호 상태',open:'변경 가능',fixed:'고정',reserved:'예약',visited:'방문 완료',
  swapTitle:'강수 예보에 따른 대체 장소 검토',swapCategory:'대체 장소 유형',museum:'박물관',art_gallery:'미술관',library:'도서관',
  swapSearch:'영업시간과 경로를 확인해 대안 찾기',swapApprove:'이 대안으로 변경',swapHistory:'날씨 대체 변경 이력',
  restoreSwap:'마지막 날씨 변경 되돌리기',weatherSwap:'사용자가 강수 예보에 따른 장소 변경을 승인했습니다.',
  weatherRestore:'사용자가 마지막 날씨 변경을 되돌렸습니다.',
  swapMissingTiming:'위치가 저장된 일정에 방문 종료 시각을 입력하세요.',swapProtected:'고정·예약·방문 완료 일정은 대체할 수 없습니다.',
  swapPast:'시작한 일정은 대체할 수 없습니다.',swapNeighbor:'같은 날 앞뒤 방문의 장소 ID와 앞 방문 종료 시각이 필요합니다.',
  swapNoForecast:'이 시간의 강수 예보를 확인할 수 없습니다.',swapAdvisory:'뇌우·적설 또는 결빙 가능성이 표시되어 대체 이동을 제안하지 않습니다. 현지 기상특보와 교통 공지를 확인하세요.',
  swapStale:'일정 또는 검토 결과가 달라졌습니다. 새로 확인하세요.',swapNoRain:'이 시간에 강수를 나타내는 예보가 확인되지 않았습니다.',
  swapNoOptions:'영업시간과 앞뒤 이동시간을 충족하는 대안이 없습니다.',swapUnsaved:'수정 사항을 저장한 뒤 날씨 대안을 검토하세요.',
  swapReview:'대체 장소와 경로를 확인하세요. 승인하면 현재 장소의 메모와 입력 경비는 새 장소에 이전되지 않습니다.',
  swapSaved:'승인한 대체 장소로 변경했습니다.',swapRestored:'날씨 변경 전 일정을 복원했습니다.',rainIncreased:'이전 확인보다 예상 강수량이 증가한 날짜',
});
Object.assign(messages.en,{
  protection:'Stop protection',open:'May replace',fixed:'Fixed',reserved:'Reserved',visited:'Visited',
  swapTitle:'Review a place alternative for wet weather',swapCategory:'Alternative type',museum:'Museum',art_gallery:'Art gallery',library:'Library',
  swapSearch:'Check opening hours and routes for alternatives',swapApprove:'Apply this alternative',swapHistory:'Weather change history',
  restoreSwap:'Undo the last weather change',weatherSwap:'The owner approved a place change based on the rain forecast.',
  weatherRestore:'The owner restored the itinerary from before the last weather change.',
  swapMissingTiming:'Save a selected destination and an end time for this stop.',swapProtected:'Fixed, reserved and visited stops are protected.',
  swapPast:'A visit that has already started cannot be replaced.',swapNeighbor:'Link nearby stops on this date and enter the preceding stop’s end time.',
  swapNoForecast:'No precipitation forecast is available for this visit time.',swapAdvisory:'The forecast indicates thunderstorms, snow or freezing conditions. Check local weather alerts and transport notices before traveling.',
  swapStale:'The itinerary or review changed. Check alternatives again.',swapNoRain:'The forecast did not show precipitation for this visit time.',
  swapNoOptions:'No suitable alternative matched the opening hours and travel times.',swapUnsaved:'Save your edits before reviewing weather alternatives.',
  swapReview:'Review the alternative and its routes. Applying it clears this stop’s notes and entered expense.',
  swapSaved:'The approved alternative has been applied.',swapRestored:'The itinerary from before the weather change has been restored.',rainIncreased:'Dates with more forecast precipitation than at the previous check',
});
Object.assign(messages.ko,{
  showQr:'공유 QR 코드',downloadQr:'QR 이미지 저장',shareOrigin:'공개 공유 주소를 HTTPS로 설정해야 합니다.',
  shareManage:'발급한 링크 관리',shareExpires:'링크 만료 시각',shareExpired:'만료됨',shareUpdate:'공유 권한 저장',
  shareChanged:'공유 권한을 변경했습니다.',shareDetails:'이 화면에서 링크 원본을 다시 표시할 수 없습니다.',
});
Object.assign(messages.en,{
  showQr:'Show share QR code',downloadQr:'Save QR image',shareOrigin:'Configure an HTTPS public share address.',
  shareManage:'Manage issued links',shareExpires:'Link expiry',shareExpired:'Expired',shareUpdate:'Save link permissions',
  shareChanged:'Link permissions updated.',shareDetails:'Previously issued link addresses are unavailable here.',
});
Object.assign(messages.ko,{
  multiTitle:'여러 날짜 일정과 시간대별 조건',multiPrev:'이전 날짜',multiNext:'다음 날짜',multiInclude:'이 날짜 초안 만들기',
  multiStyle:'날짜별 여행 스타일',multiSlotRule:'시간대 설정',multiSlotFrom:'시간대 시작 (선택)',multiSlotUntil:'시간대 종료 (선택)',
  multiFixed:'이 시간대의 방문을 고정',multiChoices:'선호 유형 (복수 선택)',multiCopy:'이 날짜 복사',multiPaste:'복사한 설정 붙여넣기',
  multiCopySelected:'선택한 날짜에 이 설정 적용',multiReset:'이 날짜 설정 초기화',multiCopied:'날짜 설정을 복사했습니다.',
  multiRule_auto:'AI 자동',multiRule_select:'유형 선택',multiRule_skip:'제외',multiRule_free:'자유시간 확보',multiRule_transit:'이동 시간 확보',
  multiNeedDays:'여행지를 선택하고 초안을 만들 날짜를 선택하세요.',multiGenerate:'선택 날짜 초안 생성',multiApply:'검토 결과를 편집기에 추가',
  multiSelectAll:'전체 선택',multiDeselectAll:'전체 해제',
  multiCancelled:'남은 날짜 생성이 취소되었습니다. 확인된 결과는 유지됩니다.',
  multiReview:'확인한 날짜별 초안을 검토한 후 편집기에 추가하세요.',
  dayInvalid:'날짜의 방문 시간, 최대 장소 수, 이동수단과 시간대 조건을 확인하세요. 자유시간과 이동 전용 시간에는 시작·종료 시각이 필요합니다.',
  daySlotMismatch:'시간대 조건과 충돌하는 제안을 제외했습니다.',dayUnmetSlot:'선택한 요구 조건을 충족하는 방문이 확인되지 않았습니다.',
});
Object.assign(messages.en,{
  multiTitle:'Plan multiple days and time slots',multiPrev:'Previous dates',multiNext:'Next dates',multiInclude:'Create a draft for this date',
  multiStyle:'Travel style for this date',multiSlotRule:'Slot preference',multiSlotFrom:'Slot start (optional)',multiSlotUntil:'Slot end (optional)',
  multiFixed:'Protect the stop for this slot',multiChoices:'Preferred types (select any)',multiCopy:'Copy this date',multiPaste:'Paste copied settings',
  multiCopySelected:'Apply to selected dates',multiReset:'Reset this date',multiCopied:'Date settings copied.',
  multiRule_auto:'Let AI choose',multiRule_select:'Choose types',multiRule_skip:'Skip',multiRule_free:'Reserve free time',multiRule_transit:'Reserve travel time',
  multiNeedDays:'Select a destination and choose the dates to draft.',multiGenerate:'Draft selected dates',multiApply:'Add reviewed dates to editor',
  multiSelectAll:'Select all',multiDeselectAll:'Deselect all',
  multiCancelled:'Remaining dates were canceled. Reviewed results are still available.',
  multiReview:'Review the day drafts before adding them to the editor.',
  dayInvalid:'Check this date’s available times, stop count, travel mode and slot settings. Free time and travel-only slots require start and end times.',
  daySlotMismatch:'A suggestion conflicted with the slot settings and was skipped.',dayUnmetSlot:'No visit matched this required preference.',
});
Object.assign(messages.ko,{
  multiSearch:'유형 검색',multiClearChoices:'선택 초기화',multiSelected:'{n}개 선택됨',
});
Object.assign(messages.en,{
  multiSearch:'Search types',multiClearChoices:'Clear selection',multiSelected:'{n} selected',
});
Object.assign(messages.ko,{privateLogout:'로그아웃',privateRequired:'접속 세션이 끝났습니다. 이 페이지를 다시 여세요.'});
Object.assign(messages.en,{privateLogout:'Log out',privateRequired:'Your access session ended. Reload this page.'});
Object.assign(messages.ko,{
  placePhotos:'장소 사진 보기',photoTitle:'이 장소의 사진',photoMissing:'확인된 사진이 없습니다.',
  photoFailed:'이 사진을 불러오지 못했습니다.',photoSource:'Google Maps 원본 사진',photoOpen:'사진 크게 보기',
  phone:'전화',officialSite:'공식 웹사이트',placeSource:'Google Maps에서 장소 열기',weeklyHours:'통상 영업시간',
  upcomingHours:'이번 주 영업시간',placePrice:'가격대',placeReserve:'예약 가능으로 표시됨',noVideo:'확인된 영상 자료가 없습니다.',
  PRICE_LEVEL_FREE:'무료로 표시됨',PRICE_LEVEL_INEXPENSIVE:'낮음',PRICE_LEVEL_MODERATE:'보통',
  PRICE_LEVEL_EXPENSIVE:'높음',PRICE_LEVEL_VERY_EXPENSIVE:'매우 높음',
  freeParkingLot:'무료 주차장',paidParkingLot:'유료 주차장',freeStreetParking:'무료 노상 주차',paidStreetParking:'유료 노상 주차',
  valetParking:'발레 주차',freeGarageParking:'무료 실내 주차',paidGarageParking:'유료 실내 주차',
});
Object.assign(messages.en,{
  placePhotos:'Show place photos',photoTitle:'Photo of this place',photoMissing:'No verified photos are available.',
  photoFailed:'This photo could not be loaded.',photoSource:'Original photo on Google Maps',photoOpen:'Open larger photo',
  phone:'Phone',officialSite:'Official website',placeSource:'Open this place in Google Maps',weeklyHours:'Regular opening hours',
  upcomingHours:'Opening hours this week',placePrice:'Price level',placeReserve:'Listed as accepting reservations',noVideo:'No verified video is available.',
  PRICE_LEVEL_FREE:'Listed as free',PRICE_LEVEL_INEXPENSIVE:'Inexpensive',PRICE_LEVEL_MODERATE:'Moderate',
  PRICE_LEVEL_EXPENSIVE:'Expensive',PRICE_LEVEL_VERY_EXPENSIVE:'Very expensive',
  freeParkingLot:'Free parking lot',paidParkingLot:'Paid parking lot',freeStreetParking:'Free street parking',paidStreetParking:'Paid street parking',
  valetParking:'Valet parking',freeGarageParking:'Free garage parking',paidGarageParking:'Paid garage parking',
});
Object.assign(messages.ko,{freeAiSetup:'무료 Cloudflare Workers AI 계정과 서버 토큰 설정이 필요합니다.'});
Object.assign(messages.en,{freeAiSetup:'Configure the server token for a free Cloudflare Workers AI account.'});
Object.assign(messages.ko,{
  myTrips:'내 여행 일정',accountLogout:'로그아웃',importShared:'내 일정으로 가져오기',
  imported:'공유 일정을 내 계정에 별도 사본으로 저장했습니다.',noMyTrips:'이 계정에 저장된 일정이 없습니다.',
  accessSetup:'이메일 로그인 설정이 필요합니다.',accessUnavailable:'이메일 로그인 확인에 실패했습니다.',
  deleteTrip:'일정 삭제',duplicateTrip:'복제',deleteConfirm:'이 일정을 삭제하시겠습니까?',
  tripDeleted:'일정을 삭제했습니다.',tripDuplicated:'일정을 복제했습니다.',
});
Object.assign(messages.en,{
  myTrips:'My itineraries',accountLogout:'Sign out',importShared:'Add a copy to my itineraries',
  imported:'A separate copy of the shared itinerary was saved to your account.',noMyTrips:'No itineraries are saved to this account.',
  accessSetup:'Set up email sign-in for this application.',accessUnavailable:'Email sign-in could not be verified.',
  deleteTrip:'Delete',duplicateTrip:'Duplicate',deleteConfirm:'Delete this itinerary?',
  tripDeleted:'Itinerary deleted.',tripDuplicated:'Itinerary duplicated.',
});
Object.assign(messages.ko,{osmLocation:'무료 장소 검색을 쓰려면 위 여행지 검색 결과를 먼저 선택하세요.',
  kakaoPlaceSource:'카카오맵에서 장소 열기',freePlaceSearch:'방문 장소 검색',osmSource:'OpenStreetMap에서 장소 열기',osmHours:'지도에 등록된 영업시간'});
Object.assign(messages.en,{osmLocation:'Select a destination from the lookup above before using free place search.',
  kakaoPlaceSource:'Open this place in Kakao Map',freePlaceSearch:'Search for a stop',osmSource:'Open this place in OpenStreetMap',osmHours:'Published map opening hours'});
Object.assign(messages.ko,{
  loadVideo:'여행지 영상 보기',videoTitle:'여행지 영상',
  youtubeSetup:'서버에 YouTube API 키를 설정해야 합니다.',youtubeBusy:'YouTube 요청이 많습니다. 잠시 후 다시 시도하세요.',
  youtubeError:'YouTube 응답을 확인할 수 없습니다.',
});
Object.assign(messages.en,{
  loadVideo:'Show destination video',videoTitle:'Destination video',
  youtubeSetup:'Set the YouTube API key on the server.',youtubeBusy:'Too many YouTube requests. Try again shortly.',
  youtubeError:'The YouTube response was unavailable.',
});
Object.assign(messages.ko,{
  tripDetailsTitle:'출발지·숙소·시간·장소 조건 (선택)',
  tripOrigin:'출발지',tripAccommodation:'숙소 유형',
  tripAccomAny:'상관없음',tripAccomHotel:'호텔',tripAccomHostel:'호스텔',tripAccomAirbnb:'에어비앤비',
  tripAccomResort:'리조트',tripAccomCamping:'캠핑',tripAccomPension:'펜션·민박',tripAccomGuesthouse:'게스트하우스',
  tripDepartureTime:'출발 시각',tripReturnTime:'귀환 시각',
  tripMaxTravel:'하루 최대 이동시간 (시간)',tripMustVisit:'꼭 가고 싶은 곳',tripExclude:'가고 싶지 않은 곳',
  tripStyleTitle:'여행 스타일과 이동수단 (선택)',
  styleCategoryLabel:'여행 스타일',styleTypeLabel:'여행 방식',styleTransportLabel:'이동수단',stylePrefLabel:'선호 조건',
  style_food:'맛집 위주',style_rest:'휴식 위주',style_sightseeing:'관광 위주',style_balance:'균형 여행',
  style_scenery:'자연경관',style_history:'역사·문화',style_experience:'체험',style_shopping:'쇼핑',
  style_photo:'사진·기록',style_festival:'축제·공연',
  type_budget:'가성비',type_cheapest:'최저 비용',type_backpacker:'배낭여행',type_free:'자유 여행',
  type_luxury:'럭셔리',type_healing:'힐링',type_solo:'혼자',type_family:'가족',type_couple:'연인·부부',
  type_friends:'친구',type_parents:'효도 여행',type_camping:'캠핑',type_pet:'반려동물',
  transport_car:'자가용',transport_rental:'렌터카',transport_train:'기차·KTX',transport_bus:'버스',
  transport_subway:'지하철',transport_public:'대중교통',transport_flight:'비행기',transport_ship:'선박·페리',
  transport_walk:'도보',transport_bicycle:'자전거',transport_taxi:'택시',transport_mixed:'복합',transport_auto:'AI 자동',
  pref_famous:'유명 명소',pref_hidden:'숨은 명소',pref_local:'현지인 추천',pref_quiet:'한적한 곳',
  pref_sea:'바다·해변',pref_mountain:'산·계곡',pref_island:'섬',pref_urban:'도심',pref_rural:'시골·농촌',
  pref_hotspring:'온천',pref_resort:'휴양지',pref_seasonal:'계절 명소',pref_night:'야경',
  pref_warm:'따뜻한 날씨',pref_cool:'시원한 날씨',pref_snow:'눈 오는 곳',pref_weather_any:'날씨 무관',
});
Object.assign(messages.en,{
  tripDetailsTitle:'Origin · Accommodation · Times · Places (optional)',
  tripOrigin:'Departure point',tripAccommodation:'Accommodation type',
  tripAccomAny:'Any type',tripAccomHotel:'Hotel',tripAccomHostel:'Hostel',tripAccomAirbnb:'Airbnb',
  tripAccomResort:'Resort',tripAccomCamping:'Camping',tripAccomPension:'Pension / B&B',tripAccomGuesthouse:'Guesthouse',
  tripDepartureTime:'Departure time',tripReturnTime:'Return time',
  tripMaxTravel:'Max travel time per day (hours)',tripMustVisit:'Must-visit places',tripExclude:'Places to avoid',
  tripStyleTitle:'Travel style and transport (optional)',
  styleCategoryLabel:'Travel style',styleTypeLabel:'Travel type',styleTransportLabel:'Transport',stylePrefLabel:'Preferences',
  style_food:'Food & dining',style_rest:'Rest & relaxation',style_sightseeing:'Sightseeing',style_balance:'Balanced',
  style_scenery:'Nature & scenery',style_history:'History & culture',style_experience:'Experiences',style_shopping:'Shopping',
  style_photo:'Photography',style_festival:'Festivals & events',
  type_budget:'Budget-friendly',type_cheapest:'Lowest cost',type_backpacker:'Backpacking',type_free:'Independent travel',
  type_luxury:'Luxury',type_healing:'Relaxing getaway',type_solo:'Solo',type_family:'Family',type_couple:'Couple',
  type_friends:'Friends',type_parents:'Family care trip',type_camping:'Camping',type_pet:'With pets',
  transport_car:'Own car',transport_rental:'Rental car',transport_train:'Train',transport_bus:'Bus',
  transport_subway:'Metro / subway',transport_public:'Public transit',transport_flight:'Flight',transport_ship:'Ferry / ship',
  transport_walk:'Walking',transport_bicycle:'Cycling',transport_taxi:'Taxi',transport_mixed:'Mixed',transport_auto:'AI decides',
  pref_famous:'Famous spots',pref_hidden:'Hidden gems',pref_local:'Local favorites',pref_quiet:'Quiet & uncrowded',
  pref_sea:'Beach & seaside',pref_mountain:'Mountains & valleys',pref_island:'Islands',pref_urban:'City center',pref_rural:'Countryside',
  pref_hotspring:'Hot springs',pref_resort:'Resort',pref_seasonal:'Seasonal highlights',pref_night:'Night scenery',
  pref_warm:'Warm weather',pref_cool:'Cool weather',pref_snow:'Snowy destination',pref_weather_any:'Any weather',
});
const byId = id => document.getElementById(id);
const form = byId('trip');
const entries = byId('entries');
const shareForm = byId('share');
let lang = localStorage.getItem('trip-language') === 'en' ? 'en' : 'ko';
void import('./day-preferences.js').then(({refreshAiUsage})=>refreshAiUsage(lang));
if (!(lang in messages)) lang = 'ko';
const t = key => messages[lang][key] ?? messages[lang].error;
let { id, key } = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const itineraryView=new URLSearchParams(location.hash.slice(1)).get('view')==='itinerary';
let itineraryDay='';
let current;
let accountEmail;
let dirty = false;
let statusKey;
const links = [];
let selectedLocation;
let searchController;
let weatherController;
let weatherData;
let weatherKey;
let searchMessage;
let weatherMessage;
let offlineView = false;
let offlineMessage;
const offlineKey = () => 'world-trip-offline:' + id;
const shell = navigator.serviceWorker?.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null);

function offlineCopy() {
  if (!id || !key) return null;
  try {
    const copy = JSON.parse(localStorage.getItem(offlineKey()));
    return copy?.key === key ? copy : null;
  } catch { return null; }
}

function refreshOffline() {
  const copy = offlineCopy();
  byId('offline-controls').hidden = !current || !key || Boolean(accountEmail) || (current.permission !== 'owner' && !offlineView);
  byId('keep-offline').hidden = offlineView;
  byId('remove-offline').hidden = !copy;
  const info = byId('offline-info');
  info.hidden = !copy && !offlineMessage;
  info.textContent = offlineMessage ? t(offlineMessage) : copy ?
    t('offlineSaved') + ' · ' + new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(copy.savedAt)) : '';
}

const styleConfig = {
  styles: ['food','rest','sightseeing','balance','scenery','history','experience','shopping','photo','festival'],
  types: ['budget','cheapest','backpacker','free','luxury','healing','solo','family','couple','friends','parents','camping','pet'],
  transport: ['car','rental','train','bus','subway','public','flight','ship','walk','bicycle','taxi','mixed','auto'],
  prefs: ['famous','hidden','local','quiet','sea','mountain','island','urban','rural','hotspring','resort','seasonal','night','warm','cool','snow','weather_any'],
};
const stylePrefixes = {styles:'style_',types:'type_',transport:'transport_',prefs:'pref_'};
const styleChipIds = {styles:'style-styles-chips',types:'style-types-chips',transport:'style-transport-chips',prefs:'style-prefs-chips'};

function buildStyleChips(containerId, prefix, keys) {
  const container = byId(containerId);
  container.replaceChildren();
  for (const key of keys) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = prefix + key;
    checkbox.value = key;
    const span = document.createElement('span');
    span.dataset.text = prefix + key;
    span.textContent = t(prefix + key);
    label.append(checkbox, span);
    container.append(label);
  }
}

function initStyleSection() {
  for (const [group, keys] of Object.entries(styleConfig)) {
    buildStyleChips(styleChipIds[group], stylePrefixes[group], keys);
  }
}

function collectTravelPreferences() {
  const result = {};
  for (const [group, prefix] of Object.entries(stylePrefixes)) {
    const checked = [...form.querySelectorAll(`input[name^="${prefix}"]:checked`)].map(cb => cb.value);
    if (checked.length) result[group] = checked;
  }
  return Object.keys(result).length ? result : null;
}

function travelPrefsToText(prefs) {
  if (!prefs) return '';
  const parts = [];
  if (prefs.styles?.length) parts.push(t('styleCategoryLabel')+': '+prefs.styles.map(k=>t('style_'+k)).join(', '));
  if (prefs.types?.length) parts.push(t('styleTypeLabel')+': '+prefs.types.map(k=>t('type_'+k)).join(', '));
  if (prefs.transport?.length) parts.push(t('styleTransportLabel')+': '+prefs.transport.map(k=>t('transport_'+k)).join(', '));
  if (prefs.prefs?.length) parts.push(t('stylePrefLabel')+': '+prefs.prefs.map(k=>t('pref_'+k)).join(', '));
  return parts.join('. ');
}

function writeOffline() {
  const {version,data} = current;
  // The destination lookup result is omitted from offline storage.
  const {destination,start,end,stops,budget,tripDetails,travelPreferences} = data;
  localStorage.setItem(offlineKey(),JSON.stringify({key,version,data:{destination,start,end,stops,budget,...(tripDetails?{tripDetails}:{}),...(travelPreferences?{travelPreferences}:{})},savedAt:Date.now()}));
}

byId('keep-offline').addEventListener('click',async event => {
  const control = event.currentTarget;
  control.disabled = true;
  try {
    if (!shell || !(await Promise.race([shell, new Promise(resolve => setTimeout(resolve,5000))]))) {
      throw new Error('offlineError');
    }
    if (current?.permission !== 'owner') return;
    writeOffline();
    offlineMessage = null;
  } catch { offlineMessage = 'offlineError'; }
  finally { control.disabled = false; refreshOffline(); }
});
byId('remove-offline').addEventListener('click',() => {
  try {
    localStorage.removeItem(offlineKey());
    offlineMessage = 'offlineRemoved';
    if (offlineView) {
      current = undefined;
      offlineView = false;
      byId('print').hidden = true;
      renderSchedule();
    }
  } catch { offlineMessage = 'offlineError'; }
  refreshOffline();
});

function componentStatus(id, key) {
  const area = byId(id);
  area.hidden = !key;
  area.textContent = key ? t(key) : '';
}

async function provider(path, params, signal, body, timeout = 8500) {
  const response = await fetch('/api/' + path + '?' + new URLSearchParams(params), {
    signal: AbortSignal.any([signal,AbortSignal.timeout(timeout)]),
    ...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error);
  return payload;
}

function clearSearch() {
  searchController?.abort();
  byId('destination-results').replaceChildren();
  byId('destination-results').hidden = true;
  searchMessage = null;
  componentStatus('destination-status');
}

function locationLabel(location) {
  return [...new Set([location.name,...location.region.split(' · '),location.timezone].filter(Boolean))].join(' · ');
}

function showWeather() {
  const location = current?.data.location;
  const nextKey = location ? JSON.stringify([location.id,location.latitude,location.longitude,location.timezone,current.data.start,current.data.end]) : null;
  if (nextKey !== weatherKey) {
    weatherController?.abort();
    byId('load-weather').disabled = false;
    weatherData = undefined;
    weatherMessage = null;
    weatherKey = nextKey;
  }
  byId('weather').hidden = !location;
  byId('weather-location').textContent = location ? locationLabel(location) : '';
  componentStatus('weather-status',weatherMessage);
  const content = byId('weather-content');
  const openDays = new Set([...content.querySelectorAll('details[open]')].map(item => item.dataset.day));
  content.replaceChildren();
  if (!weatherData) return;

  const {hourly,sun,timezone,checkedAt} = weatherData;
  const source = translated('a','weatherSource');
  source.href = 'https://open-meteo.com/';
  const time = new Intl.DateTimeFormat(lang,{timeZone:timezone,hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'});
  const date = new Intl.DateTimeFormat(lang,{timeZone:'UTC',dateStyle:'full'});
  content.append(source,node('p',t('checkedAt') + ' · ' + new Intl.DateTimeFormat(lang,{timeZone:timezone,dateStyle:'medium',timeStyle:'short'}).format(new Date(checkedAt))));
  if (!hourly.length) {
    content.append(translated('p','noForecast'));
    return;
  }
  content.append(translated('p','forecastCoverage'));
  const days = Map.groupBy(hourly,reading => reading.day);
  const sunByDay = new Map(sun.map(day => [day.day,day]));
  const units = {temperature_2m:'°C',apparent_temperature:'°C',relative_humidity_2m:'%',precipitation_probability:'%',
    precipitation:'mm',snowfall:'cm',wind_speed_10m:'km/h',wind_gusts_10m:'km/h',visibility:'m',uv_index:''};
  const number = new Intl.NumberFormat(lang,{maximumFractionDigits:1});

  function fact(list, key, value) {
    const item = node('div');
    item.append(translated('dt',key),node('dd',value ?? t('unknown')));
    list.append(item);
  }

  for (const [day,readings] of days) {
    const details = node('details');
    details.dataset.day = day;
    details.append(node('summary',date.format(new Date(day))));
    const buildReadings = () => {
      if (!details.open || details.childElementCount > 1) return;
      const daylight = sunByDay.get(day);
      if (daylight) {
        const list = node('dl');
        list.className = 'weather-readings';
        for (const key of ['sunrise','sunset']) fact(list,key,daylight[key] === null ? null : time.format(daylight[key]*1000));
        details.append(list);
      }
      for (const reading of readings) {
        const hour = node('details');
        hour.append(node('summary',time.format(reading.timestamp*1000)));
        const list = node('dl');
        list.className = 'weather-readings';
        for (const [key,unit] of Object.entries(units)) {
          fact(list,key,reading[key] === null ? null : [number.format(reading[key]),unit].filter(Boolean).join(' '));
        }
        hour.append(list);
        details.append(hour);
      }
    };
    details.addEventListener('toggle',buildReadings);
    details.open = openDays.has(day);
    buildReadings();
    content.append(details);
  }
}


function status(key) {
  statusKey = key;
  byId('status').textContent = key ? t(key) : '';
}
function node(tag, value) {
  const el = document.createElement(tag);
  if (value) el.textContent = value;
  return el;
}
function translated(tag, key) {
  const el = node(tag, t(key));
  el.dataset.text = key;
  return el;
}
function button(key, action) {
  const el = translated('button',key);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}
async function api(method, suffix = '', body, timeout = 10000) {
  const response = await fetch('/api/trips' + (id ? '/' + encodeURIComponent(id) : '') + suffix, {
    method, headers: {'Content-Type':'application/json', ...(key ? {Authorization:'Bearer ' + key} : {})},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}
function failure(error) {
  status(navigator.onLine ? error.message : 'offline');
  byId('status').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function mapsCredit(source) {
  if(source==='osm'){
    const link=node('a','© OpenStreetMap contributors');
    link.href='https://www.openstreetmap.org/copyright';
    link.className='maps-credit';
    return link;
  }
  const label = node('small',({official:'Visit Busan',tourapi:'한국관광공사 TourAPI',kakao:'Kakao Local'})[source] ?? 'Google Maps');
  label.className = 'maps-credit';
  return label;
}
function placeCard(place) {
  const area = node('div');
  area.className = 'provider-result';
  area.append(node('strong',place.name));
  if (place.address) area.append(node('p',place.address));
  if (place.description) area.append(node('p',place.description));
  if (place.openingHoursText) area.append(node('p',(lang==='ko'?'등록된 영업시간 · ':'Listed hours · ')+place.openingHoursText));
  if (place.parking) area.append(node('p',lang==='ko'?(place.parking==='yes'?'주차 가능으로 등록됨':'주차 불가로 등록됨'):
    (place.parking==='yes'?'Parking listed':'No parking listed')));
  if (place.foodVenue || place.cuisine || place.menu) {
    area.append(node('p',place.cuisine?(lang==='ko'?'등록된 음식 종류 · ':'Listed cuisine · ')+place.cuisine.replaceAll(';',', '):place.dishes?.length?(lang==='ko'?'공식 메뉴에 게시된 음식':'Published menu items'):
      (lang==='ko'?'대표 메뉴 및 인기 메뉴 미확인':'Signature and popular dishes are unverified')));
    for (const dish of place.dishes ?? []) {
      const price=new Intl.NumberFormat(lang,{style:'currency',currency:dish.currency}).format(dish.amount);
      area.append(node('p',[dish.name,dish.description,price].filter(Boolean).join(' · ')));
    }
    const query=lang==='ko'?[place.name,place.address,'메뉴'].filter(Boolean).join(' '):[place.name,place.address,'menu'].filter(Boolean).join(' ');
    const link=exteriorLink(place.menu || (lang==='ko'?'https://search.naver.com/search.naver?':'https://www.google.com/search?')+new URLSearchParams(lang==='ko'?{query}:{q:query}),'officialSite');
    link.textContent=place.menu?(lang==='ko'?'등록된 메뉴 링크':'Listed menu link'):(lang==='ko'?'네이버에서 메뉴 확인':'Find menu on Google');
    area.append(link);
  }
  if (place.businessStatus === 'CLOSED_TEMPORARILY') area.append(translated('p','temporarilyClosed'));
  if (place.businessStatus === 'CLOSED_PERMANENTLY') area.append(translated('p','permanentlyClosed'));
  area.append(place.providerLabel?node('small',place.providerLabel):mapsCredit(place.sourceKind));
  if (place.sourceKind==='official' && place.source) area.append(exteriorLink(place.source,'officialSite'));
  if (accountEmail && place.id) {
    const indicator=node('span');
    indicator.setAttribute('role','status');
    const save=button('saveFavorite',async()=>{
      save.disabled=true;
      try {
        const response=await fetch('/api/favorites',{method:'PUT',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id:place.id,saved:true}),signal:AbortSignal.timeout(10000)});
        if (!response.ok) throw new Error();
        save.setAttribute('aria-pressed','true');
        save.textContent=t('favoriteSaved');
        indicator.replaceChildren(translated('span','favoriteSaved'));
      } catch {
        indicator.replaceChildren(translated('span','error'));
        save.disabled=false;
      }
    });
    save.setAttribute('aria-pressed','false');
    area.append(save,indicator);
  }
  for (const attribution of place.attributions ?? []) {
    try {
      const url = new URL(attribution.uri);
      if (!['https:','http:'].includes(url.protocol)) throw new Error();
      const link = node('a',attribution.provider);
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      area.append(link);
    } catch { area.append(node('span',attribution.provider)); }
  }
  return area;
}
function stopSearch(row, stop) {
  const area = node('div');
  area.className = 'place-search';
  const query = node('input');
  query.maxLength = 140;
  const label = node('label');
  const message = node('div');
  message.setAttribute('aria-live','polite');
  const picked = translated('p','linkedPlace');
  const result = node('div');
  result.className = 'place-results';
  const name = row.querySelector('[data-field="name"]');
  const unlink = button('clearPlace',() => select(undefined));
  let controller;
  function select(id, place) {
    if (id) row.dataset.placeId = id;
    else delete row.dataset.placeId;
    delete row.dataset.sourceKind;
    if (id && ['osm','official','tourapi','kakao'].includes(place?.sourceKind)) row.dataset.sourceKind=place.sourceKind;
    delete row.dataset.latitude; delete row.dataset.longitude;
    if (id && /^(osm_|official_|tour_|kakao_)/.test(id) && Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude)) {
      row.dataset.latitude=String(place.latitude); row.dataset.longitude=String(place.longitude);
    }
    name.required = !id;
    picked.hidden = unlink.hidden = !id;
    if (id) {
      result.replaceChildren();
      name.focus();
    }
    dirty = true;
  }
  if (stop.placeId) row.dataset.placeId = stop.placeId;
  if (stop.activityKind) row.dataset.activityKind=stop.activityKind;
  if (stop.sourceKind) row.dataset.sourceKind=stop.sourceKind;
  name.required = !stop.placeId;
  picked.hidden = unlink.hidden = !stop.placeId;
  label.append(translated('span','placeQuery'),query);
  function setMessage(key) {
    message.replaceChildren(...(key ? [translated('p',key)] : []));
  }
  query.addEventListener('input',() => {
    controller?.abort();
    result.replaceChildren();
    setMessage();
  });
  area.append(picked,unlink,translated('p','placeLabelHint'),label,button('findPlace',async () => {
    controller?.abort();
    result.replaceChildren();
    const destination = form.elements.destination.value.trim();
    if (!query.value.trim() || !destination) return setMessage('invalid');
    const request = controller = new AbortController();
    setMessage('searching');
    try {
      const center = selectedLocation ? {latitude:selectedLocation.latitude,longitude:selectedLocation.longitude,
        id:selectedLocation.id,name:selectedLocation.name,adminCode:selectedLocation.adminCode,
        countryCode:selectedLocation.countryCode,region:selectedLocation.region} : undefined;
      const places = await provider('maps/search',{},request.signal,{query:query.value.trim(),destination,lang,center},22000);
      if (request.signal.aborted || !row.isConnected) return;
      for (const place of places) {
        const item = placeCard(place);
        const choose = node('button',place.name);
        choose.className = 'place-choice';
        choose.type = 'button';
        choose.addEventListener('click',() => { select(place.id,place); setMessage(); });
        item.replaceChild(choose,item.firstChild);
        result.append(item);
      }
      setMessage(places.length ? null : 'noPlaces');
    } catch (error) {
      if (!request.signal.aborted) setMessage(navigator.onLine ? error.message : 'offline');
    }
  }),message,result);
  return area;
}
function exteriorLink(url,label) {
  const link=translated('a',label);
  link.href=url;
  link.target='_blank';
  link.rel='noopener noreferrer';
  return link;
}
function fullPlace(data) {
  const card=placeCard(data);
  if(data.phone)card.append(node('p',t('phone')+' · '+data.phone));
  if(data.website)card.append(exteriorLink(data.website,'officialSite'));
  if(data.source && data.sourceKind!=='official') {
    const labels={osm:'osmSource',tourapi:'officialSite',kakao:'kakaoPlaceSource'};
    card.append(exteriorLink(data.source,labels[data.sourceKind] ?? 'placeSource'));
  }
  if(data.openingHoursText)card.append(node('p',t('osmHours')+' · '+data.openingHoursText));
  if(data.priceLevel && messages[lang][data.priceLevel])card.append(node('p',t('placePrice')+' · '+t(data.priceLevel)));
  if(data.reservable)card.append(translated('p','placeReserve'));
  for(const [field,key] of [['currentHours','upcomingHours'],['regularHours','weeklyHours']]){
    if(!data[field]?.length)continue;
    const list=node('ul');
    for(const value of data[field])if(value)list.append(node('li',value));
    if(list.childElementCount)card.append(translated('strong',key),list);
  }
  for(const [key,value] of Object.entries(data.parking ?? {})){
    if(value && messages[lang][key])card.append(translated('p',key));
  }
  const videoArea=node('div');
  videoArea.className='video-area';
  const loadVideoBtn=button('loadVideo',async()=>{
    loadVideoBtn.disabled=true;
    videoArea.replaceChildren(loadVideoBtn,translated('p','searching'));
    try{
      const result=await provider('video',{name:data.name??'',lang},new AbortController().signal);
      if(!result?.videoId){
        videoArea.replaceChildren(loadVideoBtn,translated('p','noVideo'));
      }else{
        const iframe=document.createElement('iframe');
        iframe.className='video-embed';
        iframe.src='https://www.youtube-nocookie.com/embed/'+result.videoId;
        iframe.title=result.title||t('videoTitle');
        iframe.setAttribute('frameborder','0');
        iframe.setAttribute('allowfullscreen','');
        iframe.allow='encrypted-media';
        videoArea.replaceChildren(iframe);
      }
    }catch(error){
      videoArea.replaceChildren(loadVideoBtn,translated('p',navigator.onLine?error.message:'offline'));
    }
  });
  videoArea.append(loadVideoBtn);
  card.append(videoArea);
  return card;
}
function galleryPhoto(photo,stop) {
  const figure=node('figure');
  const photoLink=exteriorLink(photo.image,'photoOpen');
  const image=node('img');
  image.alt=stop.name ? t('photoTitle')+' · '+stop.name : t('photoTitle');
  image.loading='lazy';
  image.decoding='async';
  image.src=photo.image;
  image.addEventListener('error',()=>{image.remove();figure.prepend(translated('p','photoFailed'));},{once:true});
  const caption=node('figcaption');
  for(const author of photo.authors ?? []){
    const row=node('span');
    row.className='photo-author';
    if(author.avatar){
      const avatar=node('img');
      avatar.alt='';
      avatar.loading='lazy';
      avatar.src=author.avatar;
      avatar.addEventListener('error',()=>avatar.remove(),{once:true});
      row.append(avatar);
    }
    const name=node(author.profile?'a':'span',author.name);
    if(author.profile){name.href=author.profile;name.target='_blank';name.rel='noopener noreferrer';}
    row.append(name);
    caption.append(row);
  }
  if (photo.license) {
    const license=node(photo.licenseUrl?'a':'span',photo.license);
    if (photo.licenseUrl) {
      license.href=photo.licenseUrl;
      license.target='_blank';
      license.rel='noopener noreferrer';
    }
    caption.append(license);
  } else caption.append(mapsCredit());
  caption.append(photoLink);
  if(photo.source) caption.append(exteriorLink(photo.source,'photoSource'));
  figure.append(image,caption);
  return figure;
}
function onlinePlace(stop) {
  const area = node('div');
  area.className = 'print-omit';
  const info = node('div');
  info.setAttribute('aria-live','polite');
  const control = button('placeDetails', async () => {
    control.disabled = true;
    info.replaceChildren(translated('p','searching'));
    try {
      const data = await provider('maps/place',{id:stop.placeId,lang},new AbortController().signal);
      info.replaceChildren(data ? fullPlace(data) : translated('p','missingPlace'));
    } catch (error) { info.replaceChildren(translated('p',navigator.onLine ? error.message : 'offline')); }
    finally { control.disabled = false; }
  });
  const gallery=node('div');
  gallery.className='place-gallery';
  gallery.setAttribute('aria-live','polite');
  const photos=button('placePhotos',async()=>{
    photos.disabled=true;
    gallery.replaceChildren(translated('p','searching'));
    try {
      const items=await provider('maps/photos',{id:stop.placeId,lang},new AbortController().signal);
      gallery.replaceChildren(...(items.length ? items.map(item=>galleryPhoto(item,stop)) : [translated('p','photoMissing')]));
    } catch (error) {
      gallery.replaceChildren(translated('p',navigator.onLine ? error.message : 'offline'));
    } finally {photos.disabled=false;}
  });
  area.append(control,info,photos,gallery);
  return area;
}
const transport = {DRIVE:['drive','driving'],WALK:['walk','walking'],BICYCLE:['cycle','bicycling'],TRANSIT:['transit','transit']};
function mapDirections(stop,destination,origin,mode) {
  const link = translated('a','directions');
  const internalPlace=id=>/^(osm_|official_|tour_|kakao_)/.test(id ?? '');
  const fromInternal=internalPlace(origin?.placeId);
  const toInternal=internalPlace(stop.placeId);
  if(toInternal && (!origin || fromInternal)){
    link.href='/go/maps?'+new URLSearchParams({to:stop.placeId,lang,
      ...(fromInternal ? {from:origin.placeId} : {}),...(mode ? {mode} : {})});
    link.target='_blank';
    link.rel='noopener';
    return link;
  }
  const googlePlace=stop.placeId && !toInternal;
  const parameters = {api:'1',destination:googlePlace ? 'place_id:'+stop.placeId : [stop.name,destination].filter(Boolean).join(', ')};
  if (googlePlace) parameters.destination_place_id = stop.placeId;
  if (origin?.placeId && !fromInternal) {
    parameters.origin = 'place_id:'+origin.placeId;
    parameters.origin_place_id = origin.placeId;
  }
  if (fromInternal && origin.name) parameters.origin=origin.name;
  if (mode) parameters.travelmode = transport[mode][1];
  link.href = 'https://www.google.com/maps/dir/?' + new URLSearchParams(parameters);
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}
function routePanel(from,to,destination) {
  const area = node('div');
  area.className = 'route-panel print-omit';
  const label = node('label');
  const mode = node('select');
  for (const [value,[key]] of Object.entries(transport)) {
    const option = translated('option',key);
    option.value = value;
    mode.append(option);
  }
  if (to.mode in transport) mode.value = to.mode;
  label.append(translated('span','routeMode'),mode);
  const info = node('div');
  info.setAttribute('aria-live','polite');
  const fallback = node('div');
  let generation = 0;
  const mapArea = node('div');
  const mapControl = button('showMap',async () => {
    if (mapArea.querySelector('iframe')) {
      mapArea.replaceChildren();
      mapControl.dataset.text = 'showMap';
      mapControl.textContent = t('showMap');
      return;
    }
    mapControl.disabled = true;
    const request = generation;
    try {
      const {key: mapKey} = await provider('maps/embed',{},new AbortController().signal);
      if (request !== generation || !area.isConnected) return;
      const frame = node('iframe');
      frame.title = t('showMap');
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      frame.src = 'https://www.google.com/maps/embed/v1/directions?' + new URLSearchParams({
        key:mapKey,origin:'place_id:'+from.placeId,destination:'place_id:'+to.placeId,mode:transport[mode.value][1],language:lang,
      });
      mapArea.replaceChildren(frame);
      mapControl.dataset.text = 'closeMap';
      mapControl.textContent = t('closeMap');
    } catch (error) {
      if (request === generation) mapArea.replaceChildren(translated('p',navigator.onLine ? error.message : 'offline'));
    } finally { mapControl.disabled = false; }
  });
  function switchMode() {
    generation++;
    mapArea.replaceChildren();
    mapControl.dataset.text = 'showMap';
    mapControl.textContent = t('showMap');
    info.replaceChildren();
    fallback.replaceChildren(mapDirections(to,destination,from,mode.value));
    calculate.disabled = false;
  }
  const calculate = button('calculateRoute',async () => {
    const request = ++generation;
    calculate.disabled = true;
    info.replaceChildren(translated('p','searching'));
    try {
      const data = await provider('maps/route',{origin:from.placeId,destination:to.placeId,mode:mode.value,lang},new AbortController().signal);
      if (request !== generation) return;
      if (!data) return info.replaceChildren(translated('p','noRoute'));
      const format = new Intl.NumberFormat(lang,{maximumFractionDigits:1});
      info.replaceChildren(translated('p','currentEstimate'),
        node('p',format.format(data.distanceMeters/1000) + ' km · ' + format.format(data.seconds/60) + ' ' + t('minutes')),mapsCredit(data.sourceKind));
      for (const warning of data.warnings ?? []) info.append(node('p',warning));
    } catch (error) {
      if (request === generation) info.replaceChildren(translated('p',navigator.onLine ? error.message : 'offline'));
    } finally { if (request === generation) calculate.disabled = false; }
  });
  mode.addEventListener('change',switchMode);
  switchMode();
  area.append(label,calculate,fallback,info);
  if(!from.placeId.startsWith('osm_')&&!to.placeId.startsWith('osm_'))area.append(mapControl,mapArea);
  return area;
}
const costCategories=['food','hotel','transport','admission','activity','other'];
const validAmount = value => /^(?:0|[1-9]\d{0,8})(?:\.\d{1,3})?$/.test(value);
let selectedRate;
let rateBase;
let rateMessage;
let rateController;
function costInput(cost) {
  const panel=node('details');
  panel.className='stop-cost';
  panel.open=Boolean(cost);
  panel.append(translated('summary','costEditor'));
  for (const [key,choices,value] of [
    ['costAmount',null,cost?.value ?? ''],['costKind',costCategories,cost?.kind ?? 'other'],
    ['costUnit',['party','person'],cost?.unit ?? 'party'],['costCertainty',['estimated','confirmed'],cost?.certainty ?? 'estimated'],
  ]) {
    const label=node('label');
    const input=node(choices ? 'select' : 'input');
    input.dataset.cost=key;
    if (choices) for (const item of choices) {
      const option=translated('option',item);
      option.value=item;
      input.append(option);
    }
    else { input.inputMode='decimal'; input.maxLength=13; }
    input.value=value;
    label.append(translated('span',key),input);
    panel.append(label);
  }
  return panel;
}
function expenseData(data) {
  const days=new Map();
  const categories=new Map();
  let confirmed=0,estimated=0,missing=0;
  for (const stop of data.stops) {
    if (!stop.cost) { missing++; continue; }
    const {value,unit,certainty,kind}=stop.cost;
    const total=Math.round(Number(value)*1000)*(unit==='person'?data.budget.people:1);
    days.set(stop.date,(days.get(stop.date) ?? 0)+total);
    categories.set(kind,(categories.get(kind) ?? 0)+total);
    if (certainty==='confirmed') confirmed+=total;
    else estimated+=total;
  }
  return {days,categories,confirmed,estimated,missing,total:confirmed+estimated};
}
function renderBudget() {
  const view=byId('budget-summary');
  const totals=byId('budget-totals');
  const rateInfo=byId('budget-rate-info');
  const budget=current?.data.budget;
  if (budget?.currency!==rateBase) {
    rateBase=budget?.currency;
    rateController?.abort();
    selectedRate=null;
    rateMessage=null;
    byId('budget-conversion').querySelector('button').disabled=false;
  }
  view.hidden=!budget;
  totals.replaceChildren();
  rateInfo.replaceChildren();
  if (!budget) return;
  const {total,confirmed,estimated,missing,days,categories}=expenseData(current.data);
  const money=(currency,amount)=>new Intl.NumberFormat(lang,{style:'currency',currency}).format(amount);
  const noCosts=missing===current.data.stops.length;
  totals.append(translated('p','budgetPartial'));
  if (noCosts) totals.append(translated('p','budgetNoData'));
  else {
    const rows=[['budgetSubtotal',total],['budgetPerPerson',total/budget.people],['budgetConfirmed',confirmed],['budgetEstimated',estimated]];
    for (const [key,value] of rows) totals.append(node('p',t(key)+' · '+money(budget.currency,value/1000)));
    const date = new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'});
    const list=node('ul');
    for (const [day,value] of days) list.append(node('li',date.format(new Date(day))+' · '+money(budget.currency,value/1000)));
    for (const [kind,value] of categories) list.append(node('li',t(kind)+' · '+money(budget.currency,value/1000)));
    totals.append(list);
    if (budget.ceiling!=='' && total>Math.round(Number(budget.ceiling)*1000)) totals.append(translated('p','budgetOver'));
  }
  totals.append(node('p',t('budgetMissing')+' · '+missing));
  byId('budget-conversion').hidden=offlineView || !navigator.onLine || noCosts;
  if (rateMessage) rateInfo.append(translated('p',rateMessage));
  if (selectedRate) {
    rateInfo.append(node('p',t('budgetSubtotal')+' · '+money(selectedRate.quote,total*selectedRate.rate/1000)));
    if (selectedRate.date) {
      const source=node('a','Frankfurter');
      source.href='https://frankfurter.dev/';
      rateInfo.append(node('p',t('rateDate')+' · '+selectedRate.date),source);
    }
  }
}
byId('budget-conversion').addEventListener('submit',async event=>{
  event.preventDefault();
  const base=current?.data.budget?.currency;
  if (!base) return;
  const quote=byId('convert-currency').value.trim().toUpperCase();
  const submit=event.submitter;
  const controller=rateController=new AbortController();
  submit.disabled=true;
  rateMessage='searching';
  selectedRate=null;
  renderBudget();
  try {
    const result=await provider('rate',{base,quote},controller.signal);
    if (!controller.signal.aborted) { selectedRate=result; rateMessage=null; }
  } catch (error) {
    if (!controller.signal.aborted) rateMessage=navigator.onLine ? error.message : 'offline';
  } finally {
    if (!controller.signal.aborted) { submit.disabled=false; renderBudget(); }
  }
});
const swapReviews=new Map();
let swapHistory;
let swapActionPending=false;
function labeledOptions(key,values,selected) {
  const label=node('label');
  const field=node('select');
  for (const [value,translation] of values) {
    const option=translated('option',translation);
    option.value=value;
    field.append(option);
  }
  field.value=selected;
  label.append(translated('span',key),field);
  return {label,field};
}
function swapBox(stop) {
  const panel=node('details');
  panel.className='swap-box print-omit';
  const identity=current.version+'/'+stop.date+'/'+stop.time;
  if (!swapReviews.has(identity)) swapReviews.set(identity,{kind:'museum',mode:stop.mode ?? 'WALK'});
  const state=swapReviews.get(identity);
  panel.open=Boolean(state.result || state.pending);
  panel.append(translated('summary','swapTitle'));
  const {label:kindLabel,field:kind}=labeledOptions('swapCategory',['museum','art_gallery','library'].map(x=>[x,x]),state.kind);
  const {label:modeLabel,field:mode}=labeledOptions('routeMode',Object.entries(transport).map(([id,[key]])=>[id,key]),state.mode);
  const output=node('div');
  output.className='swap-output';
  output.setAttribute('aria-live','polite');
  function render() {
    output.replaceChildren();
    if (state.message) output.append(translated('p',state.message));
    if (!state.result) return;
    const {checkedAt,affected,choices,forecastAvailable,advisory}=state.result;
    if (checkedAt) {
      const timestamp=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short',timeZone:current.data.location.timezone});
      const source=translated('a','weatherSource');
      source.href='https://open-meteo.com/';
      output.append(node('p',t('checkedAt')+' · '+timestamp.format(new Date(checkedAt))),source);
    }
    if (advisory) return output.append(translated('p','swapAdvisory'));
    if (!forecastAvailable) return output.append(translated('p','swapNoForecast'));
    if (!affected.length) return output.append(translated('p','swapNoRain'));
    if (!choices.length) return output.append(translated('p','swapNoOptions'));
    output.append(translated('p','swapReview'));
    for (const choice of choices) {
      const card=placeCard(choice.place);
      card.append(translated('p',choice.hours));
      const number=new Intl.NumberFormat(lang,{maximumFractionDigits:1});
      for (const route of choice.routes) {
        card.append(node('p',t(transport[route.mode][0])+' · '+number.format(route.distanceMeters/1000)+' km · '+number.format(route.seconds/60)+' '+t('minutes')));
        for (const warning of route.warnings ?? []) card.append(node('p',warning));
      }
      const approve=button('swapApprove',async () => {
        if (dirty) return status('swapUnsaved');
        if (swapActionPending) return;
        swapActionPending=true;
        approve.disabled=true;
        try {
          const result=await api('PUT','/weather-swap',{ticket:choice.ticket});
          apply(result);
          status('swapSaved');
        } catch(error){failure(error);}
        finally {swapActionPending=false;approve.disabled=false;}
      });
      card.append(approve);
      output.append(card);
    }
  }
  const find=button('swapSearch',async () => {
    if (dirty) { state.message='swapUnsaved'; render(); return; }
    if (state.pending) return;
    state.result=null;
    state.pending=true;
    state.message='searching';
    find.disabled=kind.disabled=mode.disabled=true;
    render();
    try {
      state.result=await api('POST','/weather-swap',{date:stop.date,time:stop.time,kind:state.kind,mode:state.mode,lang},35000);
      state.message=null;
    } catch(error){state.message=navigator.onLine ? error.message : 'offline';}
    finally {
      state.pending=false;
      if (panel.isConnected) {
        find.disabled=kind.disabled=mode.disabled=false;
        render();
      } else if (swapReviews.has(identity)) renderSchedule();
    }
  });
  kind.addEventListener('change',()=>{ state.kind=kind.value; state.result=null; state.message=null; render(); });
  mode.addEventListener('change',()=>{ state.mode=mode.value; state.result=null; state.message=null; render(); });
  if (state.pending) find.disabled=kind.disabled=mode.disabled=true;
  panel.append(kindLabel,modeLabel,find,output);
  render();
  return panel;
}
function renderSwapHistory() {
  const area=byId('weather-history');
  const history=swapHistory?.history ?? [];
  area.hidden=!current || !history.length;
  byId('weather-restore').hidden=!swapHistory?.canRestore || offlineView;
  const list=byId('weather-history-list');
  list.replaceChildren();
  if (area.hidden) return;
  const format=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'});
  for (const item of history) list.append(node('li',format.format(new Date(item.changed))+' · '+t(item.reason)));
}
async function loadSwapHistory() {
  const version=current?.version;
  if (!id || !current?.data.location || offlineView || !navigator.onLine) return;
  try {
    const result=await api('GET','/weather-history');
    if (version!==current?.version) return;
    swapHistory=result;
    renderSwapHistory();
  } catch {}
}
byId('weather-restore').addEventListener('click',async event=>{
  if (dirty) return status('swapUnsaved');
  if (swapActionPending) return;
  swapActionPending=true;
  const control=event.currentTarget;
  control.disabled=true;
  try {
    const result=await api('POST','/weather-history',{version:current.version});
    apply(result);
    status('swapRestored');
  } catch(error){failure(error);}
  finally {swapActionPending=false;control.disabled=false;}
});
function addStop(stop = {date:form.elements.start.value,time:'09:00',name:'',notes:''}) {
  const row = node('div');
  row.className = 'entry';
  if (stop.mode) row.dataset.mode = stop.mode;
  if (openMapPlace(stop) && Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude)) {
    row.dataset.latitude=String(stop.latitude); row.dataset.longitude=String(stop.longitude);
  }
  for (const [field,type,max] of [['date','date'],['time','time'],['endTime','time'],['name','text',400],['notes','textarea',2000]]) {
    const label = node('label');
    const input = node(type === 'textarea' ? 'textarea' : 'input');
    if (input.tagName === 'INPUT') input.type = type;
    input.dataset.field = field;
    input.required = field !== 'notes' && field !== 'endTime';
    if (max) input.maxLength = max;
    input.value = stop[field] ?? '';
    label.append(translated('span',field),input);
    row.append(label);
  }
  const protection=labeledOptions('protection',['open','fixed','reserved','visited'].map(x=>[x,x]),stop.protection ?? 'open');
  protection.field.dataset.field='protection';
  row.append(protection.label,costInput(stop.cost),stopSearch(row,stop));
  row.append(button('remove', () => { row.remove(); dirty = true; }));
  entries.append(row);
}
Object.assign(messages.ko,{itineraryTab:'일정',directionsTab:'지도',tripDirections:'여행 경로'});
Object.assign(messages.en,{itineraryTab:'Itinerary',directionsTab:'Map',tripDirections:'Trip directions'});
Object.assign(messages.ko,{itineraryEdit:'조건 수정',itineraryAreaMap:'Google 지도에서 여행지 보기',itineraryBatch:'먼저 7일의 초안을 생성합니다. 이후 날짜는 조건 수정에서 선택해 생성할 수 있습니다.',itineraryAllDays:'전체 일정',itineraryDay:'{n}일차',itineraryLength:'{destination} {n}박 {d}일 여행'});
Object.assign(messages.en,{itineraryEdit:'Edit conditions',itineraryAreaMap:'Open destination in Google Maps',itineraryBatch:'The first seven days are generated first. Select later dates in Edit conditions to generate the rest.',itineraryAllDays:'All days',itineraryDay:'Day {n}',itineraryLength:'{destination} · {n} nights, {d} days'});
Object.assign(messages.ko,{itineraryEyebrow:'내 여행 일정',itineraryTabsLabel:'일정과 여행 경로',itineraryDatesLabel:'여행 날짜'});
Object.assign(messages.en,{itineraryEyebrow:'My itinerary',itineraryTabsLabel:'Itinerary and directions',itineraryDatesLabel:'Travel dates'});
Object.assign(messages.ko,{adminLink:'관리자 화면'});
Object.assign(messages.en,{adminLink:'Admin'});
Object.assign(messages.ko,{draftUnverifiedHours:'운영 시간이 미확인된 후보입니다. 확정 일정에 포함되지 않습니다.',draftCheckPlace:'장소 정보 확인'});
Object.assign(messages.en,{draftUnverifiedHours:'Opening hours are unconfirmed. This candidate is outside the confirmed itinerary.',draftCheckPlace:'Check place information'});
Object.assign(messages.ko,{draftUseUnverified:'미확인 상태로 일정에 추가'});
Object.assign(messages.en,{draftUseUnverified:'Add as an unconfirmed stop'});
Object.assign(messages.ko,{saveFavorite:'찜하기',favoriteSaved:'찜한 장소에 저장했습니다.',favoriteDraft:'찜한 장소를 추가했습니다. 날짜와 시간을 확인한 후 일정을 저장하세요.'});
Object.assign(messages.en,{saveFavorite:'Save to favorites',favoriteSaved:'Saved to favorite places.',favoriteDraft:'Favorite added. Choose a date and time, then save the itinerary.'});
Object.assign(messages.ko,{multiNoVerified:'확정할 수 있는 방문지가 없습니다. 아래에 실제 장소 후보가 있으면 운영시간과 길찾기를 확인해 일정에 담을 수 있습니다.'});
Object.assign(messages.en,{multiNoVerified:'No stops could be verified. If a place is listed below, check its opening hours or directions before adding it.'});
Object.assign(messages.ko,{itineraryDraftTitle:'날짜별 일정 초안'});
Object.assign(messages.en,{itineraryDraftTitle:'Daily itinerary preview'});
Object.assign(messages.ko,{itineraryMapCaption:'여행지 위치 · OpenStreetMap. 방문지 간 길찾기는 Google 지도에서 확인할 수 있습니다.'});
Object.assign(messages.en,{itineraryMapCaption:'Destination location on OpenStreetMap. Open Google Maps for directions between stops.'});
Object.assign(messages.ko,{preparationTitle:'준비물·예약 메모 (일정에 포함)',preparationNotes:'여행 메모',preparationChecklist:'준비물',
  preparationAddItem:'준비물 추가',preparationReservations:'예약 메모',preparationAddReservation:'예약 메모 추가',
  preparationDone:'준비 완료',preparationItem:'준비물 이름',preparationReservation:'예약 이름',preparationRemove:'이 항목 제거'});
Object.assign(messages.en,{preparationTitle:'Packing and reservation notes (included in itinerary)',preparationNotes:'Trip notes',preparationChecklist:'Packing list',
  preparationAddItem:'Add item',preparationReservations:'Reservation notes',preparationAddReservation:'Add reservation note',
  preparationDone:'Packed',preparationItem:'Item name',preparationReservation:'Reservation name',preparationRemove:'Remove this item'});
function addPreparationRow(kind,value={}) {
  const section=byId('preparation-'+kind);
  if (section.children.length >= (kind==='checklist'?60:40)) return;
  const row=node('div');
  row.className='preparation-row';
  function field(key,type,stringValue,max) {
    const label=node('label'),input=node(type==='textarea'?'textarea':'input');
    if (input.tagName==='INPUT') input.type=type;
    input.dataset.preparation=key;
    if (max) input.maxLength=max;
    input.value=stringValue ?? '';
    label.append(translated('span',key),input);
    row.append(label);
    return input;
  }
  if (kind==='checklist') {
    field('preparationItem','text',value.label,160);
    field('preparationDone','checkbox').checked=Boolean(value.done);
  } else {
    field('preparationReservation','text',value.label,160);
    field('date','date',value.date ?? form.elements.start.value);
    field('notes','textarea',value.notes,500);
  }
  row.append(button('preparationRemove',()=>{row.remove();dirty=true;}));
  section.append(row);
}
function readPreparation() {
  const field=(row,key)=>row.querySelector(`[data-preparation="${key}"]`);
  const checklist=[...byId('preparation-checklist').children].map(row=>({
    label:field(row,'preparationItem').value.trim(),done:field(row,'preparationDone').checked,
  })).filter(item=>item.label);
  const reservations=[...byId('preparation-reservations').children].map(row=>({
    label:field(row,'preparationReservation').value.trim(),date:field(row,'date').value,notes:field(row,'notes').value.trim(),
  })).filter(item=>item.label || item.notes);
  return {checklist,reservations,notes:byId('preparation-notes').value.trim()};
}
byId('preparation-add-item').addEventListener('click',()=>addPreparationRow('checklist'));
byId('preparation-add-reservation').addEventListener('click',()=>addPreparationRow('reservations'));
const itineraryPhotos=new Map();
function addItineraryPhoto(place,card) {
  const location=current?.data.location;
  if (!location || !navigator.onLine || !place.name) return;
  const official=place.id?.startsWith('official_');
  if (!official && !validMapPoint(place)) return;
  const coords=validMapPoint(place)?place:location;
  const key=JSON.stringify([place.id,place.name,lang,coords.latitude,coords.longitude]);
  if (!itineraryPhotos.has(key)) {
    const title=place.name.replace(/ 야외 산책로$| outdoor trails$/i,'');
    const providerPhoto=async()=>{
      if (!place.id || official) return null;
      const photos=await provider('maps/photos',{id:place.id,lang},new AbortController().signal).catch(()=>[]);
      return photos[0] ? {title:place.name,...photos[0]} : null;
    };
    const exactPhoto=()=>provider('destination-photos',{},new AbortController().signal,{
      topics:[title],lang,kind:'attraction',exactPlace:true,latitude:coords.latitude,longitude:coords.longitude,
      ...(official?{officialId:place.id}:{}),
    },18000).then(items=>items[0] ?? null).catch(()=>null);
    const work=place.id?.startsWith('tour_')?providerPhoto().then(photo=>photo ?? exactPhoto()):
      exactPhoto().then(photo=>photo ?? providerPhoto());
    if (itineraryPhotos.size>=70) itineraryPhotos.delete(itineraryPhotos.keys().next().value);
    itineraryPhotos.set(key,work);
  }
  void itineraryPhotos.get(key).then(photo=>{
    if (!photo || !card.isConnected) return;
    const list=card.closest('#itinerary-preview,#timeline');
    if (list && [...list.querySelectorAll('.itinerary-stop-photo')].some(figure=>figure.dataset.source===photo.source)) return;
    const figure=node('figure'),image=node('img'),credit=node('figcaption');
    figure.className='itinerary-stop-photo';
    figure.dataset.source=photo.source;
    image.src=photo.image;image.alt=photo.title;image.loading='lazy';image.decoding='async';
    image.addEventListener('error',()=>figure.remove(),{once:true});
    const source=exteriorLink(photo.source,'photoSource');
    source.textContent=[photo.title,photo.author,photo.license].filter(Boolean).join(' · ');
    credit.append(source);
    figure.append(image,credit);
    card.append(figure);
  });
}
const plannerLayout=byId('planner-layout');
function setItineraryView(view) {
  plannerLayout.dataset.view=view;
  byId('itinerary-tab').setAttribute('aria-pressed',String(view==='itinerary'));
  byId('directions-tab').setAttribute('aria-pressed',String(view==='map'));
}
byId('itinerary-tab').addEventListener('click',()=>setItineraryView('itinerary'));
byId('directions-tab').addEventListener('click',()=>{setItineraryView('map');refreshLeafletSize();});

const mapDayColors=['#e74c3c','#2980b9','#27ae60','#8e44ad','#e67e22','#1abc9c','#d35400'];
let leafletMap=null;
let leafletLayers=[];
let mapPreviewStops=[];
const mapPlaceCache=new Map();
let mapRevision=0;
let mapController;
const mapRouteCache=new Map();
const validMapPoint=p=>Number.isFinite(p?.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p?.longitude)&&Math.abs(p.longitude)<=180;
function refreshLeafletSize(){if(leafletMap)requestAnimationFrame(()=>leafletMap.invalidateSize());}
function mapStatus(message){
  const el=byId('itinerary-route-status');
  el.textContent=message;el.hidden=!message;
}
function mapStops(stops){
  const combined=new Map();
  for(const stop of [...stops,...mapPreviewStops]) {
    const key=JSON.stringify([stop.date,stop.time,stop.placeId||stop.name]);
    combined.set(key,stop);
  }
  return [...combined.values()].sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time));
}
const openMapPlace=p=>!p?.placeId||/^(osm_|official_|tour_|kakao_)/.test(p.placeId);
function routeCoordinates(route){
  if(route?.sourceKind!=='osm')return null;
  const points=route?.geometry?.type==='LineString'?route.geometry.coordinates:null;
  if(!Array.isArray(points)||points.length<2||!points.every(p=>Array.isArray(p)&&validMapPoint({latitude:p[1],longitude:p[0]})))return null;
  return points.map(p=>[p[1],p[0]]);
}
function updateItineraryLeafletMap(container,stops,location,filterDay){
  const revision=++mapRevision;
  mapController?.abort();
  const controller=mapController=new AbortController();
  if(!window.L){mapStatus(lang==='ko'?'지도 라이브러리를 불러오지 못했습니다. 아래 Google 지도 링크를 이용하세요.':'Map library could not load. Use the Google Maps link below.');return;}
  if(!leafletMap){
    leafletMap=L.map(container,{zoomControl:true,scrollWheelZoom:true});
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',maxZoom:19,
    });
    tiles.once('tileerror',()=>{
      tiles.remove();
      const status=byId('itinerary-basemap-status');
      status.textContent=lang==='ko'?'지도 배경을 불러오지 못했습니다. Google 지도 링크에서 위치를 확인할 수 있습니다.':'Map imagery could not load. Use the Google Maps link to check the location.';
      status.hidden=false;
    });
    tiles.addTo(leafletMap);
  }
  leafletLayers.forEach(l=>leafletMap.removeLayer(l));
  leafletLayers=[];
  const all=mapStops(stops).map(stop=>{
    const cached=mapPlaceCache.get(JSON.stringify([stop.placeId,lang]));
    return !validMapPoint(stop)&&validMapPoint(cached)?{...stop,latitude:cached.latitude,longitude:cached.longitude,name:stop.name||cached.name}:stop;
  });
  const filtered=filterDay?all.filter(s=>s.date===filterDay):all;
  const lodgingIn=all.find(stop=>stop.activityKind==='lodging_checkin');
  const lodgingOut=all.find(stop=>stop.activityKind==='lodging_checkout' && stop.placeId===lodgingIn?.placeId);
  const unresolved=filtered.filter(s=>openMapPlace(s)&&!validMapPoint(s)&&s.placeId);
  if(unresolved.length){
    void (async()=>{
      let recovered=false;
      for(const stop of unresolved){
        if(controller.signal.aborted||revision!==mapRevision)return;
        const key=JSON.stringify([stop.placeId,lang]);
        if(mapPlaceCache.has(key))continue;
        try{
          const p=await provider('maps/place',{id:stop.placeId,lang},controller.signal);
          if(controller.signal.aborted||revision!==mapRevision)return;
          if(mapPlaceCache.size>=250)mapPlaceCache.delete(mapPlaceCache.keys().next().value);
          mapPlaceCache.set(key,validMapPoint(p)?p:null);
          if(validMapPoint(p))recovered=true;
        }catch{if(!controller.signal.aborted)mapPlaceCache.set(key,null);}
      }
      if(recovered&&revision===mapRevision&&!controller.signal.aborted)updateItineraryLeafletMap(container,stops,location,filterDay);
    })();
  }
  const withCoords=filtered.filter(s=>openMapPlace(s)&&validMapPoint(s));
  if(!withCoords.length){
    if(filtered.some(s=>!openMapPlace(s))){mapStatus(lang==='ko'?'Google 장소는 Google 지도 길찾기에서 확인하세요.':'View Google places using Google Maps directions.');if(validMapPoint(location))leafletMap.setView([location.latitude,location.longitude],11);refreshLeafletSize();return;}
    if(validMapPoint(location))leafletMap.setView([location.latitude,location.longitude],11);
    mapStatus(lang==='ko'?'방문 장소 좌표가 확인되면 경로가 표시됩니다.':'Routes appear when stop coordinates are available.');
    refreshLeafletSize();return;
  }
  const dates=[...new Set(all.map(s=>s.date))].sort();
  const dateColor=new Map(dates.map((d,i)=>[d,mapDayColors[i%mapDayColors.length]]));
  const bounds=[];
  const segments=[];
  const dayCounts=new Map();
  for(const [idx,stop] of filtered.entries()){
    const number=(dayCounts.get(stop.date)||0)+1;
    dayCounts.set(stop.date,number);
    if(!openMapPlace(stop)||!validMapPoint(stop))continue;
    const color=dateColor.get(stop.date)??'#555';
    const icon=L.divIcon({
      html:'<div style="background:'+color+';color:#fff;border-radius:50%;width:26px;height:26px;line-height:26px;text-align:center;font-weight:700;font-size:13px;border:2px solid #fff">'+number+'</div>',
      className:'',iconSize:[26,26],iconAnchor:[13,13],
    });
    const marker=L.marker([stop.latitude,stop.longitude],{icon});
    const popup=node('div');popup.append(node('strong',stop.name||t('savedPlace')),node('p',stop.date+' '+stop.time));
    marker.bindPopup(popup).addTo(leafletMap);
    leafletLayers.push(marker);bounds.push([stop.latitude,stop.longitude]);
    const prev=filtered[idx-1];
    if(prev?.date===stop.date){
      if(openMapPlace(prev)&&validMapPoint(prev))segments.push({prev,stop,color});
    }else if(lodgingOut && lodgingIn.date<stop.date && stop.date<lodgingOut.date && openMapPlace(lodgingIn) && validMapPoint(lodgingIn)){
      segments.push({prev:lodgingIn,stop,color});
      bounds.push([lodgingIn.latitude,lodgingIn.longitude]);
    }
  }
  leafletMap.fitBounds(bounds,{padding:[24,24],maxZoom:15});
  refreshLeafletSize();
  mapStatus(segments.length?(lang==='ko'?'실제 이동 경로 확인 중…':'Checking actual routes…'):'');
  void (async()=>{
    let unavailable=filtered.filter(s=>!openMapPlace(s)||!validMapPoint(s)).length;
    for(const {prev,stop,color} of segments){
      if(controller.signal.aborted||revision!==mapRevision)return;
      let route=null;
      const mode=stop.mode||current?.data.dayProfiles?.find(day=>day.date===stop.date)?.mode;
      if(prev.placeId&&stop.placeId&&mode&&stop.transfer){
        const previewIndex=mapPreviewStops.indexOf(stop);
        const previewPrev=mapPreviewStops[previewIndex-1];
        if(previewIndex>0&&previewPrev?.date===stop.date&&previewPrev.placeId===prev.placeId)route=stop.transfer;
      }
      if(!routeCoordinates(route)&&mode&&(prev.latitude!==stop.latitude||prev.longitude!==stop.longitude)){
        const args=prev.placeId&&stop.placeId&&prev.placeId!==stop.placeId
          ? {origin:prev.placeId,destination:stop.placeId}
          : {origin_latitude:prev.latitude,origin_longitude:prev.longitude,
            destination_latitude:stop.latitude,destination_longitude:stop.longitude};
        const key=JSON.stringify([args,mode,lang]);
        try{
          if(mapRouteCache.has(key))route=mapRouteCache.get(key);
          else {
            route=await provider('maps/route',{...args,mode,lang},controller.signal,undefined,22000);
            if(routeCoordinates(route)){if(mapRouteCache.size>=150)mapRouteCache.delete(mapRouteCache.keys().next().value);mapRouteCache.set(key,route);}
          }
        }catch{route=null;}
      }
      if(controller.signal.aborted||revision!==mapRevision)return;
      const points=routeCoordinates(route);
      if(!points){unavailable++;continue;}
      const line=L.polyline(points,{color,weight:4,opacity:0.85});
      const label=node('span',Number.isFinite(route.distanceMeters)&&Number.isFinite(route.seconds)?(route.distanceMeters/1000).toFixed(1)+' km · '+Math.round(route.seconds/60)+' '+t('minutes'):'');
      line.bindTooltip(label,{sticky:true}).addTo(leafletMap);leafletLayers.push(line);
    }
    if(revision===mapRevision)mapStatus(unavailable?(lang==='ko'?unavailable+'개 구간의 실제 경로를 확인하지 못했습니다. Google 지도 길찾기를 이용하세요.':unavailable+' route segments unavailable. Use Google Maps directions.'):'');
  })();
}

function renderSchedule() {
  renderBudget();
  renderSwapHistory();
  const timeline = byId('timeline');
  timeline.replaceChildren();
  const showDirections=Boolean((current?.data.stops.length || (current && itineraryView)) && !offlineView && navigator.onLine);
  byId('directions-panel').hidden=!showDirections;
  byId('itinerary-tabs').hidden=!showDirections;
  const directions=byId('directions-stops');
  directions.replaceChildren();
  if (!showDirections) setItineraryView('itinerary');
  if (!current) {
    mapController?.abort();
    mapRevision++;
    mapPreviewStops=[];
    timeline.append(translated('p','empty'));
    return;
  }
  const { destination, start, end, stops } = current.data;
  const fmt = new Intl.DateTimeFormat(lang, {dateStyle:'medium',timeZone:'UTC'});
  const format = value => fmt.format(new Date(value));
  const mapEl=byId('itinerary-map');
  const coords=current.data.location;
  const hasMapCoords=validMapPoint(coords) || mapStops(stops).some(s=>validMapPoint(s)||s.placeId);
  mapEl.hidden=!showDirections || !hasMapCoords;
  byId('itinerary-map-caption').hidden=!showDirections || !coords;
  if (!mapEl.hidden) updateItineraryLeafletMap(mapEl,stops,coords,itineraryDay);
  if (itineraryView) {
    const scheduleTitle=byId('schedule-title');
    scheduleTitle.dataset.text=stops.length?'schedule':'itineraryDraftTitle';
    scheduleTitle.textContent=t(scheduleTitle.dataset.text);
    const span=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
    byId('itinerary-heading').hidden=false;
    const length = span===1 ? (lang==='ko'?`${destination} 당일치기`:`${destination} · Day trip`) : lang === 'en'
      ? `${destination} · ${span-1} ${span===2?'night':'nights'}, ${span} ${span===1?'day':'days'}`
      : t('itineraryLength').replace('{destination}',()=>destination).replace('{n}',String(span-1)).replace('{d}',String(span));
    byId('itinerary-title').textContent=length;
    byId('itinerary-period').textContent=fmt.formatRange(new Date(start),new Date(end));
    byId('itinerary-area-map').hidden=false;
    byId('itinerary-area-map').href='https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:destination});
    const dateBar=byId('itinerary-days');
    dateBar.hidden=false;
    dateBar.replaceChildren();
    if (itineraryDay<start || itineraryDay>end) itineraryDay='';
    const firstDates=Array.from({length:Math.min(span,7)},(_,index)=>new Date(Date.parse(start)+index*86400000).toISOString().slice(0,10));
    const days=Map.groupBy(weatherData?.hourly ?? [],reading=>reading.day);
    for (const date of ['',...new Set([...firstDates,...stops.map(stop=>stop.date)])]) {
      const label=date ? t('itineraryDay').replace('{n}',String(Math.round((Date.parse(date)-Date.parse(start))/86400000)+1))+' · '+format(date) : t('itineraryAllDays');
      const control=node('button',label);
      control.type='button';
      control.setAttribute('aria-pressed',String(itineraryDay===date));
      if (date) {
        const hourly=days.get(date) ?? [];
        const probabilities=hourly.map(reading=>reading.precipitation_probability).filter(Number.isFinite);
        control.append(node('small',probabilities.length ? t('precipitation_probability')+' '+Math.max(...probabilities)+'%' : t('noForecast')));
        const feelsLike=hourly.map(reading=>reading.apparent_temperature).filter(Number.isFinite);
        if (feelsLike.length && Math.min(...feelsLike)<0) {
          const cold=new Intl.NumberFormat(lang,{maximumFractionDigits:0}).format(Math.min(...feelsLike));
          control.append(node('small',lang==='ko'?`최저 체감 ${cold}°C · 방한 준비 확인`:`Feels like ${cold}°C · Review cold-weather gear`));
        }
      }
      control.addEventListener('click',()=>{
        itineraryDay=date;
        renderSchedule();
        dateBar.querySelector('[aria-pressed=true]')?.focus();
      });
      dateBar.append(control);
    }
    filterItineraryPreviews();
  }
  timeline.append(node('h3',destination),node('p',fmt.formatRange(new Date(start),new Date(end))));
  for (const [index,stop] of stops.entries()) {
    const article = node('article');
    article.className = 'stop';
    article.classList.toggle('outside-itinerary-day',Boolean(itineraryDay && stop.date!==itineraryDay));
    article.append(node('p',format(stop.date) + ' · ' + stop.time + (stop.endTime ? ' – ' + stop.endTime : '')),
      stop.name ? node('h3',stop.name) : translated('h3','savedPlace'),node('p',stop.notes));
    if (itineraryView && stop.name && stop.placeId && !offlineView) addItineraryPhoto({...stop,id:stop.placeId},article);
    if (stop.protection) article.append(translated('p',stop.protection));
    if (!offlineView && navigator.onLine) {
      const link=mapDirections(stop,destination);
      delete link.dataset.text;
      link.textContent=stop.name || t('savedPlace');
      const entry=node('li');
      entry.hidden=Boolean(itineraryDay && stop.date!==itineraryDay);
      entry.append(link);
      directions.append(entry);
      if (current.permission==='owner' && current.data.location && stop.endTime && !stop.protection) article.append(swapBox(stop));
      article.append(mapDirections(stop,destination));
      if (stop.placeId) article.append(onlinePlace(stop));
      const next = stops[index+1];
      if (stop.placeId && next?.placeId && ![stop.placeId,next.placeId].some(id=>id.startsWith('official_')) &&
          stop.placeId !== next.placeId && stop.date === next.date) {
        article.append(routePanel(stop,next,destination));
      }
    }
    timeline.append(article);
  }
}
function filterItineraryPreviews() {
  if (!itineraryView) return;
  for (const preview of byId('multi-results').querySelectorAll('[data-preview-date]')) {
    preview.hidden=Boolean(itineraryDay && itineraryDay!==preview.dataset.previewDate);
  }
}
function apply(result,{preserveDrafts=false}={}) {
  if (current?.version!==result.version) { swapReviews.clear(); swapHistory=null; }
  const nextWeatherKey=tripWeatherKey(result);
  if (nextWeatherKey!==tripWeatherKey(current)) latestWatch=null;
  current = result;
  offlineView = false;
  offlineMessage = null;
  const copy = offlineCopy();
  if (result.permission === 'owner' && copy && copy.version !== result.version) {
    try { writeOffline(); } catch { offlineMessage = 'offlineError'; }
  }
  refreshOffline();
  selectedLocation = result.data.location;
  clearSearch();
  dirty = false;
  byId('editor').hidden = result.permission === 'view';
  byId('sharing').hidden = result.permission !== 'owner';
  byId('print').hidden = false;
  for (const field of ['destination','start','end']) form.elements[field].value = result.data[field];
  if (!preserveDrafts) multiDay.restore(result.data.dayProfiles);
  byId('budget-currency').value=result.data.budget?.currency ?? '';
  byId('budget-people').value=result.data.budget?.people ?? '';
  byId('budget-ceiling').value=result.data.budget?.ceiling ?? '';
  const td=result.data.tripDetails ?? {};
  byId('trip-origin').value=td.origin ?? '';
  byId('trip-accommodation').value=td.accommodation ?? '';
  byId('trip-departure-time').value=td.departureTime ?? '';
  byId('trip-return-time').value=td.returnTime ?? '';
  byId('trip-max-travel').value=td.maxTravelHours ?? '';
  byId('trip-must-visit').value=td.mustVisit ?? '';
  byId('trip-exclude').value=td.exclude ?? '';
  const tp=result.data.travelPreferences ?? {};
  const preparation=result.data.preparation ?? {};
  byId('preparation-notes').value=preparation.notes ?? '';
  byId('preparation-checklist').replaceChildren();
  byId('preparation-reservations').replaceChildren();
  for (const item of preparation.checklist ?? []) addPreparationRow('checklist',item);
  for (const item of preparation.reservations ?? []) addPreparationRow('reservations',item);
  byId('draft-preferences').value=tp.request ?? '';
  for (const [group,prefix] of Object.entries(stylePrefixes)) {
    const checked=new Set(tp[group] ?? []);
    for (const cb of form.querySelectorAll(`input[name^="${prefix}"]`)) cb.checked=checked.has(cb.value);
  }
  entries.replaceChildren();
  if (result.permission !== 'view') result.data.stops.forEach(addStop);
  renderSchedule();
  showWeather();
  renderWeatherWatch();
  status(result.permission === 'view' ? 'readOnly' : '');
  void loadSwapHistory();
  void loadManagedShares();
  showImportControl();
  if(accountEmail)void loadMyTrips();
}
const watchForm = byId('weather-watch-form');
const watchInterval = byId('watch-interval');
let latestWatch;
let watchRevision=0;
function tripWeatherKey(trip) {
  return JSON.stringify([trip?.data.start,trip?.data.end,trip?.data.location]);
}
function renderWeatherWatch() {
  const location = current?.data.location;
  const owner = current?.permission === 'owner' && Boolean(location);
  const enabled = Boolean(location) && latestWatch?.interval != null;
  byId('weather-watch').hidden = !owner && !enabled;
  watchForm.hidden = !owner;
  if (!watchForm.contains(document.activeElement)) watchInterval.value=latestWatch?.interval ?? '';
  const area=byId('weather-watch-status');
  area.replaceChildren();
  if (!enabled) return;
  const result=latestWatch.result;
  area.append(translated('p',result?.state ?? 'watchPending'));
  const timestamp = instant => new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short',
    timeZone:location.timezone}).format(new Date(instant));
  if (result?.checkedAt) area.append(node('p',t('checkedAt')+' · '+timestamp(result.checkedAt)));
  if (result?.failedAt) area.append(node('p',timestamp(result.failedAt)));
  if (result?.rainIncreased?.length) area.append(node('p',t('rainIncreased')+' · '+result.rainIncreased.join(', ')));
  if (result?.days?.length) {
    const source=translated('a','weatherSource');
    source.href='https://open-meteo.com/';
    const listing=node('ul');
    const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'});
    const number=new Intl.NumberFormat(lang,{maximumFractionDigits:1});
    for (const day of result.days) listing.append(node('li',
      date.format(new Date(day.date))+' · '+t('candidateRain')+' '+(day.maxRainChance===null ? t('unknown') : number.format(day.maxRainChance)+' %')+
      ' · '+t('precipitation')+' '+(day.totalPrecipitation===null ? t('unknown') : number.format(day.totalPrecipitation)+' mm')));
    area.append(source,listing);
  }
}
async function syncWeatherWatch() {
  if (!current?.data.location || offlineView || !navigator.onLine || !id) return;
  const locationVersion=tripWeatherKey(current);
  const revision=watchRevision;
  try {
    const result=await api('GET','/weather');
    if (!current?.data.location || offlineView || revision!==watchRevision || locationVersion!==tripWeatherKey(current)) return;
    if (JSON.stringify(latestWatch)!==JSON.stringify(result)) {
      latestWatch=result;
      renderWeatherWatch();
    }
  } catch {}
}
watchForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const submit=event.submitter;
  submit.disabled=true;
  try {
    watchRevision++;
    latestWatch=await api('PUT','/weather',{interval:watchInterval.value ? Number(watchInterval.value) : null});
    watchRevision++;
    renderWeatherWatch();
    void syncWeatherWatch();
  } catch (error) { failure(error); }
  finally { submit.disabled=false; }
});
function renderLinks() {
  const area = byId('links');
  area.replaceChildren();
  for (const {secret,url} of links) {
    const wrap = node('div');
    wrap.className = 'link';
    const address = node('a',url);
    address.href = url;
    const options = node('div');
    options.className = 'actions';
    for (const [label,href] of [['sms','sms:?body=' + encodeURIComponent(url)],['email','mailto:?body=' + encodeURIComponent(url)]]) {
      const link = translated('a',label);
      link.href = href;
      options.append(link);
    }
    options.append(button('copy',async () => {
      try { await navigator.clipboard.writeText(url); status('copied'); } catch (error) { failure(error); }
    }));
    if (navigator.share) options.append(button('device',async () => {
      try { await navigator.share({url}); } catch (error) { if (error.name !== 'AbortError') failure(error); }
    }));
    const qrArea=node('div');
    qrArea.className='share-qr';
    const code=button('showQr',async () => {
      if (qrArea.childElementCount) {qrArea.replaceChildren(); return;}
      code.disabled=true;
      try {
        const {image}=await api('POST','/share-qr',{secret});
        const img=node('img');
        img.src=image;
        img.alt=t('showQr');
        img.width=300;
        img.height=300;
        const download=translated('a','downloadQr');
        download.href=image;
        download.download='world-trip-share.png';
        qrArea.append(img,download);
      } catch(error){failure(error);}
      finally{code.disabled=false;}
    });
    options.append(code);
    options.append(button('revoke',async () => {
      try {
        await api('DELETE','/shares',{secret});
        links.splice(links.findIndex(item=>item.secret === secret),1);
        renderLinks();
        status('revoked');
        void loadManagedShares();
      } catch (error) { failure(error); }
    }));
    wrap.append(address,options,qrArea);
    area.append(wrap);
  }
}
let managedShares=[];
let manageRevision=0;
function renderManagedShares() {
  const manager=byId('managed-shares');
  manager.replaceChildren();
  if (!managedShares.length || current?.permission!=='owner' || offlineView) return;
  manager.append(translated('h4','shareManage'));
  const displayed=managedShares.filter(item=>!links.some(link=>link.managementId===item.managementId));
  if (displayed.some(item=>item.expires>Date.now())) manager.append(translated('p','shareDetails'));
  const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'});
  for (const share of managedShares) {
    const row=node('div');
    row.className='managed-share';
    row.append(node('p',t('shareExpires')+' · '+date.format(new Date(share.expires))));
    if (share.expires<=Date.now()) {
      row.append(translated('p','shareExpired'));
    } else {
      const mode=share.snapshot ? 'snapshot' : share.permission;
      const {label,field}=labeledOptions('access',['view','edit','snapshot'].map(x=>[x,x]),mode);
      row.append(label,button('shareUpdate',async event=>{
        const button=event.currentTarget;
        button.disabled=true;
        try {
          manageRevision++;
          managedShares=await api('PATCH','/shares',{managementId:share.managementId,snapshot:field.value==='snapshot',
            permission:field.value==='edit' ? 'edit' : 'view'});
          manageRevision++;
          renderManagedShares();
          status('shareChanged');
        } catch(error){failure(error);}
        finally{button.disabled=false;}
      }));
    }
    row.append(button('revoke',async event=>{
      const button=event.currentTarget;
      button.disabled=true;
      try {
        manageRevision++;
        await api('DELETE','/shares',{managementId:share.managementId});
        manageRevision++;
        const index=links.findIndex(link=>link.managementId===share.managementId);
        if (index>=0) links.splice(index,1);
        managedShares=managedShares.filter(item=>item.managementId!==share.managementId);
        renderLinks();
        renderManagedShares();
        status('revoked');
      } catch(error){failure(error);}
      finally{button.disabled=false;}
    }));
    manager.append(row);
  }
}
async function loadManagedShares() {
  if (!id || current?.permission!=='owner' || offlineView || !navigator.onLine) return;
  const revision=manageRevision;
  try {
    const shares=await api('GET','/shares');
    if (revision!==manageRevision || current?.permission!=='owner') return;
    managedShares=shares;
    renderManagedShares();
  } catch {}
}
byId('language').addEventListener('click', () => {
  lang = lang === 'ko' ? 'en' : 'ko';
  void import('./day-preferences.js').then(({refreshAiUsage})=>refreshAiUsage(lang));
  localStorage.setItem('trip-language',lang);
  clearSearch();
  translate();
  renderSchedule();
  showWeather();
  refreshOffline();
  renderWeatherWatch();
  renderManagedShares();
  multiDay.render();
  if(accountEmail)void loadMyTrips();
  if (draft) showDraft(draft.result);
});
function translate() {
  document.documentElement.lang = lang;
  byId('language').textContent = lang === 'ko' ? 'EN' : '한국어';
  byId('language').setAttribute('aria-label',lang==='ko'?'English':'한국어');
  for (const el of document.querySelectorAll('[data-text]')) el.textContent = t(el.dataset.text);
  byId('itinerary-tabs').setAttribute('aria-label',t('itineraryTabsLabel'));
  byId('multi-dates').setAttribute('aria-label',t('itineraryDatesLabel'));
  status(statusKey);
}
form.addEventListener('input', event => {
  dirty = true;
  if (event.target === form.elements.destination) {
    selectedLocation = undefined;
    clearSearch();
  }
});
let searchDebounce;
async function runDestinationSearch(explicit) {
  clearSearch();
  const q = form.elements.destination.value.trim();
  if (q.length < 2 || q.length > 120) {
    if (explicit && q.length > 1) { searchMessage = 'invalid'; componentStatus('destination-status',searchMessage); }
    return;
  }
  const controller = searchController = new AbortController();
  if (explicit) { searchMessage = 'searching'; componentStatus('destination-status',searchMessage); }
  try {
    const results = await provider('destinations',{q,lang},controller.signal);
    if (controller.signal.aborted) return;
    const list = byId('destination-results');
    for (const location of results) {
      const item = node('li');
      const option = node('button',locationLabel(location));
      option.type = 'button';
      option.addEventListener('click',() => {
        selectedLocation = location;
        form.elements.destination.value = location.name;
        dirty = true;
        clearSearch();
        form.elements.destination.focus();
      });
      item.append(option);
      list.append(item);
    }
    if (results.length) {
      const item = node('li');
      const indexed=results.some(location=>location.adminCode);
      const attribution = indexed?node('a','SGIS · vuski/admdongkor'):translated('a','geocodingSource');
      attribution.href = indexed?'https://github.com/vuski/admdongkor':'https://www.geonames.org/';
      item.append(attribution);
      list.append(item);
      list.hidden = false;
    }
    searchMessage = results.length ? null : (explicit ? 'noDestinations' : null);
  } catch (error) {
    if (controller.signal.aborted) return;
    searchMessage = explicit ? (navigator.onLine ? error.message : 'offline') : null;
  }
  if (explicit) componentStatus('destination-status',searchMessage);
}
byId('search-destination').addEventListener('click',() => {
  clearTimeout(searchDebounce);
  void runDestinationSearch(true);
});
form.elements.destination.addEventListener('input',() => {
  clearTimeout(searchDebounce);
  const q = form.elements.destination.value.trim();
  if (q.length >= 2 && q.length <= 80) searchDebounce=setTimeout(runDestinationSearch,420);
});
byId('load-weather').addEventListener('click',async event => {
  const control = event.currentTarget;
  const {location,start,end} = current.data;
  const {latitude:lat,longitude:lon,timezone:tz} = location;
  const controller = weatherController = new AbortController();
  control.disabled = true;
  weatherMessage = 'loadingWeather';
  componentStatus('weather-status',weatherMessage);
  try {
    const result = await provider('forecast',{lat,lon,tz,start,end},controller.signal);
    if (controller.signal.aborted) return;
    weatherData = result;
    weatherMessage = null;
  } catch (error) {
    if (controller.signal.aborted) return;
    weatherMessage = navigator.onLine ? error.message : 'offline';
  } finally {
    if (!controller.signal.aborted) control.disabled = false;
  }
  showWeather();
  if (itineraryView) renderSchedule();
});
const suggestionResults = byId('recommend-results');
const suggestionStatus = byId('recommend-status');
const suggestionMode = byId('recommend-mode');
const suggestionSubmit = byId('recommend-submit');
const suggestionNext = byId('recommend-next');
const suggestionCancel = byId('recommend-cancel');
let suggestionController;
let exclusions = [];

function suggestionMessage(message) {
  suggestionStatus.replaceChildren(...(message ? [translated('p',message)] : []));
}
function toggleSuggestionControls(running) {
  suggestionSubmit.disabled = suggestionNext.disabled = running;
  suggestionCancel.hidden = !running;
}
async function suggest(retry) {
  const {start,end} = form.elements;
  const mode = suggestionMode.value;
  const preferences = mode === 'custom' ? byId('recommend-preference').value.trim() : '';
  if (!start.value || !end.value || start.value > end.value || (mode === 'custom' && !preferences)) {
    suggestionMessage('recommendInput');
    return;
  }
  if (!retry) exclusions = [];
  suggestionResults.replaceChildren();
  suggestionNext.hidden = true;
  suggestionMessage('searching');
  toggleSuggestionControls(true);
  suggestionController?.abort();
  const request = suggestionController = new AbortController();
  try {
    const styleText=travelPrefsToText(collectTravelPreferences());
    const mustVisitText=byId('trip-must-visit').value.trim();
    const travelPreferences=collectTravelPreferences();
    const result = await provider('suggestions',{},request.signal,{
      mode,start:start.value,end:end.value,preferences,
      lang,scope:byId('recommend-scope').value,
      origin:byId('trip-origin').value.trim()||byId('recommend-origin').value.trim(),
      exclude:exclusions.slice(-25),
      ...(travelPreferences?{travelPreferences}:{}),
      ...(mustVisitText?{mustVisit:mustVisitText}:{}),
    },35000);
    if (request.signal.aborted) return;
    suggestionMessage(result.candidates.length ? (result.incomplete ? 'recommendPartial' : 'recommendReview') : 'recommendEmpty');
    for (const {location,reason,forecast} of result.candidates) {
      const card = node('section');
      card.className = 'provider-result';
      card.append(node('h3',locationLabel(location)),node('p',reason));
      if (forecast?.days) {
        const number = new Intl.NumberFormat(lang,{maximumFractionDigits:1});
        const date = new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short',timeZone:location.timezone});
        const conditions = [[t('candidateDays'),number.format(forecast.days)],
          [t('temperature_2m'),forecast.minC===null ? t('unknown') : number.format(forecast.minC)+' – '+number.format(forecast.maxC)+' °C'],
          [t('candidateRain'),forecast.maxRainChance===null ? t('unknown') : number.format(forecast.maxRainChance)+' %'],
          [t('checkedAt'),date.format(new Date(forecast.checkedAt))]];
        const list = node('dl');
        list.className = 'weather-readings';
        for (const [label,value] of conditions) {
          const item = node('div');
          item.append(node('dt',label),node('dd',value));
          list.append(item);
        }
        const source = translated('a','weatherSource');
        source.href = 'https://open-meteo.com/';
        card.append(translated('h4','candidateForecast'),list,source);
      } else card.append(translated('p','candidateNoForecast'));
      card.append(button('recommendUse',() => {
        selectedLocation = location;
        form.elements.destination.value = location.name;
        dirty = true;
        clearSearch();
        form.elements.destination.focus();
      }));
      suggestionResults.append(card);
    }
    if (result.candidates.length) {
      exclusions.push(...result.candidates.map(({location})=>location.name));
      suggestionNext.hidden = false;
    }
  } catch (error) {
    if (!request.signal.aborted) suggestionMessage(navigator.onLine ? error.message : 'offline');
  } finally {
    if (suggestionController === request) toggleSuggestionControls(false);
  }
}
suggestionMode.addEventListener('change',()=> {
  byId('recommend-preference-label').hidden = suggestionMode.value !== 'custom';
});
suggestionSubmit.addEventListener('click',()=>suggest(false));
suggestionNext.addEventListener('click',()=>suggest(true));
suggestionCancel.addEventListener('click',()=> {
  suggestionController?.abort();
  suggestionMessage();
  toggleSuggestionControls(false);
});
const draftGenerate = byId('draft-generate');
const draftCancel = byId('draft-cancel');
const draftApply = byId('draft-apply');
const draftStatus = byId('draft-status');
const draftPreview = byId('draft-preview');
let draftRequest;
let draft;

function draftMessage(key) {
  draftStatus.replaceChildren(...(key ? [translated('p',key)] : []));
}
function draftInputs() {
  const foodTypes=current?.data.travelPreferences?.foodTypes ?? [];
  return { location:selectedLocation,date:byId('draft-date').value,first:byId('draft-first').value,last:byId('draft-last').value,
    mode:byId('draft-mode').value,limit:Number(byId('draft-maximum').value),preferences:byId('draft-preferences').value,
    exclude:[...new Set([...entries.children].map(row=>row.dataset.placeId).filter(Boolean))],
    ...(foodTypes.length ? {foodTypes} : {}),
  };
}
function existingDraftDate(date) {
  return [...entries.children].some(row=>row.querySelector('[data-field="date"]').value===date);
}
function showDraft(result) {
  draftPreview.replaceChildren();
  draftMessage(result.visits.length ? 'draftReview' : 'draftEmpty');
  for (const visit of result.visits) {
    const card = placeCard(visit.place);
    card.prepend(node('p',visit.time + ' – ' + visit.endTime),translated('p',visit.hours));
    if (visit.transfer) {
      const number = new Intl.NumberFormat(lang,{maximumFractionDigits:1});
      card.append(translated('p','currentEstimate'),node('p',
        number.format(visit.transfer.distanceMeters/1000)+' km · '+number.format(visit.transfer.seconds/60)+' '+t('minutes')));
      for (const warning of visit.transfer.warnings ?? []) card.append(node('p',warning));
    }
    draftPreview.append(card);
  }
  for (const issue of result.warnings) {
    const alert=node('div');
    alert.className='provider-result';
    if (issue.time) alert.append(node('strong',issue.time));
    alert.append(translated('p',issue.key));
    draftPreview.append(alert);
  }
  draftApply.hidden = !result.visits.length;
}
function freezeDraftControls(running) {
  draftGenerate.disabled = running;
  draftCancel.hidden = !running;
}
byId('day-draft').addEventListener('toggle',()=> {
  if (!byId('draft-date').value) byId('draft-date').value=form.elements.start.value;
  if (!byId('draft-preferences').value && suggestionMode.value==='custom') {
    byId('draft-preferences').value=byId('recommend-preference').value;
  }
});
draftGenerate.addEventListener('click',async () => {
  const input=draftInputs();
  const {date,location,first,last,mode,limit}=input;
  const {start,end}=form.elements;
  if (!location || !start.value || !end.value || !date || date<start.value || date>end.value ||
      !first || !last || first>=last || !mode || !Number.isInteger(limit) || limit<1 || limit>8) return draftMessage('draftInput');
  if (existingDraftDate(date)) return draftMessage('draftExisting');
  draft=null;
  draftApply.hidden=true;
  draftPreview.replaceChildren();
  draftMessage('searching');
  freezeDraftControls(true);
  const request=draftRequest=new AbortController();
  try {
    const result=await provider('draft',{},request.signal,{...input,lang},60000);
    if (request.signal.aborted) return;
    draft={input:JSON.stringify(input),result};
    showDraft(result);
  } catch (error) {
    if (!request.signal.aborted) draftMessage(navigator.onLine ? error.message : 'offline');
  } finally {
    if (draftRequest===request) freezeDraftControls(false);
  }
});
draftApply.addEventListener('click',() => {
  const input=draftInputs();
  if (!draft || draft.input!==JSON.stringify(input) ||
      input.date<form.elements.start.value || input.date>form.elements.end.value) return draftMessage('draftChanged');
  if (existingDraftDate(input.date)) return draftMessage('draftExisting');
  for (const visit of draft.result.visits) {
    const p=visit.place;
    addStop({date:visit.date,time:visit.time,endTime:visit.endTime,placeId:p.id,mode:visit.mode,name:'',notes:'',
      ...(Number.isFinite(p.latitude)?{latitude:p.latitude,longitude:p.longitude}:{})});
  }
  dirty=true;
  draft=null;
  draftApply.hidden=true;
  draftMessage('draftAdded');
});
draftCancel.addEventListener('click',()=> {
  draftRequest?.abort();
  freezeDraftControls(false);
  draftMessage();
});
Object.assign(messages.ko,{
  multiReplaceExisting:'선택 날짜의 변경 가능 일정을 새 초안으로 교체',
  multiReplaceReview:'검토 결과를 적용하면 이 날짜의 기존 방문 장소가 교체됩니다.',
  multiReplaceProtected:'고정·예약·방문 완료 장소가 있는 날짜는 전체 교체할 수 없습니다.',
  multiFillReview:'기존 일정을 유지하고 빈 시간대에만 방문 장소를 추가합니다.',
  multiFillNeedTime:'빈 시간대를 확인하려면 기존 방문의 시작 시각을 입력하세요.',
  draftNoGap:'기존 일정 사이에 추가할 수 있는 빈 시간대가 없습니다.',
  draftOccupied:'기존 일정과 겹치는 제안을 제외했습니다.',
  draftExistingTransferUnknown:'기존 방문의 장소 ID가 없어 연결 이동시간을 확인하지 못했습니다.',
});
Object.assign(messages.en,{
  multiReplaceExisting:'Replace editable itineraries on selected dates',
  multiReplaceReview:'Applying this draft replaces the existing stops on this date.',
  multiReplaceProtected:'Dates with fixed, booked or visited stops cannot be replaced in full.',
  multiFillReview:'This draft fills gaps while keeping existing stops.',
  multiFillNeedTime:'Enter a start time for existing stops to find usable gaps.',
  draftNoGap:'There is no available time between existing stops.',
  draftOccupied:'A proposed stop overlapped an existing stop and was skipped.',
  draftExistingTransferUnknown:'Travel time to or from an existing stop could not be checked without a place ID.',
});
const stopRowsForDate=date=>[...entries.children].filter(row=>row.querySelector('[data-field="date"]').value===date);
function occupiedForDate(date) {
  const stops=stopRowsForDate(date).map(row=>{
    const value=field=>row.querySelector('[data-field="'+field+'"]').value;
    const lodging=['lodging_checkin','lodging_checkout'].includes(row.dataset.activityKind);
    return {time:value('time'),endTime:value('endTime'),...(lodging?{name:value('name'),activityKind:row.dataset.activityKind}:{}),
      ...(row.dataset.placeId?{placeId:row.dataset.placeId}:{}),
      ...(row.dataset.latitude!==undefined && row.dataset.longitude!==undefined
        ? {latitude:Number(row.dataset.latitude),longitude:Number(row.dataset.longitude)} : {})};
  }).sort((a,b)=>a.time.localeCompare(b.time));
  if (stops.some(stop=>!stop.time)) return;
  return stops.map((stop,index)=>({
    ...stop,endTime:stop.endTime>stop.time?stop.endTime:stops.slice(index+1).find(next=>next.time>stop.time)?.time ?? '24:00',
  }));
}
const multiDay=initMultiDay({
  byId,node,button,translated,t,form,provider,placeCard,getLang:()=>lang,onDirty:()=>{dirty=true;},
  saveAppliedDraft:()=>{
    savingAppliedDraft=true;
    try {form.requestSubmit(form.querySelector('[data-text=save]'));}
    finally {savingAppliedDraft=false;}
  },
  readLocation:()=>selectedLocation,existingDate:existingDraftDate,
  existingIds:()=>[...new Set([...entries.children].map(row=>row.dataset.placeId).filter(Boolean))],
  getGlobalPreferences:()=>byId('draft-preferences').value.trim(),
  getFoodTypes:()=>current?.data.travelPreferences?.foodTypes ?? [],
  getTravelStyles:()=>current?.data.travelPreferences?.styles ?? [],
  getOrigin:()=>byId('trip-origin').value.trim(),
  getSavedDates:()=>current?.data.stops.map(stop=>stop.date) ?? [],
  getBudgetStatus:(replacedDates=[])=>{
    const ceiling=byId('budget-ceiling').value.trim();
    const currency=byId('budget-currency').value.trim().toUpperCase();
    const people=Number(byId('budget-people').value);
    if (!ceiling) return {hasCeiling:false};
    if (!validAmount(ceiling) || !/^[A-Z]{3}$/.test(currency) || !Number.isInteger(people) || people<1 || people>999) {
      return {hasCeiling:true};
    }
    const replacing=new Set(replacedDates);
    const stops=[...entries.children].flatMap(row=>{
      const date=row.querySelector('[data-field=date]').value;
      if(replacing.has(date))return [];
      const fields=Object.fromEntries([...row.querySelectorAll('[data-cost]')].map(field=>[field.dataset.cost,field.value]));
      return [{date,...(validAmount(fields.costAmount.trim())?{cost:{
        value:fields.costAmount.trim(),unit:fields.costUnit,kind:fields.costKind,certainty:fields.costCertainty,
      }}:{})}];
    });
    const {total}=expenseData({stops,budget:{people}});
    return {hasCeiling:true,over:total>Math.round(Number(ceiling)*1000)};
  },
  onGenerationDone:()=>{void import('./day-preferences.js').then(({refreshAiUsage})=>refreshAiUsage(lang));},
  getJourneyContext:()=>{
    const preferences=current?.data.travelPreferences ?? {};
    const departureTime=byId('trip-departure-time').value || undefined;
    const returnTime=byId('trip-return-time').value || undefined;
    const maxTravelHours=Number(byId('trip-max-travel').value) || undefined;
    const accommodation=byId('trip-accommodation').value || undefined;
    const mustVisit=byId('trip-must-visit').value.trim() || undefined;
    const exclude=byId('trip-exclude').value.trim() || undefined;
    const {foodTypes,styles,analysis}=preferences;
    const travelMode=analysis?.localTransport==='DRIVE' || preferences.transport?.includes('car') && !preferences.transport?.includes('public')
      ? 'DRIVE':'TRANSIT';
    return {departureTime,returnTime,maxTravelHours,accommodation,mustVisit,exclude,foodTypes,styles,
      ...(byId('trip-origin').value.trim()?{travelMode}:{}),
      ...(analysis?{people:analysis.people,budget:analysis.budget,currency:analysis.currency,food:analysis.food,required:analysis.required.slice(0,500),excluded:analysis.excluded.slice(0,500)}:{})};
  },
  occupiedForDate,
  replacementSignature:date=>{
    const rows=stopRowsForDate(date);
    if (!rows.length || rows.some(row=>row.querySelector('[data-field="protection"]').value!=='open')) return;
    return JSON.stringify(rows.map(row=>[row.dataset.placeId,[...row.querySelectorAll('input,select,textarea')]
      .map(input=>[input.value,input.checked])]));
  },
  removeDateStops:date=>stopRowsForDate(date).forEach(row=>row.remove()),
  onPreview:visits=>{
    mapPreviewStops=(visits??[]).map(v=>({date:v.date,time:v.time,name:v.place.name,placeId:v.place.id,latitude:v.place.latitude,longitude:v.place.longitude,mode:v.mode,transfer:v.transfer}));
    filterItineraryPreviews();
    if(itineraryView&&current&&navigator.onLine&&!offlineView){
      const mapEl=byId('itinerary-map');
      mapEl.hidden=!(validMapPoint(current.data.location)||mapStops(current.data.stops).some(s=>validMapPoint(s)||s.placeId));
      if(!mapEl.hidden)updateItineraryLeafletMap(mapEl,current.data.stops,current.data.location,itineraryDay);
    }
  },
  previewPhoto:itineraryView ? addItineraryPhoto : undefined,
  overlapsVisit:visit=>occupiedForDate(visit.date)?.some(stop=>stop.time<visit.endTime && visit.time<stop.endTime) ?? true,
  addLodging:(place,...stops)=>{
    if(entries.querySelector('[data-activity-kind="lodging_checkin"]') || stops.some(stop=>
      occupiedForDate(stop.date)?.some(existing=>existing.time<stop.endTime && stop.time<existing.endTime) ?? true))return false;
    for(const stop of stops)addStop({...stop,name:place.name,placeId:place.id,latitude:place.latitude,longitude:place.longitude,sourceKind:place.sourceKind,
      protection:'fixed',notes:lang==='ko'?'직접 입력한 계획 시간입니다. 예약 및 운영시간은 숙소에 확인하세요.':'Traveler-entered planning time. Confirm hours and booking with the property.'});
    dirty=true;
    return true;
  },
  lodgingOrigin:(date,first)=>{
    const checkIn=entries.querySelector('[data-activity-kind="lodging_checkin"]');
    const checkOut=entries.querySelector('[data-activity-kind="lodging_checkout"]');
    if(!checkIn?.dataset.placeId || !checkOut || checkIn.querySelector('[data-field=date]').value>=date ||
        checkOut.querySelector('[data-field=date]').value<=date)return null;
    return {placeId:checkIn.dataset.placeId,time:first};
  },
  acceptActivity:({location:base,...activity})=>addStop({...activity,notes:base ?? ''}),
  accept:(visit,notes='')=>{const p=visit.place;addStop({date:visit.date,time:visit.time,endTime:visit.endTime,placeId:p.id,mode:visit.mode,activityKind:visit.activityKind,
    protection:visit.protection,name:['osm','official','tourapi','kakao'].includes(p.sourceKind)?p.name ?? '':'',notes,
    ...(['osm','official','tourapi','kakao'].includes(p.sourceKind)?{sourceKind:p.sourceKind}:{}),
    ...(Number.isFinite(p.latitude)?{latitude:p.latitude,longitude:p.longitude}:{})});},
});
if (itineraryView) {
  document.body.dataset.itineraryView='';
  byId('itinerary-edit').addEventListener('click',()=>{
    byId('editor').toggleAttribute('data-expanded');
    if (byId('editor').hasAttribute('data-expanded')) {
      byId('multi-day').open=true;
      byId('editor').scrollIntoView({block:'start'});
    }
  });
  byId('itinerary-save').addEventListener('click',()=>{
    if (!byId('multi-apply').hidden) byId('multi-apply').click();
    form.requestSubmit(form.querySelector('[data-text=save]'));
  });
  byId('itinerary-share').addEventListener('click',()=>byId('sharing').scrollIntoView({block:'start'}));
}
initStyleSection();
byId('add').addEventListener('click', () => { addStop(); dirty = true; });
byId('print').addEventListener('click', () => window.print());
let savingTrip=false;
let savingAppliedDraft=false;
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (savingTrip) return;
  const preserveDrafts=savingAppliedDraft;
  const data = Object.fromEntries(new FormData(form));
  data.stops = [...entries.children].map(row => {
    const cost=Object.fromEntries([...row.querySelectorAll('[data-cost]')].map(field=>[field.dataset.cost,field.value]));
    return {
      ...Object.fromEntries([...row.querySelectorAll('[data-field]')].map(field=>[field.dataset.field,field.value])),
      ...(row.dataset.placeId ? {placeId:row.dataset.placeId} : {}),
      ...(row.dataset.activityKind ? {activityKind:row.dataset.activityKind} : {}),
      ...(row.dataset.sourceKind ? {sourceKind:row.dataset.sourceKind} : {}),
      ...(row.dataset.mode ? {mode:row.dataset.mode} : {}),
      ...(row.dataset.latitude !== undefined && row.dataset.longitude !== undefined ? {latitude:Number(row.dataset.latitude),longitude:Number(row.dataset.longitude)} : {}),
      ...(cost.costAmount.trim() ? {cost:{value:cost.costAmount.trim(),kind:cost.costKind,unit:cost.costUnit,certainty:cost.costCertainty}} : {}),
    };
  });
  const currency=byId('budget-currency').value.trim().toUpperCase();
  const people=byId('budget-people').value;
  const ceiling=byId('budget-ceiling').value.trim();
  if (currency || people || ceiling || data.stops.some(stop=>stop.cost)) {
    if (!/^[A-Z]{3}$/.test(currency) || !people || (ceiling&&!validAmount(ceiling)) ||
        data.stops.some(stop=>stop.cost&&!validAmount(stop.cost.value))) return status('budgetInvalid');
    data.budget={currency,people:Number(people),ceiling};
  }
  const dayProfiles=multiDay.collect();
  if (dayProfiles.length) data.dayProfiles=dayProfiles;
  const origin=byId('trip-origin').value.trim();
  const accommodation=byId('trip-accommodation').value;
  const departureTime=byId('trip-departure-time').value;
  const returnTime=byId('trip-return-time').value;
  const maxTravelRaw=byId('trip-max-travel').value;
  const mustVisit=byId('trip-must-visit').value.trim();
  const excludeText=byId('trip-exclude').value.trim();
  if (origin||accommodation||departureTime||returnTime||maxTravelRaw||mustVisit||excludeText) {
    data.tripDetails={
      ...(origin?{origin}:{}),
      ...(accommodation?{accommodation}:{}),
      ...(departureTime?{departureTime}:{}),
      ...(returnTime?{returnTime}:{}),
      ...(maxTravelRaw?{maxTravelHours:Number(maxTravelRaw)}:{}),
      ...(mustVisit?{mustVisit}:{}),
      ...(excludeText?{exclude:excludeText}:{}),
    };
  }
  const travelPreferences=collectTravelPreferences();
  const request=byId('draft-preferences').value.trim();
  const preparation=readPreparation();
  if (preparation.reservations.some(item=>!item.label || !item.date || item.date<data.start || item.date>data.end)) {
    byId('trip-preparation').open=true;
    return status('invalid');
  }
  if(preparation.checklist.length || preparation.reservations.length || preparation.notes) data.preparation=preparation;
  const analysis=current?.data.travelPreferences?.analysis;
  const foodTypes=current?.data.travelPreferences?.foodTypes;
  if (travelPreferences || request || analysis || foodTypes?.length) {
    data.travelPreferences={...travelPreferences,...(request ? {request} : {}),...(analysis?{analysis}:{}),
      ...(foodTypes?.length?{foodTypes}:{})};
  }
  if (selectedLocation) data.location = selectedLocation;
  if (current) data.version = current.version;
  const submit = event.submitter;
  if (submit) submit.disabled = true;
  savingTrip=true;
  try {
    const result = await api(id ? 'PUT' : 'POST','',data);
    if (!id) {
      ({ id,key } = result);
      setTripAddress(id,key);
    }
    apply(result,{preserveDrafts});
    if(preserveDrafts)multiDay.confirmSaved();
    void syncWeatherWatch();
    status('saved');
    byId('status').scrollIntoView({behavior:'smooth',block:'nearest'});
  } catch (error) { failure(error); }
  finally { savingTrip=false;if (submit) submit.disabled = false; }
});
shareForm.addEventListener('submit', async event => {
  event.preventDefault();
  const {mode,hours} = Object.fromEntries(new FormData(shareForm));
  try {
    const {secret,managementId,origin} = await api('POST','/shares',{permission:mode === 'edit' ? 'edit' : 'view',snapshot:mode === 'snapshot',hours:Number(hours)});
    const url = new URL('/planner',origin ?? location.origin);
    url.hash = new URLSearchParams({id,key:secret});
    links.push({secret,managementId,url:url.href});
    renderLinks();
    void loadManagedShares();
  } catch (error) { failure(error); }
});
async function sync() {
  if (!id) return;
  const before=id+'/'+key;
  try {
    const result = await api('GET');
    if(before!==id+'/'+key)return;
    if (current && !offlineView && current.permission!==result.permission) {
      apply(result);
    } else if (offlineView || !current || current.version !== result.version) {
      if (dirty) status('updated');
      else apply(result);
    } else if (statusKey === 'offline') status(result.permission === 'view' ? 'readOnly' : '');
    void syncWeatherWatch();
  } catch (error) {
    if(before!==id+'/'+key)return;
    if (!navigator.onLine && !current && !accountEmail) {
      const copy = offlineCopy();
      if (copy) {
        current = {version:copy.version,data:copy.data,permission:'offline'};
        offlineView = true;
        byId('print').hidden = false;
        renderSchedule();
        refreshOffline();
        status('offlineOwner');
        return;
      }
    }
    if (error.message === 'unavailable') {
      current = undefined;
      showImportControl();
      byId('editor').hidden = true;
      byId('sharing').hidden = true;
      byId('print').hidden = true;
      offlineView = false;
      refreshOffline();
      renderSchedule();
      showWeather();
    }
    failure(error);
  }
}
window.addEventListener('online',() => {
  renderSchedule();
  sync();
});
window.addEventListener('offline',() => {
  renderSchedule();
  status(offlineView ? 'offlineOwner' : 'offline');
});
if (id) byId('editor').hidden = true;
renderSchedule();
translate();
function setTripAddress(tripId,accessKey) {
  const fragment=new URLSearchParams({id:tripId});
  if(accessKey) fragment.set('key',accessKey);
  history.replaceState(null,'','#'+fragment);
}
function showImportControl() {
  byId('copy-shared-trip').hidden=!accountEmail || !key || !current || current.permission==='owner' || offlineView;
}
async function loadMyTrips() {
  const area=byId('my-trips');
  try {
    const response=await fetch('/api/my-trips',{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error();
    const items=await response.json();
    area.replaceChildren();
    if(!items.length){area.append(translated('p','noMyTrips'));return;}
    const deletionRows=[];
    const fmt=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'});
    for(const trip of items){
      const listItem=node('div');
      listItem.className='account-trip';
      const link=node('a',trip.destination);
      link.href='#'+new URLSearchParams({id:trip.id});
      link.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        setTripAddress(trip.id);
        location.reload();
      });
      const dateSpan=node('span',fmt.formatRange(new Date(trip.start),new Date(trip.end)));
      const dupBtn=node('button',t('duplicateTrip'));
      dupBtn.type='button';
      dupBtn.className='trip-action';
      dupBtn.addEventListener('click',async()=>{
        dupBtn.disabled=true;
        try{
          const r=await fetch('/api/trips/'+trip.id+'/duplicate',{method:'POST'});
          if(!r.ok)throw new Error();
          const copy=await r.json();
          status('tripDuplicated');
          await loadMyTrips();
          setTripAddress(copy.id,copy.key);
        }catch{status('error');}
        finally{dupBtn.disabled=false;}
      });
      const delBtn=node('button',t('deleteTrip'));
      delBtn.type='button';
      delBtn.className='trip-action trip-delete';
      delBtn.addEventListener('click',async()=>{
        if(!confirm(t('deleteConfirm')))return;
        delBtn.disabled=true;
        try{
          const r=await fetch('/api/trips/'+trip.id,{method:'DELETE',headers:key?{Authorization:'Bearer '+key}:{}});
          if(!r.ok)throw new Error();
          status('tripDeleted');
          await loadMyTrips();
          if (id === trip.id) location.replace('/planner');
        }catch{status('error');}
        finally{delBtn.disabled=false;}
      });
      listItem.append(link,dateSpan,dupBtn,delBtn);
      area.append(listItem);
      deletionRows.push({id:trip.id,name:trip.destination,row:listItem});
    }
    addTripBulkDelete(area,deletionRows,{
      lang,onDeleted(ids){
        if (ids.includes(id)) location.replace('/planner');
        else if (ids.length && !area.querySelector('.account-trip')) area.append(translated('p','noMyTrips'));
      },
    });
  } catch {
    area.replaceChildren(translated('p','accessUnavailable'));
  }
}
byId('copy-shared-trip').addEventListener('click',async event=>{
  const control=event.currentTarget;
  control.disabled=true;
  try {
    const result=await api('POST','/import');
    id=result.id;
    key=undefined;
    setTripAddress(id);
    links.splice(0);
    managedShares=[];
    renderLinks();
    apply(result);
    status('imported');
  }catch(error){failure(error);}
  finally{control.disabled=false;}
});
await sync();
const favorite=new URLSearchParams(location.hash.slice(1)).get('favorite');
if (favorite && current?.permission==='owner' && /^[\w-]{1,200}$/.test(favorite)) {
  try {
    const ids=await fetch('/api/favorites',{signal:AbortSignal.timeout(6000)}).then(r=>r.ok?r.json():[]);
    if (ids.includes(favorite)) {
      const place=await provider('maps/place',{id:favorite,lang},new AbortController().signal);
      if (place) {
        addStop({date:current.data.start,time:'',name:place.name,placeId:favorite,notes:'',latitude:place.latitude,longitude:place.longitude});
        dirty=true;
        byId('editor').setAttribute('data-expanded','');
        entries.lastElementChild?.querySelector('[data-field=time]')?.focus();
        status('favoriteDraft');
      }
    }
  } catch {status('error');}
  const fragment=new URLSearchParams(location.hash.slice(1));
  fragment.delete('favorite');
  history.replaceState(null,'','#'+fragment);
}
if (itineraryView && current?.data.location && navigator.onLine) byId('load-weather').click();
if (itineraryView && current?.permission==='owner' && id) {
  const draftKey='draft-selection:'+id;
  const saved=sessionStorage.getItem(draftKey);
  const settings=saved?JSON.parse(saved):null;
  if (settings && (settings.camping || !current.data.stops.length)) {
    const preview=byId('itinerary-preview');
    preview.append(byId('multi-status'),byId('multi-results'));
    byId('itinerary-preview-actions').append(byId('multi-cancel'),byId('multi-apply'));
    preview.hidden=false;
    if (settings.campNeedsCheck) {
      const note=node('p',lang==='ko'?'선택한 캠핑장의 미확인 시설과 예약 가능 여부는 공식 안내에서 확인해 주세요. 아래 일정은 검토용 초안입니다.':'Check unverified facilities and availability with the operator. The itinerary below is a draft.');
      note.className='muted';preview.prepend(note);
    }
    if (current.data.location && (settings.camping || current.data.tripDetails?.origin)) {
      const loc=current.data.location;
      const origin=current.data.tripDetails?.origin;
      const access=node('p',lang==='ko'?'출발·귀가 경로 확인':'Check outbound and return routes');
      const center=`${loc.latitude},${loc.longitude}`;
      const modes=[settings.mode];
      for (const mode of modes.filter(mode=>Object.hasOwn(transport,mode))) {
        const sequences=[{from:origin,to:center,returning:false},...(origin?[{from:center,to:origin,returning:true}]:[])];
        for (const {from,to,returning} of sequences) {
          const link=exteriorLink('https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',destination:to,travelmode:transport[mode][1],...(from?{origin:from}:{})}),'directions');
          link.textContent=(returning?(lang==='ko'?'귀가 ':'Return '):(lang==='ko'?'출발 ':'Outbound '))+t(transport[mode][0]);
          access.append(' · ',link);
        }
      }
      preview.prepend(access);
    }
    const prefs=current.data.travelPreferences;
    const request=[
      settings.camping && `Camping base: ${settings.campName ?? current.data.destination}. Keep the selected campsite as the base. Suggest practical nearby grocery, walk or scenery stops and meals as needed. Do not replace the campsite, assume a booking, or fill the day with restaurants.`,
      prefs?.analysis?.required && 'Required: '+prefs.analysis.required,
      prefs?.analysis?.excluded && 'Exclude: '+prefs.analysis.excluded,
      prefs?.analysis?.daily && 'Daily requests: '+prefs.analysis.daily,
      prefs?.analysis?.food && 'Food: '+prefs.analysis.food,
      prefs?.request,prefs?.styles?.length ? 'Travel styles: '+prefs.styles.join(', ') : '',
    ].filter(Boolean).join('\n').slice(0,1200);
    const retry=byId('itinerary-regenerate');
    retry.addEventListener('click',()=>{
      byId('itinerary-batch').hidden=!multiDay.startRecommendation(settings,request);
      sessionStorage.setItem(draftKey+'-started','1');
    });
    retry.hidden=false;
    if (!sessionStorage.getItem(draftKey+'-started')) retry.click();
  }
}
try {
  const access=await fetch('/api/private-status',{cache:'no-store',signal:AbortSignal.timeout(4000)});
  if (access.ok) {
    const config=await access.json();
    byId('admin-link').hidden=!config.admin;
    if(config.enabled)byId('private-logout').hidden=false;
    if(config.email || config.username) {
      accountEmail=config.email ?? config.username;
      byId('account-logout').hidden=!config.email;
      byId('account-email').textContent=accountEmail;
      byId('account-panel').hidden=false;
      refreshOffline();
      showImportControl();
      void loadMyTrips();
    }
  }
} catch {}
byId('private-logout').addEventListener('click',async()=>{
  try {
    const response=await fetch('/api/private-logout',{method:'POST'});
    if(!response.ok)throw new Error('error');
    location.reload();
  } catch(error){failure(error);}
});
setInterval(sync,15000);

