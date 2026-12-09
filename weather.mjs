import { fault } from './faults.mjs';

// Open-Meteo indexes this Korean short name only under its administrative name.
const searchAliases = new Map([['서울','서울특별시']]);
const fields = [
  'temperature_2m','apparent_temperature','relative_humidity_2m','precipitation_probability',
  'precipitation','snowfall','wind_speed_10m','wind_gusts_10m','visibility','uv_index','weather_code',
];
export const coordinate = (value, max) => Number.isFinite(value) && Math.abs(value) <= max;
export function validZone(zone) {
  if (typeof zone !== 'string' || zone.length > 80) return false;
  try { new Intl.DateTimeFormat('en',{timeZone:zone}); return true; } catch { return false; }
}

export function makeWeatherProvider(env = process.env, fetcher = fetch) {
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
        const response = await fetcher(url,{signal:AbortSignal.timeout(6500),redirect:'error'});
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
    async search(name, language) {
      const [place,...qualifiers] = name.split(',');
      const normalized = [searchAliases.get(place.trim()) ?? place,...qualifiers].join(',');
      const body = await request('geocoding-api','search',{name:normalized,language,count:'8'});
      if (!body || body.error || (body.results !== undefined && !Array.isArray(body.results))) throw fault(502,'weatherError');
      return (body.results ?? []).slice(0,8).filter(item => item &&
        Number.isSafeInteger(item.id) && typeof item.name === 'string' &&
        coordinate(item.latitude,90) && coordinate(item.longitude,180) && validZone(item.timezone)
      ).map(({id,name,admin1,country,latitude,longitude,timezone,country_code}) => ({
        id, name:name.slice(0,120), region:[admin1,country].filter(value => typeof value === 'string').join(' · ').slice(0,180),
        latitude, longitude, timezone, ...(typeof country_code === 'string' ? {countryCode:country_code} : {}),
      }));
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
