import { recommendationFoods,refreshAiUsage } from './day-preferences.js';
import { addTripBulkDelete } from './trip-bulk-delete.js';

const byId = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let lang = localStorage.getItem('trip-language') === 'en' ? 'en' : 'ko';
let mode = 0;
let privateStatus = null;
let myTrips = [];
let candidates = [];
const suggestedLocations=new Map();
let campingPage=1;
let destResults = [];
let destTimer = null;
let destSearchFailure = '';
let suggestController = null;
let pendingSuggestion = null;
let step=0;
let autoTravelType=null; // null | 'domestic' | 'overseas' | 'camping'
let autoCampType=null; // null | 'autocamp' | 'backpacking'
let analyzed=null;
let analysisText='';
let datesEdited=false;
let galleryObserver;

const L = {
  ko: {
    verifiedPurpose:{food:'유형이 확인된 음식점',sightseeing:'유형이 확인된 관광지',rest:'유형이 확인된 휴식 장소'},
    unverifiedCamp:'지도에서 찾은 야영장 · 야영 허용 및 섬 여부 미확인',
    recommendationPlacesUnavailable:'장소 공급자에 연결하지 못했습니다. 조건을 유지한 채 다시 시도할 수 있습니다.',
    navHome:'홈', navRecommend:'여행 추천', navPlanner:'여행 일정', navMyTrips:'저장된 여행',
    shortRecommend:'추천', shortPlanner:'일정', shortSaved:'저장', logout:'로그아웃', langToggle:'EN',
    adminLink:'관리자 화면',
    favoritesTitle:'찜한 장소',favoritesShort:'찜',favoritesEmpty:'찜한 장소가 없습니다.',favoritesMore:'더 보기',
    favoritesAdd:'여행 일정에 추가',favoritesRemove:'찜 해제',favoritesSelectTrip:'여행 일정을 선택하세요',
    favoritesUnavailable:'장소 이름을 확인할 수 없습니다.',favoritesLoading:'찜한 장소를 불러오는 중…',
    heroTitle:'어디로 떠나고 싶으세요?',
    heroSub:'맛집부터 날씨, 이동 경로까지 나에게 맞는 여행을.',
    eyebrow:'여행 계획',
    mode0title:'AI 자동 추천', mode0sub:'여행 유형만 선택하면 AI가 알아서',
    autoTypeTitle:'어떤 여행을 원하시나요?',
    autoTypeDomestic:'국내여행',autoTypeDomesticSub:'국내 실제 여행지 AI 추천',
    autoTypeOverseas:'해외여행',autoTypeOverseasSub:'항공·교통·환율 포함 해외 추천',
    autoTypeCamping:'캠핑 추천',autoTypeCampingSub:'오토캠핑·백패킹 AI 추천',
    autoTypeBack:'← 여행 유형 변경',
    campingViewTitle:'전망',campingMoodTitle:'분위기',
    formBack:'← 처음으로',
    peopleLabelAuto:'인원',
    mode1title:'조건 선택 맞춤 추천', mode1sub:'취향과 교통수단을 선택하기',
    mode2title:'목적지 직접 입력', mode2sub:'가고 싶은 여행지가 정해졌다면',
    mode3title:'AI에게 여행 이야기하기',mode3sub:'문장을 분석해 여행 조건을 채우기',
    mode4title:'백패킹',mode4sub:'야영장, 섬, 편의시설과 이동 방식',
    mode5title:'오토캠핑',mode5sub:'차량 이용 캠핑장과 시설 찾기',
    wizardStages:['기본 정보','여행 조건','최종 확인'],wizardPrev:'이전',wizardNext:'다음',wizardSkip:'AI 자동 / 건너뛰기',
    analyze:'AI로 조건 분석',analyzing:'여행 문장을 분석하고 있습니다…',analysisReady:'분석 결과를 확인하거나 수정하세요. 문장에 날짜가 없으면 직접 지정해 주세요.',
    analysisMissing:'여행 요청을 먼저 입력해 주세요.',
    analysisOutdated:'문장이 바뀌었습니다. 다시 분석하거나 입력한 문장으로 바로 추천받을 수 있습니다.',
    analysisFields:{destination:'희망 지역',journey:'목적지까지 이동',localTransport:'현지 이동',nights:'숙박일 수',people:'인원',budget:'예산',currency:'통화',food:'먹거리',required:'필수 조건',preferred:'선호 조건',excluded:'제외 조건',reservation:'예약 요구',facilities:'필수·선호 시설',daily:'날짜별 요청',uncertainty:'확인이 필요한 항목'},
    formTitle:'여행 기본 정보',
    destLabel:'여행지', destPlaceholder:'여행지 이름을 입력하세요',
    startLabel:'출발일', endLabel:'종료일',
    originLabel:'출발 지역 (선택)', originPlaceholder:'서울',
    styleLabel:'여행 스타일',
    prefsLabel:'원하는 여행을 문장으로 적어 주세요 (선택)',
    prefsPlaceholder:'예: 부모님과 전남 바닷가에서 여유롭게 쉬고 싶어요. 차 없이 이동하고, 꼬막이나 생선구이를 먹고 싶어요.',
    backpackTitle:'백패킹 여행 추천',backpackEnabled:'백패킹 조건 적용',backpackFocus:'여행지 유형',
    backpackTransport:'이동 방식',backpackToilet:'화장실이 등록된 캠핑장만',backpackAny:'전체',backpackAllRoutes:'모두 표시',
    backpackCamp:'캠핑장 위주',backpackIsland:'섬 위주',backpackTransit:'대중교통',backpackWalking:'도보',backpackDrive:'자차',
    backpackSites:'주변 캠핑장',backpackUnconfirmed:'조건을 충족하는 캠핑장을 지도 데이터에서 확인하지 못했습니다.',
    backpackUnavailable:'지금 캠핑장과 시설 정보를 조회할 수 없습니다.',
    backpackYes:'화장실 있음 · 지도에 등록됨',backpackNo:'화장실 없음 · 지도에 등록됨',backpackUnknown:'화장실 미확인',
    backpackFood:'주변 먹거리 · 직선 3 km 이내',backpackNoFood:'등록된 주변 식당이나 카페를 확인하지 못했습니다.',
    backpackBooking:'예약 잔여 미확인',backpackCheckBooking:'공식 사이트에서 확인',backpackCall:'전화 문의',
    backpackFacilityOfficial:'화장실 있음 · 운영기관 안내',backpackReserveDates:'입실·퇴실 날짜',
    backpackFacilityLink:'시설 안내 확인',
    backpackRouteNote:'Google 지도에서 이동 경로를 확인하세요. 섬은 배편, 차량 선적, 마지막 도보 구간을 따로 확인하세요.',
    checkLabel:'날씨 · 영업시간 · 이동 경로 자동 확인',
    btnAI:'AI 여행지 추천받기 →', btnDirect:'일정 시작하기 →',
    asideTitle:'여행 준비, 간편하게',
    aside1:'01　여행 기간 선택',
    aside2:'02　원하는 스타일 선택 또는 AI 자동',
    aside3:'03　추천 여행지 및 일정 확인',
    savedTitle:'저장된 여행 일정',
    savedEmpty:'저장된 여행이 없습니다.',
    savedViewAll:'전체 보기',
    hintTitle:'지금 무료로 시작하세요',
    hintSub:'회원가입 없이 여행 계획을 만들고 링크로 공유할 수 있습니다.',
    scopeLabel:'여행 범위', scopeGlobal:'전체', scopeKorea:'국내', scopeOverseas:'해외',
    recTitle:'추천 여행지',
    recMore:'다른 여행지 추천',recNoMore:'같은 조건으로 아직 보지 않은 여행지를 확인하지 못했습니다. 조건을 바꾸거나 다시 검색해 주세요.',
    foodPhotos:'대표 음식 사진',attractionPhotos:'대표 관광지 사진',photosLoading:'사진을 찾는 중…',photosMissing:'출처를 확인할 수 있는 사진이 없습니다.',
    photosPartial:'출처를 확인한 사진 {n}장',
    photoCrop:'부분 표시',
    recPlanTitle:'날짜별 일정 생성 조건',recPlanFirst:'하루 시작',recPlanLast:'하루 종료',recPlanMode:'현지 이동',
    recPlanCount:'하루 최대 장소',recPlanCycle:'자전거',recPlanInvalid:'일정 시간, 이동 방식 및 장소 수를 확인하세요.',
    recLoading:'AI가 여행지를 찾고 있습니다...',
    recEmpty:'조건에 맞는 여행지를 찾지 못했습니다. 검색 조건을 바꿔 보세요.',
    recPartial:'일부 여행지의 위치를 확인하지 못했습니다.',
    recSelect:'이 여행지 선택',
    recBack:'← 조건 수정',
    recForecast:'여행 기간 예보',
    recRain:'최고 강수확률',
    recTemp:'기온',
    myTripsTitle:'내 여행 일정', myTripsEmpty:'저장된 여행 일정이 없습니다.',
    myTripsNew:'새 여행 계획',
    myTripsOpen:'열기', myTripsDelete:'삭제',
    creating:'일정을 만드는 중...', error:'요청을 처리할 수 없습니다.',
    dateError:'여행 날짜를 확인하세요.',
    destError:'여행지를 입력하세요.',
    destChoose:'목록에서 여행지를 선택해 주세요.',
    aiSetup:'AI 추천 기능이 설정되지 않았습니다. 목적지를 직접 입력해 주세요.',
    aiBusy:'요청이 많습니다. 잠시 후 다시 시도하세요.',
    aiQuota:'오늘의 무료 AI 사용량을 모두 사용했습니다. 내일 다시 시도하거나 목적지를 직접 입력하세요.',
    aiTimeout:'AI 응답 시간이 초과되었습니다. 다시 시도하세요.',
    aiError:'AI 응답을 확인할 수 없습니다. 다시 시도하세요.',
    aiGeoError:'여행지 위치를 확인할 수 없습니다. 직접 입력을 사용하세요.',
    weatherBusy:'여행지 검색 요청이 많습니다. 잠시 후 다시 시도하세요.',
    destEmpty:'일치하는 여행지가 없습니다. 지역이나 국가를 함께 입력해 보세요.',
    campRadius:'목적지 주변 탐색 반경 (km, 선택)',
    networkError:'서버에 연결할 수 없습니다.',
    styles:[
      {id:'food',label:'맛집 위주'},{id:'rest',label:'휴식 위주'},{id:'sightseeing',label:'관광 위주'},
      {id:'balance',label:'균형 여행'},{id:'scenery',label:'자연경관'},{id:'history',label:'역사·문화'},
      {id:'experience',label:'체험'},{id:'shopping',label:'쇼핑'},{id:'photo',label:'사진·기록'},
      {id:'festival',label:'축제·공연'},
    ],
  },
  en: {
    verifiedPurpose:{food:'Verified food venue types',sightseeing:'Verified attraction types',rest:'Verified relaxation venue types'},
    unverifiedCamp:'Mapped campsites · permission and island status unconfirmed',
    recommendationPlacesUnavailable:'The place provider did not respond. Retry to keep your current criteria.',
    navHome:'Home', navRecommend:'Recommendations', navPlanner:'Itinerary', navMyTrips:'Saved trips',
    shortRecommend:'Ideas', shortPlanner:'Plan', shortSaved:'Saved', logout:'Log out', langToggle:'한국어',
    adminLink:'Admin',
    favoritesTitle:'Favorite places',favoritesShort:'Favorites',favoritesEmpty:'No favorite places yet.',favoritesMore:'Show more',
    favoritesAdd:'Add to an itinerary',favoritesRemove:'Remove favorite',favoritesSelectTrip:'Choose an itinerary',
    favoritesUnavailable:'Place name unavailable.',favoritesLoading:'Loading favorite places…',
    heroTitle:'Where would you like to go?',
    heroSub:'Plan your trip around your interests, the weather, and travel times.',
    eyebrow:'TRAVELPLAN',
    mode0title:'AI trip discovery', mode0sub:'Pick a trip type and let AI plan it',
    autoTypeTitle:'What kind of trip?',
    autoTypeDomestic:'Korea',autoTypeDomesticSub:'AI recommendations for Korean destinations',
    autoTypeOverseas:'International',autoTypeOverseasSub:'Destinations, flights and exchange rates',
    autoTypeCamping:'Camping',autoTypeCampingSub:'Auto-camping and backpacking AI picks',
    autoTypeBack:'← Change trip type',
    campingViewTitle:'View',campingMoodTitle:'Atmosphere',
    formBack:'← Back to home',
    peopleLabelAuto:'Travelers',
    mode1title:'Custom recommendations', mode1sub:'Choose your preferences',
    mode2title:'Enter a destination', mode2sub:'I already know where to go',
    mode3title:'Describe your trip to AI',mode3sub:'Turn your description into travel preferences',
    mode4title:'Backpacking',mode4sub:'Campsites, islands, facilities and transport',
    mode5title:'Car camping',mode5sub:'Find drive-in campsites and facilities',
    wizardStages:['Trip basics','Travel preferences','Review'],wizardPrev:'Back',wizardNext:'Next',wizardSkip:'Let AI decide / Skip',
    analyze:'Analyze my trip with AI',analyzing:'Analyzing your trip description…',analysisReady:'Review or edit the extracted details. Enter dates if your description did not specify them.',
    analysisMissing:'Describe your trip first.',
    analysisOutdated:'Your description changed. Analyze it again or use the new description directly.',
    analysisFields:{destination:'Destination area',journey:'Getting to the destination',localTransport:'Local transport',nights:'Nights',people:'Travelers',budget:'Budget',currency:'Currency',food:'Food preferences',required:'Requirements',preferred:'Preferences',excluded:'Exclusions',reservation:'Booking needs',facilities:'Facilities',daily:'Daily requests',uncertainty:'Needs clarification'},
    formTitle:'Travel basics',
    destLabel:'Destination', destPlaceholder:'Enter a destination',
    startLabel:'Start date', endLabel:'End date',
    originLabel:'Departure area (optional)', originPlaceholder:'Seoul',
    styleLabel:'Travel style',
    prefsLabel:'Describe the trip you want (optional)',
    prefsPlaceholder:'For example: A quiet coastal trip in South Jeolla with my parents. We prefer public transport and would like to try cockles or grilled fish.',
    backpackTitle:'Backpacking recommendations',backpackEnabled:'Use backpacking preferences',backpackFocus:'Destination type',
    backpackTransport:'Getting there',backpackToilet:'Only campsites with mapped toilets',backpackAny:'Any',backpackAllRoutes:'Show both',
    backpackCamp:'Campsites',backpackIsland:'Islands',backpackTransit:'Public transit',backpackWalking:'Walking',backpackDrive:'Driving',
    backpackSites:'Nearby campsites',backpackUnconfirmed:'No campsite meeting your conditions could be confirmed from map data.',
    backpackUnavailable:'Campsite and facility information is temporarily unavailable.',
    backpackYes:'Toilets listed on the map',backpackNo:'No toilets according to the map',backpackUnknown:'Toilets unconfirmed',
    backpackFood:'Food nearby · within 3 km straight-line distance',backpackNoFood:'No nearby restaurants or cafés could be confirmed.',
    backpackBooking:'Availability unconfirmed',backpackCheckBooking:'Check on the official site',backpackCall:'Call the campsite',
    backpackFacilityOfficial:'Toilets listed by the operator',backpackReserveDates:'Check-in and checkout dates',
    backpackFacilityLink:'Check facilities',
    backpackRouteNote:'Check directions in Google Maps. For islands, check ferries, vehicle transport and the final walking leg separately.',
    checkLabel:'Weather · Opening hours · Routes checked automatically',
    btnAI:'Find AI destination ideas →', btnDirect:'Start planning →',
    asideTitle:'Easy trip planning',
    aside1:'01　Choose travel dates',
    aside2:'02　Pick your style or let AI choose',
    aside3:'03　Review destinations and itinerary',
    savedTitle:'Saved itineraries',
    savedEmpty:'No saved trips.',
    savedViewAll:'View all',
    hintTitle:'Start for free',
    hintSub:'Create a travel plan and share it as a link — no sign-up required.',
    scopeLabel:'Destination area', scopeGlobal:'Worldwide', scopeKorea:'Korea', scopeOverseas:'International',
    recTitle:'Destination ideas',
    recMore:'Find other destinations',recNoMore:'No new destinations could be confirmed with the same settings. You can change the settings or try again.',
    foodPhotos:'Regional food photos',attractionPhotos:'Landmark photos',photosLoading:'Looking for photos…',photosMissing:'No photos with a confirmed source were found.',
    photosPartial:'{n} photos with confirmed sources',
    photoCrop:'Cropped',
    recPlanTitle:'Daily itinerary settings',recPlanFirst:'Day starts',recPlanLast:'Day ends',recPlanMode:'Local transport',
    recPlanCount:'Maximum stops per day',recPlanCycle:'Cycling',recPlanInvalid:'Check the daily time window, transport mode and number of stops.',
    recLoading:'AI is finding destinations for your trip…',
    recEmpty:'No destinations matched your conditions. Try changing the search settings.',
    recPartial:'Some destination locations could not be confirmed.',
    recSelect:'Plan this trip',
    recBack:'← Change conditions',
    recForecast:'Forecast for your dates',
    recRain:'Max rain chance',
    recTemp:'Temperature',
    myTripsTitle:'My itineraries', myTripsEmpty:'No itineraries saved.',
    myTripsNew:'New trip',
    myTripsOpen:'Open', myTripsDelete:'Delete',
    creating:'Creating your itinerary…', error:'The request failed.',
    dateError:'Check the travel dates.',
    destError:'Enter a destination.',
    destChoose:'Select the destination from the list.',
    aiSetup:'AI recommendations are not configured. Please enter a destination directly.',
    aiBusy:'Too many requests. Try again shortly.',
    aiQuota:'The daily free AI allowance has been used. Try tomorrow or enter a destination directly.',
    aiTimeout:'The AI request timed out. Please try again.',
    aiError:'AI response unavailable. Please try again.',
    aiGeoError:'Destination location could not be confirmed. Use direct input.',
    weatherBusy:'Too many destination searches. Try again shortly.',
    destEmpty:'No destinations match. Try adding a region or country.',
    campRadius:'Search radius around the destination (km, optional)',
    networkError:'Could not connect to the server.',
    styles:[
      {id:'food',label:'Food & dining'},{id:'rest',label:'Rest & relaxation'},{id:'sightseeing',label:'Sightseeing'},
      {id:'balance',label:'Balanced'},{id:'scenery',label:'Nature & scenery'},{id:'history',label:'History & culture'},
      {id:'experience',label:'Experiences'},{id:'shopping',label:'Shopping'},{id:'photo',label:'Photography'},
      {id:'festival',label:'Festivals & events'},
    ],
  },
};

