import { fault } from './faults.mjs';
import { coordinate } from './weather.mjs';
import { officialPlace } from './official-travel.mjs';

const tourTypes={
  12:['tourist_attraction','attraction'],14:['tourist_attraction','attraction','cultural_center'],
  15:['festival','event'],28:['recreation'],32:['lodging'],38:['shopping'],39:['restaurant'],
};
const tourCategories={
  attraction:[12,14],tourist_attraction:[12,14],cultural_center:[14],museum:[14],
  historical_place:[12,14],art_gallery:[14],performing_arts_theater:[14],festival:[15],event:[15],
  recreation:[28],lodging:[32],shopping:[38],shopping_mall:[38],restaurant:[39],
};
const cuisineTypes={'한식':'korean_restaurant','일식':'japanese_restaurant','중식':'chinese_restaurant',
  '회':'sashimi_restaurant','해물,생선':'seafood_restaurant','육류,고기':'bbq'};
const cuisineQueries={...Object.fromEntries(Object.entries(cuisineTypes).map(([name,type])=>[type,name])),
  seafood_restaurant:'해산물',bbq:'고깃집',sushi_restaurant:'초밥'};
const tourId=/^tour_(12|14|15|28|32|38|39)_(\d+)$/;
const kakaoId=/^kakao_(\d+)$/;
const text=value=>typeof value==='string'?value.trim():'';
const point=(x,y)=>text(String(x??'')) && text(String(y??'')) && coordinate(Number(x),180) && coordinate(Number(y),90);
const url=value=>{
  try {const parsed=new URL(value);return parsed.protocol==='https:' && !parsed.username && !parsed.password?parsed.href:'';}
  catch {return '';}
};
const km=(a,b)=>111*Math.hypot(a.latitude-b.latitude,(a.longitude-b.longitude)*Math.cos(b.latitude*Math.PI/180));
const normalized=value=>(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
const domestic=center=>center && (center.countryCode==='KR' || (!center.countryCode && (center.timezone==='Asia/Seoul' ||
  (!center.timezone && center.latitude>=33 && center.latitude<=38.6 && center.longitude>=124 && center.longitude<=132))));

function dailyHours(value) {
  const match=/^매일\s*([01]?\d|2[0-3]):([0-5]\d)\s*[-~–]\s*([01]?\d|2[0-3]):([0-5]\d)$/u.exec(value);
  if(!match)return [];
  const [start,startMinute,end,endMinute]=match.slice(1).map(Number);
  if(start*60+startMinute>=end*60+endMinute)return [];
  return Array.from({length:7},(_,day)=>({open:{day,hour:start,minute:startMinute},close:{day,hour:end,minute:endMinute}}));
}
function withHours(place,intro) {
  const openingHoursText=text(intro?.opentimefood || intro?.usetime || intro?.usetimeculture ||
    intro?.usetimeleports || intro?.opentime || intro?.playtime);
  const regular=dailyHours(openingHoursText);
  return openingHoursText?{...place,openingHoursText,regular,openingStatus:regular.length?'published':'published_text'}:place;
}
export function placeFitsActivity(place,type,meal=false) {
  const types=place.types ?? [];
  const food=place.foodVenue || types.some(item=>['restaurant','cafe','bakery','bbq','meal_takeaway','food_court'].includes(item) ||
    item.endsWith('_restaurant'));
  const lodging=types.some(item=>['lodging','hotel','hostel','guesthouse','resort','pension','camp_site'].includes(item));
  if(meal || ['restaurant','cafe','bakery','bbq'].includes(type) || type?.endsWith('_restaurant')) {
    return !lodging && !types.includes('wedding_venue') && !/예식장|결혼식장|웨딩홀/u.test(place.name ?? '');
  }
  if(['supermarket','food_shop','market','night_market'].includes(type))return !types.includes('convenience_store');
  if(!type || ['attraction','tourist_attraction','museum','art_gallery','historical_place','cultural_center'].includes(type)) {
    return !food && !lodging && !types.some(item=>['playground','sports_facility','wedding_venue'].includes(item)) &&
      !/어린이공원|체육공원|소공원/u.test(place.name ?? '');
  }
  return true;
}

export function samePlace(a,b) {
  if (a.id && a.id===b.id)return true;
  const name=normalized(a.name),address=normalized(a.address);
  return Boolean(name && normalized(b.name)===name && ((address && normalized(b.address)===address) ||
    ([a.latitude,a.longitude,b.latitude,b.longitude].every(Number.isFinite) && km(a,b)<=0.15)));
}

export function mergePlaceCandidates(...groups) {
  const merged=[];
  const ids=new Set();
  for(const row of groups.flat()){
    if(!row?.id || ids.has(row.id))continue;
    const duplicate=merged.findIndex(existing=>samePlace(existing,row));
    if (duplicate>=0) {
      const existing=merged[duplicate];
      if (!existing.regular?.length && row.regular?.length && existing.sourceKind===row.sourceKind) {
        merged[duplicate]={...existing,regular:row.regular,openingStatus:'published',openingHoursText:row.openingHoursText};
      }
    } else merged.push(row);
    ids.add(row.id);
  }
  return merged;
}

function tourPlace(item,now){
  const type=Number(item?.contenttypeid);
  const id=String(item?.contentid??'');
  const name=text(item?.title);
  if(!tourTypes[type] || !/^\d+$/.test(id) || !name || !point(item.mapx,item.mapy))return null;
  const address=[text(item.addr1),text(item.addr2)].filter(Boolean).join(' ');
  const subcategory=text(item.lclssystm3)||text(item.cat3);
  const specific={
    A02060100:'museum',A02060500:'art_gallery',A02060600:'performing_arts_theater',
  }[text(item.cat3)];
  const types=[...tourTypes[type],...(specific?[specific]:[])];
  const source='https://korean.visitkorea.or.kr/search/search_list.do?keyword='+encodeURIComponent(name);
  return {id:`tour_${type}_${id}`,name,nameKo:name,originalName:name,countryCode:'KR',
    region:address.split(/\s+/).slice(0,2).join(' '),address,latitude:Number(item.mapy),longitude:Number(item.mapx),
    ...(item.ldongregncd?{regionCode:String(item.ldongregncd)}:{}),
    ...(item.ldongsigngucd?{districtCode:String(item.ldongsigngucd)}:{}),
    types,subcategory,source,sourceKind:'tourapi',
    providerLabel:'한국관광공사 TourAPI',website:url(item.homepage),phone:text(item.tel),description:text(item.overview),
    openingStatus:'unknown',priceStatus:'unknown',checkedAt:new Date(now).toISOString()};
}

function kakaoPlace(item,now){
  const id=String(item?.id??'');
  const name=text(item?.place_name);
  const category=text(item?.category_name);
  const group=item?.category_group_code;
  if (!/^\d+$/.test(id) || !name || !point(item.x,item.y) || !['FD6','CE7'].includes(group) ||
    /예식장|웨딩홀|결혼식장|장례식장|출장뷔페/u.test(category+' '+name))return null;
  const categories=category.split('>').map(x=>x.trim());
  const types=group==='CE7'?['cafe']:['restaurant',...Object.entries(cuisineTypes)
    .filter(([key])=>categories.includes(key)).map(([,value])=>value)];
  if(categories.some(value=>['초밥,롤','초밥'].includes(value)))types.push('sushi_restaurant');
  const address=text(item.road_address_name)||text(item.address_name);
  const source='https://place.map.kakao.com/'+id;
  return {id:'kakao_'+id,name,nameKo:name,originalName:name,countryCode:'KR',
    region:address.split(/\s+/).slice(0,2).join(' '),address,latitude:Number(item.y),longitude:Number(item.x),
    types,subcategory:category,source,sourceKind:'kakao',providerLabel:'카카오 로컬',website:source,phone:text(item.phone),
    openingStatus:'unknown',priceStatus:'unknown',checkedAt:new Date(now).toISOString()};
}

export function makeKoreanPlaces(base,env=process.env,fetcher=fetch,clock=Date.now,catalog,admin){
  const {TOURAPI_KEY:tourKey,KAKAO_REST_KEY:kakaoKey}=env;
  if(!tourKey && !kakaoKey && !catalog)return base;
  const cached=new Map(),pending=new Map(),details=new Map(),providerLimits=new Map();
  function request(provider,endpoint,params,headers){
    const key=JSON.stringify([provider,endpoint,params]);
    const saved=cached.get(key);
    if(saved?.expires>clock())return Promise.resolve(saved.rows);
    if(pending.has(key))return pending.get(key);
    const now=clock();
    let limit=providerLimits.get(provider);
    if(!limit || limit.until<=now) {
      limit={until:now+60000,calls:0,blocked:limit?.blocked ?? 0};
      providerLimits.set(provider,limit);
    }
    if(limit.blocked>now || limit.calls>=28)return Promise.reject(fault(429,'mapsBusy'));
    limit.calls++;
    const work=(async()=>{
      const target=new URL(endpoint);
      target.search=new URLSearchParams({...params,...(provider==='tourapi'?{serviceKey:tourKey}:{})});
      let response;
      const options={headers,signal:AbortSignal.timeout(4500),redirect:'error'};
      try {
        response=await fetcher(target,options);
        if ([502,503,504].includes(response.status) && !response.headers.has('Retry-After') && limit.calls<28) {
          limit.calls++;
          await response.body?.cancel();
          await new Promise(resolve=>setTimeout(resolve,250));
          response=await fetcher(target,options);
        }
      }
      catch {throw fault(502,'mapsError');}
      if(response.status===429){
        const after=response.headers.get('Retry-After');
        const delay=after && /^\d+$/.test(after)?Number(after)*1000:after?Date.parse(after)-clock():30000;
        limit.blocked=clock()+Math.min(300000,Math.max(1000,Number.isFinite(delay)?delay:30000));
        throw fault(429,'mapsBusy');
      }
      if(!response.ok)throw fault(502,response.status===401||response.status===403?'mapsProviderAuth':'mapsError');
      const data=await response.json().catch(()=>null);
      let rows;
      if(provider==='tourapi'){
        const code=data?.response?.header?.resultCode;
        if (code==='22') {limit.blocked=clock()+60000;throw fault(429,'mapsBusy');}
        if(code!=='0000' && code!=='00')throw fault(502,'mapsError');
        rows=data.response.body?.items?.item ?? [];
        if(!Array.isArray(rows))rows=[rows];
      } else rows=data?.documents;
      if(!Array.isArray(rows))throw fault(502,'mapsError');
      if(cached.size>=180)cached.delete(cached.keys().next().value);
      cached.set(key,{rows,expires:clock()+120000});
      return rows;
    })().finally(()=>pending.delete(key));
    pending.set(key,work);
    return work;
  }
  const tour=(operation,params)=>request('tourapi','https://apis.data.go.kr/B551011/KorService2/'+operation,
    {MobileOS:'WEB',MobileApp:'DHTRAVEL',_type:'json',...params});
  const kakao=(operation,params)=>request('kakao','https://dapi.kakao.com/v2/local/search/'+operation+'.json',
    params,{Authorization:'KakaoAK '+kakaoKey});
  const remember=rows=>rows.map(row=>{
    if(details.size>=250)details.delete(details.keys().next().value);
    details.set(row.id,{row,expires:clock()+300000});
    return row;
  });
  async function lookup(query,center,lang,type){
    if(!domestic(center))return [];
    const tourIds=tourCategories[type] ?? (type?[]:[null]);
    const category=type==='cafe'?'CE7':(!type || type==='restaurant' || type.endsWith('_restaurant') || type==='bbq')?'FD6':null;
    const radius=12000;
    const region=/^\d{2}$/.test(center.regionCode ?? '')?{lDongRegnCd:center.regionCode,
      ...(/^\d{3}$/.test(center.districtCode ?? '')?{lDongSignguCd:center.districtCode}:{})}:{};
    const nearest={mapX:center.longitude,mapY:center.latitude,radius,arrange:'E',numOfRows:30,...region};
    const jobs=[];
    if(tourKey)for(const contentTypeId of tourIds) jobs.push(tour(type?'locationBasedList2':'searchKeyword2',
      type?{...nearest,contentTypeId}:{keyword:query,numOfRows:30,...region}).then(async items=>{
        if (!items.length && type && region.lDongRegnCd) {
          items=await tour('areaBasedList2',{...region,contentTypeId,numOfRows:30});
        }
        return items.map(item=>tourPlace(item,clock())).filter(Boolean);
      }));
    if(kakaoKey && category) {
      const geo={x:center.longitude,y:center.latitude,radius,size:15,sort:'distance',category_group_code:category};
      const broad=type==='restaurant'||type==='cafe';
      const keyword=/[가-힣]/u.test(query)?query:(cuisineQueries[type] ?? query);
      jobs.push(kakao(broad?'category':'keyword',broad?geo:{...geo,query:keyword}).then(items=>items.map(item=>kakaoPlace(item,clock())).filter(Boolean)));
    }
    const settled=await Promise.allSettled(jobs);
    const rows=settled.flatMap(job=>job.status==='fulfilled'?job.value:[]).filter(place=>km(place,center)<=radius/1000)
      .filter(place=>!type || (place.types.includes(type) && placeFitsActivity(place,type)));
    if(!rows.length && settled.some(job=>job.status==='rejected'))throw settled.find(job=>job.status==='rejected').reason;
    return remember(rows.map(place=>({...place,nearby:true})));
  }
  async function searchWithFallback(query,center,lang,type,fallback){
    if(!domestic(center)) {
      const rows=await fallback(center);
      return admin && center?.countryCode?admin.filter(center,rows):rows;
    }
    const nearby=center.allowNearby===true;
    center=await admin?.confirm(center,lang) ?? center;
    const scoped=async rows=>admin ? admin.filter(center,rows,{nearby}) : rows;
    const local=(await scoped(await catalog?.search(query,center,lang,type).catch(()=>[]) ?? []))
      .filter(place=>!type || placeFitsActivity(place,type));
    if(local.length>=(type?6:1))return mergePlaceCandidates(local);
    let primary=[],failure;
    try {primary=await scoped(await lookup(query,center,lang,type));} catch(error){failure=error;}
    const known=mergePlaceCandidates(local,primary);
    if(known.length>=8 || (known.length && !tourKey && !kakaoKey))return known;
    try {
      const backup=await scoped(await fallback(center));
      const matching=type?backup.filter(place=>placeFitsActivity(place,type)):backup;
      if (!known.length && !matching.length && failure) throw failure;
      return mergePlaceCandidates(known,matching);
    } catch(error){if(known.length)return known;throw failure ?? error;}
  }
  const internal=id=>tourId.test(id) || kakaoId.test(id);
  async function getDetails(id,lang){
    if(!internal(id)) {
      const local=catalog?.details(id,lang);
      if(!local)return base.details(id,lang);
      return await base.details(id,lang).catch(()=>null) ?? local;
    }
    const saved=details.get(id);
    const match=tourId.exec(id);
    if(!match || !tourKey)return saved?.expires>clock()?saved.row:null;
    const [,contentTypeId,contentId]=match;
    const [basic,intro]=await Promise.allSettled([
      tour('detailCommon2',{contentId}),tour('detailIntro2',{contentId,contentTypeId}),
    ]);
    const item=basic.status==='fulfilled'?basic.value[0]:null;
    const place=(item && tourPlace({...item,contentid:contentId,contenttypeid:contentTypeId},clock())) ??
      (saved?.expires>clock()?saved.row:null);
    if(!place)return null;
    return withHours(place,intro.status==='fulfilled'?intro.value[0]:null);
  }
  return {...base,
    ...(admin?{filterRegion:(center,rows)=>admin.filter(center,rows,{nearby:center.allowNearby===true})}:{}),
    koreanProviders:{tourapi:Boolean(tourKey),kakao:Boolean(kakaoKey)},
    search:(query,destination,lang,center)=>searchWithFallback(query,center,lang,null,scoped=>base.search(query,destination,lang,scoped)),
    planningSearch:(query,center,lang,type)=>searchWithFallback(query,center,lang,type,scoped=>base.planningSearch(query,scoped,lang,type)),
    recommendationSearch:(query,center,lang,type)=>searchWithFallback(query,center,lang,type,
      scoped=> (base.recommendationSearch ?? base.planningSearch).call(base,query,scoped,lang,type)),
    ...(base.backpackingSearch && catalog?{async backpackingSearch(center,lang,options){
      if(!domestic(center))return base.backpackingSearch(center,lang);
      const [sites,food]=await Promise.all(['camp_site','restaurant'].map(type=>catalog.search('',center,lang,type).catch(()=>[])));
      const local=mergePlaceCandidates(sites,food.filter(place=>placeFitsActivity(place,'restaurant')));
      const regionFilter=rows=>admin ? admin.filter({...center,radiusKm:options?.radiusKm},rows,{nearby:true}) : rows;
      if(sites.length>=3 && !options?.toilet && (options?.radiusKm ?? 12)<=12)return regionFilter(local);
      try {return regionFilter(mergePlaceCandidates(await base.backpackingSearch(center,lang,options),local));}
      catch(error){if(local.length)return regionFilter(local);throw error;}
    }}:{}),
    details:getDetails,
    async planningDetails(place){
      if(!tourId.test(place.id) || !tourKey)return place;
      const [,contentTypeId,contentId]=tourId.exec(place.id);
      const [published]=await tour('detailIntro2',{contentId,contentTypeId});
      return withHours(place,published);
    },
    async photos(id,lang){
      if(!internal(id))return base.photos(id,lang);
      if(!tourId.test(id) || !tourKey)return [];
      const [, ,contentId]=tourId.exec(id);
      const rows=await tour('detailImage2',{contentId,imageYN:'Y'}).catch(()=>[]);
      return rows.filter(row=>['Type1','Type3'].includes(row.cpyrhtDivCd)).flatMap(row=>{
        const image=url(text(row.originimgurl).replace(/^http:/i,'https:'));
        return image?[{image,source:image,author:'한국관광공사',authors:[{name:'한국관광공사',profile:'https://korean.visitkorea.or.kr/'}],
          license:row.cpyrhtDivCd==='Type1'?'공공누리 제1유형':'공공누리 제3유형'}]:[];
      }).slice(0,4);
    },
    async route(from,to,mode,lang){
      const local=[catalog?.details(from,lang),catalog?.details(to,lang)];
      if(!local.some(Boolean) && !internal(from) && !internal(to))return base.route(from,to,mode,lang);
      if(!base.routePoints)return null;
      const [a,b]=await Promise.all([from,to].map((id,index)=>local[index] ?? officialPlace(id,lang) ?? getDetails(id,lang)));
      return base.routePoints(a,b,mode,local.every(Boolean));
    },
  };
}
