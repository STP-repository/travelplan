const base='https://reservation.knps.or.kr';
const remain=base+'/reservation/searchCampRemainSite.do';
const entries=[
  {area:/^(무주(?:군|읍)?|muju(?:-gun)?)$/i,name:'덕유대1 야영장',nameEn:'Deogyudae 1 Campground',park:'B05',
    address:'전북 무주군 설천면 삼공리 산 60-5',phone:'063-322-3173',facility:/화장실\s*\d+\s*동/},
  {area:/^(부안(?:군|읍)?|변산(?:면)?|buan(?:-gun)?|byeonsan)$/i,name:'고사포1 야영장',nameEn:'Gosapo 1 Campground',park:'B18',
    address:'전북 부안군 변산면 441-11',phone:'063-582-7835',facility:/공용\s*화장실/,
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
  return async (center,lang)=>{
    const entry=center.timezone==='Asia/Seoul' && entries.find(item=>item.area.test(center.name.trim()));
    if (!entry) return [];
    if (pending.has(entry.park+'?'+lang)) return pending.get(entry.park+'?'+lang);
    const source=base+'/contents/C/serviceGuide.do?parkId='+entry.park+'&prdDvcd=C';
    const work=(async()=>{
      const [html,more]=await Promise.all([load(source).catch(()=>''),entry.extra?load(entry.extra).catch(()=>''):'']);
      if (!html.includes(entry.name) || !html.includes(entry.address)) return [];
      const toilet=entry.facility.test(html) || (more.includes('고사포1') && entry.facility.test(more));
      return [{name:lang==='ko'?entry.name:entry.nameEn,address:entry.address,phone:entry.phone,
        source,sourceLabel:'KNPS',toilets:toilet?'yes':'unknown',food:[],checkedAt:new Date().toISOString(),
        ...(entry.extra && toilet?{facilitySource:entry.extra}:{}),
        booking:{status:'unknown',url:remain}}];
    })();
    const key=entry.park+'?'+lang;
    pending.set(key,work);
    try{return await work;}finally{pending.delete(key);}
  };
}
