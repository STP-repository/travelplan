import { fault } from './faults.mjs';
import { coordinate } from './weather.mjs';

const primary='https://ovp.dresel.systems';
const globalBackup='https://overpass.private.coffee/api/interpreter';
function region({latitude,longitude}) {
  if(longitude < -30) return latitude<12?'sa':latitude<32?'ca':'na';
  if(longitude>110 && latitude< -10)return 'oc';
  if(longitude>44)return 'as';
  return latitude<33?'af':'eu';
}
const profiles={DRIVE:'car',WALK:'foot',BICYCLE:'bike'};
const filters={
  breakfast_restaurant:['breakfast','yes'],korean_restaurant:['cuisine','korean'],
  japanese_restaurant:['cuisine','japanese'],chinese_restaurant:['cuisine','chinese'],italian_restaurant:['cuisine','italian'],
  french_restaurant:['cuisine','french'],indian_restaurant:['cuisine','indian'],thai_restaurant:['cuisine','thai'],
  vietnamese_restaurant:['cuisine','vietnamese'],seafood_restaurant:['cuisine','seafood'],
  vegetarian_restaurant:['diet:vegetarian','only'],bakery:['shop','bakery'],museum:['tourism','museum'],
  art_gallery:['tourism','gallery'],historical_place:['historic',null],cultural_center:['amenity','arts_centre'],
  park:['leisure','park'],hiking_area:['route','hiking'],botanical_garden:['garden:type','botanical'],
  aquarium:['tourism','aquarium'],spa:['leisure','spa'],cafe:['amenity','cafe'],shopping_mall:['shop','mall'],
  market:['amenity','marketplace'],observation_deck:['tourism','viewpoint'],performing_arts_theater:['amenity','theatre'],
  library:['amenity','library'],restaurant:['amenity','restaurant'],
};
const aliases={
  '식당':'restaurant','맛집':'restaurant','카페':'cafe','공원':'park','박물관':'museum','미술관':'art_gallery',
  '도서관':'library','베이커리':'bakery','한식':'korean_restaurant','일식':'japanese_restaurant',
  '중식':'chinese_restaurant','coffee shop':'cafe','art gallery':'art_gallery','restaurants':'restaurant',
};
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
function place(row,lang,zone){
 if(!['node','way','relation'].includes(row?.type)||!Number.isSafeInteger(row.id)||row.id<1)return null;
 const tags=row.tags??{};
 const name=string(tags['name:'+lang]??tags.name??tags['name:en']);
 const latitude=row.lat??row.center?.lat,longitude=row.lon??row.center?.lon;
 if(!name||!coordinate(latitude,90)||!coordinate(longitude,180))return null;
 const types=Object.entries(filters).filter(([,pair])=>pair[1]===null?Boolean(tags[pair[0]]):
   String(tags[pair[0]]??'').split(';').includes(pair[1])).map(([type])=>type);
 return {
   id:'osm_'+row.type+'_'+row.id+'_'+zone,name,latitude,longitude,sourceKind:'osm',source:'https://www.openstreetmap.org/'+row.type+'/'+row.id,
   address:[tags['addr:housenumber'],tags['addr:street'],tags['addr:city'],tags['addr:postcode']].filter(x=>typeof x==='string').join(' ').slice(0,500),
   types,localities:[],regular:hours(tags.opening_hours),openingHoursText:string(tags.opening_hours),
   phone:string(tags['contact:phone']??tags.phone),website:website(tags['contact:website']??tags.website),attributions:[],
 };
}
function condition(query,type){
 const key=query.trim().toLowerCase();
 const tag=filters[type??aliases[key]??key.replaceAll(' ','_')];
 if(!Array.isArray(tag))return '["name"~'+JSON.stringify(literal(query.trim()))+',i]';
 const [k,v]=tag;
 if(v===null)return '['+JSON.stringify(k)+']';
 return k==='cuisine'?'['+JSON.stringify(k)+'~'+JSON.stringify('(^|;)'+v+'(;|$)')+']':
  '['+JSON.stringify(k)+'='+JSON.stringify(v)+']';
}

