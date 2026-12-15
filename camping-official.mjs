const base='https://reservation.knps.or.kr';
const remain=base+'/reservation/searchCampRemainSite.do';
export const officialCampingAreas=['무주','부안'];
const directory='https://www.gocamping.or.kr/bsite/camp/info/';
const cleanHtml=value=>value.replace(/<[^>]+>/g,' ').replace(/&nbsp;|\s+/g,' ').replaceAll('&amp;','&').trim();

export function makeCampingDirectory(fetcher=fetch) {
  const cache=new Map();
  const read=async(url,signal)=>{
    const timeout=AbortSignal.timeout(5500);
    const response=await fetcher(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout});
    if (!response.ok) throw new Error('campingDirectory');
    return response.text();
  };
  return async ({area='',kind,signal,page=1})=>{
    const query=area || (kind==='autocamp'?'오토캠핑':'');
    const key=JSON.stringify([query,page]);
    const cached=cache.get(key);
    if (cached?.until>Date.now()) return cached.result;
    const listing=await read(directory+'list.do?'+new URLSearchParams({searchKrwd:query,pageIndex:String(page)}),signal);
    const ids=[...new Set([...listing.matchAll(/\/bsite\/camp\/info\/read\.do\?c_no=(\d{1,9})/gu)].map(match=>match[1]))].slice(0,5);
    const details=await Promise.allSettled(ids.map(async id=>{
      const source=directory+'read.do?c_no='+id;
      const html=await read(source,signal);
      const [,region,heading]=html.match(/<h2\b[^>]*class="subject[^>]*>\s*<span[^>]*>\[([^\]]+)\]<\/span>([\s\S]*?)<\/h2>/u) ?? [];
      const field=label=>html.match(new RegExp(`<dt[^>]*>\\s*${label}\\s*</dt>\\s*<dd[^>]*>([\\s\\S]*?)</dd>`,'u'))?.[1] ?? '';
      const name=heading && cleanHtml(heading);
      const address=cleanHtml(field('주소'));
      const latitude=Number(html.match(/\bvar\s+lat\s*=\s*"([\d.]+)"/u)?.[1]);
      const longitude=Number(html.match(/\bvar\s+lng\s*=\s*"([\d.]+)"/u)?.[1]);
      const type=cleanHtml(field('업종') || field('야영장 유형') || field('주요시설') || field('캠핑장 유형'));
      if (!name || !region || !address || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
          latitude<32 || latitude>39 || longitude<124 || longitude>133) return null;
      const vehicleVerified=/자동차\s*야영장/u.test(type);
      const walkCamping=/일반\s*야영장/u.test(type);
      if (!(vehicleVerified || walkCamping)) return null;
      const reservation=field('예약페이지').match(/href="(https:\/\/[^"<>\s]+)"/u)?.[1]?.replaceAll('&amp;','&');
      const amenities=cleanHtml(field('기타 부대시설') || field('부대시설')).split(/[,·/]/u).map(item=>item.trim());
      const facilities=Object.fromEntries(Object.entries({electricity:'전기',wifi:'무선인터넷'}).filter(([,label])=>amenities.includes(label))
        .map(([key])=>[key,'verified']));
      return {id:1000000000+Number(id),name,address,region,latitude,longitude,source,sourceLabel:'한국관광공사 고캠핑',
        vehicleVerified,walkCamping,facilities,toilets:'unknown',food:[],checkedAt:new Date().toISOString(),
        ...(reservation?{booking:{status:'unknown',url:reservation}}:{})};
    }));
    const rows=details.flatMap(result=>result.status==='fulfilled' && result.value?[result.value]:[]);
    const hasMore=[...listing.matchAll(/href="[^"<>]*[?&;]pageIndex=(\d+)[^"<>]*"/gu)].some(match=>Number(match[1])>page);
    const result={rows,hasMore};
    if (rows.length) {
      if (cache.size>=32) cache.delete(cache.keys().next().value);
      cache.set(key,{result,until:Date.now()+600000});
    }
    return result;
  };
}
const entries=[
  {area:/^(무주(?:군|읍)?|muju(?:-gun)?)$/i,name:'덕유대1 야영장',nameEn:'Deogyudae 1 Campground',park:'B05',
    address:'전북 무주군 설천면 삼공리 산 60-5',phone:'063-322-3173',facility:/화장실\s*\d+\s*동/},
  {area:/^(무주(?:군|읍)?|muju(?:-gun)?)$/i,name:'덕유대2 야영장',nameEn:'Deogyudae 2 Campground',park:'B05',dept:'B051007',car:true,
    address:'전북 무주군 설천면 삼공리 산 60-5',phone:'063-322-3173',facility:/화장실\s*\d+\s*동/},
  {area:/^(부안(?:군|읍)?|변산(?:면)?|buan(?:-gun)?|byeonsan)$/i,name:'고사포1 야영장',nameEn:'Gosapo 1 Campground',park:'B18',
    address:'전북 부안군 변산면 441-11',phone:'063-582-7835',facility:/공용\s*화장실/,car:true,
    extra:base+'/community/board/notice/boardDetail.do?seq=28021'},
];

