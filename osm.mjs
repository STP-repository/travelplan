import { fault } from './faults.mjs';
import { coordinate } from './weather.mjs';
import { officialPlace } from './official-travel.mjs';
import { makeCandidatePhotos } from './candidate-photos.mjs';

const primary='https://ovp.dresel.systems';
const globalBackup='https://overpass.private.coffee/api/interpreter';
const publicBackup='https://overpass-api.de/api/interpreter';
function region({latitude,longitude}) {
  if(longitude < -30) return latitude<12?'sa':latitude<32?'ca':'na';
  if(longitude>110 && latitude< -10)return 'oc';
  if(longitude>44)return 'as';
  return latitude<33?'af':'eu';
}
const profiles={DRIVE:'car',WALK:'foot',BICYCLE:'bike'};
const filters={
  breakfast_restaurant:['breakfast','yes'],korean_restaurant:['cuisine','korean'],
  japanese_restaurant:['cuisine','japanese;ramen;udon;soba;sushi;yakitori;okonomiyaki;tonkatsu;tempura'],
  chinese_restaurant:['cuisine','chinese'],italian_restaurant:['cuisine','italian'],
  french_restaurant:['cuisine','french'],indian_restaurant:['cuisine','indian'],thai_restaurant:['cuisine','thai'],
  vietnamese_restaurant:['cuisine','vietnamese'],seafood_restaurant:['cuisine','seafood'],
  sushi_restaurant:['cuisine','sushi;sashimi'],sashimi_restaurant:['cuisine','sashimi'],
  bbq:['cuisine','barbecue;bbq;korean_barbecue'],
  vegetarian_restaurant:['diet:vegetarian','only'],bakery:['shop','bakery'],museum:['tourism','museum'],
  art_gallery:['tourism','gallery'],historical_place:['historic',null],cultural_center:['amenity','arts_centre'],
  attraction:['tourism','attraction'],tourist_attraction:['tourism','attraction;viewpoint;museum;gallery'],
  park:['leisure','park'],hiking_area:['route','hiking'],botanical_garden:['garden:type','botanical'],
  aquarium:['tourism','aquarium'],spa:['leisure','spa'],cafe:['amenity','cafe'],shopping_mall:['shop','mall'],
  market:['amenity','marketplace'],observation_deck:['tourism','viewpoint'],performing_arts_theater:['amenity','theatre'],
  camp_site:['tourism','camp_site'],beach:['natural','beach'],zoo:['tourism','zoo'],
  library:['amenity','library'],restaurant:['amenity','restaurant'],supermarket:['shop','supermarket;grocery'],
  food_shop:['shop','supermarket;grocery;greengrocer'],convenience_store:['shop','convenience'],
  lodging:['tourism','hotel;hostel;guest_house;apartment;resort;chalet;motel'],
  trailhead:['highway','trailhead'],drinking_water:['amenity','drinking_water'],
  hotel:['tourism','hotel'],hostel:['tourism','hostel'],guesthouse:['tourism','guest_house'],
  resort:['tourism','resort'],pension:['tourism','chalet;guest_house'],
};
const aliases={
  '식당':'restaurant','맛집':'restaurant','음식점':'restaurant','레스토랑':'restaurant','밥집':'restaurant',
  '한식당':'restaurant','한식':'restaurant','갈비':'restaurant','삼겹살':'restaurant','불고기':'restaurant',
  '고기':'restaurant','치킨':'restaurant','족발':'restaurant','보쌈':'restaurant',
  '분식':'restaurant','김밥':'restaurant','냉면':'restaurant','국밥':'restaurant','찌개':'restaurant',
  '고깃집':'restaurant','치킨집':'restaurant','갈비집':'restaurant','돼지국밥':'restaurant',
  '한정식':'restaurant','찜닭':'restaurant','곱창':'restaurant','회':'restaurant',
  '일식':'japanese_restaurant','초밥':'japanese_restaurant','스시':'japanese_restaurant','라멘':'japanese_restaurant',
  '중식':'chinese_restaurant',
  '해물':'restaurant','해산물':'restaurant','횟집':'restaurant','회집':'restaurant','수산물':'restaurant',
  '카페':'cafe','커피':'cafe','커피숍':'cafe','디저트카페':'cafe','커피전문점':'cafe',
  '박물관':'museum','전시관':'museum','미술관':'art_gallery',
  '관광지':'attraction','명소':'attraction','관광':'attraction','관광명소':'attraction',
  '여행지':'attraction','스팟':'attraction','포토스팟':'attraction',
  '볼거리':'attraction','랜드마크':'attraction','케이블카':'attraction','야경':'attraction',
  '테마파크':'attraction','놀이공원':'attraction','워터파크':'attraction',
  '유적':'historical_place','유적지':'historical_place',
  '사찰':'historical_place','절':'historical_place','궁':'historical_place','성':'historical_place',
  '전통마을':'historical_place','한옥마을':'historical_place','한옥':'historical_place',
  '공원':'park','수목원':'botanical_garden','식물원':'botanical_garden',
  '해변':'beach','해수욕장':'beach','바닷가':'beach','해안':'beach',
  '전망대':'observation_deck','뷰포인트':'observation_deck','뷰':'observation_deck',
  '시장':'market','재래시장':'market','전통시장':'market','야시장':'market',
  '쇼핑몰':'shopping_mall','백화점':'shopping_mall',
  '동물원':'zoo','수족관':'aquarium',
  '도서관':'library','베이커리':'bakery','빵집':'bakery','스파':'spa',
  'coffee shop':'cafe','art gallery':'art_gallery','restaurants':'restaurant',
  'korean restaurant':'restaurant','seafood restaurant':'restaurant','local restaurant':'restaurant',
  'attraction':'attraction','tourist attraction':'attraction','sightseeing':'attraction',
};
const descriptorRe=/\s*(관광지?|여행지?|맛집|추천|명소|야경|뷰포인트?|포토스팟|관람|트레킹|체험|드라이브|볼거리|랜드마크)\s*/g;
function stripDescriptors(str){return str.replace(descriptorRe,' ').trim().replace(/\s+/g,' ');}
function qualityScore(place){
  return (place.openingHoursText?2:0)+(place.website?2:0)+(place.phone?1:0)+
    (place.address?.trim()?1:0)+((place.wikimediaPage||place.imageUrl)?2:0);
}
const idPattern=/^osm_(node|way|relation)_([1-9]\d{0,18})(?:_(eu|na|ca|sa|as|af|oc))?$/;
export const isOsmId=id=>typeof id==='string' && idPattern.test(id);
const days=['Su','Mo','Tu','We','Th','Fr','Sa'];
const string=value=>typeof value==='string'?value.slice(0,500):'';
const literal=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

