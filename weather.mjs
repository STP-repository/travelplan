import { fault } from './faults.mjs';

const domesticNames=[
  ['서울특별시','서울','Seoul'],['부산광역시','부산','Busan','Pusan'],['대구광역시','대구','Daegu'],
  ['인천광역시','인천','Incheon'],['광주광역시','광주','Gwangju'],['대전광역시','대전','Daejeon'],
  ['울산광역시','울산','Ulsan'],['세종특별자치시','세종','Sejong'],
  ['제주특별자치도','제주도','Jeju Island'],['제주시','제주','Jeju'],
  ['강릉시','강릉','Gangneung'],['평창군','평창','Pyeongchang'],['순천시','순천','Suncheon'],
  ['전주시','전주','Jeonju'],['경주시','경주','Gyeongju'],['속초시','속초','Sokcho'],
  ['원주시','원주','Wonju'],['진주시','진주','Jinju','Chinju'],['안동시','안동','Andong'],
];
const searchAliases=new Map(domesticNames.flatMap(([official,...aliases])=>
  [official,...aliases].map(name=>[name.toLowerCase(),official])));
export const domesticPlaceAlias=name=>searchAliases.get(name.trim().toLowerCase());
const adminSuffix=/(?:특별자치도|특별자치시|특별시|광역시|시|군|구|읍|면|동|도)$/u;
const shortArea=value=>value.normalize('NFKC').trim().toLowerCase().replace(adminSuffix,'');
const fields = [
  'temperature_2m','apparent_temperature','relative_humidity_2m','precipitation_probability',
  'precipitation','snowfall','wind_speed_10m','wind_gusts_10m','visibility','uv_index','weather_code',
];
export const coordinate = (value, max) => Number.isFinite(value) && Math.abs(value) <= max;
export function validZone(zone) {
  if (typeof zone !== 'string' || zone.length > 80) return false;
  try { new Intl.DateTimeFormat('en',{timeZone:zone}); return true; } catch { return false; }
}
function locationEntry(item) {
  const {id,name,admin1,country,latitude,longitude,timezone,country_code}=item ?? {};
  if (!Number.isSafeInteger(id) || typeof name!=='string' || !coordinate(latitude,90) ||
      !coordinate(longitude,180) || !validZone(timezone)) return null;
  return {id,name:name.slice(0,120),region:[admin1,country].filter(value=>typeof value==='string').join(' · ').slice(0,180),
    latitude,longitude,timezone,...(typeof country_code==='string'?{countryCode:country_code}:{})};
}

const adminAddressTypes=new Set(['city','town','county','municipality','district','borough','suburb','village','province','state','region']);
const koreanSuffixes=['시','군','구'];

async function nominatimSearch(name, language, fetcher) {
  async function query(q) {
    const url=new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q',q);
    url.searchParams.set('format','json');
    url.searchParams.set('limit','5');
    url.searchParams.set('addressdetails','1');
    url.searchParams.set('accept-language',language);
    const res=await fetcher(url,{signal:AbortSignal.timeout(5000),headers:{'User-Agent':'DHTravelApp/1.0'}}).catch(()=>null);
    if (!res?.ok) return [];
    const items=await res.json().catch(()=>[]);
    return items.flatMap(item=>{
      if (!adminAddressTypes.has(item.addresstype)) return [];
      const lat=Number(item.lat),lon=Number(item.lon);
      if (!Number.isFinite(lat)||!Number.isFinite(lon)) return [];
      const addr=item.address??{};
      const city=addr.city??addr.county??addr.town??addr.village??item.name;
      if (!city) return [];
      const cc=(addr.country_code??'').toUpperCase();
      const timezone=cc==='KR'?'Asia/Seoul':null;
      if (!timezone) return [];
      const region=[addr.province??addr.state,addr.country].filter(Boolean).join(' · ');
      const id=typeof item.osm_id==='number'?item.osm_id:item.place_id;
      if (!Number.isSafeInteger(id)||id<=0) return [];
      return [{id,name:city,region,latitude:lat,longitude:lon,timezone,...(cc?{countryCode:cc}:{})}];
    }).slice(0,5);
  }
  const direct=await query(name);
  if (direct.length) return direct;
  const bare=name.replace(/[시군구특별시광역시도읍면]$/, '');
  if (bare===name) {
    for (const suffix of koreanSuffixes) {
      const retry=await query(bare+suffix);
      if (retry.length) return retry;
    }
  }
  return [];
}