function t(key) { return L[lang]?.[key] ?? L.ko[key] ?? key; }

// ── Section switching ──────────────────────────────────────────────
function showSection(id) {
  ['sec-home','sec-form','sec-recommend','sec-mytrips','sec-favorites'].forEach(s => {
    byId(s).style.display = s === id ? '' : 'none';
  });
  ['btn-home','btn-mytrips','bottom-home','bottom-mytrips','btn-favorites','bottom-favorites'].forEach(b => byId(b)?.classList.remove('navcurrent'));
  if (id === 'sec-home') {
    byId('btn-home').classList.add('navcurrent');
    byId('bottom-home')?.classList.add('navcurrent');
  } else if (id === 'sec-mytrips') {
    byId('btn-mytrips').classList.add('navcurrent');
    byId('bottom-mytrips')?.classList.add('navcurrent');
  } else if (id==='sec-favorites') {
    byId('btn-favorites').classList.add('navcurrent');
    byId('bottom-favorites').classList.add('navcurrent');
  }
  window.scrollTo(0,0);
}

function showHome() { showSection('sec-home'); }
function showForm() { showSection('sec-form'); }
function openRecommendationForm() {
  setMode(3);
  byId('prefs-input').focus();
}
function showRecommend() { showSection('sec-recommend'); }
function showMyTrips() {
  showSection('sec-mytrips');
  renderMyTrips();
}

