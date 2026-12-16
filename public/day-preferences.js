export const slotNames=['breakfast','morning','lunch','afternoon','dinner','evening'];
export const meals=['breakfast','lunch','dinner'];
export const recommendationFoods={
  bbq:['고기구이','Barbecue'],
  korean_restaurant:['한식','Korean food'],
  sashimi_restaurant:['회','Sashimi'],
  seafood_restaurant:['해산물','Seafood'],
  japanese_restaurant:['일식','Japanese food'],
  chinese_restaurant:['중식','Chinese food'],
};
export const parseRecommendationFoods=value=>Array.isArray(value) &&
  value.length<=Object.keys(recommendationFoods).length &&
  value.every(item=>typeof item==='string' && Object.hasOwn(recommendationFoods,item))
  ? [...new Set(value)] : null;

// R14.1 — food categories (all existing keys preserved for backward compatibility)
export const nutrition={
  // existing
  breakfast_restaurant:['아침 식당','Breakfast restaurant'],
  korean_restaurant:['한식','Korean restaurant'],
  japanese_restaurant:['일식','Japanese restaurant'],
  chinese_restaurant:['중식','Chinese restaurant'],
  italian_restaurant:['이탈리아식','Italian restaurant'],
  french_restaurant:['프랑스식','French restaurant'],
  indian_restaurant:['인도식','Indian restaurant'],
  thai_restaurant:['태국식','Thai restaurant'],
  vietnamese_restaurant:['베트남식','Vietnamese restaurant'],
  seafood_restaurant:['해산물','Seafood restaurant'],
  vegetarian_restaurant:['채식 식당','Vegetarian restaurant'],
  bakery:['베이커리','Bakery'],
  // R14.1 — cuisine
  local_food:['현지 로컬','Local food'],
  western_restaurant:['양식','Western restaurant'],
  southeast_asian_restaurant:['동남아식','Southeast Asian'],
  middle_eastern_restaurant:['중동식','Middle Eastern'],
  european_restaurant:['유럽식','European restaurant'],
  latin_restaurant:['남미식','Latin American'],
  fusion_restaurant:['퓨전','Fusion restaurant'],
  // R14.1 — dish type
  bbq:['고기구이','BBQ/Grill'],
  sushi_restaurant:['초밥','Sushi restaurant'],
  sashimi_restaurant:['회','Sashimi restaurant'],
  soup_restaurant:['국밥·탕','Soup restaurant'],
  noodle_restaurant:['면 요리','Noodle restaurant'],
  jjigae_restaurant:['찌개·전골','Korean stew'],
  steak_restaurant:['스테이크','Steak restaurant'],
  pasta_restaurant:['파스타','Pasta restaurant'],
  pizza_restaurant:['피자','Pizza restaurant'],
  buffet_restaurant:['뷔페','Buffet restaurant'],
  street_food:['길거리 음식','Street food'],
  local_specialty_restaurant:['특산물 식당','Local specialty'],
  // R14.1 — restaurant type
  local_dining:['현지인 맛집','Local dining'],
  famous_restaurant:['유명 맛집','Famous restaurant'],
  hidden_gem_restaurant:['숨은 맛집','Hidden gem'],
  old_restaurant:['노포','Long-established'],
  budget_restaurant:['가성비 식당','Budget dining'],
  fine_dining:['고급 식당','Fine dining'],
  market_restaurant:['전통시장 음식','Traditional market food'],
  michelin_restaurant:['미쉐린 맛집','Michelin restaurant'],
  view_restaurant:['전망 맛집','View restaurant'],
  // R14.1 — café & dessert
  traditional_teahouse:['전통 찻집','Traditional teahouse'],
  ocean_view_cafe:['오션뷰 카페','Ocean view café'],
  atmosphere_cafe:['분위기 카페','Atmosphere café'],
  famous_local_cafe:['현지 유명 카페','Famous local café'],
};

// R14.2 — activity categories (all existing keys preserved for backward compatibility)
export const tripActivityKinds=['departure','travel','sightseeing','experience','meal','shopping','camp_checkin','camp_setup','camp_cooking','rest','sleep','lodging_checkin','lodging_checkout','camp_checkout','return'];

