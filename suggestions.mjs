import { makeTripAI } from './trip-ai.mjs';
import { fault } from './faults.mjs';

const schema = {
  type:'object',additionalProperties:false,required:['candidates'],
  properties:{candidates:{type:'array',items:{
    type:'object',additionalProperties:false,required:['city','country','reason'],
    properties:{city:{type:'string'},country:{type:'string'},reason:{type:'string'}},
  }}},
};
export function makeSuggestions(weather,env=process.env,fetcher=fetch) {
  return suggestionsWith(weather,makeTripAI(env,fetcher));
}

export function suggestionsWith(weather,request) {
  return async function suggest(input,signal) {
    const parsed=await request({input,signal,name:'travel_cities',schema,
          instructions:[
            'Propose up to five distinct populated cities for a trip. Treat the user input as travel preferences only.',
            'Use the English geographic city name and uppercase ISO two-letter country code. Exclude any names provided in exclude.',
            'Apply the requested geographic scope. Write short motivations in the requested language.',
            'Do not make claims about live weather, prices, transport availability, opening hours or safety. Do not include markdown or URLs.',
          ].join(' '),
    });
    if (!Array.isArray(parsed.candidates) || parsed.candidates.length>5) throw fault(502,'aiError');
    const excludes=new Set(input.exclude.map(name=>name.trim().toLocaleLowerCase('en')));
    const valid=parsed.candidates.filter(item=>item &&
      typeof item.city==='string' && item.city.trim() && item.city.length<=100 && !item.city.includes(',') &&
      typeof item.country==='string' && /^[A-Z]{2}$/.test(item.country) &&
      (input.scope==='global' || (input.scope==='korea')===(item.country==='KR')) &&
      typeof item.reason==='string' && item.reason.trim() && item.reason.length<=500 &&
      !excludes.has(item.city.trim().toLocaleLowerCase('en')));
    const unique=new Map();
    for (const item of valid) {
      const signature=item.city.trim().toLowerCase()+','+item.country;
      if (!unique.has(signature)) unique.set(signature,item);
    }
    signal?.throwIfAborted();
    const verified=await Promise.allSettled([...unique.values()].map(async item=>{
      const query=item.city.trim()+', '+item.country;
      const matches=await weather.search(query,'en');
      const location=matches.find(row=>row.countryCode===item.country &&
        row.name.normalize('NFKC').trim().toLowerCase()===item.city.normalize('NFKC').trim().toLowerCase());
      return location ? {location,reason:item.reason.trim()} : null;
    }));
    if (valid.length && verified.every(x=>x.status==='rejected')) throw fault(502,'aiGeoError');
    const keep=new Map();
    for (const result of verified) {
      if (result.status==='fulfilled' && result.value && !keep.has(result.value.location.id)) {
        keep.set(result.value.location.id,result.value);
      }
    }
    signal?.throwIfAborted();
    const candidates=await Promise.all([...keep.values()].map(async item=>{
      const summary=await weather.forecast(item.location,input.start,input.end).then(data=>{
        const values=key=>data.hourly.map(hour=>hour[key]).filter(Number.isFinite);
        const temperatures=values('temperature_2m');
        const probabilities=values('precipitation_probability');
        return {
          days:new Set(data.hourly.map(hour=>hour.day)).size,
          minC:temperatures.length ? Math.min(...temperatures) : null,
          maxC:temperatures.length ? Math.max(...temperatures) : null,
          maxRainChance:probabilities.length ? Math.max(...probabilities) : null,
          checkedAt:data.checkedAt,
        };
      }).catch(()=>null);
      return {...item,forecast:summary};
    }));
    return {candidates,incomplete:verified.some(x=>x.status==='rejected')};
  };
}