let favoriteIds=[];
let favoriteOffset=0;
async function showFavorites() {
  showSection('sec-favorites');
  const status=byId('favorites-status');
  status.textContent=t('favoritesLoading');
  byId('favorites-list').replaceChildren();
  byId('favorites-more').hidden=true;
  try {
    const response=await fetch('/api/favorites',{signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error();
    favoriteIds=await response.json();
    favoriteOffset=0;
    if (!myTrips.length) await loadMyTrips();
    status.textContent=favoriteIds.length?'':t('favoritesEmpty');
    await renderFavoritePage();
  } catch {status.textContent=t('error');}
}

async function renderFavoritePage() {
  const more=byId('favorites-more');
  more.hidden=true;
  const page=favoriteIds.slice(favoriteOffset,favoriteOffset+3);
  favoriteOffset+=page.length;
  const cards=await Promise.all(page.map(async id=>{
    const res=await fetch('/api/maps/place?'+new URLSearchParams({id,lang}),{signal:AbortSignal.timeout(8500)}).catch(()=>null);
    const place=res?.ok?await res.json().catch(()=>null):null;
    const row=document.createElement('article');
    row.className='panel';
    const heading=document.createElement('h2');
    heading.textContent=place?.name ?? t('favoritesUnavailable');
    const picker=document.createElement('select');
    picker.setAttribute('aria-label',t('favoritesSelectTrip'));
    picker.add(new Option(t('favoritesSelectTrip'),''));
    for (const trip of myTrips) picker.add(new Option(trip.destination,trip.id));
    const add=document.createElement('button');
    add.textContent=t('favoritesAdd');
    add.disabled=true;
    picker.addEventListener('change',()=>{add.disabled=!picker.value || !place;});
    add.addEventListener('click',()=>{location.href='/planner#'+new URLSearchParams({id:picker.value,favorite:id});});
    const remove=document.createElement('button');
    remove.textContent=t('favoritesRemove');
    remove.addEventListener('click',async()=>{
      remove.disabled=true;
      try {
        const response=await fetch('/api/favorites',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,saved:false})});
        if (!response.ok) throw new Error();
        favoriteIds=favoriteIds.filter(value=>value!==id);
        favoriteOffset--;
        row.remove();
        if(!favoriteIds.length)byId('favorites-status').textContent=t('favoritesEmpty');
      } catch {byId('favorites-status').textContent=t('error');remove.disabled=false;}
    });
    row.append(heading,picker,add,remove);
    return row;
  }));
  byId('favorites-list').append(...cards);
  more.hidden=favoriteOffset>=favoriteIds.length;
}

// ── Mode switching ─────────────────────────────────────────────────
function selectTravelType(type) {
  const isCamp=type==='autocamp' || type==='backpacking';
  autoTravelType = isCamp?'camping':type;
  autoCampType = isCamp?type:null;
  if (type === 'domestic') document.querySelector('.scope-rb[value="korea"]').checked=true;
  else if (type === 'overseas') document.querySelector('.scope-rb[value="overseas"]').checked=true;
  else if (isCamp) document.querySelector('.scope-rb[value="korea"]').checked=true;
  else document.querySelector('.scope-rb[value="global"]').checked=true;
  renderWizard();
}

function setMode(m) {
  mode = m;
  step=0;
  if (m===0) { autoTravelType=null; autoCampType=null; }
  if (m===3 && !datesEdited) {
    byId('date-start').value='';
    byId('date-end').value='';
  }
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', +btn.dataset.mode === m);
    btn.setAttribute('aria-pressed', String(+btn.dataset.mode === m));
  });
  renderWizard();
  const settings=byId('rec-plan-settings');
  byId(m===2?'direct-plan-settings':'result-plan-settings').append(settings);
  settings.hidden=m!==2;
  settings.open=m===2;
  byId('generate-btn').textContent = m === 2 ? t('btnDirect') : t('btnAI');
  showForm();
}

function renderWizard() {
  const autoSelect=byId('auto-type-select');

  // Mode 0 — 여행 유형 미선택: 타입 선택 화면
  if (mode===0 && autoTravelType===null) {
    autoSelect.style.display='';
    byId('form-title').style.display='none';
    byId('wizard-heading').hidden=true;
    byId('wizard-actions').hidden=true;
    byId('dest-row').style.display='none';
    byId('date-row').style.display='none';
    byId('origin-row').style.display='none';
    byId('scope-row').style.display='none';
    byId('people-row').style.display='none';
    byId('style-row').style.display='none';
    byId('prefs-row').style.display='none';
    byId('backpack-row').hidden=true;
    byId('camping-row').hidden=true;
    byId('narrative-actions').hidden=true;
    byId('wizard-review').hidden=true;
    byId('generate-btn').hidden=true;
    document.querySelector('.checkline').style.display='none';
    byId('form-back-btn').textContent=t('formBack');
    return;
  }

  // Mode 0 — 여행 유형 선택 완료: 간소화된 폼
  if (mode===0) {
    autoSelect.style.display='none';
    byId('form-title').style.display='';
    byId('wizard-heading').hidden=true;
    byId('wizard-actions').hidden=true;
    byId('dest-row').style.display='none';
    byId('date-row').style.display='';
    byId('origin-row').style.display='none';
    byId('scope-row').style.display='none';
    byId('people-row').style.display='';
    const isCampBackpack = autoTravelType==='camping' && autoCampType==='backpacking';
    byId('travel-pattern-option').hidden=isCampBackpack || autoTravelType==='camping' || !Boolean(privateStatus?.username || privateStatus?.email);
    byId('style-row').style.display='none';
    byId('prefs-row').style.display='none';
    byId('backpack-row').hidden=!isCampBackpack;
    const isAutocamp = autoTravelType==='camping' && autoCampType==='autocamp';
    byId('camping-row').hidden=!isAutocamp;
    if (isAutocamp) byId('camping-row').open=true;
    if (isCampBackpack) {
      byId('backpack-row').open=true;
      byId('backpack-options').hidden=false;
      byId('backpack-enabled').closest('label').hidden=true;
    }
    byId('narrative-actions').hidden=true;
    byId('wizard-review').hidden=true;
    byId('generate-btn').hidden=false;
    byId('generate-btn').textContent=t('btnAI');
    document.querySelector('.checkline').style.display='';
    byId('form-back-btn').textContent=t('autoTypeBack');
    return;
  }

  // 기존 모드(1,2,3,4) 처리
  autoSelect.style.display='none';
  byId('form-title').style.display='';
  byId('people-row').style.display='none';
  document.querySelector('.checkline').style.display='';
  byId('form-back-btn').textContent=t('formBack');
  const wizard=[1,3,4,5].includes(mode);
  const basic=!wizard || step===(mode===3?1:0);
  const conditions=!wizard || step===(mode===3?0:1);
  byId('wizard-heading').hidden=!wizard;
  byId('wizard-actions').hidden=!wizard;
  byId('wizard-progress').value=step+1;
  byId('wizard-label').textContent=wizard ? `${step+1} / 3 · ${t('wizardStages')[mode===3 && step<2?1-step:step]}` : '';
  byId('wizard-prev').hidden=step===0;
  byId('wizard-next').hidden=step===2;
  byId('wizard-skip').hidden=mode===3 || !conditions || step===2;
  byId('generate-btn').hidden=wizard && step!==2;
  byId('dest-row').style.display=mode===2?'':'none';
  for(const key of ['date-row','origin-row','scope-row']) {
    byId(key).style.display=basic && (key==='date-row' || mode!==2)?'':'none';
  }
  byId('style-row').style.display=conditions && mode!==2?'':'none';
  byId('prefs-row').style.display=conditions && mode!==2?'':'none';
  byId('backpack-row').hidden=!conditions || mode!==4;
  byId('camping-row').hidden=!conditions || mode!==5;
  byId('backpack-enabled').closest('label').hidden=mode===4;
  byId('backpack-options').hidden=mode!==4 && !byId('backpack-enabled').checked;
  byId('narrative-actions').hidden=mode!==3 || !conditions;
  byId('wizard-review').hidden=!wizard || step!==2;
  if (wizard && step===2) {
    const review=byId('wizard-review');
    review.replaceChildren();
    for(const text of [
      `${byId('date-start').value} – ${byId('date-end').value}`,
      byId('origin-input').value.trim(),
      t({global:'scopeGlobal',korea:'scopeKorea',overseas:'scopeOverseas'}[getScope()]),
      byId('prefs-input').value.trim(),
    ].filter(Boolean)) {
      const line=document.createElement('p');
      line.textContent=text;
      review.append(line);
    }
  }
}

let narrativeDateText='';
let narrativeDateValues={};

function applyNarrativeDates(text,analysis) {
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const [,year,month,day]=text.match(/(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일/u) ?? [];
  const [,iso]=text.match(/\b(\d{4}-\d{2}-\d{2})\b/u) ?? [];
  const valid=date=>date && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date;
  let start=iso;
  if (!start && month) {
    const suffix=`-${month.padStart(2,'0')}-${day.padStart(2,'0')}`;
    const currentYear=Number(today.slice(0,4));
    start=year ? year+suffix : (currentYear+Number(today>currentYear+suffix))+suffix;
  }
  if (!valid(start)) start=valid(analysis?.start)?analysis.start:'';
  const nights=Number(text.match(/(\d{1,2})\s*박/u)?.[1] ?? text.match(/\b(\d{1,2})\s+nights?\b/iu)?.[1] ?? NaN);
  let end=valid(analysis?.end) && analysis.end>=start ? analysis.end : '';
  if (start && Number.isInteger(nights)) end=new Date(Date.parse(start)+nights*86400000).toISOString().slice(0,10);
  const fields={'date-start':start,'date-end':end};
  for (const [id,value] of Object.entries(fields)) {
    const field=byId(id);
    if (!field.value || (narrativeDateText!==text && field.value===narrativeDateValues[id])) {
      field.value=value;
      narrativeDateValues[id]=value;
    }
  }
  narrativeDateText=text;
}

async function moveWizard(delta) {
  clearFormError();
  if (delta>0 && mode===3 && step===0) {
    const text=byId('prefs-input').value.trim();
    applyNarrativeDates(text,analysisText===text?analyzed:null);
    if (text && analysisText!==text && !byId('narrative-analyze').disabled &&
        !byId('date-end').value && /(?:이번|다음|내일|모레|\bnext\b|\bthis weekend\b|\btomorrow\b)/iu.test(text)) {
      const next=byId('wizard-next');
      next.disabled=true;
      try { await analyzeNarrative(10000); }
      finally { next.disabled=false; }
      if (mode!==3 || step!==0 || text!==byId('prefs-input').value.trim()) return;
    }
  }
  const basic=step===(mode===3?1:0);
  const start=byId('date-start').value,end=byId('date-end').value;
  if (delta>0 && basic && (!start || !end || start>end)) return showFormError(t('dateError'));
  step=Math.max(0,Math.min(2,step+delta));
  renderWizard();
}

function renderAnalysisFields() {
  const review=byId('request-review');
  review.replaceChildren();
  if (!analyzed) return;
  for (const [key,title] of Object.entries(t('analysisFields'))) {
    const label=document.createElement('label'),name=document.createElement('span');
    const field=document.createElement(key==='localTransport'?'select':typeof analyzed[key]==='number'?'input':'textarea');
    name.textContent=title;
    if (field.tagName==='SELECT') {
      for (const [value,caption] of [['','backpackAny'],['WALK','backpackWalking'],['TRANSIT','backpackTransit'],['DRIVE','backpackDrive'],['BICYCLE','recPlanCycle']]) {
        field.add(new Option(t(caption),value));
      }
    } else if (field.tagName==='INPUT') {field.type='number';field.min='0';}
    else {field.maxLength=key==='currency'?3:1200;field.rows=2;}
    field.value=typeof analyzed[key]==='number' && !analyzed[key]?'':analyzed[key];
    field.addEventListener('input',()=>{
      analyzed[key]=field.type==='number'?Number(field.value): key==='currency'?field.value.toUpperCase():field.value.trim();
    });
    label.append(name,field);
    review.append(label);
  }
}

async function analyzeNarrative(timeout=35000) {
  if (!Number.isFinite(timeout)) timeout=35000;
  const text=byId('prefs-input').value.trim();
  const info=byId('narrative-status'),button=byId('narrative-analyze');
  if (button.disabled) return;
  if (!text) {info.textContent=t('analysisMissing');return;}
  button.disabled=true;
  info.textContent=t('analyzing');
  try {
    const response=await fetch('/api/travel-request',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,lang}),signal:AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw new Error();
    const result=await response.json();
    if (text!==byId('prefs-input').value.trim()) {info.textContent=t('analysisOutdated');return;}
    analyzed=result;
    analysisText=text;
    if (result.departure) byId('origin-input').value=result.departure;
    if (result.scope) document.querySelector(`.scope-rb[value="${result.scope}"]`).checked=true;
    applyNarrativeDates(text,result);
    renderAnalysisFields();
    info.textContent=t('analysisReady');
  } catch {info.textContent=t('aiError');}
  finally {button.disabled=false;}
}