export function makeWeatherProvider(env = process.env, fetcher = fetch, catalog, admin) {
  const key = env.OPEN_METEO_API_KEY;
  const enabled = Boolean(key || env.OPEN_METEO_EVALUATION === '1');
  const inflight = new Map();
  let used = 0;
  let reset = 0;
  const limit = key ? 120 : 30;

  async function request(host, path, params) {
    if (!enabled) throw fault(503,'weatherSetup');
    if (Date.now() >= reset) { used = 0; reset = Date.now() + 60000; }
    const url = new URL('https://' + (key ? 'customer-' : '') + host + '.open-meteo.com/v1/' + path);
    url.search = new URLSearchParams(params);
    const signature = url.href;
    if (inflight.has(signature)) return inflight.get(signature);
    if (used >= limit || inflight.size >= 8) throw fault(429,'weatherBusy');
    if (key) url.searchParams.set('apikey',key);
    used++;
    const promise = (async () => {
      try {
        const response = await fetcher(url,{signal:AbortSignal.timeout(6500),redirect:'follow'});
        if (response.status === 429) throw fault(429,'weatherBusy');
        if (!response.ok) throw fault(502,'weatherError');
        return await response.json();
      } catch (error) {
        if (error.status) throw error;
        throw fault(502,'weatherError');
      }
    })();
    inflight.set(signature,promise);
    try { return await promise; } finally { inflight.delete(signature); }
  }

  return {
    ...(admin?{hasAdmin:true,verifyDescription:admin.matchesDescription}:{}),
    async search(name, language, countryCode) {
      const [place,...qualifiers] = name.split(',').map(part=>part.trim());
      const basePlace = place.trim();
      const koreanParts=basePlace.split(/\s+/);
      const qualified=koreanParts.length===2 && koreanParts.every(part=>/^[가-힣]+$/u.test(part));
      const localQualifier=!qualifiers.length || qualifiers.every(value=>/^(?:KR|대한민국|South Korea)$/iu.test(value));
      if(admin && (!countryCode || countryCode==='KR') && localQualifier) {
        const matches=await admin.search(name,language);
        if(matches.length)return matches;
      }
      const alias=!qualified && localQualifier && (!countryCode || countryCode==='KR') ? searchAliases.get(basePlace.toLowerCase()) : null;
      const requested=shortArea(alias || (qualified?koreanParts[1]:basePlace));
      const area=qualified?shortArea(koreanParts[0]):'';
      const overseasQualifier=Boolean(admin && !localQualifier);
      const namedCode=overseasQualifier && /^[A-Z]{2}$/.test(qualifiers.at(-1) ?? '')?qualifiers.at(-1):null;
      if(countryCode && namedCode && countryCode!==namedCode)return [];
      const requestedAreas=overseasQualifier?(namedCode?qualifiers.slice(0,-1):qualifiers):[];
      const normalized = overseasQualifier?basePlace:[alias || basePlace,...qualifiers].join(', ');
      const searchCountry=countryCode || namedCode || (alias?'KR':null);
      if(catalog && !qualified && localQualifier && (!countryCode || countryCode==='KR') &&
          (countryCode==='KR' || alias || /[가-힣]/u.test(basePlace))) {
        const local=await catalog.locality(alias || basePlace,language).catch(()=>[]);
        if(local.length===1)return local;
      }
      const lookup=search=>request('geocoding-api','search',{name:search,language,count:'8',...(searchCountry?{countryCode:searchCountry}:{})});
      const body = await lookup(normalized);
      if (!body || body.error || (body.results !== undefined && !Array.isArray(body.results))) throw fault(502,'weatherError');
      const rows=(body.results ?? []).filter(row=>row && typeof row==='object' &&
        !(admin && row.country_code==='KP' && (countryCode==='KR' || (!countryCode && !qualifiers.length))));
      const exact=row=>typeof row.name==='string' && (shortArea(row.name)===requested ||
        (alias && domesticPlaceAlias(row.name)===alias));
      const regionMatches=row=>!area || [row.admin1,row.admin2,row.admin3].some(value=>typeof value==='string' &&
        shortArea(value).replace(/특별자치$/u,'')===area.replace(/특별자치$/u,''));
      const jurisdictionMatches=row=>{
        if(!requestedAreas.length)return true;
        const names=[row.country,row.admin1,row.admin2,row.admin3];
        if(/^[A-Z]{2}$/.test(row.country_code ?? '')){
          names.push(new Intl.DisplayNames([language],{type:'region'}).of(row.country_code));
        }
        return requestedAreas.every(part=>names.some(value=>typeof value==='string' && shortArea(value)===shortArea(part)));
      };
      const shortQuery=qualified?koreanParts[1]:requested;
      if (qualifiers.length===0 && /[가-힣]/u.test(basePlace) && shortQuery!==normalized && !rows.some(row=>exact(row)&&regionMatches(row))) {
        const additional=await lookup(shortQuery).catch(()=>null);
        if (Array.isArray(additional?.results)) rows.push(...additional.results.filter(row=>row && typeof row==='object'));
      }
      if (alias==='광주광역시') {
        const alternatives=await lookup('광주시').catch(()=>null);
        if (Array.isArray(alternatives?.results)) rows.push(...alternatives.results.filter(row=>row?.country_code==='KR'));
      }
      const unique=new Map();
      for (const row of rows) if (locationEntry(row) && !unique.has(row.id)) unique.set(row.id,row);
      const score=row=>(alias===row.name?150:0)+(exact(row)?100:0)+(regionMatches(row)?40:0)+
        (/^(?:PPLC|PPLA|ADM1|ADM2)/u.test(row.feature_code ?? '')?20:0)+Math.log10(1+Math.max(0,Number(row.population)||0));
      const results=[...unique.values()].filter(row=>regionMatches(row) && jurisdictionMatches(row) &&
        (!searchCountry || row.country_code===searchCountry || (!admin && !row.country_code)) &&
        !(admin && row.country_code==='KP' && (countryCode==='KR' || (!countryCode && !qualifiers.length))))
        .sort((a,b)=>score(b)-score(a)).map(locationEntry).filter(Boolean).slice(0,8);
      if (results.length && (!alias || rows.some(row=>exact(row) && (!row.country_code || row.country_code==='KR') &&
          (row.name===alias || !row.feature_code || /^(?:ADM[1-3]|PPLC|PPLA[1-3]?)$/u.test(row.feature_code))))) return results;
      // GeoNames has sparse Korean city coverage — fall back to Nominatim (OSM)
      if ((alias || /[가-힣]/.test(basePlace)) && qualifiers.length === 0 && (!countryCode || countryCode==='KR')) {
        const fallback=await nominatimSearch(alias || name.trim(), language, fetcher);
        if (fallback.length) return fallback;
      }
      return alias?[]:results;
    },
    async locationById(id,language) {
      const local=await admin?.locationById(id,language);
      if(local)return local;
      const result=locationEntry(await request('geocoding-api','get',{id,language}));
      return result?.id===id?result:null;
    },
    async forecast({latitude,longitude,timezone}, start, end) {
      const today = new Intl.DateTimeFormat('sv-SE',{timeZone:timezone}).format(new Date());
      const limit = new Date(Date.parse(today)+15*86400000).toISOString().slice(0,10);
      if (end < today || start > limit) {
        return {timezone,hourly:[],sun:[],checkedAt:new Date().toISOString()};
      }
      const result = await request('api','forecast',{
        latitude, longitude, timezone, timeformat:'unixtime', forecast_days:'16',
        hourly:fields.join(','), daily:'sunrise,sunset',
      });
      if (!Array.isArray(result?.hourly?.time) || !validZone(result.timezone)) throw fault(502,'weatherError');
      const calendar = new Intl.DateTimeFormat('sv-SE',{timeZone:result.timezone,year:'numeric',month:'2-digit',day:'2-digit'});
      const hourly = [];
      for (const [index, timestamp] of result.hourly.time.slice(0,400).entries()) {
        if (!Number.isSafeInteger(timestamp) || !Number.isFinite(new Date(timestamp * 1000).valueOf())) continue;
        const day = calendar.format(new Date(timestamp * 1000));
        if (day < start || day > end) continue;
        const reading = Object.fromEntries(fields.map(field => {
          const value = result.hourly[field]?.[index];
          return [field, Number.isFinite(value) ? value : null];
        }));
        if (Object.values(reading).some(value => value !== null)) hourly.push({timestamp,day,...reading});
      }
      const sun = [];
      for (const [index, timestamp] of (Array.isArray(result.daily?.time) ? result.daily.time : []).slice(0,17).entries()) {
        if (!Number.isSafeInteger(timestamp) || !Number.isFinite(new Date(timestamp * 1000).valueOf())) continue;
        // Daily Unix timestamps use the provider's fixed offset for midnight.
        const offset = Number.isFinite(result.utc_offset_seconds) ? result.utc_offset_seconds : 0;
        const day = new Date((timestamp + offset)*1000).toISOString().slice(0,10);
        if (day < start || day > end) continue;
        const sunrise = result.daily.sunrise?.[index];
        const sunset = result.daily.sunset?.[index];
        sun.push({day,sunrise:Number.isSafeInteger(sunrise) ? sunrise : null,sunset:Number.isSafeInteger(sunset) ? sunset : null});
      }
      return {timezone:result.timezone,hourly,sun,checkedAt:new Date().toISOString()};
    },
  };
}
