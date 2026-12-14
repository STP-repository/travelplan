import { fault } from './faults.mjs';

export const placeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,256}$/.test(value);
export const travelModes = ['DRIVE','WALK','BICYCLE','TRANSIT'];
const text = value => typeof value === 'string' ? value.slice(0,500) : '';
const fields = ['id','displayName','formattedAddress','businessStatus','attributions','location'];
const detailFields = [...fields,'nationalPhoneNumber','websiteUri','googleMapsUri','regularOpeningHours.weekdayDescriptions',
 'currentOpeningHours.weekdayDescriptions','priceLevel','reservable','parkingOptions'];
function httpsUrl(input,allowed=()=>true) {
  try {
    const url=new URL(input);
    return url.protocol==='https:' && !url.username && !url.password && allowed(url.hostname) ? url.href : '';
  } catch { return ''; }
}
const googleImage = host => /(?:^|\.)(?:googleusercontent\.com|gstatic\.com)$/.test(host);
const mapsLink = host => host==='maps.app.goo.gl' || /(?:^|\.)google\.com$/.test(host);
function place(row) {
  if (!placeId(row?.id) || !text(row.displayName?.text)) return null;
  return {
    id:row.id, name:text(row.displayName.text), address:text(row.formattedAddress),
    businessStatus:text(row.businessStatus),
    ...(Number.isFinite(row.location?.latitude)&&Math.abs(row.location.latitude)<=90&&Number.isFinite(row.location?.longitude)&&Math.abs(row.location.longitude)<=180 ? {latitude:row.location.latitude,longitude:row.location.longitude}:{}),
    attributions:(Array.isArray(row.attributions) ? row.attributions : [])
      .map(item=>({provider:text(item?.provider),uri:text(item?.providerUri)})).filter(item=>item.provider),
  };
}