function confirmedAnalysis() {
  if (mode!==3 || !analyzed || analysisText!==byId('prefs-input').value.trim()) return;
  return {...analyzed,departure:byId('origin-input').value.trim(),scope:getScope(),
    start:byId('date-start').value,end:byId('date-end').value};
}

function applyAnalyzedTripDetails(body,analysis,origin) {
  const {departureTime,returnTime,people,budget,currency}=analysis ?? {};
  if (origin || departureTime || returnTime) body.tripDetails={
    ...(origin?{origin}:{}),...(departureTime?{departureTime}:{}),...(returnTime?{returnTime}:{}),
  };
  if (people>=1 && people<=999 && /^[A-Z]{3}$/.test(currency) && budget>=0 && budget<1e9) {
    body.budget={people,currency,ceiling:budget?String(Math.round(budget*1000)/1000):''};
  }
}

// ── Style chips ────────────────────────────────────────────────────
function buildStyleChips() {
  const container = byId('style-chips');
  const selected = new Set(getSelectedStyles());
  container.innerHTML = t('styles').map(s =>
    `<label class="chip-label"><input type="checkbox" class="chip-cb" value="${esc(s.id)}"${selected.has(s.id) ? ' checked' : ''}><span>${esc(s.label)}</span></label>`
  ).join('');
  const foods=new Set(getSelectedFoods());
  byId('recommend-food-title').textContent=lang==='ko'?'음식 종류':'Food preferences';
  byId('recommend-food-choices').innerHTML=Object.entries(recommendationFoods).map(([id,labels])=>
    `<label class="chip-label"><input type="checkbox" class="food-chip" value="${id}"${foods.has(id)?' checked':''}><span>${labels[lang==='ko'?0:1]}</span></label>`
  ).join('');
}

function getSelectedFoods() {
  return [...document.querySelectorAll('.food-chip:checked')].map(input=>input.value);
}

function getSelectedStyles() {
  return [...document.querySelectorAll('.chip-cb:checked')].map(cb => cb.value);
}

function getScope() {
  return document.querySelector('.scope-rb:checked')?.value ?? 'global';
}

// ── Destination search (mode 2) ────────────────────────────────────
function setupDestSearch() {
  const input = byId('dest-input');
  input.addEventListener('input', () => {
    clearTimeout(destTimer);
    const q = input.value.trim();
    input._selected=null;
    if (q.length < 2) { byId('dest-results').style.display = 'none'; return; }
    destTimer = setTimeout(() => searchDest(q), 400);
  });
  input.addEventListener('blur', () => {
    setTimeout(() => { byId('dest-results').style.display = 'none'; }, 200);
  });
}

async function searchDest(q) {
  destSearchFailure='';
  try {
    const r = await fetch(`/api/destinations?q=${encodeURIComponent(q)}&lang=${lang}`, {signal: AbortSignal.timeout(6000)});
    if (!r.ok) {
      const failure=await r.json().catch(()=>null);
      if (byId('dest-input').value.trim()===q) {
        destSearchFailure=failure?.error==='weatherBusy'?'weatherBusy':'aiGeoError';
        showFormError(t(destSearchFailure));
      }
      return [];
    }
    const results=await r.json();
    if (byId('dest-input').value.trim()!==q) return [];
    destResults=results;
    if (!destResults.length) { byId('dest-results').style.display = 'none'; return []; }
    byId('dest-results').innerHTML = destResults.map((d, i) =>
      `<button type="button" class="dest-result-btn" data-idx="${i}">${esc(d.name)}${d.region ? ' <span class="dr-region">· '+esc(d.region)+'</span>' : ''}</button>`
    ).join('');
    if (results.some(location=>location.adminCode)) {
      const source=document.createElement('a');
      source.href='https://github.com/vuski/admdongkor';
      source.textContent='SGIS · vuski/admdongkor';
      byId('dest-results').append(source);
    }
    byId('dest-results').style.display = 'block';
    byId('dest-results').querySelectorAll('.dest-result-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = destResults[+btn.dataset.idx];
        byId('dest-input').value = d.name;
        byId('dest-input')._selected = d;
        byId('dest-results').style.display = 'none';
      });
    });
    return destResults;
  } catch {
    if (byId('dest-input').value.trim()===q)destSearchFailure='aiGeoError';
    return [];
  }
}

// ── Date defaults ──────────────────────────────────────────────────
function setDefaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(end.getDate() + 2);
  byId('date-start').value = start.toISOString().slice(0, 10);
  byId('date-end').value = end.toISOString().slice(0, 10);
}

// ── Status / Error display ─────────────────────────────────────────
function showFormError(msg) { byId('form-status').textContent = msg; byId('form-status').style.color = '#c0392b'; }
function clearFormError() { byId('form-status').textContent = ''; }
function showFormInfo(msg) { byId('form-status').textContent = msg; byId('form-status').style.color = '#67766e'; }

// ── Generate / Submit ──────────────────────────────────────────────
async function generate() {
  clearFormError();
  const start = byId('date-start').value;
  const end = byId('date-end').value;
  if (!start || !end || start > end) { showFormError(t('dateError')); return; }

  const analysis=confirmedAnalysis();
  const narrativeDirect=analysis?.destination && analyzed?.start && analyzed?.end && !analysis.uncertainty &&
    !/(?:백패킹|빽패킹|오토\s*캠핑|\bbackpacking\b|\bcar camping\b)/iu.test(byId('prefs-input').value);
  if (mode === 2) {
    await createDirectTrip(start, end);
  } else if (narrativeDirect) {
    await createDirectTrip(start,end,analysis);
  } else {
    await fetchSuggestions(start, end);
  }
}

async function createDirectTrip(start, end, analysis) {
  const destInput = byId('dest-input');
  const destName = analysis?.destination ?? destInput.value.trim();
  if (!destName) { showFormError(t('destError')); destInput.focus(); return; }

  const btn = byId('generate-btn');
  btn.disabled = true;
  showFormInfo(t('creating'));

  try {
    clearTimeout(destTimer);
    let locationData = destInput._selected?.name === destName ? destInput._selected : null;
    if (!locationData) {
      const choices=await searchDest(destName);
      const exact=choices.filter(item=>item.name.normalize('NFKC').toLowerCase()===destName.normalize('NFKC').toLowerCase());
      if (exact.length===1) locationData=exact[0];
      else if (!analysis && choices.length===1) locationData=choices[0];
      else if (analysis) {await fetchSuggestions(start,end);return;}
      else {showFormError(t(choices.length?'destChoose':(destSearchFailure || 'destEmpty')));return;}
    }
    const plan=readPlanSettings();
    if (!plan) {showFormError(t('recPlanInvalid'));return;}
    const body = {destination:locationData.name,start,end,stops:[],location:locationData};
    const origin=byId('origin-input').value.trim();
    applyAnalyzedTripDetails(body,analysis,analysis?.departure || origin);
    if (!byId('rec-plan-mode').dataset.userChoice && (origin || (locationData.countryCode && locationData.countryCode!=='KR'))) {
      plan.mode='TRANSIT';
    }
    if (analysis) {
      body.travelPreferences={styles:getSelectedStyles(),foodTypes:getSelectedFoods(),request:byId('prefs-input').value.trim(),analysis};
      if (analysis.localTransport) plan.mode=analysis.localTransport;
    }
    const r = await fetch('/api/trips', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) { showFormError(t('error')); return; }
    const result = await r.json();
    goToPlanner(result,plan);
  } catch { showFormError(t('networkError')); }
  finally { btn.disabled = false; }
}