export function makeOsmProvider(fetcher=fetch,clock=Date.now){
 const cache=new Map(),pending=new Map();
 let reset=0,calls=0,nextRoute=0,queued=0;
 async function json(url,opts={}){
   try{
     const response=await fetcher(url,{...opts,headers:{'User-Agent':'WorldTripAI personal planner/1.0'},redirect:'error',signal:AbortSignal.timeout(9500)});
     if([429,504].includes(response.status))throw fault(429,'mapsBusy');
     if(!response.ok)throw fault(502,'mapsError');
     return await response.json();
   }catch(error){if(error.status)throw error;throw fault(502,'mapsError');}
 }
 async function request(query,lang,zone){
   const key=query+'?'+lang+'?'+zone;
   if(pending.has(key))return pending.get(key);
   if(clock()>=reset){reset=clock()+60000;calls=0;}
   if(calls>=20||pending.size>=4)throw fault(429,'mapsBusy');
   calls++;
   const work=(async()=>{
     const options={method:'POST',body:new URLSearchParams({data:'[out:json][timeout:7];'+query})};
     const local=primary+'/api'+(zone==='eu'?'':'-'+zone)+'/interpreter';
     let result;
     try{result=await json(local,options);}
     catch(error){if(error.status===429)throw error;result=await json(globalBackup,options);}
     if(Array.isArray(result.elements) && !result.elements.length){
       try{
         const alternative=await json(globalBackup,options);
         if(Array.isArray(alternative.elements)&&!alternative.remark)result=alternative;
       }catch{}
     }
     if(!Array.isArray(result.elements)||result.remark)throw fault(502,'mapsError');
     const places=result.elements.map(item=>place(item,lang,zone)).filter(Boolean);
     for(const item of places){
       if(cache.size>=256)cache.delete(cache.keys().next().value);
       cache.set(item.id+'?'+lang,{item,expiry:clock()+300000});
     }
     return places;
   })();
   pending.set(key,work);
   try{return await work;}finally{pending.delete(key);}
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
 async function search(query,center,lang,type){
   if(!center||!coordinate(center.latitude,90)||!coordinate(center.longitude,180))throw fault(400,'osmLocation');
   return request('nwr(around:12000,'+center.latitude+','+center.longitude+')["name"]'+condition(query,type)+';out center 12;',lang,region(center));
 }
 return {
   search:(query,_destination,lang,center)=>search(query,center,lang),
   planningSearch:async(query,center,lang,type)=>(await search(query,center,lang,type)).map(item=>({...item,nearby:true})),
   details:async(id,lang)=>(await resolve([id],lang))[0],
   photos:async()=>[],
   resolve,
   async route(from,to,mode,lang){
     const profile=profiles[mode];
     if(!profile||!isOsmId(from)||!isOsmId(to))return null;
     const [a,b]=await resolve([from,to],lang);
     if(!a||!b)return null;
     if(queued>=4)throw fault(429,'mapsBusy');
     const at=Math.max(clock(),nextRoute);
     nextRoute=at+1050;
     queued++;
     try{
       if(at>clock())await new Promise(resolve=>setTimeout(resolve,at-clock()));
       const coords=[a,b].map(item=>item.longitude+','+item.latitude).join(';');
       const result=await json('https://routing.openstreetmap.de/routed-'+profile+'/route/v1/'+profile+'/'+coords+'?overview=false&steps=false');
       if(['NoRoute','NoSegment'].includes(result.code))return null;
       const info=result.routes?.[0];
       if(result.code!=='Ok'||!Number.isFinite(info?.distance)||info.distance<0||
           !Number.isFinite(info?.duration)||info.duration<0)throw fault(502,'mapsError');
       return {distanceMeters:Math.round(info.distance),seconds:info.duration,travelMode:mode,sourceKind:'osm',warnings:[]};
     }finally{queued--;}
   },
 };
}
