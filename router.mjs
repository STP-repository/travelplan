import { isOsmId } from './osm.mjs';
import QRCode from 'qrcode/lib/server.js';
import { parseDayProfile,parseRecommendationFoods,tripActivityKinds } from './public/day-preferences.js';
import { fault } from './faults.mjs';
import { suggestionsWith } from './suggestions.mjs';
import { recommendationPurpose,summarizeTravelPatterns } from './recommendation-purpose.mjs';
import { parseBackpacking } from './backpacking.mjs';
import { analyzeTravelRequest,parseRequestAnalysis } from './request-analysis.mjs';
import { makeCandidatePhotos, regionalPhotoAssets } from './candidate-photos.mjs';
import { designJourney,makePlanner,parseJourneyDesign,planTime } from './planner.mjs';
import { officialPlace } from './official-travel.mjs';
import { makeOfficialCamping, makeCampingDirectory } from './camping-official.mjs';
import { requestTiming } from './request-timing.mjs';
import { checkSwap,indoorKinds,makeSwapReview } from './weather-swap.mjs';
import { placeId,travelModes } from './maps.mjs';
import { coordinate,validZone } from './weather.mjs';
import { currencyCode,parseBudget,parseCost } from './budget.mjs';

function shareOrigin(host,baseUrl) {
  if (baseUrl) {
    let url;
    try { url=new URL(baseUrl); } catch { throw fault(503,'shareOrigin'); }
    if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash || url.pathname!=='/') {
      throw fault(503,'shareOrigin');
    }
    return url.origin;
  }
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host ?? '') ? 'http://'+host : null;
}