async function fetchSuggestions(start, end,more=false) {
  const key=JSON.stringify([start,end,more,mode,getScope(),byId('origin-input').value,byId('prefs-input').value]);
  if(pendingSuggestion===key && !suggestController?.signal.aborted)return;
  suggestController?.abort();
  suggestController = new AbortController();
  const activeRequest=suggestController;
  pendingSuggestion=key;
  let destinationLocked=false;
  let moreCamping=false;
  const requestedCampPage=more?campingPage+1:1;
  const requestStarted=performance.now();
  if (!more) suggestedLocations.clear();
  showRecommend();
  byId('rec-status').textContent = t('recLoading');
  const retry=byId('rec-retry');
  retry.hidden=true;
  retry.onclick=()=>fetchSuggestions(start,end,more);
  if (!more) {
    byId('rec-plan-settings').hidden=true;
    byId('rec-grid').replaceChildren();
    byId('rec-camping-notes').replaceChildren();
  }
  byId('rec-more').hidden=true;

  const origin = mode===0 ? '' : (byId('origin-input')?.value?.trim() ?? '');
  const people = mode===0 ? (Number(byId('people-count').value)||2) : 0;
  const peopleText = people>1 ? (lang==='ko'?`${people}명 여행`:`${people} travelers`) : '';
  const isAutoAutocamp = mode===5 || (mode===0 && autoTravelType==='camping' && autoCampType==='autocamp');
  const requiredFacilities=[...byId('camping-facility-chips').querySelectorAll('input:checked')].map(input=>input.value);
  let prefs = mode===0 ? peopleText : (byId('prefs-input')?.value?.trim() ?? '');
  if (isAutoAutocamp) {
    const viewLabels={sea_view:'바다뷰',mountain_view:'마운틴뷰',forest:'숲속',valley:'계곡',lake_view:'호수뷰',riverside:'강변',island:'섬',sunrise_sunset:'일출·일몰',stargazing:'별보기'};
    const moodLabels={quiet:'조용한',family:'가족',no_kids:'노키즈',solo:'혼자',couple:'커플',pet_friendly:'반려동물',healing:'힐링',wide_spacing:'넓은간격',private_site:'독립사이트',hidden_gem:'숨은명소',budget:'가성비',good_facilities:'시설좋은'};
    const facilityLabels={private_toilet:'개별화장실',private_shower:'개별샤워실',electricity:'전기',bbq:'바비큐',water_tap:'개별수도',car_access:'차량옆주차',store:'매점',wifi:'와이파이'};
    const checkedViews=[...byId('camping-view-chips').querySelectorAll('input:checked')].map(cb=>viewLabels[cb.value]??cb.value);
    const checkedMoods=[...byId('camping-mood-chips').querySelectorAll('input:checked')].map(cb=>moodLabels[cb.value]??cb.value);
    const checkedFacilities=[...byId('camping-facility-chips').querySelectorAll('input:checked')].map(cb=>facilityLabels[cb.value]??cb.value);
    const campConditions=[
      ...(checkedViews.length?[`전망: ${checkedViews.join(', ')}`]:[]),
      ...(checkedMoods.length?[`분위기: ${checkedMoods.join(', ')}`]:[]),
      ...(checkedFacilities.length?[`편의시설: ${checkedFacilities.join(', ')}`]:[]),
    ];
    const condText=campConditions.length?` (${campConditions.join(' / ')})` :'';
    prefs=(lang==='ko'?`오토캠핑 추천${condText}${peopleText?`, ${peopleText}`:''}`:
      `Auto-camping recommendation${condText}${people>1?`, ${people} people`:''}`);
  }
  const styles = mode===0 ? [] : getSelectedStyles();
  const foodTypes=mode===0 ? [] : getSelectedFoods();
  const isAutoBackpack = mode===0 && (autoTravelType==='backpacking' || (autoTravelType==='camping' && autoCampType==='backpacking'));
  const radiusKm=Number(byId(isAutoAutocamp?'autocamp-radius':'backpack-radius')?.value);
  const range=radiusKm>=1 && radiusKm<=60?{radiusKm}:{};
  const backpacking=(mode===4 || isAutoBackpack) ? {
    focus:byId('backpack-focus').value,
    transport:byId('backpack-transport').value,
    toilet:byId('backpack-toilet').checked,
    ...range,
    ...(byId('backpack-difficulty')?.value && byId('backpack-difficulty').value!=='any' ? {difficulty:byId('backpack-difficulty').value} : {}),
    ...(byId('backpack-ferry')?.value && byId('backpack-ferry').value!=='any' ? {ferry:byId('backpack-ferry').value} : {}),
    ...(byId('backpack-legal')?.checked ? {legalOnly:true} : {}),
  } : isAutoAutocamp?{kind:'autocamp',focus:'camp_site',transport:'driving',toilet:false,requiredFacilities,...range,
    requiredViews:[...byId('camping-view-chips').querySelectorAll('input:checked')].map(input=>input.value)}:
    mode===3 && /(?:백패킹|빽패킹|\bbackpacking\b)/iu.test(prefs) && !/(?:백패킹|빽패킹)\s*(?:제외|말고|없이)|\b(?:no|without)\s+backpacking\b/iu.test(prefs)
      ? {focus:/(?:섬\s*만|\bislands?\s+only\b)/iu.test(prefs)?'island':'any',transport:'any',toilet:false}:null;
  const analysis=confirmedAnalysis();
  const historyKey='dh-rec-history:'+JSON.stringify([mode,getScope(),autoTravelType,autoCampType,origin,prefs,styles,foodTypes,backpacking]);
  const fixedDestination=Boolean(analysis?.destination || /(?:만\s*(?:추천|검색|여행)|only\b)/iu.test(prefs));
  const historyScope=getScope();
  const recentHistoryKey=!fixedDestination && !backpacking ? `dh-city-rec-history:${historyScope}` : '';
  if (!more && !fixedDestination) {
    try {
      const legacy=recentHistoryKey ? JSON.parse(localStorage.getItem(`dh-food-rec-history:${historyScope}`) ?? '[]') : [];
      const recent=recentHistoryKey ? JSON.parse(localStorage.getItem(recentHistoryKey) ?? '[]') : [];
      const merged=new Map([...legacy,...JSON.parse(sessionStorage.getItem(historyKey) ?? '[]'),...recent]);
      for(const [id,name] of [...merged].slice(-12)) suggestedLocations.set(id,name);
    } catch {}
  }

  try {
    const r = await fetch('/api/suggestions', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        start, end, lang, deferForecast:true,
        scope: getScope(), origin, preferences: prefs,
        exclude:[...suggestedLocations.values()].slice(-25),excludeLocationIds:[...suggestedLocations.keys()].slice(-200),
        mode: mode === 0 ? 'auto' : 'custom',
        ...(mode===0 && !backpacking && !byId('travel-pattern-option').hidden && byId('use-travel-pattern').checked
          ? {useTravelPattern:true} : {}),
        ...(backpacking?{backpacking,...(requestedCampPage>1?{campingPage:requestedCampPage}:{})}:{}),
        ...(analysis?{analysis}:{}),
        ...(styles.length || foodTypes.length ? {travelPreferences: {styles, ...(foodTypes.length?{foodTypes}:{})}} : {}),
      }),
      signal: AbortSignal.any([activeRequest.signal, AbortSignal.timeout(60000)]),
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      const serverToKey = {freeAiSetup:'aiSetup', aiSetup:'aiSetup', aiBusy:'aiBusy', aiQuota:'aiQuota', aiTimeout:'aiTimeout', aiGeoError:'aiGeoError',
        recommendationPlacesUnavailable:'recommendationPlacesUnavailable',fixedDestinationUnavailable:'aiGeoError'};
      const key = serverToKey[e.error] ?? (r.status===504?'aiTimeout':'aiError');
      byId('rec-status').textContent = e.error==='fixedDestinationUnavailable'
        ? (lang==='ko'?'지정한 목적지를 확인하지 못했습니다. 지역명이나 국내·해외 설정을 확인해 주세요.':'The specified destination could not be verified. Check its name and the travel region.')
        : t(key);
      retry.hidden=r.status<500 && r.status!==429;
      return;
    }
    const data = await r.json().catch(()=>null);
    if (activeRequest.signal.aborted) return;
    const received=data?.candidates ?? data;
    if (!Array.isArray(received)) {
      byId('rec-status').textContent=t('aiError');
      retry.hidden=false;
      return;
    }
    destinationLocked=data.fixedDestination===true;
    moreCamping=Boolean(data.campingHasMore);
    if (data.campingPage) campingPage=data.campingPage;
    if (destinationLocked) suggestedLocations.clear();
    const next=received.filter(candidate=>candidate?.location && !suggestedLocations.has(candidate.location.id));
    if (more && !next.length && !data.campingNotes?.length) {
      byId('rec-status').textContent=t('recNoMore');
      return;
    }
    candidates=next;
    for (const candidate of candidates) suggestedLocations.set(candidate.location.id,candidate.location.name);
    if (!fixedDestination && !data.fixedDestination) {
      try {
        const recent=JSON.stringify([...suggestedLocations].slice(-25));
        sessionStorage.setItem(historyKey,recent);
        if (recentHistoryKey) localStorage.setItem(recentHistoryKey,recent);
      }
      catch {}
    }
    byId('rec-plan-settings').hidden=!candidates.length && !data.campingNotes?.some(item=>item.backpacking.unverifiedSites?.some(site=>!isAutocampMode() || site.vehicleVerified));
    byId('rec-plan-settings').open=!byId('rec-plan-settings').hidden;
    if (backpacking?.transport==='driving') byId('rec-plan-mode').value='DRIVE';
    if (backpacking?.transport==='transit') byId('rec-plan-mode').value='TRANSIT';
    if (!backpacking && getScope()==='overseas' && !byId('rec-plan-mode').dataset.userChoice) byId('rec-plan-mode').value='TRANSIT';
    if (analysis?.localTransport && backpacking?.kind!=='autocamp') byId('rec-plan-mode').value=analysis.localTransport;
    if (data.aiUnavailable) {
      byId('rec-status').textContent=lang==='ko'?'AI 추천을 가져오지 못해 공식 자료에서 확인한 후보를 표시합니다.':'AI recommendations are unavailable. Showing candidates from official sources.';
      retry.hidden=false;
    } else if (data.incomplete) byId('rec-status').textContent = t('recPartial');
    else byId('rec-status').textContent = '';
    renderCandidates(start, end,Boolean(data.campingNotes?.length));
    const campingNotes=data.campingNotes ?? [];
    byId('rec-camping-notes').innerHTML=campingNotes.map(({location,backpacking:data},index)=>
      `<section class="panel"><h3>${esc(location.name)}</h3>${renderBackpacking(data,location,start,end,index)}</section>`
    ).join('');
    for (const button of byId('rec-camping-notes').querySelectorAll('[data-camp-note]')) {
      const entry=campingNotes[Number(button.dataset.campNote)];
      const site=entry.backpacking.unverifiedSites[Number(button.dataset.campSite)];
      button.addEventListener('click',()=>selectCandidate(0,start,end,{candidate:entry,site,button}));
    }
    performance.measure('travel-suggestions-first-result',{start:requestStarted,end:performance.now()});
    for (const candidate of candidates) {
      if (!candidate.forecast) void loadCardForecast(candidate,start,end,activeRequest.signal);
    }
  } catch (err) {
    if (activeRequest.signal.aborted) return;
    byId('rec-status').textContent = t(err.name==='TimeoutError'?'aiTimeout':err instanceof TypeError?'networkError':'aiError');
    retry.hidden=false;
  } finally {
    if (activeRequest===suggestController) pendingSuggestion=null;
    if (activeRequest===suggestController && !activeRequest.signal.aborted) {
      void refreshAiUsage(lang);
      byId('rec-more').hidden=!moreCamping && (destinationLocked || !suggestedLocations.size);
      byId('rec-more').textContent=moreCamping?(lang==='ko'?'다른 캠핑장 보기':'More campsites'):t('recMore');
    }
  }
}

