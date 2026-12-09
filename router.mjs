import { isOsmId } from './osm.mjs';
import QRCode from 'qrcode/lib/server.js';
import { parseDayProfile } from './public/day-preferences.js';
import { fault } from './faults.mjs';
import { suggestionsWith } from './suggestions.mjs';
import { makePlanner,planTime } from './planner.mjs';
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
  '/app.js': ['app.js', 'text/javascript'],
  '/day-preferences.js': ['day-preferences.js', 'text/javascript'],
  '/multi-day.js': ['multi-day.js', 'text/javascript'],
  '/sw.js': ['sw.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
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
        (stop.protection != null && !['open','fixed','reserved','visited'].includes(stop.protection)) ||
        typeof stop.notes !== 'string' || stop.notes.length > 2000) throw fault(400, 'invalid');
    const cost=parseCost(stop.cost);
    if(cost && !budget) throw fault(400,'budgetInvalid');
    return { ...(cost ? {cost} : {}), date: stop.date, time: stop.time, name: stop.name.trim(), notes: stop.notes, ...(stop.placeId ? {placeId:stop.placeId} : {}), ...(stop.endTime ? {endTime:stop.endTime} : {}), ...(stop.mode ? {mode:stop.mode} : {}), ...(stop.protection && stop.protection!=='open' ? {protection:stop.protection} : {}) };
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
    const {id,name,region,latitude,longitude,timezone} = body.location;
    if (!Number.isSafeInteger(id) || !string(name,120) || typeof region !== 'string' || region.length > 180 ||
        !coordinate(latitude,90) || !coordinate(longitude,180) || !validZone(timezone)) throw fault(400,'invalid');
    location = {id,name,region,latitude,longitude,timezone};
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
    };
    if (Object.keys(tp).length) travelPreferences=tp;
  }
  return { destination: destination.trim(), start, end, stops: clean,
    ...(dayProfiles?.length ? {dayProfiles} : {}), ...(budget ? {budget} : {}), ...(location ? {location} : {}),
    ...(tripDetails?{tripDetails}:{}), ...(travelPreferences?{travelPreferences}:{}) };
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

