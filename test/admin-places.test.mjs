import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { makeAdminPlaces } from '../admin-places.mjs';
import { makePlaceCatalog } from '../place-catalog.mjs';
import { makeKoreanPlaces } from '../korean-places.mjs';
import { makeWeatherProvider } from '../weather.mjs';
import { suggestionsWith } from '../suggestions.mjs';

const read=file=>readFile(new URL('../public/'+file,import.meta.url),'utf8');
const catalog=makePlaceCatalog(read);
const admin=makeAdminPlaces(read,catalog);
const cases={
  부산:'26',대구:'27',광주:'29',평창:'51760',원주:'51130',진주:'48170',안동:'47170',남원:'52190',
  가평:'41820',보령:'44180',강릉:'51150',고성:'51820',홍천:'51720',남해:'48840',부여:'44760',
  해운대:'26350',삼척:'51230',서울:'11',인천:'28',대전:'30',울산:'31',세종:'36',수원:'41110',
  전주:'52110',경주:'47130',제주:'50',순천:'12150',여수:'12130',양양:'51830',속초:'51210',
  정읍:'52180',사천:'48240',
};

test('32 named destinations resolve from actual catalog with outbound calls disabled',async()=>{
  let outbound=0;
  const weather=makeWeatherProvider({},async()=>{outbound++;throw new Error('blocked');},catalog,admin);
  for (const [name,code] of Object.entries(cases)) {
    const results=await weather.search(name,'ko','KR');
    assert.ok(results.some(row=>row.adminCode===code),name+' '+JSON.stringify(results));
    assert.ok(results.every(row=>row.countryCode==='KR' && row.timezone==='Asia/Seoul'));
    assert.ok(results.every(row=>row.boundarySource?.startsWith('SGIS')));
  }
  assert.equal(outbound,0);
});

test('same names, qualified names, prior names and romanization preserve the administrative identity',async()=>{
  const lookup=async name=>(await admin.search(name,'ko')).map(row=>row.adminCode).sort();
  assert.deepEqual(await lookup('광주'),['29','41610']);
  assert.deepEqual(await lookup('고성'),['48820','51820']);
  assert.deepEqual(await lookup('남원'),['5013025300','52190']);
  for (const [name,code] of Object.entries({'경기도 광주':'41610','경남 고성':'48820','강원도 고성':'51820',
    '전라북도 남원':'52190','제주도 남원읍':'5013025300','전라남도 순천':'12150','Gyeonggi Gwangju':'41610',
    Busan:'26',Andong:'47170',해운대:'26350'})) assert.deepEqual(await lookup(name),[code],name);
  const [namwon]=await admin.search('제주도 남원읍','ko');
  assert.equal(await admin.matchesDescription(namwon,'전북 남원 광한루'),false);
});

test('catalog and provider results outside the confirmed district are removed',async()=>{
  const [busan]=await admin.search('부산','ko');
  const [andong]=await admin.search('안동','ko');
  const fixtures=[
    {id:'osm_node_1_as',countryCode:'KR',latitude:35.160,longitude:129.16,types:['restaurant']},
    {id:'tour_39_55',countryCode:'KR',latitude:36.97,longitude:127.93,types:['restaurant']},
    {id:'kakao_88',countryCode:'KR',latitude:34.595,longitude:127.282,types:['restaurant']},
  ];
  assert.deepEqual((await admin.filter(busan,fixtures)).map(row=>row.id),[fixtures[0].id]);
  assert.deepEqual(await admin.filter(andong,[fixtures[2]]),[]);
  const adapter=makeKoreanPlaces({planningSearch:async()=>fixtures},{},fetch,Date.now,catalog,admin);
  const places=await adapter.planningSearch('restaurant',busan,'ko','restaurant');
  assert.ok(places.length && places.some(row=>row.catalog));
  assert.deepEqual(await admin.filter(busan,places),places);
  const corrected=await admin.confirm({...busan,latitude:36.97,longitude:127.93});
  assert.equal(corrected.latitude,busan.latitude);
});

test('direct and mock AI recommendation resolve to the same district and remove contradictory text',async()=>{
  const weather=makeWeatherProvider({},async()=>assert.fail('unexpected geocoder'),catalog,admin);
  const suggest=suggestionsWith(weather,async()=>({candidates:[
    {city:'Busan',country:'KR',reason:'부산광역시에서 즐기는 바다 여행'},
    {city:'Andong',country:'KR',reason:'제주특별자치도에서 즐기는 문화 여행'},
    {city:'Kaesong',country:'KP',reason:'Out of scope'},
  ]}));
  const base={start:'2027-05-01',end:'2027-05-02',mode:'auto',scope:'korea',lang:'ko',preferences:'',exclude:[],deferForecast:true};
  const automatic=await suggest(base);
  const fixed=await suggest({...base,analysis:{destination:'부산'}});
  assert.equal(automatic.candidates[0].location.id,fixed.candidates[0].location.id);
  assert.equal(automatic.candidates[0].location.id,(await weather.search('부산','ko'))[0].id);
  assert.doesNotMatch(automatic.candidates[0].reason,/충주|충청북도/u);
  assert.equal(automatic.candidates.length,1);
  const described=await suggest({...base,preferences:'강원도 고성으로 가고 싶어',analysis:{destination:'경남 고성'}});
  assert.equal(described.candidates[0].location.adminCode,'51820');
});

test('upstream rate limits differ from empty results and cannot hide known domestic places',async()=>{
  const busy=makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async()=>new Response(null,{status:429}),catalog,admin);
  const empty=makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async()=>Response.json({results:[]}),catalog,admin);
  assert.ok((await busy.search('홍천','ko','KR')).length);
  await assert.rejects(busy.search('UnknownXYZ','en','JP'),{code:'weatherBusy'});
  assert.deepEqual(await empty.search('UnknownXYZ','en','JP'),[]);
});

test('international searches honor the requested country and parent region',async()=>{
  const weather=makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async url=>{
    assert.equal(url.searchParams.get('name'),'Springfield');
    assert.equal(url.searchParams.get('countryCode'),'US');
    const place={name:'Springfield',country_code:'US',country:'United States',latitude:42.1,longitude:-72.6,timezone:'America/New_York'};
    return Response.json({results:[
      {...place,id:1,admin1:'Massachusetts'},
      {...place,id:2,admin1:'Illinois'},
      {...place,id:3,country_code:'CA',admin1:'Massachusetts'},
    ]});
  },catalog,admin);
  assert.deepEqual((await weather.search('Springfield, Massachusetts, US','en')).map(row=>row.id),[1]);
});