function renderCandidates(start, end,hasCampingNotes=false) {
  galleryObserver?.disconnect();
  galleryObserver=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      galleryObserver.unobserve(entry.target);
      void renderCandidateGallery(entry.target,candidates[Number(entry.target.dataset.index)]);
    }
  },{rootMargin:'180px'});
  if (!candidates.length) {
    byId('rec-grid').innerHTML = `<p class="muted">${hasCampingNotes?(lang==='ko'?'모든 필수 조건이 확인된 야영장은 없습니다. 아래에서 후보별 확인 항목을 볼 수 있습니다.':'No campsite has every requirement verified. Review the outstanding checks below.'):t('recEmpty')}</p>`;
    return;
  }
  const nights = Math.round((new Date(end) - new Date(start)) / 86400000);
  const durationText = nights === 0 ? (lang === 'ko' ? '당일치기' : 'Day trip') :
    lang === 'ko' ? `${nights}박 ${nights+1}일` : `${nights} night${nights>1?'s':''}`;
  byId('rec-grid').innerHTML = candidates.map((c, i) => {
    const loc = c.location ?? c;
    const reason = c.reason ?? '';
    const galleries=[c.photoKind,c.extraPhotoKind].filter(kind=>kind==='food' || kind==='attraction');
    const forecast = c.forecast;
    const region=loc.region || (/^[A-Z]{2}$/.test(loc.countryCode ?? '') ?
      new Intl.DisplayNames([lang],{type:'region'}).of(loc.countryCode) : '');
    const tempStr = forecast?.minC != null && forecast?.maxC != null
      ? `${Math.round(forecast.minC)}°–${Math.round(forecast.maxC)}°C`
      : '';
    const rainStr = forecast?.maxRainChance != null ? `${Math.round(forecast.maxRainChance)}%` : '';
    return `
    <div class="rec-card">
      <div class="rec-body">
        <h2 class="rec-name">${esc(loc.name)}</h2>
        ${region ? `<p class="rec-region muted">${esc(region)}</p>` : ''}
        ${galleries.map(kind=>`<div class="rec-photo-gallery" data-index="${i}" data-kind="${kind}"></div>`).join('')}
        ${reason ? `<p class="rec-reason">${esc(reason)}</p>` : ''}
        ${Object.entries(c.placesByPurpose ?? {}).map(([purpose,places])=>places.length?`<section>
          <h3>${esc(t('verifiedPurpose')[purpose] ?? '')}</h3><ul>${places.map(place=>`<li>${esc(place.name)}</li>`).join('')}</ul>
        </section>`:'').join('')}
        ${c.backpacking ? renderBackpacking(c.backpacking,loc,start,end) : ''}
        <p class="rec-weather" data-forecast-index="${i}"${tempStr || rainStr?'':' hidden'}><small>${tempStr ? '🌡 '+tempStr : ''}${tempStr && rainStr ? ' · ' : ''}${rainStr ? '☔ '+rainStr : ''}</small></p>
        <p class="rec-duration muted"><small>${durationText}</small></p>
        <div class="rec-video" id="rec-video-${i}"></div>
        ${c.backpacking?.sites?.length?`<label>${lang==='ko'?'일정에 넣을 야영장':'Campsite for your itinerary'}<select class="rec-campsite">${c.backpacking.sites.map((site,index)=>`<option value="${index}">${esc(site.name)}</option>`).join('')}</select></label>`:''}
        <button class="primary rec-select-btn" data-idx="${i}"${c.backpacking && c.backpacking.status!=='found'?' disabled':''}>${t('recSelect')}</button>
      </div>
    </div>`;
  }).join('');
  byId('rec-grid').querySelectorAll('.rec-select-btn').forEach(btn => {
    btn.addEventListener('click', () => selectCandidate(+btn.dataset.idx, start, end));
  });
  byId('rec-grid').querySelectorAll('.rec-photo-gallery').forEach(gallery=>galleryObserver.observe(gallery));
  candidates.forEach((c,i) => void loadCardVideo(c.location ?? c, i));
}

async function loadCardForecast(candidate,start,end,signal) {
  const {latitude,longitude,timezone}=candidate.location;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !timezone) return;
  const target=document.querySelector(`[data-forecast-index="${candidates.indexOf(candidate)}"]`);
  if (!target) return;
  const params=new URLSearchParams({lat:latitude,lon:longitude,tz:timezone,start,end});
  try {
    const response=await fetch('/api/forecast?'+params,{signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});
    if (!response.ok || signal.aborted || !target.isConnected) return;
    const {hourly}=await response.json();
    const temperatures=hourly.map(hour=>hour.temperature_2m).filter(Number.isFinite);
    const rain=hourly.map(hour=>hour.precipitation_probability).filter(Number.isFinite);
    const values=[
      temperatures.length ? '🌡 '+Math.round(Math.min(...temperatures))+'°–'+Math.round(Math.max(...temperatures))+'°C' : '',
      rain.length ? '☔ '+Math.round(Math.max(...rain))+'%' : '',
    ].filter(Boolean);
    if (values.length) {
      target.querySelector('small').textContent=values.join(' · ');
      target.hidden=false;
    }
  } catch {}
}

async function loadCardVideo(loc, idx) {
  const container = byId(`rec-video-${idx}`);
  if (!container) return;
  try {
    const params = new URLSearchParams({name: loc.name, lang});
    const r = await fetch('/api/video?'+params, {signal: AbortSignal.timeout(8000)});
    if (!r.ok || !container.isConnected) return;
    const data = await r.json();
    if (!data?.videoId || !container.isConnected) return;
    const a = document.createElement('a');
    a.href = `https://www.youtube.com/watch?v=${encodeURIComponent(data.videoId)}`;
    a.target = '_blank'; a.rel = 'noopener';
    a.className = 'rec-video-link';
    a.textContent = `▶ ${data.title ?? (lang==='ko'?'여행 영상 보기':'Watch travel video')}`;
    container.appendChild(a);
  } catch {}
}

async function renderCandidateGallery(gallery,candidate) {
  const kind=gallery.dataset.kind;
  const title=document.createElement('h3');
  const status=document.createElement('p');
  title.textContent=t(kind==='food'?'foodPhotos':'attractionPhotos');
  status.className='photo-status';
  status.textContent=t('photosLoading');
  gallery.append(title,status);
  try {
    const {latitude,longitude}=candidate.location;
    const response=await fetch('/api/destination-photos',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(23000),
      body:JSON.stringify({topics:kind===candidate.photoKind?candidate.photoTopics ?? []:[],kind,lang,latitude,longitude}),
    });
    if (!response.ok) throw new Error();
    const photos=await response.json();
    if (!gallery.isConnected) return;
    const showStatus=()=>{
      const count=gallery.querySelectorAll('figure').length;
      status.hidden=count>=4;
      status.textContent=count?t('photosPartial').replace('{n}',String(count)):t('photosMissing');
    };
    for(const photo of photos) {
      const figure=document.createElement('figure');
      const link=document.createElement('a');
      const image=document.createElement('img');
      const caption=document.createElement('figcaption');
      link.href=photo.source;link.target='_blank';link.rel='noopener';
      image.src=photo.image;image.alt=photo.title;image.loading='lazy';image.decoding='async';
      caption.append([photo.title,photo.author].filter(Boolean).join(' · ')+' · ');
      if (photo.licenseUrl) {
        const license=document.createElement('a');
        license.href=photo.licenseUrl;license.target='_blank';license.rel='noopener';license.textContent=photo.license;
        caption.append(license);
      } else caption.append(photo.license);
      caption.append(' · '+t('photoCrop'));
      image.addEventListener('error',()=>{
        if (photo.original && image.src!==photo.original) {
          image.src=photo.original;
          return;
        }
        figure.remove();
        showStatus();
      });
      link.append(image);figure.append(link,caption);gallery.append(figure);
    }
    showStatus();
  } catch {status.textContent=t('photosMissing');}
}

function renderBackpacking(data,location,start,end,noteIndex) {
  const routeMode=isAutocampMode()?'driving':byId('backpack-transport').value;
  const origin=byId('origin-input').value.trim();
  const routes=place=>['transit','walking','driving'].filter(mode=>routeMode==='any' ||
    (routeMode==='transit' && mode!=='driving') || routeMode===mode).map(mode=>{
    const destination=Number.isFinite(place.latitude) && Number.isFinite(place.longitude) ?
      `${place.latitude},${place.longitude}` : [place.name,place.address].filter(Boolean).join(' ');
    const params=new URLSearchParams({api:'1',destination,travelmode:mode});
    if (origin) params.set('origin',origin);
    const key={transit:'backpackTransit',walking:'backpackWalking',driving:'backpackDrive'}[mode];
    return `<a href="https://www.google.com/maps/dir/?${esc(params)}" target="_blank" rel="noopener">${t(key)}</a>`;
  }).join(' · ');
  if (data.status!=='found') {
    const labels=lang==='ko'?{mountain:'산·트레일',difficulty:'도보 난이도',ferry:'배편',vehicle:'차량 진입',toilet:'화장실'}:
      {mountain:'Mountain or trail',difficulty:'Walking difficulty',ferry:'Ferry',vehicle:'Vehicle access',toilet:'Toilets'};
    for (const input of byId('camping-row').querySelectorAll('input[type=checkbox]')) labels[input.value]=input.nextElementSibling.textContent;
    const sites=data.unverifiedSites ?? [];
    return sites.length?`<ul>${sites.map((site,index)=>`<li>
      <a href="${esc(site.source)}" target="_blank" rel="noopener">${esc(site.name===location.name ? (site.sourceLabel ?? 'OpenStreetMap') : site.name)}</a>
      ${site.address?`<p>${esc(site.address)}</p>`:''}
      <p>${site.missing?.length?`${lang==='ko'?'확인 필요':'To verify'} · ${esc(site.missing.map(key=>labels[key] ?? key).join(', '))}`:t('unverifiedCamp')}</p>
      ${site.booking?.url?`<a href="${esc(site.booking.url)}" target="_blank" rel="noopener">${t('backpackCheckBooking')}</a>`:''}
      ${noteIndex!==undefined && (!isAutocampMode() || site.vehicleVerified) && Number.isSafeInteger(location.id)?`<p><button type="button" data-camp-note="${noteIndex}" data-camp-site="${index}">${lang==='ko'?'미확인 조건을 남기고 일정 만들기':'Plan with unverified conditions noted'}</button></p>`:''}
      <p>${routes(site)}</p></li>`).join('')}</ul>`:`<p>${t(data.status==='unavailable'?'backpackUnavailable':'backpackUnconfirmed')}</p><p>${routes(location)}</p>`;
  }
  return `<section><h3>${t('backpackSites')}</h3>${data.sites.map(site=>`
    <div class="backpack-site">
      <a href="${esc(site.source)}" target="_blank" rel="noopener">${esc(site.name)} · ${esc(site.sourceLabel ?? 'OpenStreetMap')}</a>
      ${site.vehicleVerified?`<p>${lang==='ko'?'공식 자동차 야영지':'Official drive-in campsites'}</p>`:''}
      ${site.price?`<p>${lang==='ko'?'공식 요금(주중 / 주말·성수기)':'Published rate (weekday / weekend or peak)'} · ${[site.price.weekday,site.price.peak].map(amount=>new Intl.NumberFormat(lang,{style:'currency',currency:'KRW'}).format(amount)).join(' / ')}</p>`:''}
      <p>${t(site.toilets==='yes'?(site.sourceLabel?'backpackFacilityOfficial':'backpackYes'):site.toilets==='no'?'backpackNo':'backpackUnknown')}</p>
      ${site.facilitySource?`<a href="${esc(site.facilitySource)}" target="_blank" rel="noopener">${t('backpackFacilityLink')}</a>`:''}
      <p>${t('backpackBooking')} · ${t('backpackReserveDates')} ${esc(start)} ~ ${esc(end)}</p>
      ${site.booking?.url?`<a href="${esc(site.booking.url)}" target="_blank" rel="noopener">${t('backpackCheckBooking')}</a>`:''}
      ${site.phone&&/^[\d+ -]+$/.test(site.phone)?`<a href="tel:${esc(site.phone.replaceAll(' ',''))}">${t('backpackCall')} ${esc(site.phone)}</a>`:''}
      <p>${t(site.food?.length?'backpackFood':'backpackNoFood')}</p>
      ${site.food?.length?`<ul>${site.food.map(food=>`<li><a href="${esc(food.source)}" target="_blank" rel="noopener">${esc(food.name)}</a> · ${new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(food.km)} km</li>`).join('')}</ul>`:''}
      <p>${routes(site)}</p>
    </div>`).join('')}<p>${t('backpackRouteNote')}</p></section>`;
}