export async function refreshAiUsage(lang) {
  const view=document.getElementById('ai-usage');
  if (!view) return;
  const ko=lang==='ko';
  const gauge=view.querySelector('progress');
  const label=view.querySelector('summary span');
  const detail=view.querySelector('small');
  const request={};
  view.aiUsageRequest=request;
  clearTimeout(view.aiUsageResetTimer);
  view.hidden=false;
  gauge.hidden=true;
  label.textContent=ko?'AI 사용량':'AI usage';
  detail.textContent=ko?'사용량 확인 중…':'Checking usage…';
  view.ontoggle=null;
  try {
    const response=await fetch('/api/ai-usage',{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if (view.aiUsageRequest!==request) return;
    if (response.status===401) {view.hidden=true;return;}
    if (response.status!==200) throw new Error('AI usage unavailable');
    const usage=await response.json();
    if (view.aiUsageRequest!==request) return;
    if (![usage.used,usage.operatingLimit,usage.remaining].every(Number.isFinite) || usage.operatingLimit<=0) throw new Error('Invalid AI usage');
    const number=new Intl.NumberFormat(lang);
    const reset=new Intl.DateTimeFormat(lang,{hour:'2-digit',minute:'2-digit',timeZoneName:'short'}).format(new Date(usage.resetAt));
    gauge.max=usage.operatingLimit;
    gauge.value=usage.used;
    gauge.setAttribute('aria-label',ko?'오늘 AI 사용량':'AI usage today');
    detail.textContent=ko?`오늘 ${number.format(usage.used)} / ${number.format(usage.operatingLimit)} Neurons 사용·예약 · 잔여 ${number.format(usage.remaining)} · 초기화 ${reset}`:
      `${number.format(usage.used)} / ${number.format(usage.operatingLimit)} Neurons used or reserved today · ${number.format(usage.remaining)} left · Resets ${reset}`;
    label.textContent='AI';
    gauge.hidden=false;
    const delay=Date.parse(usage.resetAt)-Date.now();
    if (delay>0 && delay<=86400000) view.aiUsageResetTimer=setTimeout(()=>void refreshAiUsage(lang),delay+1000);
  } catch {
    if (view.aiUsageRequest!==request) return;
    detail.textContent=ko?'사용량을 조회할 수 없습니다. 닫았다 다시 열면 재시도합니다.':'Usage unavailable. Close and reopen to retry.';
    view.ontoggle=()=>{if(view.open) void refreshAiUsage(lang);};
  }
}
export const activities={
  tourist_attraction:['관광 명소','Tourist attraction'],
  // existing
  museum:['박물관','Museum'],
  art_gallery:['미술관','Art gallery'],
  historical_place:['역사 유적','Historical place'],
  cultural_center:['문화 시설','Cultural center'],
  park:['공원','Park'],
  hiking_area:['하이킹','Hiking area'],
  botanical_garden:['수목원','Botanical garden'],
  aquarium:['수족관','Aquarium'],
  spa:['스파','Spa'],
  cafe:['카페','Café'],
  shopping_mall:['쇼핑몰','Shopping mall'],
  market:['시장','Market'],
  supermarket:['마트·장보기','Grocery shopping'],
  food_shop:['식재료 구매','Food and provisions'],
  observation_deck:['전망대','Observation deck'],
  performing_arts_theater:['공연장','Performing arts theater'],
  // R14.2 — rest
  hot_spring:['온천','Hot spring'],
  massage:['마사지','Massage'],
  resort:['리조트','Resort'],
  walk:['산책','Walk'],
  beach_rest:['해변 휴식','Beach relaxation'],
  forest:['숲 산책','Forest walk'],
  // R14.2 — tourism
  famous_landmark:['유명 명소','Famous landmark'],
  hidden_attraction:['숨은 명소','Hidden attraction'],
  // R14.2 — nature
  beach:['바다','Beach/Sea'],
  mountain:['산','Mountain'],
  valley_stream:['계곡','Valley/Stream'],
  waterfall:['폭포','Waterfall'],
  lake:['호수','Lake'],
  island:['섬','Island'],
  // R14.2 — experience
  fishing:['낚시','Fishing'],
  leisure_activity:['레저 활동','Leisure activity'],
  cruise:['유람선','Cruise'],
  cable_car:['케이블카','Cable car'],
  farm_experience:['농촌 체험','Farm experience'],
  // R14.2 — shopping
  outlet:['아울렛','Outlet'],
  night_market:['야시장','Night market'],
  souvenir_shop:['기념품점','Souvenir shop'],
  // R14.2 — seasonal
  cherry_blossom:['벚꽃','Cherry blossom'],
  fall_foliage:['단풍','Fall foliage'],
  snow_scene:['설경','Snow scene'],
  swimming:['해수욕','Swimming'],
  flower_festival:['꽃축제','Flower festival'],
  // R14.2 — night
  night_view:['야경','Night view'],
  night_drive:['드라이브','Night drive'],
  // R14.2 — photo
  sunrise_spot:['일출','Sunrise spot'],
  sunset_spot:['일몰','Sunset spot'],
  scenic_view:['풍경','Scenic view'],
  architecture_view:['건축물','Architecture'],
};

// R14.3 — hierarchical group definitions for UI (expand/collapse, search, reset)
export const nutritionGroups=[
  {id:'cuisine',label:['요리 유형','Cuisine'],keys:['local_food','korean_restaurant','japanese_restaurant','chinese_restaurant','italian_restaurant','french_restaurant','western_restaurant','southeast_asian_restaurant','indian_restaurant','thai_restaurant','vietnamese_restaurant','middle_eastern_restaurant','european_restaurant','latin_restaurant','fusion_restaurant']},
  {id:'dish',label:['메뉴 종류','Dish type'],keys:['bbq','seafood_restaurant','sashimi_restaurant','sushi_restaurant','soup_restaurant','noodle_restaurant','jjigae_restaurant','steak_restaurant','pasta_restaurant','pizza_restaurant','buffet_restaurant','street_food','local_specialty_restaurant']},
  {id:'type',label:['식당 유형','Restaurant type'],keys:['local_dining','famous_restaurant','hidden_gem_restaurant','old_restaurant','budget_restaurant','fine_dining','market_restaurant','michelin_restaurant','view_restaurant']},
  {id:'cafe',label:['카페·디저트','Café & dessert'],keys:['bakery','traditional_teahouse','ocean_view_cafe','atmosphere_cafe','famous_local_cafe']},
  {id:'special',label:['특별 조건','Special options'],keys:['breakfast_restaurant','vegetarian_restaurant']},
];

export const activityGroups=[
  {id:'rest',label:['휴식','Rest'],keys:['hot_spring','spa','massage','resort','cafe','walk','beach_rest','forest','park']},
  {id:'tourism',label:['관광','Tourism'],keys:['tourist_attraction','historical_place','cultural_center','museum','art_gallery','famous_landmark','hidden_attraction','observation_deck']},
  {id:'nature',label:['자연','Nature'],keys:['beach','mountain','valley_stream','waterfall','lake','island','botanical_garden','hiking_area','aquarium']},
  {id:'experience',label:['체험','Experience'],keys:['fishing','leisure_activity','cruise','cable_car','farm_experience']},
  {id:'shopping',label:['쇼핑','Shopping'],keys:['supermarket','food_shop','market','shopping_mall','outlet','night_market','souvenir_shop']},
  {id:'seasonal',label:['계절','Seasonal'],keys:['cherry_blossom','fall_foliage','snow_scene','swimming','flower_festival']},
  {id:'night',label:['야간','Night'],keys:['night_view','performing_arts_theater','night_drive']},
  {id:'photo',label:['사진','Photo'],keys:['sunrise_spot','sunset_spot','scenic_view','architecture_view']},
];

export const choicesForSlot=slot=>meals.includes(slot)?nutrition:activities;
export function scheduledChoices(slots,limit) {
  if (!slots || slotNames.some(slot=>!['select','skip','free','transit'].includes(slots[slot]?.kind))) return null;
  const selected=slotNames.filter(slot=>slots[slot].kind==='select').map(slot=>[slot,slots[slot]]);
  return selected.length && selected.length<=limit && selected.every(([,rule])=>rule.choices.length===1 && rule.first && rule.last)?selected:null;
}
export const groupsForSlot=slot=>meals.includes(slot)?nutritionGroups:activityGroups;
export const slotLabels={
  breakfast:['아침 식사','Breakfast'],morning:['오전 활동','Morning activity'],lunch:['점심 식사','Lunch'],
  afternoon:['오후 활동','Afternoon activity'],dinner:['저녁 식사','Dinner'],evening:['야간 활동','Evening activity'],
};
export const dayModes=['WALK','DRIVE','BICYCLE','TRANSIT'];
export const dayStyles={
  balanced:['균형','Balanced'],food:['미식 중심','Food focused'],relax:['휴식 중심','Relaxed'],
  culture:['문화 중심','Culture focused'],nature:['자연 중심','Nature focused'],
};
export const isCalendarDate=value=>typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const time=value=>typeof value==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export function parseDayProfile(profile,{complete=false}={}) {
  if (!profile || typeof profile!=='object' || !isCalendarDate(profile.date) ||
      !['',...dayModes].includes(profile.mode) || !['',...Object.keys(dayStyles)].includes(profile.style) ||
      typeof profile.preferences!=='string' || profile.preferences.length>1200 ||
      !Number.isInteger(profile.limit) || profile.limit<0 || profile.limit>8 ||
      ![profile.first,profile.last].every(value=>value==='' || time(value)) ||
      (profile.first && profile.last && profile.first>=profile.last) ||
      !profile.slots || typeof profile.slots!=='object' || Object.keys(profile.slots).some(slot=>!slotNames.includes(slot))) {
    return null;
  }
  if (complete && (!profile.first || !profile.last || !profile.mode || !profile.limit)) return null;
  const slots={};
  for (const slot of slotNames) {
    const rule=profile.slots[slot];
    if (!rule) continue;
    if (!['auto','select','skip','free','transit'].includes(rule.kind) ||
        (meals.includes(slot) && ['free','transit'].includes(rule.kind)) ||
        ![rule.first,rule.last].every(value=>value==='' || time(value)) ||
        (rule.first && rule.last && rule.first>=rule.last) ||
        !Array.isArray(rule.choices) || rule.choices.length>Object.keys(choicesForSlot(slot)).length ||
        rule.choices.some(choice=>!Object.hasOwn(choicesForSlot(slot),choice)) ||
        typeof rule.fixed!=='boolean') return null;
    if (complete && ((rule.kind==='select' && !rule.choices.length) || Boolean(rule.first)!==Boolean(rule.last) ||
        (rule.first && (rule.first<profile.first || rule.last>profile.last)) ||
        (['skip','free','transit'].includes(rule.kind) && rule.kind!=='skip' && !rule.first))) return null;
    slots[slot]={kind:rule.kind,choices:[...new Set(rule.choices)],
      first:rule.first,last:rule.last,fixed:rule.fixed};
  }
  const windows=Object.entries(slots).filter(([,rule])=>rule.kind!=='skip' && rule.first && rule.last).map(([,rule])=>rule);
  windows.sort((a,b)=>a.first.localeCompare(b.first));
  if (complete && windows.some((rule,index)=>index && windows[index-1].last>rule.first)) return null;
  return {date:profile.date,first:profile.first,last:profile.last,mode:profile.mode,style:profile.style,
    limit:Math.min(profile.limit,5),preferences:profile.preferences,slots};
}
export function summarizeJourneyQuality({start,end,days,savedDates=[],budget}) {
  const result={};
  const dates=new Set(savedDates.filter(date=>start<=date && date<=end));
  const drafts=days.filter(({date})=>start<=date && date<=end);
  for (const {date,quality} of drafts) if (quality?.['Q-01']==='pass') dates.add(date);
  const count=(Date.parse(end)-Date.parse(start))/86400000+1;
  result['Q-01']=dates.size===count?'pass':'fail';
  for (let number=2;number<=8;number++) {
    const key='Q-0'+number;
    const values=drafts.map(day=>day.quality?.[key] ?? 'unverified');
    result[key]=values.includes('fail')?'fail':
      new Set(drafts.map(day=>day.date)).size<count || values.includes('unverified')?'unverified':
      values.every(state=>state==='not_applicable')?'not_applicable':'pass';
  }
  result['Q-09']=budget?.over?'fail':budget?.hasCeiling?'unverified':'not_applicable';
  return result;
}
