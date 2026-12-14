const base='https://reservation.knps.or.kr';
const remain=base+'/reservation/searchCampRemainSite.do';
export const officialCampingAreas=['무주','부안'];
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