export function buildRouter({store,weather,maps,ai,rate,privateAccess,baseUrl,embedKey,readAsset,kick,stableSecret}) {
  const suggest=suggestionsWith(weather,ai);
  const plan=makePlanner(maps,ai);
  const swap=makeSwapReview(maps,weather,Date.now,stableSecret);
  return async function route(req,res) {
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; frame-src https://www.google.com; img-src 'self' data: https://*.googleusercontent.com https://*.gstatic.com");
    try {
      const {pathname,searchParams} = new URL(req.url, 'http://localhost');
      let identity=req.identity;
      if (privateAccess) {
        if (req.method==='POST' && pathname==='/api/private-login') {
          const {password,loginId}=await readBody(req);
          res.setHeader('Set-Cookie',privateAccess.login(req,password,loginId));
          return send(200,{ok:true});
        }
        if (req.method==='GET' && pathname==='/private-login.js') {
          const script=await readAsset('private-login.js');
          res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
          return res.end(script);
        }
        const session=privateAccess.authenticate(req);
        if (session && typeof session==='object') identity=session;
        if (!session && !['/style.css','/favicon.ico','/api/login-settings'].includes(pathname)) {
          if (req.method==='GET' && pathname==='/') {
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
      }
      if (req.method==='GET' && pathname==='/api/login-settings') return send(200,{requiresId:Boolean(privateAccess?.requiresId)});
      if (req.method==='GET' && pathname==='/api/private-status') {
        return send(200,{enabled:Boolean(privateAccess),...(identity?.email ? {email:identity.email} : {}),...(identity?.name ? {username:identity.name} : {})});
      }
      if (req.method==='GET' && pathname==='/api/my-trips') {
        if(!identity || !store.listAccount)throw fault(401,'privateRequired');
        return send(200,await store.listAccount(identity.account));
      }
      if (req.method==='GET' && pathname==='/go/maps') {
        const to=searchParams.get('to'),from=searchParams.get('from'),mode=searchParams.get('mode'),lang=searchParams.get('lang');
        const modeNames={DRIVE:'driving',WALK:'walking',BICYCLE:'bicycling',TRANSIT:'transit'};
        if(!maps.resolve || !isOsmId(to) || (from!==null && !isOsmId(from)) ||
            (mode!==null && !Object.hasOwn(modeNames,mode)) || !['ko','en'].includes(lang))throw fault(400,'invalid');
        const records=await maps.resolve(from ? [to,from] : [to],lang);
        if(records.some(record=>!record))throw fault(404,'missingPlace');
        const coords=record=>record.latitude+','+record.longitude;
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
      if (req.method === 'POST' && pathname === '/api/draft') {
        const body=await readBody(req);
        const {location,first,last,preferences,limit,mode,lang,exclude}=body;
        if (!body.date || !date(body.date) || !planTime(first) || !planTime(last) || first>=last ||
            !string(location?.name,120) || !coordinate(location.latitude,90) || !coordinate(location.longitude,180) ||
            !validZone(location.timezone) || !travelModes.includes(mode) || !['ko','en'].includes(lang) ||
            typeof preferences!=='string' || preferences.length>1200 || !Number.isInteger(limit) || limit<1 || limit>5 ||
            !Array.isArray(exclude) || exclude.length>2000 || exclude.some(value=>!placeId(value))) throw fault(400,'draftInput');
        const today=new Intl.DateTimeFormat('sv-SE',{timeZone:location.timezone}).format(new Date());
        if (body.date<today) throw fault(400,'draftInput');
        const profile=body.profile===undefined ? undefined : parseDayProfile(body.profile,{complete:true});
        if (body.profile!==undefined && (!profile || profile.date!==body.date || profile.first!==first ||
            profile.last!==last || profile.mode!==mode || profile.limit!==limit || profile.preferences!==preferences)) {
          throw fault(400,'dayInvalid');
        }
        const controller=new AbortController();
        res.once('close',()=>controller.abort());
        const result=await plan({location:{name:location.name,latitude:location.latitude,longitude:location.longitude,timezone:location.timezone},
          date:body.date,first,last,preferences,limit,mode,lang,exclude,profile},controller.signal);
        if (!res.destroyed) return send(200,result);
        return;
      }
      if (req.method === 'POST' && pathname === '/api/suggestions') {
        const body = await readBody(req);
        const {start,end,lang,scope,origin,preferences,exclude,mode,travelPreferences,mustVisit} = body;
        if (!date(start) || !date(end) || start>end || !['ko','en'].includes(lang) ||
            !['global','korea','overseas'].includes(scope) || !['auto','custom'].includes(mode) ||
            typeof origin !== 'string' || origin.length>100 || typeof preferences !== 'string' || preferences.length>1200 ||
            !Array.isArray(exclude) || exclude.length>25 || exclude.some(name=>!string(name,120)) ||
            (mode==='custom' && !preferences.trim() && !travelPreferences)) throw fault(400,'invalid');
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
        const result = await suggest({start,end,lang,scope,origin,preferences:combinedPreferences,exclude,mode},controller.signal);
        if (!res.destroyed) return send(200,result);
        return;
      }
      if (req.method === 'GET' && pathname === '/api/maps/embed') {
        const key = embedKey;
        if (!key) throw fault(503,'embedSetup');
        return send(200,{key});
      }
      if (req.method === 'POST' && pathname === '/api/maps/search') {
        const {query,destination,lang,center} = await readBody(req);
        if (!string(query,140) || !string(destination,240) || !['ko','en'].includes(lang) ||
            (center != null && (!coordinate(center.latitude,90) || !coordinate(center.longitude,180)))) throw fault(400,'invalid');
        return send(200,await maps.search(query.trim(),destination.trim(),lang,
          center ? {latitude:center.latitude,longitude:center.longitude} : undefined));
      }
      if (req.method === 'GET' && pathname === '/api/maps/photos') {
        const id=searchParams.get('id'),lang=searchParams.get('lang');
        if (!placeId(id) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        return send(200,await maps.photos(id,lang));
      }
      if (req.method === 'GET' && pathname === '/api/maps/place') {
        const id = searchParams.get('id');
        const lang = searchParams.get('lang');
        if (!placeId(id) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        return send(200,await maps.details(id,lang));
      }
      if (req.method === 'GET' && pathname === '/api/maps/route') {
        const origin = searchParams.get('origin');
        const destination = searchParams.get('destination');
        const mode = searchParams.get('mode');
        const lang = searchParams.get('lang');
        if (!placeId(origin) || !placeId(destination) || origin === destination ||
            !travelModes.includes(mode) || !['ko','en'].includes(lang)) throw fault(400,'invalid');
        return send(200,await maps.route(origin,destination,mode,lang));
      }
      if (req.method === 'GET' && pathname === '/api/destinations') {
        const name = searchParams.get('q')?.trim();
        const language = searchParams.get('lang');
        if (!string(name,120) || name.length < 2 || !['ko','en'].includes(language)) throw fault(400,'invalid');
        return send(200, await weather.search(name,language));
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
      const asset = publicFiles[pathname];
      if (req.method === 'GET' && Object.hasOwn(publicFiles, pathname)) {
        const data = await readAsset(asset[0]);
        res.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8', ...(privateAccess ? {'Cache-Control':'no-store'} : {}) });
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
        store.deleteTrip(id, key);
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
        const url=new URL('/',origin);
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