function hours(value){
  if(value==='24/7')return [{open:{day:0,hour:0,minute:0}}];
  if(typeof value!=='string' || value.length>350)return;
  const out=[];
  for(const rule of value.split(';')){
    const match=/^(Su|Mo|Tu|We|Th|Fr|Sa)(?:-(Su|Mo|Tu|We|Th|Fr|Sa))? ([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-4]):([0-5]\d)$/.exec(rule.trim());
    if(!match)return;
    const [,a,b,oh,om,ch,cm]=match;
    const start=Number(oh)*60+Number(om),end=Number(ch)*60+Number(cm);
    if (end===start || end>1440)return;
    const until=days.indexOf(b??a);
    for(let i=days.indexOf(a);;i=(i+1)%7){
      out.push({open:{day:i,hour:Number(oh),minute:Number(om)},
        close:{day:end<start || end===1440?(i+1)%7:i,hour:Number(ch)%24,minute:Number(cm)}});
      if(i===until)break;
    }
  }
  return out;
}
function website(v){
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
export function osmPlace(row,lang,zone){
 if(!['node','way','relation'].includes(row?.type)||!Number.isSafeInteger(row.id)||row.id<1)return null;
 const tags=row.tags??{};
 const name=string(tags['name:'+lang]??tags.name??tags['name:en']) ||
   (tags.highway==='trailhead'?(lang==='ko'?'지도에 등록된 등산로 입구':'Mapped trailhead'):
    tags.amenity==='drinking_water' && tags.drinking_water!=='no'?(lang==='ko'?'지도에 등록된 식수 시설':'Mapped drinking water'):'');
 const latitude=row.lat??row.center?.lat,longitude=row.lon??row.center?.lon;
 if(!name||!coordinate(latitude,90)||!coordinate(longitude,180))return null;
 const servesFood=['restaurant','fast_food','cafe','food_court'].includes(tags.amenity);
 const types=Object.entries(filters).filter(([type,pair])=>{
   const [key,value]=pair;
   if (key==='cuisine' && !servesFood) return false;
   if (['attraction','tourist_attraction'].includes(type) && (servesFood || tags.highway ||
       ['playground','sports_centre','pitch'].includes(tags.leisure) || /어린이공원|체육공원|소공원/u.test(name))) return false;
   if (type==='drinking_water' && tags.drinking_water==='no') return false;
   return value===null ? Boolean(tags[key]) : String(tags[key]??'').split(';').some(tag=>value.split(';').includes(tag.trim()));
 }).map(([type])=>type);
 if (['events_venue','banquet_hall'].includes(tags.amenity) || tags.events_venue==='wedding' ||
     /예식장|웨딩홀|결혼식장/u.test(name)) types.push('wedding_venue');
 if (['sports_centre','pitch','stadium'].includes(tags.leisure)) types.push('sports_facility');
 if (tags.leisure==='playground') types.push('playground');
 const wikimediaPage=typeof tags.wikimedia_commons==='string'&&tags.wikimedia_commons.trim()?tags.wikimedia_commons.trim():undefined;
 const imageUrl=website(tags.image)||undefined;
 return {
   id:'osm_'+row.type+'_'+row.id+'_'+zone,name,latitude,longitude,sourceKind:'osm',source:'https://www.openstreetmap.org/'+row.type+'/'+row.id,
   address:[tags['addr:housenumber'],tags['addr:street'],tags['addr:city'],tags['addr:postcode']].filter(x=>typeof x==='string').join(' ').slice(0,500),
   types,localities:[],regular:hours(tags.opening_hours),openingHoursText:string(tags.opening_hours),
   nameKo:string(tags['name:ko']),originalName:string(tags.name)||name,countryCode:string(tags['addr:country']),
   region:string(tags['addr:province']??tags['addr:state']),subcategory:string(tags.cuisine??tags.tourism??tags.amenity??tags.shop),
   openingStatus:hours(tags.opening_hours)?.length?'published':'unknown',priceStatus:'unknown',
   description:string(tags['description:'+lang]??tags.description),parking:tags.parking==='yes' || tags.parking==='no'?tags.parking:undefined,
   ...(servesFood?{foodVenue:true,cuisine:string(tags.cuisine),menu:website(tags['website:menu']??tags['menu:url'])}:{}),
   phone:string(tags['contact:phone']??tags.phone),website:website(tags['contact:website']??tags.website),attributions:[],
   ...(wikimediaPage?{wikimediaPage}:{}),
   ...(tags.toilets==='yes'||tags.toilets==='no'?{toilets:tags.toilets}:{}),
   ...(typeof tags.ele==='string' && /^-?\d+(?:\.\d+)?$/.test(tags.ele) && Number(tags.ele)>=-500 && Number(tags.ele)<=9000
     ? {elevationMeters:Number(tags.ele)}:{}),
   ...(imageUrl?{imageUrl}:{}),
 };
}
const place=osmPlace;
function condition(query,type){
 const key=query.trim().toLowerCase();
 let mapped=type??aliases[key]??key.replaceAll(' ','_');
 if(!filters[mapped]){
   for(const word of key.split(/\s+/)){if(aliases[word]){mapped=aliases[word];break;}}
 }
 const tag=filters[mapped];
 if(!Array.isArray(tag))return '';
 const [k,v]=tag;
 if(v===null)return '['+JSON.stringify(k)+']';
 const prefix=k==='cuisine'?'["amenity"~"^(restaurant|fast_food|cafe|food_court)$"]':'';
 if (k==='cuisine' || v.includes(';')) {
   return prefix+'['+JSON.stringify(k)+'~'+JSON.stringify('(^|;)[ ]*('+v.replaceAll(';','|')+')[ ]*(;|$)')+']';
 }
 return '['+JSON.stringify(k)+'='+JSON.stringify(v)+']';
}

export function makeOsmProvider(fetcher=fetch,clock=Date.now,persistent){
 const licensedPhotos=makeCandidatePhotos(fetcher);
 const cache=new Map(),pending=new Map(),recentPlans=new Map(),routes=new Map();
 const retryAt=new Map();
 let reset=0,calls=0,nextRoute=0,queued=0;
 async function json(url,opts={},timeout=9500){
   const host=new URL(url).hostname;
   if ((retryAt.get(host) ?? 0)>clock()) throw fault(429,'mapsBusy');
   try{
     const response=await fetcher(url,{...opts,headers:{'User-Agent':'WorldTripAI personal planner/1.0'},redirect:'follow',signal:AbortSignal.timeout(timeout)});
     if(response.status===429){
       const value=response.headers.get('Retry-After');
       const delay=value && /^\d+$/.test(value)?Number(value)*1000:value?Date.parse(value)-clock():30000;
       retryAt.set(host,clock()+Math.min(300000,Math.max(1000,Number.isFinite(delay)?delay:30000)));
       throw fault(429,'mapsBusy');
     }
     if(response.status===504)throw fault(429,'mapsBusy');
     if(!response.ok)throw fault(502,'mapsError');
     return await response.json();
   }catch(error){if(error.status)throw error;throw fault(502,'mapsError');}
 }
 async function request(query,lang,zone,planning=false){
   const key=query+'?'+lang+'?'+zone+(planning?'?plan':'');
   const cached=recentPlans.get(key) ?? (planning && persistent?await persistent.get('place:'+key):null);
   if(planning && cached?.until>clock())return cached.items;
   const stalePlaces=()=>planning && cached?.staleUntil>clock()?cached.items.map(item=>{
     const {regular,current,openingHoursText,...place}=item;
     return {...place,stale:true,checkedAt:cached.checkedAt};
   }):null;
   if(pending.has(key))return pending.get(key);
   if(clock()>=reset){reset=clock()+60000;calls=0;}
   if(calls>=20||pending.size>=4){
     const fallback=stalePlaces();
     if(fallback)return fallback;
     throw fault(429,'mapsBusy');
   }
   calls++;
   const work=(async()=>{
     const options={method:'POST',body:new URLSearchParams({data:'[out:json][timeout:'+(planning?'4':'7')+'];'+query})};
     const local=primary+'/api'+(zone==='eu'?'':'-'+zone)+'/interpreter';
     async function overpass(endpoint,timeout) {
       const data=await json(endpoint,options,timeout);
       if(!Array.isArray(data?.elements)||data.remark)throw fault(502,'mapsError');
       return data;
     }
     let result;
     try{result=await overpass(local,planning?4500:9500);}
     catch(error){
       if(error.status===429)throw error;
       try{result=await overpass(globalBackup,planning?3200:9500);}
       catch(backupError){
         if(backupError.status===429)throw backupError;
         result=await overpass(publicBackup,planning?6500:9500);
       }
     }
     if(!planning && Array.isArray(result.elements) && !result.elements.length){
       try{
         const alternative=await json(globalBackup,options);
         if(Array.isArray(alternative.elements)&&!alternative.remark)result=alternative;
       }catch{}
     }
     if(!Array.isArray(result.elements)||result.remark)throw fault(502,'mapsError');
     const places=result.elements.map(item=>place(item,lang,zone)).filter(Boolean);
     if(planning && places.length){
       if(recentPlans.size>=100)recentPlans.delete(recentPlans.keys().next().value);
       const entry={items:places,checkedAt:new Date(clock()).toISOString(),until:clock()+120000,staleUntil:clock()+600000};
       recentPlans.set(key,entry);
       if(persistent)await persistent.put('place:'+key,entry,entry.staleUntil);
     }
     for(const item of places){
       if(cache.size>=256)cache.delete(cache.keys().next().value);
       cache.set(item.id+'?'+lang,{item,expiry:clock()+300000});
     }
     return places;
   })();
   pending.set(key,work);
   try{return await work;}
   catch(error){const fallback=stalePlaces();if(fallback)return fallback;throw error;}
   finally{pending.delete(key);}
 }
 async function resolve(ids,lang){
   const found=new Map(),byZone=new Map();
   for(const id of new Set(ids)){
     const match=idPattern.exec(id);
     if(!match)continue;
     const stored=cache.get(id+'?'+lang);
     const zone=match[3] ?? 'eu';
     const canonical='osm_'+match[1]+'_'+match[2]+'_'+zone;
     const known=stored ?? cache.get(canonical+'?'+lang);
     if(known?.expiry>clock()) found.set(id,known.item);
     else {
       if(!byZone.has(zone))byZone.set(zone,[]);
       byZone.get(zone).push({id,canonical,query:match[1]+'('+match[2]+');'});
     }
   }
   for(const [zone,parts] of byZone){
     const rows=await request('('+parts.map(item=>item.query).join('')+');out center;',lang,zone);
     const lookup=new Map(rows.map(item=>[item.id,item]));
     for(const item of parts)if(lookup.has(item.canonical))found.set(item.id,lookup.get(item.canonical));
   }
   return ids.map(id=>found.get(id)??null);
 }
 async function search(query,center,lang,type,planning=false,radius=planning?15000:12000,useBounds=false){
   if(!center||!coordinate(center.latitude,90)||!coordinate(center.longitude,180))throw fault(400,'osmLocation');
   const {latitude,longitude}=center;
   const latitudeSpan=radius/111000;
   const longitudeSpan=latitudeSpan/Math.max(.01,Math.cos(latitude*Math.PI/180));
   const canUseBounds=useBounds && Math.abs(latitude)+latitudeSpan<90 && Math.abs(longitude)+longitudeSpan<180;
   const bounds=[latitude-latitudeSpan,longitude-longitudeSpan,latitude+latitudeSpan,longitude+longitudeSpan];
   const base=canUseBounds?'nwr('+bounds.map(value=>value.toFixed(5)).join(',')+')':'nwr(around:'+radius+','+latitude+','+longitude+')';
   const selector=condition(query,type);
   const cleanQ=stripDescriptors(query.trim());
   const matches=selector ? base+'["name"]'+selector+';' :
     '('+['name','name:ko','name:en'].map(tag=>base+'["'+tag+'"~'+JSON.stringify(literal(cleanQ||query.trim()))+',i];').join('')+');';
   return request(matches+'out center 30;',lang,region(center),planning);
 }
 return {
   supportsTravelMode:mode=>Object.hasOwn(profiles,mode),
   async transitAccess(center,lang){
     const around='nwr(around:8000,'+center.latitude+','+center.longitude+')["name"]';
     const selectors=['["railway"="station"]','["amenity"="bus_station"]','["amenity"="ferry_terminal"]'];
     const results=await request('('+selectors.map(selector=>around+selector+';').join('')+');out center 24;',lang,region(center),true);
     return results.sort((a,b)=>Math.hypot(a.latitude-center.latitude,(a.longitude-center.longitude)*Math.cos(center.latitude*Math.PI/180))-
       Math.hypot(b.latitude-center.latitude,(b.longitude-center.longitude)*Math.cos(center.latitude*Math.PI/180)))
       .slice(0,4).map(({name,latitude,longitude,source})=>({name,latitude,longitude,source}));
   },
   search:(query,_destination,lang,center)=>search(query,center,lang),
   recommendationSearch:async(query,center,lang,type)=>{
     const near=await search(query,center,lang,type,true,2200,true);
     const matches=near.length?near:await search(query,center,lang,type,true,12000,true);
     return matches.sort((a,b)=>qualityScore(b)-qualityScore(a));
   },
   planningSearch:async(query,center,lang,type)=>{
     const result=await search(query,center,lang,type,true);
     if(result.length) return result.sort((a,b)=>qualityScore(b)-qualityScore(a)).map(item=>({...item,nearby:true}));
     const sel=condition(query,type);
     // Name search with 0 results — fall back only when query is not food-related
     if(!sel && !type){
       const lower=query.trim().toLowerCase();
       // Check if query maps to a food alias
       const mappedType=aliases[lower] ?? aliases[lower.split(/\s+/)[0]];
       const isFoodQuery=mappedType ? (mappedType==='restaurant'||mappedType==='cafe'||mappedType==='bakery'||mappedType.endsWith('_restaurant')||mappedType==='bbq') :
         /식당|맛집|음식점|음식|밥집|국밥|찌개|분식|고기(?!집)|해물|해산물|횟집|회집|카페|커피|빵집|베이커리|restaurant|cafe|dining|eatery/iu.test(lower);
       if(isFoodQuery){
         // Food queries with no exact match → try generic restaurant fallback
         const fallback=await search('식당',center,lang,'restaurant',true);
         return fallback.sort((a,b)=>qualityScore(b)-qualityScore(a)).map(item=>({...item,nearby:true}));
       }
       const fallback=await search('관광지',center,lang,'attraction',true);
       return fallback.sort((a,b)=>qualityScore(b)-qualityScore(a)).map(item=>({...item,nearby:true}));
     }
     // historical_place with 0 results → try attraction
     if(sel==='["historic"]'){
       const fallback=await search('관광지',center,lang,'attraction',true);
       return fallback.sort((a,b)=>qualityScore(b)-qualityScore(a)).map(item=>({...item,nearby:true}));
     }
     // Specific food subtype with 0 results → fall back to general restaurant
     const isFoodSubtype=type && type!=='restaurant' && type!=='cafe' && type!=='bakery' &&
       (type.endsWith('_restaurant') || type==='bbq' || type==='local_food' || type==='street_food');
     if(isFoodSubtype){
       const fallback=await search('식당',center,lang,'restaurant',true);
       return fallback.sort((a,b)=>qualityScore(b)-qualityScore(a)).map(item=>({...item,nearby:true}));
     }
     return [];
   },
   async backpackingSearch(center,lang,options){
     const point=center.latitude+','+center.longitude;
     const radius=Number.isFinite(options?.radiusKm)?Math.round(Math.max(1,Math.min(60,options.radiusKm))*1000):12000;
     const area='nwr(around:'+radius+','+point+')["tourism"="camp_site"]["name"];out center 30;'+
       'nwr(around:14000,'+point+')["amenity"~"^(restaurant|cafe|fast_food)$"]["name"];out center 100;';
     return request(area,lang,region(center));
   },
   async trailAccess(center,lang){
     const point=center.latitude+','+center.longitude;
     const area=`(nwr(around:4000,${point})["highway"="trailhead"]["access"!~"^(no|private)$"];
       nwr(around:2000,${point})["amenity"="drinking_water"]["drinking_water"!="no"]["access"!~"^(no|private)$"];);out center 28;`;
     const rows=await request(area,lang,region(center),true);
     return rows.filter(site=>site.types.some(type=>type==='trailhead' || type==='drinking_water'));
   },
   details:async(id,lang)=>(await resolve([id],lang))[0],
   async photos(id,lang){
     try{
       const [item]=await resolve([id],lang);
       if(!item)return [];
       let page=item.wikimediaPage;
       if(!page && item.imageUrl) {
         const url=new URL(item.imageUrl);
         if (url.hostname==='commons.wikimedia.org' && url.pathname.startsWith('/wiki/File:')) {
           page=decodeURIComponent(url.pathname.slice('/wiki/'.length));
         }
       }
       if(!page || page.length>200 || page.includes('|'))return [];
       const official=/^category:/i.test(page)
         ? {name:item.name,category:'Category:'+page.slice('category:'.length)}
         : {name:item.name,photoFile:page.replace(/^file:/i,'')};
       const photos=await licensedPhotos({official});
       return photos.slice(0,4).map(photo=>({...photo,
         authors:photo.author?[{name:photo.author,profile:'',avatar:''}]:[],
       }));
     }catch{return [];}
   },
   resolve,
   async route(from,to,mode,lang){
     if(!profiles[mode])return null;
     const providerIds=[from,to].filter(isOsmId);
     const resolvedPlaces=providerIds.length ? await resolve(providerIds,lang) : [];
     const resolved=new Map(providerIds.map((id,index)=>[id,resolvedPlaces[index]]));
     const [a,b]=[from,to].map(id=>resolved.get(id) ?? officialPlace(id,lang));
     return routePoints(a,b,mode,true);
   },
   routePoints,
 };
 async function routePoints(a,b,mode,publicPlaces=false){
     const profile=profiles[mode];
     if(!profile)return null;
     if(![a,b].every(place=>coordinate(place?.latitude,90)&&coordinate(place?.longitude,180)))return null;
     const coords=[a,b].map(item=>item.longitude+','+item.latitude).join(';');
     const key=profile+':'+coords;
     const cached=routes.get(key) ?? (publicPlaces && persistent?await persistent.get('route:'+key):null);
     if(cached?.expires>clock())return cached.route;
     if(queued>=4)throw fault(429,'mapsBusy');
     const at=Math.max(clock(),nextRoute);
     nextRoute=at+1050;
     queued++;
     try{
       if(at>clock())await new Promise(resolve=>setTimeout(resolve,at-clock()));
       const result=await json('https://routing.openstreetmap.de/routed-'+profile+'/route/v1/'+profile+'/'+coords+'?overview=simplified&geometries=geojson&steps=false');
       if(['NoRoute','NoSegment'].includes(result.code))return null;
       const info=result.routes?.[0];
       if(result.code!=='Ok'||!Number.isFinite(info?.distance)||info.distance<0||
           !Number.isFinite(info?.duration)||info.duration<0)throw fault(502,'mapsError');
       const geometry=info.geometry?.type==='LineString'&&Array.isArray(info.geometry.coordinates)&&info.geometry.coordinates.length>=2?info.geometry:null;
       const route={distanceMeters:Math.round(info.distance),seconds:info.duration,travelMode:mode,sourceKind:'osm',warnings:[],...(geometry?{geometry}:{})};
       if(routes.size>=150)routes.delete(routes.keys().next().value);
       const entry={route,expires:clock()+300000};
       routes.set(key,entry);
       if(publicPlaces && persistent)await persistent.put('route:'+key,entry,entry.expires);
       return route;
     }finally{queued--;}
 }
}
