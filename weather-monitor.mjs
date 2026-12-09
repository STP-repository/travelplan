const day=86400000;
const localDate=(ms,zone)=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(new Date(ms));
const addDays=(date,days)=>new Date(Date.parse(date)+days*day).toISOString().slice(0,10);

export function nextWeatherCheck(trip,interval,now) {
  const {start,end,location}=trip;
  if (!location) return null;
  const {timezone}=location;
  const today=localDate(now,timezone);
  if (today>end) return null;
  if (today>=start) {
    const next=now+interval*3600000;
    return localDate(next,timezone)<=end ? next : null;
  }
  const date=[7,3,1,0].map(days=>addDays(start,-days)).find(day=>day>today);
  const utc=Date.parse(date);
  const formatter=new Intl.DateTimeFormat('sv-SE',{timeZone:timezone});
  let low=utc-2*day,high=utc+2*day;
  while (high-low>1000) {
    const mid=Math.floor((low+high)/2);
    if (formatter.format(new Date(mid))<date) low=mid;
    else high=mid;
  }
  return high;
}

export function createWeatherMonitor(store,weather,clock=Date.now) {
  let busy=false;
  let stopped=false;
  async function run() {
    if (busy || stopped) return;
    busy=true;
    try {
      for (const job of await store.claimWeather(clock())) {
        if (stopped) break;
        const now=clock();
        const next=nextWeatherCheck(job.data,job.interval,now);
        const {start,end,location}=job.data;
        if (!location || localDate(now,location.timezone)>end) {
          await store.finishWeather(job.id,job.lease,null,{state:'ended'});
          continue;
        }
        try {
          const {hourly,checkedAt}=await weather.forecast(location,start,end);
          if (stopped) break;
          const days=[...Map.groupBy(hourly,row=>row.day)].map(([date,hours])=>{
            const rain=hours.map(row=>row.precipitation_probability).filter(Number.isFinite);
            const precipitation=hours.map(row=>row.precipitation).filter(Number.isFinite);
            return {date,maxRainChance:rain.length?Math.max(...rain):null,
              totalPrecipitation:precipitation.length?precipitation.reduce((sum,value)=>sum+value,0):null};
          });
          const prior=new Map((job.previous?.days ?? []).map(day=>[day.date,day]));
          const rainIncreased=days.filter(day=>{
            const previous=prior.get(day.date)?.totalPrecipitation;
            return Number.isFinite(previous) && Number.isFinite(day.totalPrecipitation) && day.totalPrecipitation>previous;
          }).map(day=>day.date);
          await store.finishWeather(job.id,job.lease,next,{state:days.length?'checked':'outsideForecast',checkedAt,days,rainIncreased});
        } catch {
          if (stopped) break;
          const retry=now+15*60000;
          const sameDay=localDate(retry,location.timezone)<=end;
          await store.failWeather(job.id,job.lease,sameDay ? Math.min(retry,next ?? retry) : null,next,new Date(now).toISOString());
        }
      }
    } finally { busy=false; }
  }
  return {run,stop(){stopped=true;}};
}