export function makeOfficialCamping(fetcher=fetch) {
  const pending=new Map();
  async function load(url) {
    const response=await fetcher(url,{signal:AbortSignal.timeout(5000)});
    if (!response.ok) return '';
    return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ')
      .replace(/<[^>]+>/g,' ').replace(/&nbsp;|\s+/g,' ');
  }
  return async (center,lang,options)=>{
    const entry=center.timezone==='Asia/Seoul' && entries.find(item=>item.area.test(center.name.trim()) &&
      (options?.kind==='autocamp' ? item.car : !item.dept));
    if (!entry) return [];
    const key=entry.name+'?'+lang;
    if (pending.has(key)) return pending.get(key);
    const args=new URLSearchParams({parkId:entry.park,prdDvcd:'C',...(entry.dept?{deptId:entry.dept}:{})});
    const source=base+'/contents/C/serviceGuide.do?'+args;
    const work=(async()=>{
      const [html,more]=await Promise.all([load(source).catch(()=>''),entry.extra?load(entry.extra).catch(()=>''):'']);
      if (!html.includes(entry.name) || !html.includes(entry.address)) return [];
      const toilet=entry.facility.test(html) || (more.includes('고사포1') && entry.facility.test(more));
      const price=html.match(/자동차야영지(?:\([^)]*\))?\s+([\d,]+)원\s+([\d,]+)원\s*([^\n]{0,36})/u);
      const vehicleVerified=entry.car===true && /자동차\s*(?:야영지|영지)/u.test(html);
      const arrival=html.match(/입\s*\/\s*퇴실시간.{0,100}?오후\s*(\d{1,2})시\s*~\s*익일\s*(?:오전|낮)\s*(\d{1,2})시\s*\(정오\)/u);
      const checkIn=arrival && Number(arrival[1])<12 && Number(arrival[1])>0 ? `${Number(arrival[1])+12}:00` : null;
      return [{name:lang==='ko'?entry.name:entry.nameEn,address:entry.address,phone:entry.phone,
        source,sourceLabel:'KNPS',toilets:toilet?'yes':'unknown',food:[],checkedAt:new Date().toISOString(),
        vehicleVerified,facilities:vehicleVerified && /전기(?:제공|사용료\s*포함)/u.test(price?.[3] ?? '')?{electricity:'verified'}:{},
        ...(checkIn && arrival[2]==='12'?{checkIn,checkOut:'12:00'}:{}),
        ...(price && vehicleVerified?{price:{weekday:Number(price[2].replaceAll(',','')),peak:Number(price[1].replaceAll(',',''))}}:{}),
        ...(entry.extra && toilet?{facilitySource:entry.extra}:{}),
        booking:{status:'unknown',url:remain}}];
    })();
    pending.set(key,work);
    try{return await work;}finally{pending.delete(key);}
  };
}
