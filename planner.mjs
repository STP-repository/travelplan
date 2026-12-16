import { fault } from './faults.mjs';
import { officialPlace,officialPlanningMatches,officialPlanningNames } from './official-travel.mjs';
import { activities, choicesForSlot, dayStyles, meals, nutrition, scheduledChoices, slotNames } from './public/day-preferences.js';
import { matchesExcludedCuisine,recommendationPurpose } from './recommendation-purpose.mjs';
import { mergePlaceCandidates,placeFitsActivity,samePlace } from './korean-places.mjs';

const foodTypes=new Set(['restaurant','meal_takeaway','fast_food_restaurant','cafe','food_court',...Object.keys(nutrition)]);
const activityTypes=new Set(['attraction','tourist_attraction','national_park','amusement_park','zoo',...Object.keys(activities).filter(type=>type!=='cafe')]);
const phases=['outbound','stay','return'];
const phaseTasks=['departure','travel','lodging_checkin','lodging_checkout','camp_checkin','camp_setup','camp_checkout','camp_cooking','shopping','sightseeing','experience','meal','rest','sleep','return'];
const localActivities=['camp_cooking','rest','sleep'];
const plannedMinutes={breakfast:40,lunch:60,dinner:65,cafe:40,park:45,beach:60,museum:90,
  cultural_center:80,historical_place:75,tourist_attraction:70,market:60,shopping_mall:90,
  supermarket:30,food_shop:30,amusement_park:150};

export async function designJourney(request,input,signal) {
  const korean=input.lang==='ko';
  const camping=['autocamp','backpacking'].includes(input.kind);
  const program={
    source:'program',
    outbound:{focus:korean?'출발과 현지 도착':'Departure and arrival',tasks:['departure','travel',camping?'camp_setup':'sightseeing']},
    stay:{focus:korean?'현지 방문과 휴식':'Local visits and rest',tasks:['sightseeing','rest']},
    return:{focus:korean?'정리와 귀가':'Checkout and return',tasks:[camping?'camp_checkout':'travel','return']},
  };
  if (!camping && input.start!==input.end) {
    program.outbound.tasks.push('meal','lodging_checkin');
    program.stay.tasks.push('meal','sleep');
    program.return.tasks.unshift('lodging_checkout','meal');
  }
  program.days=(input.dateProfiles?.length?input.dateProfiles:Array.from({
    length:Math.min(366,1+(Date.parse(input.end)-Date.parse(input.start))/86400000),
  },(_,index)=>({date:new Date(Date.parse(input.start)+86400000*index).toISOString().slice(0,10)}))).map(({date})=>{
    const role=input.start===input.end?'day_trip':date===input.start?'outbound':date===input.end?'return':'stay';
    return {date,role,...program[role==='day_trip'?'outbound':role],
      ...(role==='day_trip'?{tasks:['departure','travel','sightseeing','meal','rest','return']}:{}),blocks:[]};
  });
  if (!camping) return program;
  if (input.preferences==='' && input.dateProfiles?.every(day=>!day.preferences?.trim())) return program;
  const phase={type:'object',additionalProperties:false,required:['focus','tasks'],properties:{
    focus:{type:'string'},tasks:{type:'array',maxItems:7,items:{type:'string',enum:phaseTasks}},
  }};
  const day={type:'object',additionalProperties:false,required:['date','focus','tasks','blocks'],properties:{...phase.properties,
    date:{type:'string'},blocks:{type:'array',maxItems:3,items:{type:'object',additionalProperties:false,
      required:['kind','start','minutes'],properties:{kind:{type:'string',enum:localActivities},start:{type:'string'},minutes:{type:'integer'}}}},
  }};
  const properties=Object.fromEntries(phases.map(key=>[key,phase]));
  if (input.dateProfiles?.length) properties.days={type:'array',minItems:input.dateProfiles.length,maxItems:input.dateProfiles.length,items:day};
  const plan=await request({name:'travel_overview',input,signal,schema:{type:'object',additionalProperties:false,required:Object.keys(properties),properties},instructions:
      'Design the whole trip before daily search. Link departure, travel, overnight stays and return. Respect stated dates, transport, budget, excluded activities, named base, and each date profile. For supplied dates give distinct concise goals and ordered tasks. Propose local time and duration only for activities at an already chosen base, or a flexible rest block; do not add sleep if hours or lodging are unknown. Include cooking only when appropriate, at a time chosen for that day. Do not claim any service, access, price, hours or booking is verified.'}).catch(error=>{
        if(signal?.aborted)throw error;
        return null;
      });
  const parsed=parseJourneyDesign(plan);
  if (input.dateProfiles?.length && (!parsed?.days || parsed.days.length!==input.dateProfiles.length ||
      parsed.days.some((entry,index)=>entry.date!==input.dateProfiles[index].date))) return program;
  return parsed ?? program;
}

export function parseJourneyDesign(plan) {
  if (!plan || typeof plan!=='object') return null;
  const result={};
  if (plan.source==='program') result.source='program';
  for (const key of phases) {
    const entry=plan[key];
    if (!entry || typeof entry.focus!=='string' || !entry.focus.trim() || entry.focus.length>180 ||
        !Array.isArray(entry.tasks) || entry.tasks.length>7 || entry.tasks.some(task=>!phaseTasks.includes(task))) return null;
    result[key]={focus:entry.focus.trim(),tasks:[...new Set(entry.tasks)]};
  }
  if (plan.days!==undefined) {
    if (!Array.isArray(plan.days) || !plan.days.length || plan.days.length>7) return null;
    const dates=new Set();
    result.days=[];
    for (const day of plan.days) {
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(day?.date) || dates.has(day.date) || typeof day.focus!=='string' ||
          !day.focus.trim() || day.focus.length>180 || !Array.isArray(day.tasks) || day.tasks.length>7 ||
          day.tasks.some(task=>!phaseTasks.includes(task)) || !Array.isArray(day.blocks) || day.blocks.length>3 ||
          day.blocks.some(block=>!block || !localActivities.includes(block.kind) || !day.tasks.includes(block.kind) ||
            !planTime(block.start) || !Number.isInteger(block.minutes) || block.minutes<15 || block.minutes>480)) return null;
      dates.add(day.date);
      result.days.push({date:day.date,...(['day_trip',...phases].includes(day.role)?{role:day.role}:{}),
        focus:day.focus.trim(),tasks:[...new Set(day.tasks)],
        blocks:day.blocks.map(({kind,start,minutes})=>({kind,start,minutes}))});
    }
  }
  return result;
}
const snackFood=/(?:분식|떡볶이|김밥|붕어빵|bunsik|tteokbokki|gimbap|kimbap)/iu;

