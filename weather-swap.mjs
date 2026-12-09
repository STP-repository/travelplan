import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { openingStatus } from './planner.mjs';
import { fault } from './faults.mjs';

export const indoorKinds=['museum','art_gallery','library'];
const minutes=value=>Number(value.slice(0,2))*60+Number(value.slice(3));
const normalize=value=>value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const rainCodes=new Set([51,53,55,61,63,65,80,81,82]);
const travelAdvisoryCodes=new Set([56,57,66,67,71,73,75,77,85,86,95,96,99]);

export function checkSwap(data,date,time,now=Date.now()) {
  const index=data.stops.findIndex(stop=>stop.date===date && stop.time===time);
  const stop=data.stops[index];
  if (!data.location || !stop?.endTime) throw fault(400,'swapMissingTiming');
  if (stop.protection && stop.protection!=='open') throw fault(409,'swapProtected');
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:data.location.timezone,
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(now));
  if (date+' '+time<=local) throw fault(409,'swapPast');
  const previous=data.stops[index-1];
  const following=data.stops[index+1];
  return {stop,index,previous:previous?.date===date ? previous : null,following:following?.date===date ? following : null};
}

export function makeSwapReview(maps,weather,clock=Date.now,secret=randomBytes(32)) {
  const sign=payload=>createHmac('sha256',secret).update(payload).digest();
  function makeTicket(data) {
    const payload=Buffer.from(JSON.stringify(data)).toString('base64url');
    return payload+'.'+sign(payload).toString('base64url');
  }
  function readTicket(value,id) {
    if (typeof value!=='string' || value.length>2048 || !/^[\w-]+\.[\w-]{43}$/.test(value)) throw fault(400,'swapStale');
    const [payload,sig]=value.split('.');
    if (!timingSafeEqual(sign(payload),Buffer.from(sig,'base64url'))) throw fault(400,'swapStale');
    try {
      const ticket=JSON.parse(Buffer.from(payload,'base64url').toString());
      if (ticket.id===id && ticket.expires>clock()) return ticket;
    } catch {}
    throw fault(409,'swapStale');
  }
  async function review(id,trip,{date,time,kind,mode,lang},signal) {
    const {data,version}=trip;
    const {stop,previous,following}=checkSwap(data,date,time,clock());
    if ((previous && (!previous.endTime || !previous.placeId)) || (following && !following.placeId)) {
      throw fault(422,'swapNeighbor');
    }
    const {location}=data;
    const {hourly,checkedAt}=await weather.forecast(location,date,date);
    const format=new Intl.DateTimeFormat('en-GB',{timeZone:location.timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const overlapping=hourly.filter(hour=>{
      if (hour.day!==date) return false;
      const m=minutes(format.format(new Date(hour.timestamp*1000)));
      return m<minutes(stop.endTime) && m+60>minutes(stop.time);
    });
    const forecastAvailable=overlapping.some(hour=>Number.isFinite(hour.precipitation)||Number.isInteger(hour.weather_code));
    if (overlapping.some(hour=>travelAdvisoryCodes.has(hour.weather_code))) {
      return {checkedAt,forecastAvailable,advisory:true,affected:[],choices:[]};
    }
    const affected=overlapping.filter(hour=>hour.precipitation>0 || rainCodes.has(hour.weather_code));
    if (!affected.length) return {checkedAt,forecastAvailable,affected:[],choices:[]};
    signal?.throwIfAborted();
    const venues=await maps.planningSearch(kind.replaceAll('_',' '),location,lang,kind);
    const used=new Set(data.stops.map(stop=>stop.placeId).filter(Boolean));
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:location.timezone}).format(new Date(clock()));
    const options=venues.filter(place=>!used.has(place.id) && place.types?.includes(kind) &&
      (place.nearby || place.localities.some(name=>normalize(name)===normalize(location.name))));
    const choices=[];
    const hours=place=>openingStatus(place,date,minutes(stop.time),minutes(stop.endTime),today);
    for (const venue of options.filter(hours).slice(0,2)) {
      signal?.throwIfAborted();
      const legs=[];
      if (previous) legs.push({mode,from:previous.placeId,to:venue.id,gap:60*(minutes(time)-minutes(previous.endTime))});
      if (following) legs.push({mode:following.mode ?? mode,from:venue.id,to:following.placeId,gap:60*(minutes(following.time)-minutes(stop.endTime))});
      const routes=await Promise.all(legs.map(async leg=>{
        const route=await maps.route(leg.from,leg.to,leg.mode,lang);
        return route && route.seconds<=leg.gap ? {mode:leg.mode,...route} : null;
      }));
      if (routes.some(route=>!route)) continue;
      const {localities,regular,current,types,nearby,...place}=venue;
      choices.push({place,hours:hours(venue),routes,ticket:makeTicket({
        id,version,date,time,mode,placeId:place.id,expires:clock()+10*60000,
      })});
    }
    return {checkedAt,forecastAvailable,affected:affected.map(({timestamp,precipitation})=>({timestamp,precipitation})),choices};
  }
  return {review,readTicket};
}
