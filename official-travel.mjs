const busanTour=id=>'https://www.visitbusan.net/index.do?menuCd=DOM_000000201001001000&uc_seq='+id;
const daily=(open,close)=>Array.from({length:7},(_,day)=>({
  open:{day,hour:open,minute:0},close:{day:close===24?(day+1)%7:day,hour:close%24,minute:0},
}));
const places=[
  {id:'official_busan_citizens_park',ko:'부산시민공원',en:'Busan Citizens Park',aliases:['시민공원','Busan Citizen Park'],
    address:'부산광역시 부산진구 시민공원로 73',source:busanTour(354),regular:daily(5,24)},
  {id:'official_busan_dongbaek_park',ko:'동백공원',en:'Dongbaek Park',aliases:['동백섬','동백섬 산책로','Dongbaekseom Island','Dongbaekseom','Dongbaek Island'],
    address:'부산광역시 해운대구 동백로 99',source:busanTour(284),regular:[{open:{day:0,hour:0,minute:0}}]},
  {id:'official_seoul_meongseokjip',city:'seoul',ko:'멍석집 종로3가점',en:'Meongseokjip Jongno 3-ga',aliases:['멍석집'],
    address:'서울특별시 종로구 돈화문로11다길 7',source:'https://english.visitseoul.net/restaurants/meongseok/ENPvxnaz8',
    label:'Visit Seoul',types:['restaurant','korean_restaurant','bbq'],regular:daily(12,23)},
  {id:'official_seoul_neungrado',city:'seoul',ko:'능라도 광화문점',en:'Neungrado Gwanghwamun',aliases:['능라도'],
    address:'서울특별시 종로구 새문안로3길 15 3층',source:'https://english.visitseoul.net/restaurants/NeungradoGwanghwamun/ENPmagegz',
    label:'Visit Seoul',types:['restaurant','korean_restaurant','bbq'],regular:daily(11,20)},
  {id:'official_jeju_yongduam',city:'jeju',ko:'용두암',en:'Yongduam Rock',aliases:['Yongduam','Dragon Head Rock'],
    address:'제주시 용두암길 15',source:'https://www.visitjeju.net/kr/detail/view?contentsid=CONT_000000000500469',photo:'Yongduam in jeju.jpg',regular:[{open:{day:0,hour:0,minute:0}}]},
  {id:'official_jeju_halla_arboretum',city:'jeju',ko:'한라수목원 야외 산책로',en:'Halla Arboretum outdoor trails',aliases:['한라수목원','Halla Arboretum'],
    address:'제주시 수목원길 72',source:'https://www.visitjeju.net/kr/detail/view?contentsid=CONT_000000000500689',photo:'Arboretum of Halla1.jpg',regular:[{open:{day:0,hour:0,minute:0}}]},
  {id:'official_tokyo_ueno_park',city:'tokyo',ko:'우에노 공원',en:'Ueno Park',aliases:['우에노공원','上野恩賜公園','Tokyo Metropolitan Ueno Park'],
    address:'Uenokoen, Taito City, Tokyo',source:'https://www.gotokyo.org/en/spot/482/index.html',photo:'Ueno Park - Tokyo - Japan (15863485412).jpg',regular:daily(5,23)},
  {id:'official_tokyo_ukima_park',city:'tokyo',ko:'우키마 공원',en:'Ukima Park',aliases:['우키마공원','浮間公園'],
    address:'Ukima, Kita City, Tokyo',source:'https://www.gotokyo.org/jp/spot/1101/index.html',photo:'Ukima park pond and windmill.jpg',regular:[{open:{day:0,hour:0,minute:0}}]},
  {id:'official_tokyo_izuei_honten',city:'tokyo',ko:'이즈에이 본점',en:'Izuei Main Restaurant',aliases:['伊豆榮 本店','Izuei Honten'],
    address:'2-12-22 Ueno, Taito-ku, Tokyo',source:'https://izuei.co.jp/en/',label:'Izuei',
    menu:'https://izuei.co.jp/menu/',dishes:[{ko:'우나주 마쓰',en:'Matsu unaju',descriptionKo:'장어덮밥과 맑은국, 절임 반찬',descriptionEn:'Grilled eel over rice with clear soup and pickles',amount:3960,currency:'JPY'}],
    types:['restaurant','japanese_restaurant'],regular:daily(11,20)},
  {id:'official_tokyo_inshotei',city:'tokyo',ko:'인쇼테이',en:'Inshotei',aliases:['韻松亭','Insho Tei'],
    address:'4-59 Uenokoen, Taito-ku, Tokyo',source:'https://www.innsyoutei.jp/en/index.html',label:'Inshotei',
    types:['restaurant','japanese_restaurant'],regular:[...daily(11,15),...daily(17,21)]},
];
const normalize=value=>String(value).normalize('NFKC').toLowerCase().replace(/[\s-]/g,'');
const coordinates={
  official_jeju_yongduam:{latitude:33.51604,longitude:126.51199},
  official_jeju_halla_arboretum:{latitude:33.46927,longitude:126.49178},
  official_tokyo_ueno_park:{latitude:35.71222,longitude:139.77111},
  official_tokyo_ukima_park:{latitude:35.79378,longitude:139.69324},
  official_tokyo_izuei_honten:{latitude:35.7094,longitude:139.771072},
  official_tokyo_inshotei:{latitude:35.71387,longitude:139.77263},
};
const busan=location=>location?.timezone==='Asia/Seoul' && /부산|busan|pusan/i.test(location.name) &&
  Math.abs(location.latitude-35.18)<.22 && Math.abs(location.longitude-129.08)<.33;