export function makeMapsProvider(env = process.env, fetcher = fetch) {
  const key = env.GOOGLE_MAPS_SERVER_KEY;
  let budget = 30;
  let resetsAt = 0;
  const pending = new Map();
  async function request(url, mask, body) {
    if (!key) throw fault(503,'mapsSetup');
    const signature = JSON.stringify([url,mask,body]);
    if (pending.has(signature)) return pending.get(signature);
    if (Date.now() >= resetsAt) { budget = 30; resetsAt = Date.now()+60000; }
    if (budget <= 0 || pending.size >= 6) throw fault(429,'mapsBusy');
    budget--;
    const promise = (async () => {
      try {
        const response = await fetcher(url,{
          method:body ? 'POST' : 'GET',
          headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,...(mask ? {'X-Goog-FieldMask':mask} : {})},
          body:body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(6500),redirect:'error',
        });
        if (response.status === 429) throw fault(429,'mapsBusy');
        if (response.status === 404) return null;
        if (!response.ok) throw fault(502,'mapsError');
        return await response.json();
      } catch (error) {
        if (error.status) throw error;
        throw fault(502,'mapsError');
      }
    })();
    pending.set(signature,promise);
    try { return await promise; } finally { pending.delete(signature); }
  }
  return {
    async search(query, destination, languageCode, center) {
      const result = await request('https://places.googleapis.com/v1/places:searchText',fields.map(field=>'places.'+field).join(','),{
        textQuery:query + ' · ' + destination, languageCode, pageSize:8,
        ...(center ? {locationBias:{circle:{center,radius:15000}}} : {}),
      });
      if (result?.places !== undefined && !Array.isArray(result.places)) throw fault(502,'mapsError');
      return (result?.places ?? []).slice(0,8).map(place).filter(item=>item && item.businessStatus !== 'CLOSED_PERMANENTLY');
    },
    async planningSearch(query, location, languageCode, includedType) {
      const mask=[...fields,'types','addressComponents','regularOpeningHours.periods','currentOpeningHours.periods'];
      const {latitude,longitude}=location;
      const result=await request('https://places.googleapis.com/v1/places:searchText',mask.map(field=>'places.'+field).join(','),{
        textQuery:query+' in '+location.name,languageCode,pageSize:5,
        ...(includedType ? {includedType,strictTypeFiltering:true} : {}),
        locationBias:{circle:{center:{latitude,longitude},radius:15000}},
      });
      if (result?.places !== undefined && !Array.isArray(result.places)) throw fault(502,'mapsError');
      return (result?.places ?? []).slice(0,5).flatMap(row=>{
        const core=place(row);
        if (!core || row.businessStatus!=='OPERATIONAL') return [];
        const localities=(Array.isArray(row.addressComponents) ? row.addressComponents : [])
          .filter(component=>component?.types?.some(type=>['locality','postal_town','administrative_area_level_1','sublocality_level_1'].includes(type)))
          .flatMap(component=>[component.longText,component.shortText]).filter(value=>typeof value==='string');
        return [{...core,localities,types:Array.isArray(row.types)?row.types:[],regular:row.regularOpeningHours?.periods,current:row.currentOpeningHours?.periods}];
      });
    },
    async details(id,lang) {
      const query = new URLSearchParams({languageCode:lang});
      const result = await request('https://places.googleapis.com/v1/places/'+encodeURIComponent(id)+'?'+query,detailFields.join(','));
      if (result == null) return null;
      const value = place(result);
      if (!value || value.id !== id) throw fault(502,'mapsError');
      return {...value,phone:text(result.nationalPhoneNumber),website:httpsUrl(result.websiteUri),
        source:httpsUrl(result.googleMapsUri,mapsLink),priceLevel:text(result.priceLevel),
        reservable:typeof result.reservable==='boolean' ? result.reservable : null,
        parking:Object.fromEntries(Object.entries(result.parkingOptions ?? {}).filter(([key,value])=>
          ['freeParkingLot','paidParkingLot','freeStreetParking','paidStreetParking','valetParking','freeGarageParking','paidGarageParking'].includes(key) &&
          typeof value==='boolean')),
        regularHours:Array.isArray(result.regularOpeningHours?.weekdayDescriptions) ? result.regularOpeningHours.weekdayDescriptions.slice(0,7).map(text) : [],
        currentHours:Array.isArray(result.currentOpeningHours?.weekdayDescriptions) ? result.currentOpeningHours.weekdayDescriptions.slice(0,7).map(text) : [],
      };
    },
    async photos(id,lang) {
      const query = new URLSearchParams({languageCode:lang});
      const result=await request('https://places.googleapis.com/v1/places/'+encodeURIComponent(id)+'?'+query,'id,photos');
      if (!result) return [];
      if (result.id!==id) throw fault(502,'mapsError');
      const refs=(Array.isArray(result.photos) ? result.photos : []).filter(photo=>{
        const name=photo?.name;
        if (typeof name!=='string' || !name.startsWith('places/'+id+'/photos/')) return false;
        return /^[A-Za-z0-9_-]{1,4096}$/.test(name.split('/').at(-1)) && name.split('/').length===4;
      }).slice(0,3);
      const photos=await Promise.allSettled(refs.map(async photo=>{
        const url=new URL('https://places.googleapis.com/v1/'+photo.name+'/media');
        url.search=new URLSearchParams({maxWidthPx:'1000',maxHeightPx:'850',skipHttpRedirect:'true'});
        const metadata=await request(url.href);
        const image=httpsUrl(metadata?.photoUri,googleImage);
        if (!image) return null;
        return {image,source:httpsUrl(photo.googleMapsUri,mapsLink),
          authors:(Array.isArray(photo.authorAttributions) ? photo.authorAttributions : []).map(author=>({
            name:text(author?.displayName),profile:httpsUrl(author?.uri,mapsLink),
            avatar:httpsUrl(author?.photoUri,googleImage),
          })).filter(author=>author.name),
        };
      }));
      if (refs.length && !photos.some(item=>item.status==='fulfilled' && item.value)) throw fault(502,'mapsError');
      return photos.flatMap(item=>item.status==='fulfilled' && item.value ? [item.value] : []);
    },
    async route(origin, destination, travelMode, languageCode) {
      const result = await request('https://routes.googleapis.com/directions/v2:computeRoutes',
        'routes.duration,routes.distanceMeters,routes.warnings,routes.polyline.geoJsonLinestring',{
          origin:{placeId:origin},destination:{placeId:destination},travelMode,languageCode,units:'METRIC',polylineEncoding:'GEO_JSON_LINESTRING',
        });
      if (result?.routes !== undefined && !Array.isArray(result.routes)) throw fault(502,'mapsError');
      const route = result?.routes?.[0];
      if (!route) return null;
      if (!Number.isSafeInteger(route.distanceMeters) || route.distanceMeters < 0 ||
          typeof route.duration !== 'string' || !/^\d+(?:\.\d{1,9})?s$/.test(route.duration)) throw fault(502,'mapsError');
      const geometry=route.polyline?.geoJsonLinestring;
      return {distanceMeters:route.distanceMeters,seconds:Number(route.duration.slice(0,-1)),travelMode,
        ...(geometry?.type==='LineString' && Array.isArray(geometry.coordinates) && geometry.coordinates.length>=2 && geometry.coordinates.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Math.abs(p[0])<=180&&Number.isFinite(p[1])&&Math.abs(p[1])<=90) ? {geometry}:{}),
        warnings:(Array.isArray(route.warnings) ? route.warnings : []).map(text).filter(Boolean)};
    },
  };
}