const publicFiles = {
  '/': ['index.html', 'text/html'],
  '/home.js': ['home.js', 'text/javascript'],
  '/planner': ['planner.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/day-preferences.js': ['day-preferences.js', 'text/javascript'],
  '/multi-day.js': ['multi-day.js', 'text/javascript'],
  '/trip-bulk-delete.js': ['trip-bulk-delete.js', 'text/javascript'],
  '/sw.js': ['sw.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
  '/brand.css': ['brand.css', 'text/css'],
  '/access.css': ['access.css', 'text/css'],
  '/access-cover.jpg': ['access-cover.jpg', 'image/jpeg'],
  '/LOGO.png': ['LOGO.png', 'image/png'],
  '/logo.png': ['LOGO.png', 'image/png'],
};
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const date = value => typeof value === 'string' && datePattern.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const string = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

function itinerary(body) {
  const { destination, start, end, stops } = body;
  if (!string(destination, 240) || !date(start) || !date(end) || start > end ||
      !Array.isArray(stops) || stops.length > 2000) throw fault(400, 'invalid');
  const budget = parseBudget(body.budget);
  let dayProfiles;
  if (body.dayProfiles!==undefined) {
    if (!Array.isArray(body.dayProfiles) || body.dayProfiles.length>2000) throw fault(400,'dayInvalid');
    dayProfiles=body.dayProfiles.map(profile=>parseDayProfile(profile));
    if (dayProfiles.some(profile=>!profile || profile.date<start || profile.date>end) ||
        new Set(dayProfiles.map(profile=>profile.date)).size!==dayProfiles.length) throw fault(400,'dayInvalid');
  }
  const clean = stops.map(stop => {
    if (!stop || !date(stop.date) || stop.date < start || stop.date > end ||
        typeof stop.time !== 'string' || !timePattern.test(stop.time) ||
        (typeof stop.name !== 'string' || stop.name.length > 400 || (!stop.name.trim() && !placeId(stop.placeId))) ||
        (stop.placeId != null && !placeId(stop.placeId)) ||
        (stop.endTime != null && stop.endTime!=='' && (!planTime(stop.endTime) || stop.endTime <= stop.time)) ||
        (stop.mode != null && !travelModes.includes(stop.mode)) ||
        (stop.activityKind != null && !tripActivityKinds.includes(stop.activityKind)) ||
        (stop.sourceKind != null && !['osm','official','tourapi','kakao'].includes(stop.sourceKind)) ||
        (stop.protection != null && !['open','fixed','reserved','visited'].includes(stop.protection)) ||
        typeof stop.notes !== 'string' || stop.notes.length > 2000) throw fault(400, 'invalid');
    const cost=parseCost(stop.cost);
    if(cost && !budget) throw fault(400,'budgetInvalid');
    const lat=stop.latitude!==undefined&&stop.latitude!==''?Number(stop.latitude):NaN;
    const lon=stop.longitude!==undefined&&stop.longitude!==''?Number(stop.longitude):NaN;
    const hasCoords=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
    return { ...(cost ? {cost} : {}), date: stop.date, time: stop.time, name: stop.name.trim(), notes: stop.notes, ...(stop.activityKind?{activityKind:stop.activityKind}:{}), ...(stop.sourceKind?{sourceKind:stop.sourceKind}:{}), ...(stop.placeId ? {placeId:stop.placeId} : {}), ...(stop.endTime ? {endTime:stop.endTime} : {}), ...(stop.mode ? {mode:stop.mode} : {}), ...(stop.protection && stop.protection!=='open' ? {protection:stop.protection} : {}), ...(hasCoords?{latitude:lat,longitude:lon}:{}) };
  });
  clean.sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (clean.some((stop,i) => i && stop.date === clean[i-1].date && stop.time === clean[i-1].time)) {
    throw fault(400, 'duplicateTime');
  }
  if (clean.some((stop,i) => i && stop.date === clean[i-1].date && clean[i-1].endTime > stop.time)) {
    throw fault(400,'overlappingTime');
  }
  if (budget) {
    const total = clean.reduce((sum,stop)=>{
      if(!stop.cost) return sum;
      return sum+Math.round(Number(stop.cost.value)*1000)*(stop.cost.unit==='person'?budget.people:1);
    },0);
    if (!Number.isSafeInteger(total)) throw fault(400,'budgetInvalid');
  }
  let location;
  if (body.location != null) {
    const {id,name,region,latitude,longitude,timezone,adminCode,countryCode} = body.location;
    if (!Number.isSafeInteger(id) || !string(name,120) || typeof region !== 'string' || region.length > 180 ||
        !coordinate(latitude,90) || !coordinate(longitude,180) || !validZone(timezone)) throw fault(400,'invalid');
    location = {id,name,region,latitude,longitude,timezone,
      ...(/^(?:\d{2}|\d{5}|\d{10})$/.test(adminCode ?? '')?{adminCode}:{}),
      ...(/^[A-Z]{2}$/.test(countryCode ?? '')?{countryCode}:{})};
  }
  let tripDetails;
  if (body.tripDetails != null) {
    const d = body.tripDetails;
    if (typeof d !== 'object' || Array.isArray(d)) throw fault(400,'invalid');
    const accTypes=['hotel','hostel','airbnb','resort','camping','pension','guesthouse'];
    if (d.origin != null && (typeof d.origin !== 'string' || d.origin.length > 100)) throw fault(400,'invalid');
    if (d.accommodation != null && d.accommodation !== '' && !accTypes.includes(d.accommodation)) throw fault(400,'invalid');
    if (d.departureTime != null && d.departureTime !== '' && !timePattern.test(d.departureTime)) throw fault(400,'invalid');
    if (d.returnTime != null && d.returnTime !== '' && !timePattern.test(d.returnTime)) throw fault(400,'invalid');
    if (d.maxTravelHours != null && (typeof d.maxTravelHours !== 'number' || d.maxTravelHours < 0.5 || d.maxTravelHours > 24)) throw fault(400,'invalid');
    if (d.mustVisit != null && (typeof d.mustVisit !== 'string' || d.mustVisit.length > 1200)) throw fault(400,'invalid');
    if (d.exclude != null && (typeof d.exclude !== 'string' || d.exclude.length > 1200)) throw fault(400,'invalid');
    const td={
      ...(d.origin?.trim()?{origin:d.origin.trim()}:{}),
      ...(d.accommodation?{accommodation:d.accommodation}:{}),
      ...(d.departureTime?{departureTime:d.departureTime}:{}),
      ...(d.returnTime?{returnTime:d.returnTime}:{}),
      ...(d.maxTravelHours!=null?{maxTravelHours:d.maxTravelHours}:{}),
      ...(d.mustVisit?.trim()?{mustVisit:d.mustVisit.trim()}:{}),
      ...(d.exclude?.trim()?{exclude:d.exclude.trim()}:{}),
    };
    if (Object.keys(td).length) tripDetails=td;
  }
  let travelPreferences;
  if (body.travelPreferences != null) {
    const p = body.travelPreferences;
    if (typeof p !== 'object' || Array.isArray(p)) throw fault(400,'invalid');
    if (p.request != null && (typeof p.request !== 'string' || p.request.length > 1200)) throw fault(400,'invalid');
    const analysis=p.analysis===undefined ? undefined : parseRequestAnalysis(p.analysis);
    if (analysis===null) throw fault(400,'invalid');
    const foodTypes=p.foodTypes===undefined?[]:parseRecommendationFoods(p.foodTypes);
    if (!foodTypes) throw fault(400,'invalid');
    const allowed={
      styles:['food','rest','sightseeing','balance','scenery','history','experience','shopping','photo','festival'],
      types:['budget','cheapest','backpacker','free','luxury','healing','solo','family','couple','friends','parents','camping','pet'],
      transport:['car','rental','train','bus','subway','public','flight','ship','walk','bicycle','taxi','mixed','auto'],
      prefs:['famous','hidden','local','quiet','sea','mountain','island','urban','rural','hotspring','resort','seasonal','night','warm','cool','snow','weather_any'],
    };
    for (const [k,set] of Object.entries(allowed)) {
      if (p[k]!=null && (!Array.isArray(p[k]) || p[k].some(v=>!set.includes(v)))) throw fault(400,'invalid');
    }
    const tp={
      ...(p.styles?.length?{styles:p.styles}:{}),
      ...(p.types?.length?{types:p.types}:{}),
      ...(p.transport?.length?{transport:p.transport}:{}),
      ...(p.prefs?.length?{prefs:p.prefs}:{}),
      ...(p.request?.trim()?{request:p.request.trim()}:{}),
      ...(foodTypes.length?{foodTypes}:{}),
      ...(analysis?{analysis}:{}),
    };
    if (Object.keys(tp).length) travelPreferences=tp;
  }
  let preparation;
  if (body.preparation!==undefined) {
    const {checklist,reservations,notes}=body.preparation ?? {};
    if (!Array.isArray(checklist)||checklist.length>60||
        checklist.some(item=>!string(item?.label,160)||typeof item.done!=='boolean')||
        !Array.isArray(reservations)||reservations.length>40||
        reservations.some(item=>!string(item?.label,160)||!date(item.date)||item.date<start||item.date>end||
          typeof item.notes!=='string'||item.notes.length>500)||
        typeof notes!=='string'||notes.length>2000) throw fault(400,'invalid');
    preparation={checklist:checklist.map(({label,done})=>({label:label.trim(),done})),
      reservations:reservations.map(({label,date,notes})=>({label:label.trim(),date,notes:notes.trim()})),notes:notes.trim()};
  }
  return { destination: destination.trim(), start, end, stops: clean,
    ...(dayProfiles?.length ? {dayProfiles} : {}), ...(budget ? {budget} : {}), ...(location ? {location} : {}),
    ...(tripDetails?{tripDetails}:{}), ...(travelPreferences?{travelPreferences}:{}),...(preparation?{preparation}:{}) };
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) throw fault(415, 'invalid');
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw fault(413, 'invalid');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw fault(400, 'invalid');
}

export function buildRouter({store,weather,maps,ai,aiUsage,rate,privateAccess,baseUrl,embedKey,youtube,readAsset,admin,kick,stableSecret,backpackingProvider=maps, candidatePhotos=makeCandidatePhotos()}) {
  const suggest=suggestionsWith(weather,ai,backpackingProvider,makeOfficialCamping(),maps,makeCampingDirectory());
  const plan=makePlanner(maps,ai,backpackingProvider);
  const swap=makeSwapReview(maps,weather,Date.now,stableSecret);
  return async function route(req,res) {
    const timing=requestTiming();
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'Server-Timing':timing.header() });
      res.end(JSON.stringify(body));
    };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; frame-src https://www.google.com https://www.openstreetmap.org https://www.youtube-nocookie.com https://www.youtube.com; img-src 'self' data: https://*.googleusercontent.com https://*.gstatic.com https://upload.wikimedia.org https://thumb.wikimedia.org https://i.ytimg.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://unpkg.com");
    try {
      const {pathname,searchParams} = new URL(req.url, 'http://localhost');
      if(req.method==='GET' && /^\/place-catalog\/(?:manifest|admin-(?:source|provinces|names-\d{1,2}|\d{2}|\d{5}|\d{10})|names-\d{1,2}|\d{3}-\d{3}-(?:food|sights|stay|shops|areas)(?:-[0-3]){0,4})\.json$/.test(pathname)) {
        const data=await readAsset(pathname.slice(1)).catch(()=>null);
        if(!data)throw fault(404,'unavailable');
        res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=3600'});
        return res.end(data);
      }
      if (req.method==='GET' && regionalPhotoAssets.has(pathname)) {
        const data=await readAsset(pathname.slice(1));
        res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=3600'});
        return res.end(data);
      }
      let identity=req.identity;
      if (privateAccess) {
        if (req.method==='POST' && pathname==='/api/private-login') {
          const {password,loginId}=await readBody(req);
          res.setHeader('Set-Cookie',await privateAccess.login(req,password,loginId));
          const admin=privateAccess.checkAdmin?.(loginId)??false;
          return send(200,{ok:true,admin});
        }
        if (req.method==='GET' && pathname==='/private-login.js') {
          const script=await readAsset('private-login.js');
          res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
          return res.end(script);
        }
        if (req.method==='POST' && pathname==='/api/register') {
          const {loginId,password}=await readBody(req);
          if(!privateAccess.canRegister)throw fault(404,'unavailable');
          res.setHeader('Set-Cookie',await privateAccess.register(req,loginId,password));
          return send(200,{ok:true});
        }
        if (req.method==='GET' && pathname==='/register.js') {
          const script=await readAsset('register.js');
          res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
          return res.end(script);
        }
        const session=await privateAccess.authenticate(req);
        if (session && typeof session==='object') identity=session;
        if (!session && !['/style.css','/brand.css','/access.css','/access-cover.jpg','/favicon.ico','/api/login-settings','/LOGO.png','/logo.png'].includes(pathname)) {
          if (req.method==='GET' && pathname==='/') {
            const page=await readAsset('private-login.html');
            res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
            return res.end(page);
          }
          if (req.method==='GET' && pathname==='/register') {
            const page=await readAsset('register.html');
            res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
            return res.end(page);
          }
          if (req.method==='GET' && ['/planner','/admin'].includes(pathname)) {
            const page=await readAsset('private-login.html');
            res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
            return res.end(page);
          }
          throw fault(401,'privateRequired');
        }
        if (req.method==='POST' && pathname==='/api/private-logout') {
          res.setHeader('Set-Cookie',privateAccess.logout(req));
          return send(200,{ok:true});
        }
        if (req.method==='GET' && pathname==='/admin') {
          if(!identity?.admin){res.writeHead(302,{Location:'/'});return res.end();}
          const page=await readAsset('admin.html');
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
          return res.end(page);
        }
        if (req.method==='GET' && pathname==='/admin.js') {
          if(!identity?.admin)throw fault(403,'ownerOnly');
          const script=await readAsset('admin.js');
          res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
          return res.end(script);
        }
      }
      if (req.method==='GET' && pathname==='/api/login-settings') return send(200,{requiresId:Boolean(privateAccess?.requiresId),canRegister:Boolean(privateAccess?.canRegister)});
      if (req.method==='GET' && pathname==='/api/private-status') {
        return send(200,{enabled:Boolean(privateAccess),admin:Boolean(identity?.admin),...(identity?.email ? {email:identity.email} : {}),...(identity?.name ? {username:identity.name} : {})});
      }
      if (req.method==='GET' && pathname==='/api/ai-usage') {
        if (!aiUsage) return send(204,null);
        return send(200,await aiUsage('status'));
      }
      if (req.method==='GET' && pathname==='/api/my-trips') {
        if(!identity || !store.listAccount)throw fault(401,'privateRequired');
        return send(200,await store.listAccount(identity.account));
      }
      if (pathname==='/api/favorites' && ['GET','PUT'].includes(req.method)) {
        if(!identity?.account)throw fault(401,'privateRequired');
        if(req.method==='GET')return send(200,await store.listFavorites(identity.account));
        const {id,saved}=await readBody(req);
        if(!placeId(id) || typeof saved!=='boolean')throw fault(400,'invalid');
        return send(200,await store.setFavorite(identity.account,id,saved));
      }
      if (pathname.startsWith('/api/admin')) {
        if(!identity?.admin)throw fault(403,'ownerOnly');
        if(req.method==='GET' && pathname==='/api/admin/users')return send(200,await store.listUsers());
        if(req.method==='GET' && pathname==='/api/admin/trips')return send(200,await store.listAllTrips());
        if(req.method==='GET' && pathname==='/api/admin/storage')return send(200,await store.getStorageInfo());
        if(req.method==='DELETE' && pathname.startsWith('/api/admin/users/')){
          const accountKey=pathname.slice('/api/admin/users/'.length);
          if(!/^[a-f0-9]{64}$/.test(accountKey))throw fault(400,'invalid');
          await store.deleteUser(accountKey);
          return send(200,{ok:true});
        }
        if(req.method==='DELETE' && pathname.startsWith('/api/admin/trips/')){
          const id=pathname.slice('/api/admin/trips/'.length);
          if(!/^[\w-]{43}$/.test(id))throw fault(400,'invalid');
          await store.deleteAnyTrip(id);
          return send(200,{ok:true});
        }
        throw fault(404,'unavailable');
      }
      if (req.method==='GET' && pathname==='/go/maps') {
        const to=searchParams.get('to'),from=searchParams.get('from'),mode=searchParams.get('mode'),lang=searchParams.get('lang');
        const modeNames={DRIVE:'driving',WALK:'walking',BICYCLE:'bicycling',TRANSIT:'transit'};
        if((mode!==null && !Object.hasOwn(modeNames,mode)) || !['ko','en'].includes(lang))throw fault(400,'invalid');
        const ids=from!==null ? [to,from] : [to];
        const sources=ids.map(id=>officialPlace(id,lang));
        if(ids.some((id,index)=>!sources[index] && (!maps.resolve || !isOsmId(id))))throw fault(400,'invalid');
        const osmIds=ids.filter(isOsmId);
        const osmPlaces=osmIds.length ? await maps.resolve(osmIds,lang) : [];
        const records=ids.map((id,index)=>sources[index] ?? osmPlaces[osmIds.indexOf(id)]);
        if(records.some(record=>!record))throw fault(404,'missingPlace');
        const coords=record=>coordinate(record.latitude,90) && coordinate(record.longitude,180)
          ? record.latitude+','+record.longitude : record.address;
        const directions=new URL('https://www.google.com/maps/dir/');
        directions.search=new URLSearchParams({api:'1',destination:coords(records[0]),
          ...(from ? {origin:coords(records[1])} : {}),...(mode ? {travelmode:modeNames[mode]} : {})});
        res.writeHead(303,{Location:directions.href,'Cache-Control':'no-store'});
        return res.end();
      }
      if (req.method === 'GET' && pathname === '/api/rate') {
        const base=searchParams.get('base'),quote=searchParams.get('quote');
        if(!currencyCode(base) || !currencyCode(quote)) throw fault(400,'budgetInvalid');
        return send(200,await rate(base,quote));
      }
      if (req.method === 'POST' && pathname === '/api/journey-design') {
        const {destination,start,end,preferences,mode,lang,origin,kind,dateProfiles=[],context={}}=await readBody(req);
        if (!string(destination,240) || !date(start) || !date(end) || start>end || !['ko','en'].includes(lang) ||
            !travelModes.includes(mode) || !['general','autocamp','backpacking'].includes(kind) ||
            typeof preferences!=='string' || preferences.length>1200 || (origin!==undefined && !string(origin,100))) throw fault(400,'draftInput');
        if (!Array.isArray(dateProfiles) || dateProfiles.length>7 || new Set(dateProfiles.map(item=>item?.date)).size!==dateProfiles.length ||
            dateProfiles.some(item=>!item || !date(item.date) || item.date<start || item.date>end || !planTime(item.first) ||
              !planTime(item.last) || item.first>=item.last || !travelModes.includes(item.mode) ||
              typeof item.preferences!=='string' || item.preferences.length>1200) || !context || typeof context!=='object' ||
            Array.isArray(context) || JSON.stringify(context).length>4500) throw fault(400,'draftInput');
        const controller=new AbortController();
        res.once('close',()=>controller.abort());
        const started=performance.now();
        const design=await designJourney(ai,{destination,start,end,preferences,mode,lang,origin,kind,dateProfiles,context},controller.signal);
        timing.mark('journey_design',started);
        if (!design) throw fault(502,'aiError');
        if (!res.destroyed) return send(200,design);
        return;
      }
      if (req.method === 'POST' && pathname === '/api/draft') {
        const body=await readBody(req);
        const {location:submittedLocation,first,last,preferences,globalPreferences='',limit,mode,lang,exclude}=body;
        let location=submittedLocation;
        if (!body.date || !date(body.date) || !planTime(first) || !planTime(last) || first>=last ||
            !string(location?.name,120) || !coordinate(location.latitude,90) || !coordinate(location.longitude,180) ||
            !validZone(location.timezone) || !travelModes.includes(mode) || !['ko','en'].includes(lang) ||
            typeof preferences!=='string' || preferences.length>1200 || typeof globalPreferences!=='string' || globalPreferences.length>1200 ||
            !Number.isInteger(limit) || limit<1 || limit>5 ||
            !Array.isArray(exclude) || exclude.length>2000 || exclude.some(value=>!placeId(value))) throw fault(400,'draftInput');
        const today=new Intl.DateTimeFormat('sv-SE',{timeZone:location.timezone}).format(new Date());
        if (body.date<today) throw fault(400,'draftInput');
        const profile=body.profile===undefined ? undefined : parseDayProfile(body.profile,{complete:true});
        const foodTypes=body.foodTypes===undefined?[]:parseRecommendationFoods(body.foodTypes);
        if (!foodTypes) throw fault(400,'draftInput');
        const styles=body.styles ?? [];
        if (!Array.isArray(styles) || styles.length>10 || styles.some(style=>!['food','rest','sightseeing','balance','scenery','history','experience','shopping','photo','festival'].includes(style))) throw fault(400,'draftInput');
        const journey=body.journey;
        const dayOrigin=body.dayOrigin;
        if (dayOrigin!==undefined && (!placeId(dayOrigin?.placeId) || dayOrigin.time!==first)) throw fault(400,'draftInput');
        const recentPlaces=body.recentPlaces ?? [];
        const previousPlaces=body.previousPlaces ?? [];
        if (!Array.isArray(recentPlaces) || recentPlaces.length>60 || recentPlaces.some(place=>!placeId(place?.id) || !string(place.name,200) ||
          (place.latitude!==undefined && !coordinate(place.latitude,90)) ||
          (place.longitude!==undefined && !coordinate(place.longitude,180)))) throw fault(400,'draftInput');
        if(!Array.isArray(previousPlaces) || previousPlaces.length>200 || previousPlaces.some(place=>!placeId(place?.id) ||
          !string(place.name,200) || (place.latitude!==undefined && !coordinate(place.latitude,90)) ||
          (place.longitude!==undefined && !coordinate(place.longitude,180)))) throw fault(400,'draftInput');
        const design=body.design===undefined?undefined:parseJourneyDesign(body.design);
        if (design===null) throw fault(400,'draftInput');
        if (journey!==undefined && (!journey || !date(journey.start) || !date(journey.end) || journey.start>body.date || journey.end<body.date ||
            !['general','autocamp','backpacking'].includes(journey.kind) || (journey.origin!==undefined && !string(journey.origin,100)) ||
            (journey.accommodation!==undefined && !['hotel','hostel','airbnb','resort','camping','pension','guesthouse'].includes(journey.accommodation)) ||
            (journey.departureTime!==undefined && !planTime(journey.departureTime)) ||
            (journey.returnTime!==undefined && !planTime(journey.returnTime)) ||
            (journey.travelMode!==undefined && !['DRIVE','TRANSIT'].includes(journey.travelMode)) ||
            (journey.exclude!==undefined && !string(journey.exclude,1200)) ||
            (journey.mustVisit!==undefined && !string(journey.mustVisit,1200)) ||
            (journey.maxTravelHours!==undefined && !(Number.isFinite(journey.maxTravelHours) && journey.maxTravelHours>0 && journey.maxTravelHours<=24)))) throw fault(400,'draftInput');
        const occupied=body.occupied ?? [];
        if (!Array.isArray(occupied) || occupied.length>200 || occupied.some(stop=>!planTime(stop?.time) ||
          !(planTime(stop.endTime) || stop.endTime==='24:00') || stop.time>=stop.endTime ||
          ((stop.latitude!==undefined || stop.longitude!==undefined) && (!coordinate(stop.latitude,90) || !coordinate(stop.longitude,180))) ||
          (stop.placeId!==undefined && !placeId(stop.placeId)))) throw fault(400,'draftInput');
        if (body.profile!==undefined && (!profile || profile.date!==body.date || profile.first!==first ||
            profile.last!==last || profile.mode!==mode || profile.limit!==limit ||
            (profile.preferences.trim() && profile.preferences!==preferences))) {
          throw fault(400,'dayInvalid');
        }
        const confirmed=await admin?.confirm(location,lang);
        if(confirmed?.adminCode)location=confirmed;
        const controller=new AbortController();
        res.once('close',()=>controller.abort());
        const edgeTravel=[];
        const departs=journey?.start===body.date && journey.departureTime;
        const returns=journey?.end===body.date && journey.returnTime;
        if(journey?.origin && (departs || returns) && (backpackingProvider ?? maps).routePoints) {
          const origins=await weather.search(journey.origin,lang,location.timezone==='Asia/Seoul'?'KR':undefined).catch(()=>[]);
          const origin=origins.length===1?origins[0]:null;
          if(origin && origin.timezone===location.timezone) {
            const edgeMode=journey.travelMode ?? (mode==='DRIVE'?'DRIVE':'TRANSIT');
            const routePoints=(from,to)=>(backpackingProvider ?? maps).routePoints(from,to,edgeMode).catch(()=>null);
            if(departs)edgeTravel.push({kind:'departure',time:departs,route:await routePoints(origin,location)});
            if(returns)edgeTravel.push({kind:'return',time:returns,route:await routePoints(location,origin)});
          }
        }
        if(departs && !edgeTravel.some(edge=>edge.kind==='departure'))edgeTravel.push({kind:'departure',time:departs});
        if(returns && !edgeTravel.some(edge=>edge.kind==='return'))edgeTravel.push({kind:'return',time:returns});
        const result=await plan({location:{...location,allowNearby:['autocamp','backpacking'].includes(journey?.kind)},
          date:body.date,first,last,preferences,globalPreferences,limit,mode,lang,exclude,profile,foodTypes,styles,occupied,journey,design,recentPlaces,previousPlaces,dayOrigin,edgeTravel},controller.signal,timing);
        if (!res.destroyed) return send(200,result);
        return;
      }
      if (req.method === 'POST' && pathname === '/api/destination-photos') {
        const {topics,lang,latitude,longitude,kind,officialId,exactPlace}=await readBody(req);
        const official=['ko','en'].includes(lang) && officialId ? officialPlace(officialId,lang) : null;
        if (official?.photoFile) return send(200,await candidatePhotos({official:{name:official.name,photoFile:official.photoFile}}));
        if (!Array.isArray(topics)||topics.length>6||
            topics.some(topic=>!string(topic,120)||topic.includes('|'))||!['ko','en'].includes(lang)||
            !['food','attraction'].includes(kind)||!coordinate(latitude,90)||!coordinate(longitude,180)) throw fault(400,'invalid');
        return send(200,await candidatePhotos({topics,lang,latitude,longitude,kind,exactPlace:exactPlace===true}));
      }
      if (req.method === 'POST' && pathname === '/api/travel-request') {
        const {text,lang}=await readBody(req);
        if (!string(text,1200) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        const controller=new AbortController();
        res.once('close',()=>controller.abort());
        const aiStarted=performance.now();
        const result=await analyzeTravelRequest(ai,text.trim(),lang,controller.signal);
        timing.mark('intent_ai',aiStarted);
        if (!result) throw fault(502,'aiError');
        if (!res.destroyed) return send(200,result);
        return;
      }
      if (req.method === 'POST' && pathname === '/api/suggestions') {
        const body = await readBody(req);
        const {start,end,lang,scope,origin,preferences,exclude,excludeLocationIds=[],mode,travelPreferences,mustVisit} = body;
        const backpacking=body.backpacking===undefined ? undefined : parseBackpacking(body.backpacking);
        if (backpacking===null) throw fault(400,'invalid');
        const campingPage=body.campingPage ?? 1;
        if (!Number.isInteger(campingPage) || campingPage<1 || campingPage>100 || (campingPage>1 && !backpacking)) throw fault(400,'invalid');
        const analysis=body.analysis===undefined ? undefined : parseRequestAnalysis(body.analysis);
        if (analysis===null) throw fault(400,'invalid');
        if (!date(start) || !date(end) || start>end || !['ko','en'].includes(lang) ||
            !['global','korea','overseas'].includes(scope) || !['auto','custom'].includes(mode) ||
            typeof origin !== 'string' || origin.length>100 || typeof preferences !== 'string' || preferences.length>1200 ||
            !Array.isArray(exclude) || exclude.length>25 || exclude.some(name=>!string(name,120)) ||
            !Array.isArray(excludeLocationIds) || excludeLocationIds.length>200 || excludeLocationIds.some(id=>!Number.isSafeInteger(id) || id<1) ||
            (mode==='custom' && !preferences.trim() && !travelPreferences && !backpacking)) throw fault(400,'invalid');
        if (mustVisit != null && (typeof mustVisit !== 'string' || mustVisit.length > 1200)) throw fault(400,'invalid');
        let combinedPreferences = preferences;
        if (travelPreferences && typeof travelPreferences === 'object' && !Array.isArray(travelPreferences)) {
          const parts=[];
          if (Array.isArray(travelPreferences.styles)&&travelPreferences.styles.length) parts.push('styles: '+travelPreferences.styles.join(', '));
          if (Array.isArray(travelPreferences.types)&&travelPreferences.types.length) parts.push('types: '+travelPreferences.types.join(', '));
          if (Array.isArray(travelPreferences.transport)&&travelPreferences.transport.length) parts.push('transport: '+travelPreferences.transport.join(', '));
          if (Array.isArray(travelPreferences.prefs)&&travelPreferences.prefs.length) parts.push('preferences: '+travelPreferences.prefs.join(', '));
          if (parts.length) combinedPreferences=[preferences,parts.join('. ')].filter(Boolean).join('\n').slice(0,1200);
        }
        if (mustVisit?.trim()) combinedPreferences=[combinedPreferences,'must visit: '+mustVisit.trim()].filter(Boolean).join('\n').slice(0,1200);
        const controller = new AbortController();
        res.once('close',()=>controller.abort());
        const selectedFoods=travelPreferences?.foodTypes===undefined?[]:parseRecommendationFoods(travelPreferences.foodTypes);
        if (!selectedFoods) throw fault(400,'invalid');
        const purpose=recommendationPurpose({styles:travelPreferences?.styles,preferences,analysis,backpacking,selectedFoods});
        let travelPattern;
        if (body.useTravelPattern===true && mode==='auto' && !backpacking && identity?.account && purpose.primary==='automatic') {
          const saved=await Promise.resolve().then(()=>store.readAccountTravelPreferences?.(identity.account)).catch(()=>[]);
          const summary=summarizeTravelPatterns(saved ?? []);
          if (summary.styles.length || summary.foodTypes.length) travelPattern=summary;
        }
        const result = await suggest({start,end,lang,scope,origin,preferences:combinedPreferences,exclude,excludeLocationIds,mode,backpacking,campingPage,analysis,purpose,travelPattern,deferForecast:body.deferForecast===true},controller.signal,timing);
        if (!res.destroyed) return send(200,result);
        return;
      }
      if (req.method === 'GET' && pathname === '/api/maps/embed') {
        const key = embedKey;
        if (!key) throw fault(503,'embedSetup');
        return send(200,{key});
      }
      if (req.method === 'GET' && pathname === '/api/maps/sources') {
        return send(200,maps.koreanProviders ?? {tourapi:false,kakao:false});
      }
      if (req.method === 'POST' && pathname === '/api/maps/search') {
        const {query,destination,lang,center} = await readBody(req);
        if (!string(query,140) || !string(destination,240) || !['ko','en'].includes(lang) ||
            (center != null && (!coordinate(center.latitude,90) || !coordinate(center.longitude,180)))) throw fault(400,'invalid');
        let destinationCenter=center?{name:string(center.name,120)?center.name:destination.trim(),
            ...(Number.isSafeInteger(center.id)?{id:center.id}:{}),region:typeof center.region==='string'?center.region.slice(0,180):'',
            latitude:center.latitude,longitude:center.longitude,
            ...(/^(?:\d{2}|\d{5}|\d{10})$/.test(center.adminCode ?? '')?{adminCode:center.adminCode}:{}),
            ...(/^[A-Z]{2}$/.test(center.countryCode ?? '')?{countryCode:center.countryCode}:{}),
            ...(/^\d{2}$/.test(center.regionCode ?? '')?{regionCode:center.regionCode}:{}),
            ...(/^\d{3}$/.test(center.districtCode ?? '')?{districtCode:center.districtCode}:{})} : undefined;
        if(!destinationCenter && admin) {
          const matches=await admin.search(destination.trim(),lang);
          if(matches.length===1)destinationCenter=matches[0];
          if(matches.length>1)throw fault(422,'fixedDestinationUnavailable');
        }
        return send(200,await maps.search(query.trim(),destination.trim(),lang,destinationCenter));
      }
      if (req.method === 'GET' && pathname === '/api/maps/photos') {
        const id=searchParams.get('id'),lang=searchParams.get('lang');
        if (!placeId(id) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        if (officialPlace(id,lang)) return send(200,[]);
        return send(200,await maps.photos(id,lang));
      }
      if (req.method === 'GET' && pathname === '/api/video') {
        const name=searchParams.get('name'),lang=searchParams.get('lang');
        if (typeof name!=='string'||name.length<1||name.length>200||!['ko','en'].includes(lang)) throw fault(400,'invalid');
        if (!youtube) throw fault(503,'youtubeSetup');
        const query=name.trim()+' '+(lang==='ko'?'여행 가이드 관광':'travel guide destination');
        return send(200,await youtube.search(query,lang));
      }
      if (req.method === 'GET' && pathname === '/api/maps/place') {
        const id = searchParams.get('id');
        const lang = searchParams.get('lang');
        if (!placeId(id) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        return send(200,officialPlace(id,lang) ?? await maps.details(id,lang));
      }
      if (req.method === 'GET' && pathname === '/api/maps/route') {
        const origin = searchParams.get('origin');
        const destination = searchParams.get('destination');
        const mode = searchParams.get('mode');
        const lang = searchParams.get('lang');
        if (!travelModes.includes(mode) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        if (origin===null && destination===null) {
          const points=['origin','destination'].map(prefix=>Object.fromEntries(['latitude','longitude'].map((axis,index)=>{
            const raw=searchParams.get(prefix+'_'+axis);
            const value=raw?.trim()?Number(raw):NaN;
            if (!coordinate(value,index===0?90:180)) throw fault(400,'invalid');
            return [axis,value];
          })));
          return send(200,await (backpackingProvider ?? maps).routePoints?.(...points,mode) ?? null);
        }
        if (!placeId(origin) || !placeId(destination) || origin === destination) throw fault(400,'invalid');
        return send(200,await maps.route(origin,destination,mode,lang));
      }
      if (req.method === 'GET' && pathname === '/api/destinations') {
        const name = searchParams.get('q')?.trim();
        const language = searchParams.get('lang');
        const country=searchParams.get('country') ?? undefined;
        if (!string(name,120) || name.length < 2 || !['ko','en'].includes(language) ||
          (country!==undefined && !/^[A-Z]{2}$/.test(country))) throw fault(400,'invalid');
        return send(200, await weather.search(name,language,country));
      }
      if (req.method === 'GET' && pathname === '/api/forecast') {
        const number = name => {
          const value = searchParams.get(name);
          return value?.trim() ? Number(value) : NaN;
        };
        const latitude = number('lat');
        const longitude = number('lon');
        const timezone = searchParams.get('tz');
        const start = searchParams.get('start');
        const end = searchParams.get('end');
        if (!coordinate(latitude,90) || !coordinate(longitude,180) || !validZone(timezone) ||
            !date(start) || !date(end) || start > end) throw fault(400,'invalid');
        return send(200, await weather.forecast({latitude,longitude,timezone}, start,end));
      }
      if (req.method === 'GET' && pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (req.method === 'GET' && pathname === '/' && identity?.admin && searchParams.get('view')!=='home') {
        res.writeHead(302,{Location:'/admin','Cache-Control':'no-store'});
        return res.end();
      }
      const asset = publicFiles[pathname];
      if (req.method === 'GET' && Object.hasOwn(publicFiles, pathname)) {
        if (asset[0]==='planner.html') res.setHeader('Referrer-Policy','strict-origin');
        const data = await readAsset(asset[0]);
        const ct = asset[1].startsWith('image/') ? asset[1] : asset[1] + '; charset=utf-8';
        res.writeHead(200, { 'Content-Type': ct, ...(privateAccess ? {'Cache-Control':'no-store'} : {}) });
        res.end(data);
        return;
      }
      if (req.method === 'POST' && pathname === '/api/trips') {
        return send(201, await store.create(itinerary(await readBody(req)),identity?.account));
      }
      const match = pathname.match(/^\/api\/trips\/([\w-]{43})(\/(?:shares|share-qr|weather|weather-swap|weather-history|import|duplicate))?$/);
      if (!match) throw fault(404, 'unavailable');
      const [, id, section] = match;
      const shares = section === '/shares';
      const capability=req.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1];
      const key=identity ? {capability,account:identity.account} : capability;
      if (!section && req.method === 'DELETE') {
        await store.deleteTrip(id, key);
        return send(200, {ok:true});
      }
      if (section==='/duplicate') {
        if(req.method!=='POST')throw fault(405,'invalid');
        return send(201,store.duplicateTrip(id,key));
      }
      if (section==='/import') {
        if(req.method!=='POST')throw fault(405,'invalid');
        if(!identity || !store.importShare)throw fault(401,'privateRequired');
        return send(201,await store.importShare(id,key));
      }
      if (section === '/share-qr') {
        if (req.method!=='POST') throw fault(405,'invalid');
        const {secret}=await readBody(req);
        if (typeof secret!=='string' || !/^[\w-]{43}$/.test(secret)) throw fault(400,'invalid');
        await store.verifyShare(id,key,secret);
        const origin=shareOrigin(req.headers.host,baseUrl);
        if (!origin) throw fault(503,'shareOrigin');
        const url=new URL('/planner',origin);
        url.hash=new URLSearchParams({id,key:secret});
        return send(200,{image:await QRCode.toDataURL(url.href,{width:300,errorCorrectionLevel:'M'})});
      }
      if (section === '/weather-history') {
        if (req.method==='GET') return send(200,await store.weatherHistory(id,key));
        if (req.method!=='POST') throw fault(405,'invalid');
        const {version}=await readBody(req);
        if (!Number.isSafeInteger(version)) throw fault(400,'invalid');
        return send(200,await store.undoWeatherSwap(id,key,version));
      }
      if (section === '/weather-swap') {
        if (!['POST','PUT'].includes(req.method)) throw fault(405,'invalid');
        const trip=await store.read(id,key);
        if (trip.permission!=='owner') throw fault(403,'ownerOnly');
        const body=await readBody(req);
        if (req.method==='POST') {
          if (!date(body.date) || !planTime(body.time) || !indoorKinds.includes(body.kind) ||
              !travelModes.includes(body.mode) || !['ko','en'].includes(body.lang)) throw fault(400,'invalid');
          const controller=new AbortController();
          res.once('close',()=>controller.abort());
          const result=await swap.review(id,trip,body,controller.signal);
          if (!res.destroyed) return send(200,result);
          return;
        }
        const ticket=swap.readTicket(body.ticket,id);
        if (trip.version!==ticket.version) throw fault(409,'swapStale');
        const {index,stop}=checkSwap(trip.data,ticket.date,ticket.time);
        const {cost:oldCost,...replacement}=stop;
        replacement.placeId=ticket.placeId;
        replacement.name='';
        replacement.notes='';
        replacement.mode=ticket.mode;
        const stops=trip.data.stops.with(index,replacement);
        return send(200,await store.update(id,key,ticket.version,{...trip.data,stops},'weatherSwap'));
      }
      if (section === '/weather') {
        if (req.method === 'GET') return send(200,await store.readWeather(id,key));
        if (req.method !== 'PUT') throw fault(405,'invalid');
        const {interval}=await readBody(req);
        if (interval!==null && ![3,6,12,24].includes(interval)) throw fault(400,'invalid');
        await store.watchWeather(id,key,interval,Date.now());
        kick();
        return send(200,await store.readWeather(id,key));
      }
      if (!shares && req.method === 'GET') return send(200, await store.read(id, key));
      if (!shares && req.method === 'PUT') {
        const body = await readBody(req);
        if (!Number.isSafeInteger(body.version)) throw fault(400, 'invalid');
        return send(200, await store.update(id, key, body.version, itinerary(body)));
      }
      if (shares && req.method==='GET') return send(200,await store.listShares(id,key));
      if (shares && req.method==='PATCH') {
        const {managementId,permission,snapshot}=await readBody(req);
        if (typeof managementId!=='string' || !/^[a-f0-9]{64}$/.test(managementId) ||
            !['view','edit'].includes(permission) || typeof snapshot!=='boolean' ||
            (snapshot && permission!=='view')) throw fault(400,'invalid');
        await store.configureShare(id,key,managementId,{permission,snapshot});
        return send(200,await store.listShares(id,key));
      }
      if (shares && req.method === 'POST') {
        const body = await readBody(req);
        if (!['view','edit'].includes(body.permission) || typeof body.snapshot !== 'boolean' ||
            (body.snapshot && body.permission !== 'view') ||
            !Number.isInteger(body.hours) || body.hours < 1 || body.hours > 720) throw fault(400, 'invalid');
        const origin=shareOrigin(req.headers.host,baseUrl);
        return send(201, {...(await store.share(id,key,body)),origin});
      }
      if (shares && req.method === 'DELETE') {
        const { secret, managementId } = await readBody(req);
        if (managementId!==undefined ? typeof managementId!=='string' || !/^[a-f0-9]{64}$/.test(managementId) :
            typeof secret!=='string' || !/^[\w-]{43}$/.test(secret)) throw fault(400,'invalid');
        await store.revoke(id,key,secret,managementId);
        return send(200, { revoked: true });
      }
      throw fault(405, 'invalid');
    } catch (error) {
      if (!error.status) console.error(error.name, error.code ?? 'serverError');
      if (!res.headersSent && !res.destroyed) send(error.status ?? 500, { error: error.status ? error.code : 'serverError' });
    }
  };
}