function isAutocampMode() {
  return mode===5 || (mode===0 && autoTravelType==='camping' && autoCampType==='autocamp');
}

function readPlanSettings() {
  const first=byId('rec-plan-first').value,last=byId('rec-plan-last').value;
  const mode=byId('rec-plan-mode').value,limit=Number(byId('rec-plan-count').value);
  return first && last && first<last && mode && Number.isInteger(limit) && limit>=1 && limit<=5 ?
    {first,last,mode,limit} : null;
}

async function selectCandidate(idx, start, end, selectedCamp) {
  const c = selectedCamp?.candidate ?? candidates[idx];
  if (isAutocampMode() && !selectedCamp?.site && !c?.backpacking?.sites?.length) {
    byId('rec-status').textContent=t('backpackUnconfirmed');
    return;
  }
  const loc = c.location ?? c;
  const btn = selectedCamp?.button ?? byId('rec-grid').querySelectorAll('.rec-select-btn')[idx];
  const siteIndex=Number(btn?.closest('.rec-card')?.querySelector('.rec-campsite')?.value ?? 0);
  const site=selectedCamp?.site ?? c.backpacking?.sites?.[siteIndex];
  const plan=readPlanSettings();
  if (!plan) {
    byId('rec-status').textContent=t('recPlanInvalid');
    byId('rec-plan-settings').open=true;
    byId('rec-plan-first').focus();
    return;
  }
  if (btn) btn.disabled = true;
  byId('rec-status').textContent = t('creating');

  try {
    const body = {
      destination: site?.name ?? loc.name, start, end, stops: [],
      location: { id: loc.id, name: loc.name, region: loc.region ?? '', latitude: loc.latitude, longitude: loc.longitude,
        timezone: loc.timezone,adminCode:loc.adminCode,countryCode:loc.countryCode },
    };
    const styles=getSelectedStyles();
    const foodTypes=mode===0 ? [] : getSelectedFoods();
    const origin=byId('origin-input').value.trim();
    const request=byId('prefs-input').value.trim();
    const analysis=confirmedAnalysis();
    const transport=isAutocampMode()?'driving':byId('backpack-transport').value;
    if (site) {
      if (Number.isFinite(site.latitude) && Number.isFinite(site.longitude)) Object.assign(body.location,{latitude:site.latitude,longitude:site.longitude});
      const notes=[site.address,site.source,site.booking?.url,lang==='ko'?'예약 가능 여부는 공식 예약처에서 확인하세요.':'Confirm availability with the operator.'].filter(Boolean).join('\n');
      const position=Number.isFinite(site.latitude) && Number.isFinite(site.longitude)?{latitude:site.latitude,longitude:site.longitude}:{};
      const campingStop=(date,officialTime,proposedTime,duration,kind,ko,en)=>{
        const time=officialTime || proposedTime;
        const [hour,minute]=time.split(':').map(Number);
        const endMinute=hour*60+minute+duration;
        const endTime=`${String(Math.floor(endMinute/60)).padStart(2,'0')}:${String(endMinute%60).padStart(2,'0')}`;
        body.stops.push({name:`${site.name} · ${lang==='ko'?ko:en}`,date,time,endTime,activityKind:kind,protection:'fixed',...position,
          notes:[notes,officialTime?'':lang==='ko'?'계획용 임시 시간입니다. 운영자의 입·퇴실 시간을 확인해 주세요.':'Proposed time. Confirm check-in or check-out with the operator.'].filter(Boolean).join('\n')});
      };
      campingStop(start,site.checkIn,'15:00',60,'camp_setup','도착 및 설치','Arrival and setup');
      if (end>start) campingStop(end,site.checkOut,'11:00',30,'camp_checkout','정리 및 출발','Pack up and depart');
      if (transport==='driving') plan.mode='DRIVE';
      if (transport==='transit') plan.mode='TRANSIT';
      plan.camping=true;
      plan.journeyKind=isAutocampMode()?'autocamp':'backpacking';
      plan.campName=site.name;
      plan.campNeedsCheck=Boolean(selectedCamp);
    }
    if (styles.length || foodTypes.length || request || analysis || (c.backpacking && transport!=='any')) {
      body.travelPreferences={styles,request,...(analysis?{analysis}:{}),...(foodTypes.length?{foodTypes}:{}),
        ...(c.backpacking && transport!=='any'?{transport:[transport==='driving'?'car':'public']}:{}),
      };
    }
    if (mode===0 && autoTravelType) {
      const people=Number(byId('people-count')?.value)||2;
      const typeNames={ko:{domestic:'국내 여행',overseas:'해외 여행',camping:'캠핑 여행'},
        en:{domestic:'domestic trip',overseas:'international trip',camping:'camping trip'}};
      const campSubLabel=autoCampType==='autocamp'?(lang==='ko'?'오토캠핑':'auto-camping'):autoCampType==='backpacking'?(lang==='ko'?'백패킹':'backpacking'):'';
      const typeName=((typeNames[lang]??typeNames.ko)[autoTravelType]??'')+(campSubLabel?` (${campSubLabel})` : '');
      const peopleStr=people>1?(lang==='ko'?`, ${people}명`:`, ${people} people`):'';
      body.travelPreferences={...(body.travelPreferences??{}),request:[typeName+peopleStr,request].filter(Boolean).join('\n')};
    }
    applyAnalyzedTripDetails(body,analysis,origin);
    const r = await fetch('/api/trips', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) { byId('rec-status').textContent = t('error'); if (btn) btn.disabled = false; return; }
    const result = await r.json();
    goToPlanner(result,plan);
  } catch { byId('rec-status').textContent = t('networkError'); if (btn) btn.disabled = false; }
}

function goToPlanner(result,plan) {
  const params = new URLSearchParams({id: result.id});
  if (result.key) params.set('key', result.key);
  if (plan) {
    sessionStorage.setItem('draft-selection:'+result.id,JSON.stringify(plan));
    params.set('view','itinerary');
  }
  location.href = '/planner#' + params.toString();
}