const minute = value => Number(value.slice(0,2))*60+Number(value.slice(3));
const formatPlanTime=value=>`${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
export const planTime = value => typeof value==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const dayMinutes=1440;
const week=7*dayMinutes;
const normalize = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const schema={
  type:'object',additionalProperties:false,required:['visits'],
  properties:{visits:{type:'array',minItems:1,maxItems:5,items:{
    type:'object',additionalProperties:false,required:['time','endTime','query'],
    properties:{time:{type:'string'},endTime:{type:'string'},query:{type:'string'}},
  }}},
};

const profileSchema={
  ...schema,
  properties:{visits:{...schema.properties.visits,items:{
    ...schema.properties.visits.items,
    required:['time','endTime','query','slot','choice'],
    properties:{...schema.properties.visits.items.properties,slot:{type:'string',enum:slotNames},choice:{type:'string'}},
  }}},
};
export function rulesForProfile(profile) {
  if (!profile) return;
  return Object.fromEntries(slotNames.map(slot=>[slot,profile.slots[slot] ?? {kind:'auto',choices:[],first:'',last:'',fixed:false}]));
}

function pointTime(point) {
  if (!point || !Number.isInteger(point.hour) || point.hour<0 || point.hour>23 ||
      !Number.isInteger(point.minute) || point.minute<0 || point.minute>59) return null;
  return point.hour*60+point.minute;
}
function weeklyPoint(point) {
  const time=pointTime(point);
  return time!==null && Number.isInteger(point.day) && point.day>=0 && point.day<=6 ? point.day*dayMinutes+time : null;
}
function datedPoint(point) {
  const time=pointTime(point);
  const {year,month,day}=point?.date ?? {};
  if (time===null || !Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  const date=[String(year).padStart(4,'0'),String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
  const stamp=Date.parse(date);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10)===date ? stamp/60000+time : null;
}
export function openingStatus(place,date,start,end,today) {
  const days=(Date.parse(date)-Date.parse(today))/86400000;
  if (days>=0 && days<=6 && Array.isArray(place.current)) {
    const base=Date.parse(date)/60000;
    const known=place.current.some(period=> {
      const open=datedPoint(period?.open),close=datedPoint(period?.close);
      return open!==null && close!==null && open<=base+start && base+end<=close;
    });
    if (known) return 'datedHours';
    if (!place.current.length || place.current.every(p=>datedPoint(p?.open)!==null && datedPoint(p?.close)!==null)) return null;
  }
  if (!Array.isArray(place.regular)) return null;
  const base=new Date(date).getUTCDay()*dayMinutes;
  const known=place.regular.some(period=>{
    const open=weeklyPoint(period?.open), close=weeklyPoint(period?.close);
    if (open===0 && period.close==null && place.regular.length===1) return true;
    if (open===null || close===null || open===close) return false;
    const endOfPeriod=close<open ? close+week : close;
    return [base,base+week].some(day=>open<=day+start && day+end<=endOfPeriod);
  });
  return known ? 'usualHours' : null;
}

const recoverySchema={type:'object',additionalProperties:false,required:['searches'],properties:{searches:{
  type:'array',maxItems:2,items:{type:'object',additionalProperties:false,required:['index','query','tool'],properties:{
    index:{type:'integer'},query:{type:'string'},tool:{type:'string',enum:['place_search','typed_search','open_map']},
  }},
}}};

export function makePlanner(maps,request,openMaps=maps) {
  return async function plan(input,signal,timing) {
    const {location,date,first,last,preferences:datePreferences,globalPreferences='',limit,mode,lang,exclude,profile}=input;
    const preferences=[...new Set([globalPreferences.trim(),datePreferences.trim()].filter(Boolean))].join('\n');
    const edgeActivities=(input.edgeTravel ?? []).flatMap(({kind,time,route})=>{
      if (!Number.isFinite(route?.seconds) || route.seconds<0) return [];
      const duration=Math.max(1,Math.ceil(route.seconds/60));
      if(input.journey?.maxTravelHours && duration>input.journey.maxTravelHours*60)return [];
      const endpoint=minute(time);
      const start=kind==='departure'?endpoint:endpoint-duration;
      const end=kind==='departure'?endpoint+duration:endpoint;
      if(start<0 || end>=1440)return [];
      return [{date,time:formatPlanTime(start),endTime:formatPlanTime(end),activityKind:kind,
        name:kind==='departure'?(lang==='ko'?'출발 및 이동':'Departure and travel'):(lang==='ko'?'귀가 이동':'Return travel'),
        location:[input.journey.origin,location.name,route.travelMode ?? input.journey.travelMode,
          Number.isFinite(route.distanceMeters)?(route.distanceMeters/1000).toFixed(1)+' km':'',
          duration+(lang==='ko'?'분':' min')].filter(Boolean).join(' · ')}];
    });
    const booked=[...(input.occupied ?? [])];
    const unknownEdges=(input.edgeTravel ?? []).filter(edge=>!edgeActivities.some(row=>row.activityKind===edge.kind));
    const occupied=[...booked,...unknownEdges.map(({kind,time})=>kind==='departure'?{time:'00:00',endTime:time}:{time,endTime:'24:00'}),
      ...edgeActivities.map(stop=>stop.activityKind==='departure'
      ? {...stop,time:'00:00'}:{...stop,endTime:'24:00'})].sort((a,b)=>a.time.localeCompare(b.time));
    const available=[];
    let cursor=first;
    for (const stop of occupied) {
      if (stop.endTime<=cursor || stop.time>=last) continue;
      if (stop.time>cursor) available.push({first:cursor,last:stop.time});
      cursor=stop.endTime;
    }
    if (cursor<last) available.push({first:cursor,last});
    if (!available.length && !input.journey) return {visits:[],warnings:[{key:'draftNoGap'}],...(edgeActivities.length?{activities:edgeActivities}:{})};
    let rules=rulesForProfile(profile ?? (input.journey?{slots:{}}:null));
    const purposeInfo=recommendationPurpose({styles:input.styles,preferences,selectedFoods:input.foodTypes});
    const mealTypes=purposeInfo.foodTypes;
    const journey=input.journey;
    const primaryPurpose=journey?.kind==='backpacking'?'backpacking':journey?.kind==='autocamp' || preferences.startsWith('Camping base:')?'autocamp':purposeInfo.primary;
    const travelPhase=journey?(journey.start===journey.end?'day_trip':date===journey.start?'outbound':date===journey.end?'return':'stay'):null;
    const datedPlan=input.design?.days?.find(day=>day.date===date);
    const phasePlan=datedPlan ?? input.design?.[travelPhase==='day_trip'?'outbound':travelPhase];
    const autoCamp=primaryPurpose==='autocamp' && Boolean(journey);
    const wantsProvisions=autoCamp && travelPhase==='outbound' &&
      !/장보기\s*(?:제외|생략|없이|하지)|(?:no|skip)\s+(?:grocery|shopping)/iu.test(preferences);
    const wantsCooking=autoCamp && ['outbound','stay'].includes(travelPhase) &&
      !/취사\s*(?:금지|제외|생략|없이)|요리\s*(?:제외|생략|없이|하지)|외식만|(?:no|skip)\s+cooking|eat out only/iu.test(preferences);
    const wantsOuting=autoCamp && travelPhase==='stay' &&
      !/관광\s*(?:제외|생략|없이|하지)|캠핑장에만|(?:no|skip)\s+sightseeing/iu.test(preferences);
    const effectiveLimit=limit;
    const purposes=[primaryPurpose,...purposeInfo.secondary];
    const activityNeeds=[];
    if (input.styles?.includes('history')) activityNeeds.push('historical_place');
    if (input.styles?.includes('shopping')) activityNeeds.push('shopping_mall');
    if (primaryPurpose==='backpacking') activityNeeds.push('hiking_area');
    if (purposes.includes('sightseeing') && !activityNeeds.length) activityNeeds.push('tourist_attraction');
    if (purposes.includes('rest')) activityNeeds.push('park');
    if (journey?.kind==='general' && !['rest','autocamp','backpacking'].includes(primaryPurpose)) {
      if (!activityNeeds.length)activityNeeds.push(primaryPurpose==='food'?'market':'tourist_attraction');
      if (['stay','day_trip'].includes(travelPhase) || (travelPhase==='outbound' && !journey.departureTime)) {
        activityNeeds.push(activityNeeds.includes('tourist_attraction')?'historical_place':'tourist_attraction');
      }
    }
    if (wantsProvisions || (!autoCamp && phasePlan?.tasks.includes('shopping'))) activityNeeds.unshift('food_shop');
    if (wantsOuting && !activityNeeds.includes('tourist_attraction')) activityNeeds.push('tourist_attraction');
    if (phasePlan?.tasks.includes('sightseeing') && !activityNeeds.includes('tourist_attraction')) activityNeeds.push('tourist_attraction');
    if (rules && activityNeeds.length) {
      for (const slot of ['morning','afternoon','evening']) {
        if (!activityNeeds.length) break;
        const desired=activityNeeds[0];
        if (rules[slot].kind==='auto' && choicesForSlot(slot)[desired]) {
          activityNeeds.shift();
          rules[slot]={...rules[slot],kind:'select',choices:[desired],planned:true};
        }
      }
    }
    const blocks=[...(datedPlan?.blocks ?? [])];
    if (wantsCooking && !blocks.some(block=>block.kind==='camp_cooking')) {
      const start=Math.min(minute('18:00'),minute(last)-45);
      if (start>=minute(first)) blocks.push({kind:'camp_cooking',start:formatPlanTime(start),minutes:45});
    }
    const cooking=primaryPurpose==='autocamp' && (!autoCamp || wantsCooking) && blocks.some(block=>block.kind==='camp_cooking');
    if (rules && cooking && rules.dinner.kind==='auto' && !phasePlan?.tasks.includes('meal')) rules.dinner={...rules.dinner,kind:'skip'};
    const weekday=new Date(date).getUTCDay();
    const usedNames=new Set(exclude.map(id=>officialPlace(id,lang)?.name).filter(Boolean));
    const verifiedNames=officialPlanningNames(location,lang).filter(name=>!usedNames.has(name));
    if (!journey && rules && Object.values(rules).every(rule=>['skip','free','transit'].includes(rule.kind))) {
      return {visits:[],warnings:[]};
    }
    const explicit=scheduledChoices(rules,limit);
    const programJourney=Boolean(journey && rules &&
      (journey.kind==='general' || input.design?.source==='program' || !preferences.trim() ||
        (autoCamp && preferences.startsWith('Camping base:') && !globalPreferences.trim())));
    const programRows=programJourney?[]:explicit && !preferences.trim() && !input.styles?.length && !mealTypes.length && !phasePlan &&
      explicit.every(([,rule])=>available.some(window=>rule.first>=window.first && rule.last<=window.last)) ? explicit.map(([slot,rule])=>({
        slot,choice:rule.choices[0],time:rule.first,endTime:rule.last,query:choicesForSlot(slot)[rule.choices[0]][1],
      })).sort((a,b)=>a.time.localeCompare(b.time)) : null;
    const aiStarted=performance.now();
    let aiUnavailable=false;
    let proposed=programRows?{visits:programRows}:await request({signal,name:'day_visit_slots',schema:rules ? profileSchema : schema,input:{
      destination:location.name,date,first,last,maxVisits:effectiveLimit,mode,language:lang,
      ...(globalPreferences.trim() && datePreferences.trim() && globalPreferences.trim()!==datePreferences.trim()
        ? {tripRequirements:globalPreferences,dayPreferences:datePreferences} : {preferences}),
      ...(journey?{journey,travelPhase}:{}),
      ...(phasePlan?{phasePlan}:{}),
      ...(input.styles?.length?{selectedTravelStyles:input.styles,primaryPurpose,secondaryPurposes:purposeInfo.secondary}:{}),
      ...(mealTypes.length?{mealTypes}:{}),
      ...(purposeInfo.excludedFoodTypes?.length?{excludedMealTypes:purposeInfo.excludedFoodTypes}:{}),
      ...(occupied.length?{availableWindows:available,reservedWindows:occupied.map(({time,endTime})=>({time,endTime}))}:{}),
      ...(verifiedNames.length?{knownPublicPlaces:verifiedNames}:{}),
      ...(usedNames.size?{excludeNames:[...usedNames]}:{}),
      ...(rules ? {style:dayStyles[profile.style]?.[1] ?? '',slots:rules} : {}),
    },instructions:[
      'Draft a single day of local activities. The user will review a provisional itinerary.',
      ...(travelPhase?['Use the trip phase to protect arrival and return windows. Keep the start and final day lighter when the origin is distant. Do not make up flight, ferry, rail, arrival or departure times.']:[]),
      'Represent all selected travel styles when time permits. Combine meals with requested rest and sightseeing in non-meal slots. Do not use another restaurant as a replacement for a missing activity.',
      'Return up to maxVisits chronological non-overlapping visits in the inclusive local first/last time window. Use only as many as naturally fit — do not pad with unnecessary stops.',
      'For a normal day, include at least one plausible visit query. This is a query proposal, not a claim that the place or its hours are verified.',
      'When it fits the travel request, prefer an exact name from knownPublicPlaces for a sightseeing or outdoor slot; do not override the user conditions.',
      'Avoid places in excludeNames across dates.',
      'Apply tripRequirements throughout the trip. Use dayPreferences to customize that date without overriding required or excluded conditions. Never propose excludedMealTypes.',
      'Each visit must include a local 24-hour time, endTime and a short searchable place query or a known venue name.',
      'When availableWindows is provided, each new visit and its full duration must fit inside one available window. Never move or duplicate existing visits.',
      'For sightseeing slots, prefer a verified name from knownPublicPlaces or use a short relevant category. Do not invent names.',
      'For food slots in Korean cities, use specific category terms that reflect local cuisine: 한식당 for Korean food, 카페 for cafe, 횟집 for seafood/sashimi, 국밥 for soup rice, 분식 for snack food. Mention the local specialty in preferences if known.',
      ...(mealTypes.length ? [`Highlight these food types in suitable meals: ${mealTypes.join(', ')}. Use a varied breakfast and avoid repeating the same cuisine at every meal.`] : []),
      ...(primaryPurpose==='food' && !purposes.includes('rest') && !purposes.includes('sightseeing') ? [
        'FOOD TRIP — choose up to five visits. Use distinct local full-meal specialties at breakfast, lunch, and dinner. Between meals use a market, café, bakery, or a short scenic walk. Offer snack shops only for an inter-meal slot or when the user specifically asks for them.',
      ] : primaryPurpose==='sightseeing' ? [
        'SIGHTSEEING TRIP — plan 2–4 landmark or attraction visits balanced with meals and a café break. Morning and afternoon sightseeing, meals at local restaurants. Activity slots use attraction or landmark queries; meal slots use food venue queries.',
      ] : primaryPurpose==='rest' ? [
        'REST TRIP — plan a relaxed day: 1–2 healing or scenic activities (온천, 스파, 공원, 해변, 산책로), café breaks, and light local meals. Keep the pace slow. Activity slots use relaxation or scenic-spot queries.',
      ] : primaryPurpose==='autocamp' ? [
        'DRIVE-IN CAMPING: keep the selected campsite as the base. Include a real shop when provisions are needed, allow setup and cooking time, and use optional scenic visits only when they fit. Do not search for a second campsite or fill the day with restaurants.',
      ] : primaryPurpose==='backpacking' ? [
        'BACKPACKING TRIP — center the day around the campsite or trailhead. Include: travel to base, trailhead or campsite, trekking or outdoor activities, meals at nearby local restaurants or convenience stores, rest or scenic lookouts. Keep the schedule realistic for hiking distances and fatigue.',
      ] : []),
      'Vary activities across days of a multi-day trip: use different meal styles, different neighborhoods, and mix outdoor/indoor/cultural visits.',
      'Leave room for transit or walking between visits. Do not assert opening hours, prices, available tickets, or route details.',
      ...(primaryPurpose==='food' && !purposes.includes('rest') && !purposes.includes('sightseeing') ? [
        'SLOT RULE: breakfast, lunch, and dinner MUST use food venue queries. Morning/afternoon/evening slots should use food-related queries (café, bakery, market, street food, night market, pojangmacha) as the default. A short scenic walk or promenade (산책로, 해변, 공원 산책) is allowed in one non-meal slot if it naturally connects meals. Avoid large theme parks, museums, or indoor tourist attractions.',
      ] : [
        'STRICT SLOT RULES: (1) breakfast/lunch/dinner slots MUST use food venue queries — never tourist attractions, parks, museums, or transport. (2) Sightseeing/activity slots MUST use attraction or landmark queries — never restaurants or cafes. Use each chosen slot for its purpose only.',
      ]),
      'Use travel preferences only to choose activity, food, accessibility or timing requirements. Omit activities if the constraints cannot be met.',
      'Do not return rest or transport as visit queries.',
      ...(rules ? ['Return at most one visit per slot. Exclude skip, free and transit slots. Respect every provided window and do not use the time reserved for non-visits.',
        'For a selected slot return one of its supplied place type IDs as choice. For auto slots return an empty choice. Place selected activities before discretionary meals.'] : []),
    ].join(' ')}).catch(error=>{
      if (signal?.aborted || ![429,502,503,504].includes(error?.status)) throw error;
      aiUnavailable=true;
      return {visits:[]};
    });
    timing?.mark(programRows?'draft_program':'draft_ai',aiStarted);
    if (!Array.isArray(proposed?.visits) || proposed.visits.length>effectiveLimit) {
      aiUnavailable=true;
      proposed={visits:[]};
    }
    const warnings=[];
    if (!available.length)warnings.push({key:'draftNoGap'});
    if (aiUnavailable) {
      rules ??=rulesForProfile({slots:{}});
      const fallback=primaryPurpose==='food'?{morning:'market',afternoon:'park'}:
        primaryPurpose==='rest'?{morning:'park'}:
        primaryPurpose==='autocamp'?{}:
        primaryPurpose==='backpacking'?{morning:'hiking_area'}:
        {morning:'tourist_attraction',afternoon:'park'};
      for (const [slot,rule] of Object.entries(rules)) {
        const choice=rule.kind==='select' && rule.choices.length===1?rule.choices[0]:fallback[slot];
        if (choice && (rule.kind==='select' || rule.kind==='auto') && choicesForSlot(slot)[choice]) {
          rules[slot]={...rule,kind:'select',choices:[choice],planned:true};
        }
      }
      warnings.push({key:'draftAiFallback'});
    }
    const routeSupported=maps.supportsTravelMode?.(mode)!==false;
    if (!routeSupported) warnings.push({key:'draftNoTransfer'});
    const accessSearch=(mode==='TRANSIT' || primaryPurpose==='backpacking') && journey && date===journey.start && openMaps.transitAccess
      ? openMaps.transitAccess(location,lang).catch(()=>[]) : null;
    let lastTime=first;
    const slots=[];
    const draftedSlots=new Set();
    for (const row of proposed.visits) {
      if (!planTime(row?.time) || !planTime(row?.endTime) || row.time<lastTime || row.endTime<=row.time ||
          row.endTime>last || typeof row.query!=='string' || !row.query.trim() || row.query.length>140) {
        warnings.push({key:'draftInvalidSlot'});
        continue;
      }
      if (!available.some(window=>row.time>=window.first && row.endTime<=window.last)) {
        warnings.push({key:'draftOccupied',time:row.time});
        continue;
      }
      let query=row.query.trim();
      let type;
      let protection;
      if (rules) {
        const rule=Object.hasOwn(rules,row.slot) ? rules[row.slot] : null;
        const overlapping=Object.entries(rules).some(([slot,other])=>slot!==row.slot && other.first && other.last &&
          other.kind!=='skip' && row.time<other.last && other.first<row.endTime);
        if (!rule || draftedSlots.has(row.slot) || ['skip','free','transit'].includes(rule.kind) || overlapping ||
            (rule.first && (row.time<rule.first || row.endTime>rule.last)) ||
            (rule.kind==='select' && !rule.choices.includes(row.choice))) {
          warnings.push({key:'daySlotMismatch',time:row.time});
          continue;
        }
        if (rule.kind==='select') {
          type=row.choice;
          query=choicesForSlot(row.slot)[type][1];
        } else if (meals.includes(row.slot)) {
          const mealIndex=meals.indexOf(row.slot);
          type=mealTypes.length ? mealTypes[(weekday+mealIndex)%mealTypes.length] : 'restaurant';
          if (type==='restaurant' && snackFood.test(query) && !snackFood.test(preferences)) {
            query=lang==='ko'?'지역 대표 식사를 제공하는 식당':'restaurant serving local meals';
          }
        }
        protection=rule.fixed?'fixed':undefined;
        draftedSlots.add(row.slot);
      }
      slots.push({time:row.time,endTime:row.endTime,query,type,protection,slot:rules?row.slot:undefined});
      lastTime=row.endTime;
    }
    // Recover a planned activity omitted by the model without inventing a venue.
    const clock=formatPlanTime;
    const slotEntries=Object.entries(rules ?? {});
    if (programJourney) {
      const order=['morning','lunch','afternoon','dinner','breakfast','evening'];
      slotEntries.sort(([left,a],[right,b])=>Number(Boolean(b.fixed || (b.kind==='select' && !b.planned)))-
        Number(Boolean(a.fixed || (a.kind==='select' && !a.planned))) || order.indexOf(left)-order.indexOf(right));
    }
    for (const [slot,rule] of slotEntries) {
      const programSlot=programJourney && (rule.kind==='select' || (rule.kind==='auto' && meals.includes(slot)));
      if (draftedSlots.has(slot) || !(programSlot || rule.planned || (['backpacking','autocamp'].includes(primaryPurpose) && rule.kind==='select' && rule.choices.includes('supermarket')))) continue;
      const discretionary=slots.findLastIndex(row=>meals.includes(row.slot) && rules[row.slot].kind==='auto');
      if (slots.length>=limit && discretionary<0) continue;
      const retained=slots.filter((_,index)=>slots.length<limit || index!==discretionary);
      const reservations=[...retained.map(row=>({first:row.time,last:row.endTime})),...Object.entries(rules).flatMap(([key,entry])=>
        key!==slot && entry.kind!=='skip' && entry.first && entry.last?[{first:entry.first,last:entry.last}]:[])];
      const preferred=minute(({breakfast:'08:00',morning:'10:00',lunch:'12:00',afternoon:'14:00',dinner:'18:00',evening:'19:30'})[slot]);
      const defaultCutoff=({breakfast:'10:30',morning:'12:00',lunch:'15:00',afternoon:'18:00',dinner:'21:00',evening:'23:00'})[slot];
      const primaryChoice=rule.choices[0] ?? (mealTypes.length?mealTypes[weekday%mealTypes.length]:'restaurant');
      const defaultDuration=plannedMinutes[slot] ?? plannedMinutes[primaryChoice] ?? 70;
      const duration=rule.first && rule.last?(rule.fixed?minute(rule.last)-minute(rule.first):
        Math.min(defaultDuration,minute(rule.last)-minute(rule.first))):defaultDuration;
      const window=available.flatMap(span=>{
        const firstMinute=Math.max(minute(span.first),rule.first?minute(rule.first):preferred);
        const limitMinute=Math.min(minute(span.last),rule.last?minute(rule.last):minute(defaultCutoff));
        for (let time=firstMinute;time+duration<=limitMinute;time+=15) {
          const start=clock(time),end=clock(time+duration);
          if (!reservations.some(other=>start<other.last&&end>other.first)) return [{time:start,endTime:end}];
        }
        return [];
      })[0];
      if (window) {
        const query=choicesForSlot(slot)[primaryChoice]?.[1] ?? primaryChoice.replaceAll('_',' ');
        slots.splice(0,slots.length,...retained,{...window,slot,type:primaryChoice,query,protection:rule.fixed?'fixed':undefined});
        slots.sort((a,b)=>a.time.localeCompare(b.time));
      }
    }
    const mustVisit=(journey?.mustVisit ?? '').split(/[,;\n]/u).map(value=>value.trim()).filter(Boolean);
    const dayIndex=journey?(Date.parse(date)-Date.parse(journey.start))/86400000:0;
    const totalDays=journey?1+(Date.parse(journey.end)-Date.parse(journey.start))/86400000:1;
    const requiredToday=mustVisit.filter((_,index)=>index%totalDays===dayIndex);
    const flexible=slots.filter(slot=>slot.slot && !meals.includes(slot.slot) && !slot.protection && rules?.[slot.slot]?.planned);
    for(const [index,name] of requiredToday.entries()) {
      const slot=flexible[index];
      if(slot)Object.assign(slot,{query:name,type:undefined,requiredName:name});
      else warnings.push({key:'draftNoPlace',requiredName:name});
    }
    signal?.throwIfAborted();
    const searchesStarted=performance.now();
    const fits=(place,slot)=>!slot.slot && !slot.type || placeFitsActivity(place,slot.type,meals.includes(slot.slot));
    const regional=rows=>maps.filterRegion?maps.filterRegion(location,rows):rows;
    const official=await Promise.all(slots.map(slot=>regional(officialPlanningMatches(location,lang,slot.query,slot.type)
      .filter(place=>fits(place,slot)))));
    const matches=[];
    for (let offset=0;offset<slots.length;offset+=3) {
      signal?.throwIfAborted();
      matches.push(...await Promise.allSettled(slots.slice(offset,offset+3).map((slot,index)=>{
        if (official[offset+index].length) return [];
        if (slot.type && maps.recommendationSearch) return maps.recommendationSearch(slot.query,location,lang,slot.type)
          .then(places=>places.map(place=>({...place,nearby:true})));
        return maps.planningSearch(slot.query,location,lang,slot.type);
      })));
    }
    const excluded=new Set([...exclude,...occupied.map(stop=>stop.placeId)]);
    const excludedNames=(journey?.exclude ?? '').split(/[,;\n]/u).map(normalize).filter(Boolean);
    const excludedByCondition=place=>matchesExcludedCuisine(place,purposeInfo.excludedFoodTypes) ||
      excludedNames.some(name=>normalize(place.name ?? '').includes(name));
    const eligible=place=>!excluded.has(place.id) && !excludedByCondition(place);
    const gaps=slots.flatMap((slot,index)=>{
      const result=matches[index];
      if (official[index].some(eligible) || result.reason?.code==='mapsBusy' ||
          result.value?.some?.(place=>eligible(place) && fits(place,slot))) return [];
      return [{index,query:slot.query,type:slot.type ?? '',failure:result.status==='rejected'?'provider_error':'no_new_places'}];
    });
    if (gaps.length && !signal?.aborted && (programRows || aiUnavailable)) {
      const alternatives=gaps.filter(gap=>gap.type && (maps.recommendationSearch || openMaps!==maps)).slice(0,2);
      for (const {index,type} of alternatives) {
        signal?.throwIfAborted();
        try {
          const rows=await openMaps.planningSearch(type.replaceAll('_',' '),location,lang,type);
          if (Array.isArray(rows) && rows.some(eligible)) matches[index]={status:'fulfilled',value:rows};
        } catch {}
      }
    } else if (gaps.length && !signal?.aborted) {
      const deadline=AbortSignal.timeout(7500);
      const recoverySignal=signal?AbortSignal.any([signal,deadline]):deadline;
      const tools=['place_search',...(maps.recommendationSearch?['typed_search']:[]),...(openMaps!==maps?['open_map']:[])];
      const recovery=await request({name:'repair_place_search',schema:recoverySchema,signal:recoverySignal,
        input:{destination:location.name,lang,preferences,tools,gaps},
        instructions:'Choose at most two searches to repair the reported lookup failures. Return only a supplied index and tool with a different search query for the same place type and area. Prefer open_map for failing providers when available, typed_search for a precise category, or place_search for an alternate local term. Never relax exclusions, food type or location. Use no search if none is suitable.',
      }).catch(()=>null);
      signal?.throwIfAborted();
      const eligible=new Map(gaps.map(gap=>[gap.index,gap]));
      const selected=new Map();
      for (const row of Array.isArray(recovery?.searches)?recovery.searches.slice(0,2):[]) {
        const gap=eligible.get(row?.index);
        const query=typeof row?.query==='string'?row.query.trim():'';
        if (gap && query && query.length<=140 && normalize(query)!==normalize(gap.query) && tools.includes(row.tool) &&
            (row.tool!=='typed_search' || gap.type)) selected.set(gap.index,{tool:row.tool,query});
      }
      await Promise.all([...selected].map(async ([index,{tool,query}])=>{
        const provider=tool==='open_map'?openMaps:maps;
        const type=slots[index].type;
        try {
          const values=tool==='typed_search' ? (await provider.recommendationSearch(query,location,lang,type)).map(place=>({...place,nearby:true})) :
            await provider.planningSearch(query,location,lang,type);
          if (Array.isArray(values) && values.length) matches[index]={status:'fulfilled',value:values};
        } catch {}
      }));
      signal?.throwIfAborted();
    }
    timing?.mark('place_search',searchesStarted);
    const checksStarted=performance.now();
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:location.timezone}).format(new Date());
    const accepted=[];
    const unverified=[];
    const used=new Set([...exclude,...occupied.map(stop=>stop.placeId).filter(Boolean)]);
    const usedLocations=[...occupied,...(input.previousPlaces ?? [])];
    const usedMealTypes=new Set();
    const hasPoint=place=>Number.isFinite(place?.latitude) && Number.isFinite(place?.longitude);
    const canRoute=(a,b)=>Boolean(a?.id && b?.id) || Boolean(openMaps.routePoints && hasPoint(a) && hasPoint(b));
    const routeBetween=(a,b)=>a.id && b.id?maps.route(a.id,b.id,mode,lang):openMaps.routePoints(a,b,mode);
    const town=normalize(location.name);

    for (const [index,slot] of slots.entries()) {
      signal?.throwIfAborted();
      const result=matches[index];
      const issue=key=>warnings.push({key,time:slot.time,...(slot.slot?{slot:slot.slot}:{})});
      if(unknownEdges.some(edge=>edge.kind==='departure')){
        issue('draftNoTransfer');
        continue;
      }
      const matchesFromProvider=result.status==='fulfilled' && Array.isArray(result.value)?result.value:[];
      const documented=matchesFromProvider.length || official[index].length || !slot.type
        ? official[index] : officialPlanningMatches(location,lang,'',slot.type);
      if (result.status!=='fulfilled' && !documented.length) {
        issue(result.reason?.code==='mapsBusy'?'mapsBusy':'draftPlaceError');
        continue;
      }
      const candidates=(await regional(mergePlaceCandidates(documented,matchesFromProvider))).filter(place=>{
        const types=place.types ?? [];
        if (!fits(place,slot)) return false;
        if (slot.requiredName && !normalize(place.name).includes(normalize(slot.requiredName)))return false;
        if (meals.includes(slot.slot) && slot.type==='restaurant' && !snackFood.test(preferences) &&
            (snackFood.test(place.name) || (!types.includes('restaurant') && types.some(type=>['fast_food_restaurant','cafe','meal_takeaway'].includes(type))))) return false;
        // market/night_market slots accept either tag since OSM often returns 'market' for both.
        const isMarketSlot=slot.type==='market'||slot.type==='night_market';
        const expected=slot.type==='restaurant'?types.some(type=>foodTypes.has(type)):
          isMarketSlot?(types.includes('market')||types.includes('night_market')||types.includes(slot.type)):
          slot.type?types.includes(slot.type):!slot.slot || types.some(type=>activityTypes.has(type));
        const inRange=!hasPoint(place) || Math.hypot(place.latitude-location.latitude,
          (place.longitude-location.longitude)*Math.cos(location.latitude*Math.PI/180))<=0.24;
        return inRange && !used.has(place.id) && !usedLocations.some(row=>samePlace(row,place)) && expected && !excludedByCondition(place) &&
          (place.nearby || place.localities?.some(name=>normalize(name)===town));
      });
      if(maps.planningDetails)await Promise.all(candidates.slice(0,2).map(async (place,index)=>{
        candidates[index]=await maps.planningDetails(place).catch(()=>place);
      }));
      const verified=candidates.map(place=>({place,hours:openingStatus(place,date,minute(slot.time),minute(slot.endTime),today)}))
        .filter(candidate=>candidate.hours);
      const forecastDay=(Date.parse(date)-Date.parse(today))/86400000;
      const choices=verified.length ? verified : candidates.filter(place=>!place.regular?.length &&
        !(forecastDay>=0 && forecastDay<=6 && Array.isArray(place.current) &&
          place.current.every(period=>datedPoint(period?.open)!==null && datedPoint(period?.close)!==null)))
        .map(place=>({place,hours:'unknown'}));
      const cuisine=place=>place.types?.find(type=>type.endsWith('_restaurant') && type!=='fast_food_restaurant');
      const recent=input.recentPlaces ?? [];
      const rank=place=>{
        const repeated=recent.some(old=>old.id===place.id || (
          normalize(old.name)===normalize(place.name) &&
          Math.hypot(old.latitude-place.latitude,old.longitude-place.longitude)<0.001));
        const meal=meals.includes(slot.slot) && slot.type==='restaurant';
        const kind=cuisine(place);
        return Number(repeated)*3+(meal?(kind?Number(usedMealTypes.has(kind))*2:1):0);
      };
      if (!slot.protection) choices.sort((a,b)=>rank(a.place)-rank(b.place));
      if (!choices.length) {
        issue(candidates.length?'draftNoHours':'draftNoPlace');
        continue;
      }
      if (!verified.length) issue('draftNoHours');
      const previousDraft=accepted.at(-1) ?? (input.dayOrigin?{endTime:input.dayOrigin.time,place:{id:input.dayOrigin.placeId}}:null);
      const earlier=occupied.filter(stop=>stop.endTime<=slot.time).sort((a,b)=>a.endTime.localeCompare(b.endTime)).at(-1);
      const later=occupied.find(stop=>stop.time>=slot.endTime);
      const previous=earlier && (!previousDraft || earlier.endTime>=previousDraft.endTime)
        ? {endTime:earlier.endTime,place:{...earlier,id:earlier.placeId}} : previousDraft;
      const nextPlace=later?{...later,id:later.placeId}:null;
      let selected;
      let transfer;
      let routeNetworkError=false;
      let routeExplicitFail=false;
      // Bound paid route calls per planned slot. Unverified alternatives stay out of the draft.
      for (const choice of choices.slice(0,2)) {
        if (!routeSupported) { selected=choice;break; }
        const routeStarted=performance.now();
        try {
          const hasPreviousRoute=canRoute(previous?.place,choice.place);
          transfer=hasPreviousRoute ? await routeBetween(previous.place,choice.place) : null;
          if (hasPreviousRoute && (!transfer || transfer.seconds>60*(minute(slot.time)-minute(previous.endTime)))) { routeExplicitFail=true; continue; }
          if (canRoute(choice.place,nextPlace)) {
            const onward=await routeBetween(choice.place,nextPlace);
            if (!onward || onward.seconds>60*(minute(later.time)-minute(slot.endTime))) { routeExplicitFail=true; continue; }
          }
          selected=choice;
          break;
        } catch { transfer=null; routeNetworkError=true; }
        finally { timing?.mark('route_lookup',routeStarted); }
      }
      if (!selected) {
        // Only fall back to place-without-route when route API threw (network error).
        // If route returned null (no path exists), respect that and skip the slot.
        if (routeNetworkError && !routeExplicitFail && choices.length) {
          selected=choices[0];
          transfer=null;
          issue('draftNoTransfer');
          if (profile) {
            const {id,name,source,website,sourceKind}=selected.place;
            unverified.push({date,time:slot.time,endTime:slot.endTime,check:'draftNoTransfer',place:{id,name,source,website,sourceKind}});
          }
        } else {
          issue('draftNoTransfer');
          continue;
        }
      }
      used.add(selected.place.id);
      usedLocations.push(selected.place);
      if (meals.includes(slot.slot) && cuisine(selected.place)) usedMealTypes.add(cuisine(selected.place));
      if ((earlier && previous?.endTime===earlier.endTime && !canRoute(previous.place,selected.place)) ||
          (later && !canRoute(selected.place,nextPlace))) {
        issue('draftExistingTransferUnknown');
      }
      const {localities,regular,current,types,nearby,...place}=selected.place;
      const activityKind=meals.includes(slot.slot)?'meal':['market','supermarket','food_shop','shopping_mall'].includes(slot.type)?'shopping':
        ['park','spa','walk'].includes(slot.type)?'rest':slot.slot?'sightseeing':undefined;
      accepted.push({date,time:slot.time,endTime:slot.endTime,place,...(journey?{placeTypes:types ?? []}:{}),
        hours:selected.hours,slot:slot.slot,protection:slot.protection,
        ...(activityKind?{activityKind}:{}),
        ...(transfer ? {mode,transfer} : {})});
    }
    if (rules) {
      const filled=new Set(accepted.map(visit=>visit.slot));
      for (const [slot,rule] of Object.entries(rules)) if (rule.kind==='select' && !filled.has(slot)) {
        warnings.push({key:'dayUnmetSlot',slot});
      }
    }
    const activities=edgeActivities.filter(activity=>!(input.occupied ?? []).some(stop=>
      activity.time<stop.endTime && stop.time<activity.endTime));
    for (const [slot,rule] of Object.entries(rules ?? {})) {
      if(rule.kind!=='free' || !rule.first || !rule.last)continue;
      if(available.some(span=>rule.first>=span.first && rule.last<=span.last)) {
        activities.push({date,time:rule.first,endTime:rule.last,slot,protection:'fixed',
          activityKind:'rest',name:lang==='ko'?'지정 휴식':'Reserved rest'});
      } else warnings.push({key:'draftActivityConflict',slot,time:rule.first});
    }
    if(programJourney && journey.kind==='general' && !activities.some(row=>row.activityKind==='rest') &&
      !Object.values(rules).some(rule=>rule.kind==='free') && last>='16:30' && first<='16:00') {
      const restStart=minute('16:00');
      for(let start=restStart;start<=minute('17:00');start+=15){
        const time=clock(start),endTime=clock(start+30);
        if(endTime<=last && available.some(span=>time>=span.first && endTime<=span.last) &&
          !accepted.some(stop=>time<stop.endTime && stop.time<endTime)) {
          activities.push({date,time,endTime,activityKind:'rest',name:lang==='ko'?'휴식':'Rest'});
          break;
        }
      }
    }
    const labels={camp_cooking:['캠핑장 요리 및 식사','Cook and eat at the campsite'],rest:['휴식','Rest'],sleep:['취침 준비','Prepare for sleep']};
    for (const block of blocks) {
      if ((block.kind==='camp_cooking' && !cooking) || (block.kind==='sleep' && !['autocamp','backpacking'].includes(primaryPurpose))) continue;
      const reserved=[...occupied,...accepted,...activities];
      const fits=time=>{
        const start=clock(time),end=clock(time+block.minutes);
        return start>=first && time+block.minutes<=minute(last) && !reserved.some(entry=>start<entry.endTime&&end>entry.time);
      };
      const preferred=minute(block.start);
      const offsets=block.kind==='sleep'?[0]:[0,15,-15,30,-30,45,-45,60,-60];
      const adjusted=offsets.map(offset=>preferred+offset).find(fits);
      if (adjusted===undefined) {
        warnings.push({key:'draftActivityConflict'});
        continue;
      }
      activities.push({date,time:clock(adjusted),endTime:clock(adjusted+block.minutes),activityKind:block.kind,
        ...(block.kind==='rest'?{}:{location:location.name}),name:labels[block.kind][lang==='ko'?0:1]});
      if (block.kind==='camp_cooking' && autoCamp) warnings.push({key:'draftCookingNeedsCheck'});
    }
    timing?.mark('assembly_and_checks',checksStarted);
    const access=await accessSearch;
    let trail;
    if (primaryPurpose==='backpacking' && journey && date===journey.start && openMaps.trailAccess) {
      const mapped=await openMaps.trailAccess(location,lang).catch(()=>[]);
      signal?.throwIfAborted();
      const distance=item=>Math.hypot(item.latitude-location.latitude,(item.longitude-location.longitude)*Math.cos(location.latitude*Math.PI/180));
      const nearby=mapped.filter(hasPoint).sort((a,b)=>distance(a)-distance(b));
      const entrance=nearby.find(place=>place.types.includes('trailhead'));
      const water=nearby.find(place=>place.types.includes('drinking_water'));
      const mapSource=place=>({name:place.name,source:place.source,elevationMeters:place.elevationMeters});
      if (entrance || water) {
        const walk=entrance && openMaps.routePoints ? await openMaps.routePoints(entrance,location,'WALK').catch(()=>null) : null;
        trail={...(entrance?{entrance:mapSource(entrance)}:{}),...(water?{water:mapSource(water)}:{}),
          ...(walk?{walk:{seconds:walk.seconds,distanceMeters:walk.distanceMeters}}:{})};
      }
    }
    const lodgingRequired=journey?.kind==='general' && journey.start!==journey.end;
    const lodgingEvent=travelPhase==='outbound'?'lodging_checkin':travelPhase==='return'?'lodging_checkout':'lodging_return';
    const selectedLodging=booked.find(stop=>stop.activityKind===lodgingEvent && stop.placeId) ??
      (travelPhase==='stay'?input.dayOrigin:null);
    let lodging;
    if (lodgingRequired && !selectedLodging && date===journey.start) {
      const kind=journey.accommodation ?? 'lodging';
      const search=openMaps.recommendationSearch ?? openMaps.planningSearch;
      const rows=['airbnb','camping'].includes(kind) ? [] :
        await search.call(openMaps,kind,location,lang,kind).catch(()=>[]);
      lodging=rows.filter(place=>place.types?.includes(kind)).slice(0,3).map(({id,name,address,latitude,longitude,source,sourceKind,website})=>
        ({id,name,address,latitude,longitude,source,sourceKind,website}));
      warnings.push({key:lodging.length?'draftLodgingPending':'draftLodgingMissing'});
    }
    const lodgingState=lodgingRequired?{kind:lodgingEvent,status:selectedLodging?'selected':lodging?.length?'candidates':'pending',
      ...(selectedLodging?{placeId:selectedLodging.placeId,name:selectedLodging.name}:{}),
      reservationStatus:'unknown',hoursStatus:'unknown',priceStatus:'unknown'}:undefined;
    if(lodgingState && travelPhase==='stay' && selectedLodging) {
      lodgingState.routeStatus='unknown';
      const from=accepted.at(-1);
      if(from && routeSupported && maps.route && from.place.id!==selectedLodging.placeId) {
        const route=await maps.route(from.place.id,selectedLodging.placeId,mode,lang).catch(()=>null);
        const start=[from.endTime,...activities.map(row=>row.endTime)].sort().at(-1);
        const duration=Number.isFinite(route?.seconds) && route.seconds>0?Math.ceil(route.seconds/60):0;
        if(duration && minute(start)+duration<=minute(last) && available.some(span=>start>=span.first &&
          minute(start)+duration<=minute(span.last))) {
          activities.push({date,time:start,endTime:clock(minute(start)+duration),activityKind:'travel',
            name:lang==='ko'?'숙소 복귀':'Return to lodging',location:selectedLodging.name,toPlaceId:selectedLodging.placeId,transfer:route});
          lodgingState.routeStatus='verified';
        }
      }
      if(lodgingState.routeStatus==='unknown')warnings.push({key:'draftNoTransfer'});
    }
    const unresolved=slots.filter(slot=>!accepted.some(visit=>visit.time===slot.time && visit.slot===slot.slot)).map(slot=>({
      date,time:slot.time,endTime:slot.endTime,slot:slot.slot,activityKind:meals.includes(slot.slot)?'meal':'sightseeing',
      protection:slot.protection,status:'pending',reason:warnings.find(row=>row.time===slot.time)?.key ?? 'draftNoPlace',
    }));
    unresolved.push(...unknownEdges.map(({kind,time})=>({date,time,activityKind:kind,status:'pending',reason:'draftNoTransfer'})));
    const allStops=[...(input.occupied ?? []),...accepted,...activities].sort((a,b)=>a.time.localeCompare(b.time));
    const hasWarning=(...keys)=>warnings.some(item=>keys.includes(item.key));
    const isOuting=accepted.some(visit=>['sightseeing','experience','rest'].includes(visit.activityKind));
    const mealCount=accepted.filter(visit=>visit.activityKind==='meal').length;
    const quality=journey?{
      'Q-01':allStops.length?'pass':'fail',
      'Q-02':travelPhase==='stay'?'not_applicable':activities.filter(activity=>['departure','return'].includes(activity.activityKind)).length===(travelPhase==='day_trip'?2:1)?'pass':'unverified',
      'Q-03':!accepted.length || accepted.some(({place})=>!hasPoint(place) ||
        (maps.filterRegion && place.regionCheck!=='boundary'))?'unverified':'pass',
      'Q-04':allStops.some((stop,index)=>index>0 && allStops[index-1].endTime>stop.time)?'fail':
        hasWarning('draftNoTransfer','draftExistingTransferUnknown')?'unverified':'pass',
      'Q-05':!accepted.length || accepted.some(visit=>visit.hours==='unknown')?'unverified':'pass',
      'Q-06':requiredToday.some(name=>!accepted.some(visit=>normalize(visit.place.name).includes(normalize(name))))?'fail':
        preferences || purposeInfo.excludedFoodTypes?.length || excludedNames.length?'unverified':requiredToday.length?'pass':'not_applicable',
      'Q-07':hasWarning('dayUnmetSlot','draftActivityConflict')?'fail':
        unresolved.length || (lodgingState && lodgingState.status!=='selected')?'unverified':allStops.length?'pass':'fail',
      'Q-08':mealCount>3 || (journey.kind==='general' && travelPhase==='stay' && !isOuting && mealCount)?'fail':
        unresolved.length || !accepted.length?'unverified':'pass',
      'Q-09':'unverified',
    }:undefined;
    const enrich=(row,index)=>({...row,activityId:[date,row.time,row.slot ?? row.activityKind ?? 'visit'].join('/'),
      order:index+1,durationMinutes:minute(row.endTime)-minute(row.time),
      status:row.place && unknownEdges.length?'conditional':row.hours==='unknown'?'unverified':'planned'});
    const timeline=[...accepted,...activities].sort((a,b)=>a.time.localeCompare(b.time));
    return {visits:accepted.map(row=>enrich(row,timeline.indexOf(row))),warnings,
      ...(travelPhase?{dayRole:travelPhase,window:{first,last,available},
        completion:unresolved.length || Object.values(quality).some(state=>['fail','unverified'].includes(state))?'partial':'planned'}:{}),
      ...(quality?{quality}:{}),
      ...(unresolved.length?{unresolved}:{}),...(lodgingState?{lodgingState}:{}),...(trail?{trail}:{}),
      ...(lodging?.length?{lodging}:{}),...(access?.length?{access}:{}),
      ...(activities.length?{activities:activities.map(row=>enrich(row,timeline.indexOf(row)))}:{}),...(unverified.length?{unverified}:{})};
  };
}
