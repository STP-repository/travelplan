const views=['sea_view','mountain_view','forest','valley','lake_view','riverside','island','sunrise_sunset','stargazing'];

export function parseBackpacking(value) {
  if (!value || typeof value!=='object' || Array.isArray(value)) return null;
  const {focus,transport,toilet}=value;
  const radiusKm=value.radiusKm;
  if (!['any','camp_site','island','mountain'].includes(focus) ||
      !['any','transit','driving'].includes(transport) || typeof toilet!=='boolean' ||
      (radiusKm!==undefined && (!Number.isFinite(radiusKm) || radiusKm<1 || radiusKm>60))) return null;
  const range=radiusKm===undefined?{}:{radiusKm};
  if (value.kind==='autocamp') {
    const supported=['private_toilet','private_shower','electricity','bbq','water_tap','car_access','store','wifi'];
    if (focus!=='camp_site' || transport!=='driving' || !Array.isArray(value.requiredFacilities) ||
        value.requiredFacilities.length>supported.length || value.requiredFacilities.some(item=>!supported.includes(item))) return null;
    const requiredViews=value.requiredViews ?? [];
    if (!Array.isArray(requiredViews) || requiredViews.length>views.length || requiredViews.some(view=>!views.includes(view))) return null;
    return {focus,transport,toilet,...range,kind:'autocamp',requiredFacilities:[...new Set(value.requiredFacilities)],
      ...(requiredViews.length?{requiredViews:[...new Set(requiredViews)]}:{})};
  }
  if (value.kind!==undefined) return null;
  const {difficulty,ferry,legalOnly}=value;
  if ((difficulty!==undefined && !['easy','moderate','hard'].includes(difficulty)) ||
      (ferry!==undefined && !['required','none'].includes(ferry)) ||
      (legalOnly!==undefined && typeof legalOnly!=='boolean')) return null;
  return {focus,transport,toilet,...range,...(difficulty?{difficulty}:{}),...(ferry?{ferry}:{}),...(legalOnly?{legalOnly}:{})};
}

function distance(a,b) {
  const rad=Math.PI/180;
  const lat=(b.latitude-a.latitude)*rad/2;
  const lon=(b.longitude-a.longitude)*rad/2;
  const value=Math.sin(lat)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(lon)**2;
  return 12742*Math.atan2(Math.sqrt(value),Math.sqrt(Math.max(0,1-value)));
}

export async function checkBackpacking(provider,center,lang,options,officialCamping) {
  const official=officialCamping ? await officialCamping(center,lang,options) : [];
  const evaluated=official.map(site=>({site,missing:[
    ...(options.focus==='island' && !site.islandVerified?['island']:[]),
    ...(options.focus==='mountain' && !site.mountainVerified?['mountain']:[]),
    ...(options.ferry && site.ferry!==options.ferry?['ferry']:[]),
    ...(options.difficulty && site.difficulty!==options.difficulty?['difficulty']:[]),
    ...(options.toilet && site.toilets!=='yes'?['toilet']:[]),
    ...(options.kind==='autocamp'?[
      ...(!site.vehicleVerified?['vehicle']:[]),
      ...options.requiredFacilities.filter(facility=>site.facilities?.[facility]!=='verified'),
      ...(options.requiredViews ?? []).filter(view=>!site.verifiedViews?.includes(view)),
    ]:[]),
  ]}));
  const verified=evaluated.filter(entry=>!entry.missing.length).map(entry=>entry.site);
  const unmatched=evaluated.filter(entry=>entry.missing.length).map(({site,missing})=>({...site,missing}));
  if (!provider?.backpackingSearch) return {status:verified.length?'found':unmatched.length?'unconfirmed':'unavailable',sites:verified,
    ...(unmatched.length?{unverifiedSites:unmatched}:{})};
  try {
    const places=await provider.backpackingSearch(center,lang,options);
    const camps=places.filter(p=>p.types?.includes('camp_site') && (!options.radiusKm || distance(center,p)<=options.radiusKm));
    const food=places.filter(p=>p.types?.some(type=>['restaurant','cafe','bakery','food_court','fast_food_restaurant'].includes(type)));
    const nearbyFood=site=>food.map(p=>({name:p.name,source:p.source,km:distance(site,p)}))
      .filter(p=>p.km<=3).sort((a,b)=>a.km-b.km).slice(0,3);
    const sites=camps.filter(p=>!options.toilet || p.toilets==='yes')
      .sort((a,b)=>distance(center,a)-distance(center,b))
      .slice(0,3).map(({name,latitude,longitude,source,toilets,website,phone})=>{
        const site={name,latitude,longitude,source,toilets:toilets ?? 'unknown',phone,campingPermission:'unconfirmed',
          ...(website?{booking:{status:'unknown',url:website}}:{})};
        return {...site,food:nearbyFood(site)};
      });
    const tentative=[...unmatched,...sites.filter(site=>!official.some(item=>item.name===site.name))];
    const confirmed=verified.map(site=>{
      // Only attach mapped amenities when the operator's physical address matches.
      const normalize=value=>value?.normalize('NFKC').replace(/\s+/g,'');
      const mapped=camps.find(camp=>camp.name===site.name && normalize(camp.address) && normalize(camp.address)===normalize(site.address));
      return mapped ? {...site,latitude:mapped.latitude,longitude:mapped.longitude,food:nearbyFood(mapped)} : site;
    });
    return {status:confirmed.length?'found':'unconfirmed',sites:confirmed,
      ...(tentative.length?{unverifiedSites:tentative}:{})};
  } catch {
    return {status:verified.length?'found':unmatched.length?'unconfirmed':'unavailable',sites:verified,
      ...(unmatched.length?{unverifiedSites:unmatched}:{})};
  }
}