for (const id of ['link-planner','bottom-planner']) {
  byId(id).addEventListener('click',event=>{
    if (mode!==2 || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const field=byId('dest-input');
    const destination=field.value.trim();
    if (!destination) return;
    const location=field._selected?.name===destination?field._selected:null;
    try {
      sessionStorage.setItem('dh-direct-planner',JSON.stringify({
        destination,location,start:byId('date-start').value,end:byId('date-end').value,plan:readPlanSettings(),
      }));
    } catch {return;}
    event.preventDefault();
    window.location.href='/planner#direct-draft';
  });
}

// ── My trips ───────────────────────────────────────────────────────
async function loadMyTrips() {
  try {
    const r = await fetch('/api/my-trips', {cache: 'no-store', signal: AbortSignal.timeout(8000)});
    if (r.ok) {
      myTrips = await r.json();
      renderSavedPreview();
      renderMyTrips();
    }
  } catch {}
}

function renderSavedPreview() {
  if (!myTrips.length) { byId('saved-preview').style.display = 'none'; return; }
  byId('saved-preview').style.display = '';
  const max = 3;
  byId('saved-preview-list').innerHTML = myTrips.slice(0, max).map(trip => `
    <div class="saved-item">
      <a href="/planner#id=${esc(trip.id)}" class="saved-link">${esc(trip.destination)}</a>
      <small class="muted">${esc(trip.start)} ~ ${esc(trip.end)}</small>
    </div>`).join('');
}

function renderMyTrips() {
  const list = byId('mytrips-list');
  if (!myTrips.length) { list.innerHTML = `<p class="muted">${t('myTripsEmpty')}</p>`; return; }
  const fmt = d => d ? new Intl.DateTimeFormat(lang, {month:'short', day:'numeric', year:'numeric'}).format(new Date(d+'T00:00:00')) : d;
  list.innerHTML = myTrips.map(trip => `
    <div class="trip-row" data-id="${esc(trip.id)}">
      <div class="trip-info">
        <div class="trip-dest">${esc(trip.destination)}</div>
        <div class="trip-dates muted">${fmt(trip.start)} ~ ${fmt(trip.end)}</div>
      </div>
      <div class="trip-actions">
        <a href="/planner#id=${esc(trip.id)}" class="primary trip-open-btn">${t('myTripsOpen')}</a>
        <button class="trip-delete-btn secondary" data-id="${esc(trip.id)}">${t('myTripsDelete')}</button>
      </div>
    </div>`).join('');
  const rows=[...list.querySelectorAll('.trip-row')];
  addTripBulkDelete(list,myTrips.map((trip,index)=>({id:trip.id,name:trip.destination,row:rows[index]})),{
    lang,onDeleted(ids){
      const removed=new Set(ids);
      myTrips=myTrips.filter(trip=>!removed.has(trip.id));
      renderSavedPreview();
      if (!myTrips.length) {
        const empty=document.createElement('p');
        empty.className='muted';
        empty.textContent=t('myTripsEmpty');
        list.append(empty);
      }
    },
  });
}

async function deleteTrip(id) {
  if (!id) return;
  try {
    const r = await fetch(`/api/trips/${encodeURIComponent(id)}`, {method:'DELETE', signal: AbortSignal.timeout(8000)});
    if (r.ok) {
      myTrips = myTrips.filter(t => t.id !== id);
      renderMyTrips();
      renderSavedPreview();
    }
  } catch {}
}

// ── Auth / Logout ──────────────────────────────────────────────────
async function loadStatus() {
  try {
    const r = await fetch('/api/private-status', {cache: 'no-store', signal: AbortSignal.timeout(6000)});
    if (r.ok) {
      privateStatus = await r.json();
      updateAuthUI();
      if (privateStatus.username || privateStatus.email) loadMyTrips();
    }
  } catch {}
}

function updateAuthUI() {
  byId('admin-link').hidden=!privateStatus?.admin;
  byId('travel-pattern-option').hidden=autoTravelType==='camping' || !Boolean(privateStatus?.username || privateStatus?.email);
  const logoutBtn = byId('logout-btn');
  if (privateStatus?.enabled) {
    logoutBtn.style.display = '';
  } else {
    logoutBtn.style.display = 'none';
  }
}

async function doLogout() {
  await fetch('/api/private-logout', {method: 'POST'}).catch(() => {});
  sessionStorage.removeItem('wta-s');
  location.href = '/';
}

// ── Language toggle ────────────────────────────────────────────────
function toggleLang() {
  lang = lang === 'ko' ? 'en' : 'ko';
  localStorage.setItem('trip-language', lang);
  applyLang();
}

function applyLang() {
  void refreshAiUsage(lang);
  document.documentElement.lang = lang;
  for(const label of document.querySelectorAll('[data-i18n="campRadius"]'))label.textContent=t('campRadius');
  byId('btn-home').textContent = t('navHome');
  byId('btn-recommend').textContent = t('navRecommend');
  byId('link-planner').textContent = t('navPlanner');
  byId('btn-mytrips').textContent = t('navMyTrips');
  byId('bottom-home').querySelector('span').textContent = t('navHome');
  byId('bottom-recommend').querySelector('span').textContent = t('shortRecommend');
  byId('bottom-planner').querySelector('span').textContent = t('shortPlanner');
  byId('bottom-mytrips').querySelector('span').textContent = t('shortSaved');
  byId('logout-btn').textContent = t('logout');
  byId('admin-link').textContent=t('adminLink');
  byId('btn-favorites').textContent=t('favoritesTitle');
  byId('bottom-favorites').querySelector('span').textContent=t('favoritesShort');
  byId('favorites-title').textContent=t('favoritesTitle');
  byId('favorites-more').textContent=t('favoritesMore');
  byId('lang-btn').textContent = t('langToggle');
  byId('hero-title').textContent = t('heroTitle');
  byId('hero-sub').textContent = t('heroSub');
  byId('eyebrow').textContent = t('eyebrow');
  document.querySelectorAll('.mode-btn').forEach(btn => {
    const m = +btn.dataset.mode;
    btn.querySelector('.mode-title').textContent = t(`mode${m}title`);
    btn.querySelector('.mode-sub').textContent = t(`mode${m}sub`);
  });
  byId('auto-type-title').textContent=t('autoTypeTitle');
  byId('auto-type-name-domestic').textContent=t('autoTypeDomestic');
  byId('auto-type-sub-domestic').textContent=t('autoTypeDomesticSub');
  byId('auto-type-name-overseas').textContent=t('autoTypeOverseas');
  byId('auto-type-sub-overseas').textContent=t('autoTypeOverseasSub');
  byId('auto-type-name-camping').textContent=t('mode5title');
  byId('auto-type-sub-camping').textContent=t('mode5sub');
  byId('auto-type-name-backpacking').textContent=t('mode4title');
  byId('auto-type-sub-backpacking').textContent=t('mode4sub');
  for (const [theme,mode] of [['backpack',4],['autocamp',5]]) {
    const card=document.querySelector(`.theme-card[data-theme="${theme}"]`);
    card.querySelector('.theme-title').textContent=t(`mode${mode}title`);
    card.querySelector('.theme-sub').textContent=t(`mode${mode}sub`);
  }
  byId('camping-view-title').textContent=t('campingViewTitle');
  byId('camping-mood-title').textContent=t('campingMoodTitle');
  byId('people-label').textContent=t('peopleLabelAuto');
  byId('travel-pattern-label').textContent=lang==='ko'?'저장한 일정 취향 반영':'Use preferences from saved trips';
  byId('form-title').textContent = t('formTitle');
  byId('dest-label').textContent = t('destLabel');
  byId('dest-input').placeholder = t('destPlaceholder');
  byId('start-label').textContent = t('startLabel');
  byId('end-label').textContent = t('endLabel');
  byId('origin-label').textContent = t('originLabel');
  byId('origin-input').placeholder = t('originPlaceholder');
  byId('scope-label').textContent = t('scopeLabel');
  const scopeKeys = {global:'scopeGlobal', korea:'scopeKorea', overseas:'scopeOverseas'};
  document.querySelectorAll('.scope-opt[data-scope]').forEach(opt => {
    opt.querySelector('span').textContent = t(scopeKeys[opt.dataset.scope]);
  });
  byId('style-label').textContent = t('styleLabel');
  byId('prefs-label').textContent = t('prefsLabel');
  byId('prefs-input').placeholder = t('prefsPlaceholder');
  byId('wizard-prev').textContent=t('wizardPrev');
  byId('wizard-next').textContent=t('wizardNext');
  byId('wizard-skip').textContent=t('wizardSkip');
  byId('narrative-analyze').textContent=t('analyze');
  byId('rec-retry').textContent=lang==='ko'?'다시 시도':'Try again';
  for (const [id,key] of [['title','Title'],['enabled-label','Enabled'],['focus-label','Focus'],['transport-label','Transport'],['toilet-label','Toilet']]) {
    byId('backpack-'+id).textContent=t('backpack'+key);
  }
  for (const [id,keys] of [['focus',{any:'Any',camp_site:'Camp',island:'Island'}],['transport',{any:'AllRoutes',transit:'Transit',driving:'Drive'}]]) {
    for (const option of byId('backpack-'+id).options) {
      const key=keys[option.value];
      if (key) option.textContent=t('backpack'+key);
      else if (option.value==='mountain') option.textContent=lang==='ko'?'산·트레일 위주':'Mountains and trails';
    }
  }
  byId('check-label').textContent = t('checkLabel');
  byId('generate-btn').textContent = mode === 2 ? t('btnDirect') : t('btnAI');
  byId('aside-title').textContent = t('asideTitle');
  byId('aside-step1').textContent = t('aside1');
  byId('aside-step2').textContent = t('aside2');
  byId('aside-step3').textContent = t('aside3');
  byId('saved-title').textContent = t('savedTitle');
  byId('saved-view-all').textContent = t('savedViewAll');
  byId('rec-title').textContent = t('recTitle');
  byId('rec-more').textContent=t('recMore');
  for (const [id,key] of [['title','Title'],['first-label','First'],['last-label','Last'],['mode-label','Mode'],['count-label','Count']]) {
    byId('rec-plan-'+id).textContent=t('recPlan'+key);
  }
  ['backpackWalking','backpackTransit','backpackDrive','recPlanCycle'].forEach((key,index)=>{
    byId('rec-plan-mode').options[index].textContent=t(key);
  });
  byId('rec-back-btn').textContent = t('recBack');
  byId('mytrips-title').textContent = t('myTripsTitle');
  byId('mytrips-new-btn').textContent = t('myTripsNew');
  buildStyleChips();
  renderAnalysisFields();
  renderWizard();
}

// ── Init ───────────────────────────────────────────────────────────
(async function init() {
  // If hash has id=, redirect to planner
  if (location.hash && new URLSearchParams(location.hash.slice(1)).get('id')) {
    location.replace('/planner' + location.hash);
    return;
  }

  byId('btn-home').addEventListener('click', showHome);
  byId('btn-recommend').addEventListener('click', openRecommendationForm);
  byId('btn-favorites').addEventListener('click',showFavorites);
  byId('bottom-favorites').addEventListener('click',showFavorites);
  byId('favorites-more').addEventListener('click',renderFavoritePage);
  byId('rec-plan-mode').addEventListener('change',event=>{event.target.dataset.userChoice='true';});
  byId('btn-mytrips').addEventListener('click', showMyTrips);
  byId('logout-btn').addEventListener('click', doLogout);
  byId('lang-btn').addEventListener('click', toggleLang);
  byId('bottom-home')?.addEventListener('click', showHome);
  byId('bottom-mytrips')?.addEventListener('click', showMyTrips);
  byId('bottom-recommend').addEventListener('click', openRecommendationForm);
  byId('rec-back-btn').addEventListener('click', () => { suggestController?.abort(); showForm(); });
  byId('rec-more').addEventListener('click',()=>fetchSuggestions(byId('date-start').value,byId('date-end').value,true));
  byId('generate-btn').addEventListener('click', generate);
  byId('backpack-enabled').addEventListener('change',event=>{byId('backpack-options').hidden=!event.target.checked;});
  byId('narrative-analyze').addEventListener('click',analyzeNarrative);
  byId('wizard-prev').addEventListener('click',()=>moveWizard(-1));
  byId('wizard-next').addEventListener('click',()=>moveWizard(1));
  byId('wizard-skip').addEventListener('click',()=>moveWizard(1));
  for(const field of ['date-start','date-end']) byId(field).addEventListener('input',()=>{datesEdited=true;});
  byId('mytrips-new-btn').addEventListener('click', showHome);
  byId('saved-view-all').addEventListener('click', showMyTrips);
  byId('mytrips-list').addEventListener('click', e => {
    const btn = e.target.closest('.trip-delete-btn');
    if (btn) deleteTrip(btn.dataset.id);
  });
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = +btn.dataset.mode;
      setMode(m);
      if (m===4) {
        byId('backpack-row').open=true;
        byId('backpack-options').hidden=false;
      }
    });
  });

  document.querySelectorAll('.theme-card').forEach(card => {
    card.addEventListener('click', () => {
      const theme = card.dataset.theme;
      if (theme === 'backpack') {
        setMode(4);
        byId('backpack-row').open=true;
      } else if (theme === 'autocamp') {
        setMode(5);
        byId('camping-row').open=true;
      } else if (theme === 'food') {
        setMode(1);
        const foodChip = document.querySelector('.chip-cb[value="food"]');
        if (foodChip) { foodChip.checked = true; }
      } else if (theme === 'healing') {
        setMode(1);
        const restChip = document.querySelector('.chip-cb[value="rest"]');
        if (restChip) { restChip.checked = true; }
      }
    });
  });

  byId('form-back-btn').addEventListener('click', () => {
    if (mode===0 && autoTravelType!==null) { autoTravelType=null; autoCampType=null; renderWizard(); }
    else showHome();
  });

  document.querySelectorAll('.auto-type-card').forEach(card => {
    card.addEventListener('click', () => selectTravelType(card.dataset.type));
  });

  byId('home-story-btn').addEventListener('click', () => {
    const text = byId('home-story').value.trim();
    if (!text) { byId('home-story').focus(); return; }
    setMode(3);
    byId('prefs-input').value = text;
    void analyzeNarrative();
  });

  setDefaultDates();
  buildStyleChips();
  setupDestSearch();
  applyLang();
  mode = 0;
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', +btn.dataset.mode === 0);
    btn.setAttribute('aria-pressed', String(+btn.dataset.mode === 0));
  });
  renderWizard();
  showHome();

  await loadStatus();
})();