function localPlaces(location) {
  if (busan(location)) return places.filter(place=>!place.city);
  if (location?.timezone==='Asia/Seoul' && /서울|seoul/i.test(location.name) &&
      Math.abs(location.latitude-37.566)<.18 && Math.abs(location.longitude-126.978)<.25) return places.filter(place=>place.city==='seoul');
  if (location?.timezone==='Asia/Seoul' && /제주|jeju|cheju/i.test(location.name) &&
      Math.abs(location.latitude-33.49)<.18 && Math.abs(location.longitude-126.52)<.25) return places.filter(place=>place.city==='jeju');
  if (location?.timezone==='Asia/Tokyo' && /도쿄|동경|tokyo|東京/i.test(location.name) &&
      Math.abs(location.latitude-35.68)<.22 && Math.abs(location.longitude-139.76)<.24) return places.filter(place=>place.city==='tokyo');
  return [];
}
const typesFor=place=>place.types ?? ['park'];
const record=(place,lang)=>({
  id:place.id,name:place[lang],address:place.address,source:place.source,website:place.source,
  sourceKind:'official',providerLabel:place.label ?? (place.city==='jeju'?'Visit Jeju':place.city==='tokyo'?'GO TOKYO':'Visit Busan'),
  regular:place.regular,types:typesFor(place),localities:[],nearby:true,attributions:[],...coordinates[place.id],
  ...(place.photo?{photoFile:place.photo}:{}),
  ...(typesFor(place).includes('restaurant')?{foodVenue:true}:{}),
  ...(place.menu?{menu:place.menu,dishes:place.dishes.map(dish=>({name:dish[lang],description:lang==='ko'?dish.descriptionKo:dish.descriptionEn,amount:dish.amount,currency:dish.currency}))}:{}),
});
export function officialPlace(id,lang) {
  const item=places.find(place=>place.id===id);
  return item?record(item,lang):undefined;
}
export const officialPlanningNames=(location,lang)=>localPlaces(location).filter(place=>typesFor(place).includes('park')).map(place=>place[lang]);
export function officialPlanningMatches(location,lang,query,type) {
  const term=normalize(query);
  return localPlaces(location).filter(place=>{
    if (type && !typesFor(place).includes(type)) return false;
    return term ? [place.ko,place.en,...place.aliases].some(alias=>normalize(alias)===term) : Boolean(type);
  }).map(place=>record(place,lang));
}
