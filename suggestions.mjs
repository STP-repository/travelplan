import { makeTripAI } from './trip-ai.mjs';
import { fault } from './faults.mjs';
import { checkBackpacking } from './backpacking.mjs';
import { officialCampingAreas } from './camping-official.mjs';
import { regionalGallery } from './candidate-photos.mjs';
import { verifyPurposePlaces } from './recommendation-purpose.mjs';
import { domesticPlaceAlias } from './weather.mjs';
import { officialPlanningNames } from './official-travel.mjs';

const schema = {
  type:'object',additionalProperties:false,required:['candidates'],
  properties:{candidates:{type:'array',minItems:1,maxItems:5,items:{
    type:'object',additionalProperties:false,required:['city','country','reason'],
    properties:{city:{type:'string'},country:{type:'string'},reason:{type:'string'}},
  }}},
};
schema.properties.candidates.items.required.push('photoKind','photoTopics');
Object.assign(schema.properties.candidates.items.properties,{
  photoKind:{type:'string',enum:['food','attraction']},
  photoTopics:{type:'array',minItems:4,maxItems:6,items:{type:'string'}},
});
export function makeSuggestions(weather,env=process.env,fetcher=fetch) {
  return suggestionsWith(weather,makeTripAI(env,fetcher));
}

const scopeInstructions = {
  korea:    'ALL cities MUST be located inside South Korea — use country code "KR" for every entry. Do not suggest any city outside South Korea.',
  overseas: 'ALL cities MUST be located outside South Korea — do NOT use country code "KR" for any entry.',
  global:   'Cities may be anywhere in the world.',
};
const koreanNames = {jeonju:'전주',busan:'부산',pusan:'부산',suncheon:'순천',sunchon:'순천',
  daegu:'대구',taegu:'대구',gwangju:'광주',kwangju:'광주',chuncheon:'춘천',jeju:'제주',seoul:'서울'};
const koreanAlias=name=>koreanNames[name.normalize('NFKD').replace(/[^a-z]/g,'')];
const koreanAreas={
  부산:[[35.18,129.08],'부산광역시'],
  대구:[[35.87,128.60],'대구광역시'],
  광주:[[35.16,126.85],'광주광역시'],
  순천:[[34.95,127.49],'전라남도'],
  원주:[[37.34,127.92],'강원특별자치도'],
  진주:[[35.18,128.12],'경상남도'],
  안동:[[36.57,128.73],'경상북도'],
};
const nearCity=(place,center)=>Number.isFinite(place.latitude) && Number.isFinite(place.longitude) &&
  Math.hypot(place.latitude-center[0],place.longitude-center[1])<0.28;
const koreanReason = {
  전주:'전주 비빔밥과 콩나물국밥으로 알려진 도시입니다.',
  부산:'돼지국밥과 밀면을 즐길 수 있는 도시입니다.',
};

export function suggestionsWith(weather,request,backpackingProvider,officialCamping,placesProvider,campingDirectory) {
  async function suggestOnce(input,signal,timing,retry) {
    const explore=!input.backpacking && !input.analysis?.destination && !/(?:만\s*(?:추천|검색|여행)|only\b)/iu.test(input.preferences ?? '');
    const travelDates=input.start
      ? input.start+(input.end&&input.end!==input.start?' to '+input.end:'')
      : undefined;
    const aiInput={
      scope:input.scope,
      lang:input.lang,
      preferences:input.preferences||'relaxed sightseeing',
      exclude:input.exclude,
      ...(input.origin?{origin:input.origin}:{}),
      ...(travelDates?{travelDates}:{}),
      ...(input.backpacking?{backpacking:input.backpacking}:{}),
      ...(input.analysis?{confirmedConditions:input.analysis}:{}),
      ...(input.purpose?{recommendationPurpose:input.purpose}:{}),
      ...(input.travelPattern?{optionalPastPreferences:input.travelPattern}:{}),
    };
    const aiStarted=performance.now();
    const parsed=await request({input:aiInput,signal,name:'travel_cities',schema,
          instructions:[
            explore?'Find up to five distinct cities so the application can choose three verified options. For open-ended requests, include different regions and smaller cities with equivalent attractions or local foods. Never weaken stated geographic or travel constraints.':'Recommend up to three distinct cities that satisfy the stated destination or travel conditions.',
            ...(retry?['A previous set could not be verified. Keep all mandatory conditions and prefer widely indexed city names instead of neighborhoods, attractions, or provinces.']:[]),
            'The city field MUST contain the common short English geographic name in Latin letters, even when the reason is Korean. For example: {"city":"Suncheon","country":"KR","reason":"..."}. Use uppercase ISO two-letter country codes and exclude any names provided in exclude.',
            scopeInstructions[input.scope] ?? scopeInstructions.global,
            'Optional past preferences only break ties between otherwise suitable cities. Current scope, style, food, dates, and other requirements take precedence.',
            'Honor the requested destination region within the selected scope and distinguish it from the departure area. If the requested region conflicts with the scope, use the requested region so the application can report that no candidates matched the selected scope.',
            'Use the requested travel style, transport and pace to rank cities. Respect dietary restrictions. If particular foods are requested, favor places known for those foods and explain the match.',
            'Explicit confirmedConditions and selected dates, departure area and scope override any editable values mentioned in the original description. Preserve exclusions and mandatory requirements.',
            input.lang==='ko' ? 'Every reason MUST be written in natural Korean using Hangul (예: 전주에서는 비빔밥과 콩나물국밥을 맛볼 수 있습니다). The English city field is for lookup only and must never change the language of reason.' : 'Every reason must be written in English.',
            'For each city explain how it fits the requested region and trip style. Mention regional food only when it is relevant and you are confident it is a genuine local specialty. Do not invent specialties or venues.',
            'For each city, supply 4–6 distinct photoTopics as exact Wikipedia article titles. Prefer titles in the requested language, but use established English titles if no localized titles exist. For a food-focused trip choose photoKind food and name regional dishes allowed by the dietary requirements, not meal kits, generic groceries, recipes, or restaurant chains. For sightseeing or other trips choose photoKind attraction and name nearby landmarks. Do not include URLs.',
            'If origin is provided, consider accessibility from that city. Do not make claims about live prices, transport schedules, opening hours or safety. Do not include markdown or URLs.',
            ...(input.purpose?.primary==='food' && !input.backpacking ? [
              'For broad food trips, diversify across regions and consider smaller cities with established local dishes. Do not routinely return the same famous cities. A specified destination or region takes precedence.',
              'PURPOSE: food and dining trip. ONLY recommend cities genuinely well-known for food, local cuisine, or specific dishes matching the request. photoKind MUST be "food" for every entry. photoTopics MUST only be specific local dish names or food types — never tourist sights, parks, or general venue categories.',
              ...(input.purpose.foodTypes?.length ? [`Required food types: ${input.purpose.foodTypes.join(', ')}. Only suggest cities where these specific foods are genuinely local specialties or widely available.`] : []),
            ] : []),
            ...(input.purpose?.primary==='sightseeing' && !input.backpacking ? [
              'PURPOSE: sightseeing trip. Recommend cities with notable landmarks, historical sites, cultural attractions, or natural scenery. photoKind MUST be "attraction" for every entry. photoTopics MUST only be specific landmark, museum, or scenic area names — never restaurant names or food items.',
            ] : []),
            ...(input.purpose?.primary==='rest' && !input.backpacking ? [
              'PURPOSE: rest and relaxation trip. Recommend destinations known for spas, healing, beaches, scenic nature, or peaceful resorts. photoKind MUST be "attraction" for every entry. photoTopics should focus on relaxing or scenic venues.',
            ] : []),
            ...(input.backpacking?[
              input.backpacking.kind==='autocamp'
                ? 'This is a drive-in camping trip. Find geographic bases near real drive-in campsites. Treat requested facilities and views as requirements; the app will verify them from operator sources.'
                : 'This is a backpacking trip. Prefer geographic bases near established legal campsites where travelers can arrive on foot.',
              input.backpacking.focus==='island' ? 'Focus: island camping. Only suggest towns on islands with known camping access, not mainland cities with ferry ports.' :
                input.backpacking.focus==='mountain' ? 'Focus: mountain/trail camping. Only suggest cities near established mountain trails or backcountry camping areas (e.g., near national park trailheads).' : '',
              input.backpacking.transport==='transit' ? 'Transport: public transport and walking only (no car). Prioritize destinations reachable by bus, train, or ferry from major cities.' : '',
              input.backpacking.ferry==='required' ? 'Ferry access required: only suggest island or coastal destinations reachable by ferry.' : '',
              input.backpacking.ferry==='none' ? 'No ferry: exclude island destinations that require a ferry to reach the campsite.' : '',
              input.backpacking.difficulty==='easy' ? 'Terrain difficulty: easy, flat walking paths suitable for beginners.' :
                input.backpacking.difficulty==='hard' ? 'Terrain difficulty: challenging mountain terrain, steep trails.' : '',
              'Do not claim camping is permitted outside official campsites or that a campsite has toilets, food, or a verified route. Facility checks are separate.',
            ].filter(Boolean):[]),
            ...((!input.backpacking && typeof input.preferences === 'string' && /오토캠핑/.test(input.preferences)) ? [
              'PURPOSE: auto-camping trip. Recommend Korean destinations well-known for quality auto-campsites with vehicle access. Consider areas like 강원도 (coastal and mountain), 충남·전남 (sea-view), 경남 (valley and sea). Match the requested view, atmosphere, and facilities from the user\'s conditions. Avoid urban areas with no campsite infrastructure.',
              'photoKind MUST be "attraction" for every entry. photoTopics should focus on natural scenery, campsites, or outdoor recreation areas near the recommended city.',
            ]:[]),
          ].join(' '),
    });
    timing?.mark('suggest_ai',aiStarted);
    if (!Array.isArray(parsed.candidates) || parsed.candidates.length>5) throw fault(502,'aiError');
    const excludes=new Set(input.exclude.map(name=>name.trim().toLocaleLowerCase('en')));
    // Normalize AI output: uppercase country code, trimmed city name
    const rawItems=parsed.candidates.map(item=>item ? {
      city: typeof item.city==='string' ? item.city.trim() : '',
      country: typeof item.country==='string' ? item.country.trim().toUpperCase() : '',
      reason: typeof item.reason==='string' ? item.reason.trim() : '',
      photoKind:item.photoKind==='food'?'food':'attraction',
      photoTopics:Array.isArray(item.photoTopics) ? [...new Set(item.photoTopics.filter(topic=>typeof topic==='string' &&
        topic.trim() && topic.length<=120 && !topic.includes('|') &&
        !/^(밀키트|레시피|식료품|meal kits?|recipes?|groceries)$/i.test(topic.trim())).map(topic=>topic.trim()))].slice(0,6) : [],
    } : null);
    const valid=rawItems.filter(item=>item &&
      item.city && item.city.length<=100 && !item.city.includes(',') &&
      /^[A-Z]{2}$/.test(item.country) && item.country!=='KP' &&
      (input.scope==='global' || (input.scope==='korea')===(item.country==='KR')) &&
      item.reason && item.reason.length<=500 &&
      !excludes.has(item.city.toLocaleLowerCase('en')));
    const unique=new Map();
    for (const item of valid) {
      const signature=item.city.trim().toLowerCase()+','+item.country;
      if (!unique.has(signature)) unique.set(signature,item);
    }
    signal?.throwIfAborted();
    // Strip Korean/Japanese administrative suffixes before name comparison.
    // e.g. "Gyeongju-si" → "Gyeongju", "Seoul Special City" → "Seoul"
    function stripAdmin(name) {
      return name
        .replace(/(특별자치시|광역시|특별시|시|군)$/u,'')
        .replace(/\s+(special city|metropolitan city|metropolitan autonomous city|special autonomous city|special self-governing city|prefecture)$/i,'')
        .replace(/[-\s]+(si|do|gu|gun|eup|myeon|dong|fu|ken|to|shi|ku|machi|mura)$/i,'')
        .trim();
    }
    const geoStarted=performance.now();
    const verified=await Promise.allSettled([...unique.values()].map(async item=>{
      const nativeKorean=item.country==='KR' && /\p{Script=Hangul}/u.test(item.city);
      const matches=await weather.search(item.city,nativeKorean ? 'ko' : 'en',item.country);
      const cityNorm=item.city.normalize('NFKC').trim().toLowerCase();
      const cityBase=stripAdmin(cityNorm);
      const canonical=item.country==='KR' && domesticPlaceAlias(item.city);
      const knownName=item.country==='KR' && (canonical?stripAdmin(canonical):koreanAlias(cityBase) || cityBase);
      const gyeonggiGwangju=knownName==='광주' && /경기(?:도)?\s*광주|Gwangju.{0,24}Gyeonggi/i.test(input.preferences ?? '');
      const indexed=matches.filter(row=>row.adminCode && row.countryCode===item.country);
      const area=indexed.length?null:(gyeonggiGwangju?[[37.41,127.26],'경기도']:koreanAreas[knownName]);
      const verifiedMatches=matches.filter(row=>{
        if (row.countryCode!==item.country) return false;
        const rowNorm=row.name.normalize('NFKC').trim().toLowerCase();
        const rowBase=stripAdmin(rowNorm);
        return rowNorm===cityNorm || rowBase===cityBase ||
          (canonical && domesticPlaceAlias(row.name)===canonical) ||
          (item.country==='KR' && koreanAlias(cityBase) && koreanAlias(cityBase)===koreanAlias(rowBase)) ||
          rowNorm.startsWith(cityNorm+' ') || cityNorm.startsWith(rowNorm+' ');
      });
      const nearKnownArea=area && verifiedMatches.find(row=>nearCity(row,area[0]));
      const location=indexed.length ? (indexed.length===1?indexed[0]:null) : nearKnownArea || verifiedMatches.find(row=>!area ||
        !Number.isFinite(row.latitude) || !Number.isFinite(row.longitude));
      if (!location) return null;
      if (location.adminCode && weather.verifyDescription && !await weather.verifyDescription(location,item.reason))return null;
      const display=input.lang==='ko' && !nativeKorean && weather.locationById ?
        await weather.locationById(location.id,'ko').catch(()=>null) : null;
      const localized=display?.countryCode===location.countryCode ? display : location;
      const localName=input.lang==='ko' && item.country==='KR' && !/\p{Script=Hangul}/u.test(localized.name) &&
        (koreanAlias(cityBase) || koreanAlias(stripAdmin(localized.name.toLowerCase())));
      const name=localName || localized.name;
      const region=input.lang==='ko' && area && nearCity(location,area[0]) ? area[1]+' · 대한민국' : localized.region;
      const hangulCount=item.reason.match(/\p{Script=Hangul}/gu)?.length ?? 0;
      const latinCount=item.reason.match(/\p{Script=Latin}/gu)?.length ?? 0;
      const reason=input.lang==='ko' && (!hangulCount || latinCount>hangulCount || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(item.reason))
        ? ((item.photoKind==='food' && !input.analysis?.excluded?.length && koreanReason[name]) ||
          `${name}은(는) 선택하신 여행 범위에서 위치를 확인한 후보입니다. 세부 추천 이유는 확인하지 못했습니다.`)
        : item.reason;
      const purpose=input.purpose?.primary;
      const primary=purpose==='food'?'food':['sightseeing','rest'].includes(purpose)?'attraction':item.photoKind;
      const extra=primary==='food'?'attraction':'food';
      const photoTopics=primary===item.photoKind?item.photoTopics:[];
      return {location:{...localized,name,...(region?{region}:{})},reason,
        ...(purpose!=='backpacking' && (photoTopics.length || regionalGallery(primary,location.latitude,location.longitude))
          ? {photoKind:primary,photoTopics} : {}),
        ...(!purpose || purpose==='automatic' ? regionalGallery(extra,location.latitude,location.longitude)?{extraPhotoKind:extra}:{} : {})};
    }));
    timing?.mark('city_search',geoStarted);
    if (valid.length && verified.every(x=>x.status==='rejected')) throw fault(502,'aiGeoError');
    const keep=new Map();
    const excludedIds=new Set(input.excludeLocationIds ?? []);
    for (const result of verified) {
      if (result.status==='fulfilled' && result.value && !keep.has(result.value.location.id) && !excludedIds.has(result.value.location.id)) {
        keep.set(result.value.location.id,result.value);
      }
    }
    signal?.throwIfAborted();
    const candidates=await Promise.all([...keep.values()].map(async item=>{
      const weatherStarted=performance.now();
      const forecast=input.deferForecast ? null : weather.forecast(item.location,input.start,input.end).then(data=>{
        const values=key=>data.hourly.map(hour=>hour[key]).filter(Number.isFinite);
        const temperatures=values('temperature_2m');
        const probabilities=values('precipitation_probability');
        return {
          days:new Set(data.hourly.map(hour=>hour.day)).size,
          minC:temperatures.length ? Math.min(...temperatures) : null,
          maxC:temperatures.length ? Math.max(...temperatures) : null,
          maxRainChance:probabilities.length ? Math.max(...probabilities) : null,
          checkedAt:data.checkedAt,
        };
      }).catch(()=>null).finally(()=>timing?.mark('forecast',weatherStarted));
      const campingStarted=performance.now();
      const facilities=input.backpacking ? checkBackpacking(backpackingProvider,item.location,input.lang,input.backpacking,officialCamping)
        .finally(()=>timing?.mark('camp_facilities',campingStarted)) : undefined;
      const proof=input.purpose && !input.backpacking && verifyPurposePlaces(placesProvider,item.location,input.lang,input.purpose)
        .catch(error=>({error}));
      const [summary,backpacking,placesByPurpose]=await Promise.all([forecast,facilities,proof]);
      if (placesByPurpose?.error) return {placeLookupError:placesByPurpose.error};
      if (input.backpacking && backpacking?.status!=='found') {
        return {campingNote:{location:item.location,backpacking}};
      }
      if (placesByPurpose && Object.hasOwn(placesByPurpose,input.purpose.primary) && !placesByPurpose[input.purpose.primary].length) return null;
      return {...item,forecast:summary,...(backpacking?{backpacking}:{}),
        ...(placesByPurpose && Object.keys(placesByPurpose).length?{placesByPurpose}:{})};
    }));
    const complete=candidates.filter(item=>item && !item.placeLookupError && !item.campingNote);
    const campingNotes=candidates.flatMap(item=>item?.campingNote?[item.campingNote]:[]);
    const placeLookupError=candidates.find(item=>item?.placeLookupError)?.placeLookupError;
    if (!complete.length && placeLookupError) throw placeLookupError;
    if (explore) for (let index=complete.length-1;index>0;index--) {
      const other=Math.floor(Math.random()*(index+1));
      [complete[index],complete[other]]=[complete[other],complete[index]];
    }
    return {candidates:complete.slice(0,3),incomplete:Boolean(placeLookupError) || verified.some(x=>x.status==='rejected'),
      ...(campingNotes.length?{campingNotes}:{}),attemptedCities:[...keep.values()].map(item=>item.location)};
  }
  return async function suggest(input,signal,timing) {
    const stated=input.preferences?.match(/(?:^|[\s,])(?:((?:[가-힣]{2,12})(?:특별자치도|도|광역시|특별시))\s+)?([가-힣]{2,24}?)(?:으?로)\s*(?:가고\s*싶|가려고|여행(?:하고|을\s*가고)|떠나고\s*싶)/u)?.slice(1).filter(Boolean).join(' ');
    const statedMatches=weather.hasAdmin && stated && input.scope!=='overseas'?
      await weather.search(stated,input.lang,'KR').catch(()=>[]):[];
    const verifiedStated=statedMatches.some(row=>row.adminCode);
    const destination=(verifiedStated?stated:(input.analysis?.destination || stated))?.trim();
    const resolved=weather.hasAdmin && destination && input.backpacking && input.scope!=='overseas'?
      (verifiedStated?statedMatches:await weather.search(destination,input.lang,'KR')):null;
    const campingArea=resolved?.length===1?resolved[0]:null;
    if (input.backpacking && campingDirectory && input.scope!=='overseas' &&
      (!destination || !weather.hasAdmin || campingArea)) {
      const excluded=new Set(input.excludeLocationIds ?? []);
      const page=input.campingPage ?? 1;
      const directoryArea=campingArea?.nameKo ?? destination;
      let directoryResult=await campingDirectory({area:directoryArea,kind:input.backpacking.kind,signal,page}).catch(()=>null);
      const compatible=site=>input.backpacking.kind==='autocamp'?site.vehicleVerified:site.walkCamping;
      if (page===1 && directoryResult?.hasMore && !directoryResult.rows.some(compatible)) {
        directoryResult=await campingDirectory({area:directoryArea,kind:input.backpacking.kind,signal,page:2}).catch(()=>directoryResult);
        if (directoryResult) input={...input,campingPage:2};
      }
      signal?.throwIfAborted();
      const directoryRows=directoryResult?.rows ?? [];
      const regional=campingArea && placesProvider?.filterRegion?await placesProvider.filterRegion({
        ...campingArea,allowNearby:Boolean(input.backpacking.radiusKm),radiusKm:input.backpacking.radiusKm,
      },directoryRows):directoryRows;
      const entries=await Promise.all(regional.filter(site=>!excluded.has(site.id) &&
        (!destination || campingArea || site.address.includes(destination.replace(/(?:시|군)$/u,''))) &&
        (input.backpacking.kind==='autocamp'?site.vehicleVerified:site.walkCamping)).map(async site=>{
        const location={id:site.id,name:site.name,region:site.region,latitude:site.latitude,longitude:site.longitude,timezone:'Asia/Seoul',countryCode:'KR'};
        const result=await checkBackpacking(null,location,input.lang,input.backpacking,async()=>[site]);
        const reason=input.backpacking.kind==='autocamp' ?
          (input.lang==='ko'?'고캠핑에 자동차야영장으로 등록되어 있습니다.':'GoCamping lists this site for drive-in camping.') :
          (input.lang==='ko'?'고캠핑에 일반야영장으로 등록되어 있습니다. 도보 접근 경로는 별도 확인이 필요합니다.':'GoCamping lists this as a general campsite. Walking access is unverified.');
        return {location,backpacking:result,reason};
      }));
      if (entries.length || page>1) {
        const candidates=entries.filter(item=>item.backpacking.status==='found');
        return {candidates,campingNotes:entries.filter(item=>item.backpacking.status!=='found'),incomplete:false,
          campingPage:input.campingPage ?? page,campingHasMore:Boolean(directoryResult?.hasMore) && page<100,
          ...(destination?{fixedDestination:true}:{})};
      }
    }
    if (destination) {
      const norm=value=>value.normalize('NFKC').trim().toLowerCase().replace(/(?:특별자치도|특별자치시|광역시|특별시|시|군|도)$/u,'');
      const qualified=destination.match(/^[가-힣]+(?:도|시)\s+([가-힣]+)$/u);
      const target=norm(qualified?.[1] ?? (input.scope==='overseas'?destination:domesticPlaceAlias(destination) ?? destination));
      const country=input.scope==='korea'?'KR':undefined;
      const matches=resolved ?? (verifiedStated?statedMatches:await weather.search(destination,input.lang,country));
      signal?.throwIfAborted();
      const exact=matches.filter(city=>(city.adminCode || norm(city.name)===norm(destination) || norm(city.name)===target ||
        (city.countryCode==='KR' && norm(domesticPlaceAlias(city.name) ?? city.name)===target)) &&
        city.countryCode!=='KP' && (input.scope==='global' || (input.scope==='korea')===(city.countryCode==='KR')));
      const location=exact[0];
      if (!location) throw fault(422,'fixedDestinationUnavailable');
      if (exact.length>1) {
        return {fixedDestination:true,incomplete:false,candidates:exact.slice(0,5).map(location=>({location,
          reason:input.lang==='ko'?'지역을 확인하고 목적지를 선택하세요.':'Review the region and select your destination.'}))};
      }
      const camping=input.backpacking ? await checkBackpacking(backpackingProvider,location,input.lang,input.backpacking,officialCamping) : null;
      if (camping && camping.status!=='found') return {fixedDestination:true,candidates:[],incomplete:false,campingNotes:[{location,backpacking:camping}]};
      const reason=input.lang==='ko'?'요청에 지정한 목적지입니다.':'This is the destination specified in your request.';
      return {fixedDestination:true,candidates:[{location,reason,...(camping?{backpacking:camping}:{})}],incomplete:false};
    }
    let initial;
    try {initial=await suggestOnce(input,signal,timing,false);}
    catch(error) {
      if (!input.backpacking && !input.preferences?.trim() &&
          ['automatic','sightseeing','rest',undefined].includes(input.purpose?.primary) &&
          ['aiTimeout','aiBusy','aiQuota','aiError'].includes(error.code)) {
        const cities=input.scope==='overseas'?[['Tokyo','JP']]:[['Busan','KR'],['Jeju','KR'],['Seoul','KR']];
        const candidates=[];
        for(const [city,country] of cities) {
          signal?.throwIfAborted();
          const rows=await weather.search(city,input.lang,country).catch(()=>[]);
          const location=rows.find(row=>row.countryCode===country && !input.excludeLocationIds?.includes(row.id) &&
            !input.exclude?.includes(row.name) && officialPlanningNames(row,input.lang).length);
          if (!location) continue;
          const names=officialPlanningNames(location,input.lang).slice(0,2).join(', ');
          candidates.push({location,reason:input.lang==='ko'?`공식 관광 자료에서 확인한 장소 · ${names}`:
            `Places listed by the official tourism board · ${names}`});
        }
        if(candidates.length)return {candidates,incomplete:true,aiUnavailable:true};
      }
      if (!input.backpacking || !officialCamping || input.scope==='overseas' ||
          !['aiTimeout','aiBusy','aiQuota','aiError','aiGeoError'].includes(error.code)) throw error;
      signal?.throwIfAborted();
      const excluded=new Set(input.excludeLocationIds ?? []);
      const campingNotes=(await Promise.allSettled(officialCampingAreas.map(async area=>{
        const choices=await weather.search(area,'ko','KR');
        signal?.throwIfAborted();
        const location=choices.find(city=>(city.name===area || city.name===area+'군') && city.timezone==='Asia/Seoul');
        if (!location || excluded.has(location.id) || input.exclude.includes(location.name)) return null;
        const result=await checkBackpacking(null,location,input.lang,input.backpacking,officialCamping);
        const sites=[...result.sites,...(result.unverifiedSites ?? [])];
        if (!sites.length) return null;
        return {location,backpacking:{status:'unconfirmed',sites:[],unverifiedSites:sites}};
      }))).flatMap(settled=>settled.status==='fulfilled' && settled.value?[settled.value]:[]);
      signal?.throwIfAborted();
      if (!campingNotes.length) throw error;
      return {candidates:[],incomplete:true,campingNotes,aiUnavailable:true};
    }
    const {attemptedCities,...result}=initial;
    if (result.candidates.length || result.incomplete) return result;
    signal?.throwIfAborted();
    const {attemptedCities:_,...retried}=await suggestOnce({...input,
      exclude:[...input.exclude,...attemptedCities.map(city=>city.name)],
      excludeLocationIds:[...(input.excludeLocationIds ?? []),...attemptedCities.map(city=>city.id)],
    },signal,timing,true);
    const campingNotes=[...(result.campingNotes ?? []),...(retried.campingNotes ?? [])];
    return campingNotes.length ? {...retried,campingNotes} : retried;
  };
}
