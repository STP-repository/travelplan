import assert from 'node:assert/strict';
import test from 'node:test';
import { makeWeatherProvider } from '../weather.mjs';

const location = {id:1,name:'Berlin',latitude:52.52,longitude:13.41,timezone:'Europe/Berlin'};
const seconds = date => Date.parse(date)/1000;
const response = value => new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});

test('geocoding validates results, deduplicates inflight requests and retains qualifiers', async () => {
  let calls = 0;
  const provider = makeWeatherProvider({OPEN_METEO_EVALUATION:'1'}, async url => {
    calls++;
    assert.equal(url.hostname,'geocoding-api.open-meteo.com');
    assert.equal(url.searchParams.get('name'),'Berlin, Germany');
    assert.equal(url.searchParams.get('language'),'en');
    return response({results:[{...location,admin1:'Berlin',country:'Germany'},{...location,timezone:'bad-zone'}]});
  });
  const [a,b] = await Promise.all([provider.search('Berlin, Germany','en'),provider.search('Berlin, Germany','en')]);
  assert.equal(calls,1);
  assert.deepEqual(a,b);
  assert.deepEqual(a,[{...location,region:'Berlin · Germany'}]);
});
test('forecast preserves both repeated local hours and separates missing data from zero', async context => {
  context.mock.timers.enable({apis:['Date'],now:Date.parse('2027-10-30T12:00:00Z')});
  const times = ['2027-10-30T23:00:00Z','2027-10-31T00:00:00Z','2027-10-31T01:00:00Z','2027-10-31T23:00:00Z'].map(seconds);
  const provider = makeWeatherProvider({OPEN_METEO_API_KEY:'test-only'},async url => {
    assert.equal(url.hostname,'customer-api.open-meteo.com');
    assert.equal(url.searchParams.get('apikey'),'test-only');
    assert.equal(url.searchParams.get('timeformat'),'unixtime');
    return response({timezone:location.timezone,utc_offset_seconds:7200,
      hourly:{time:times,temperature_2m:[5,0,null,12],precipitation:[null,0,1.2,null]},
      daily:{time:[seconds('2027-10-30T22:00:00Z')],sunrise:[seconds('2027-10-31T05:00:00Z')],sunset:[null]},
    });
  });
  const data = await provider.forecast(location,'2027-10-31','2027-10-31');
  assert.deepEqual(data.hourly.map(h=>h.timestamp),times.slice(0,3));
  assert.deepEqual(data.hourly.map(h=>h.temperature_2m),[5,0,null]);
  assert.deepEqual(data.hourly.map(h=>h.precipitation),[null,0,1.2]);
  assert.deepEqual(data.sun,[{day:'2027-10-31',sunrise:seconds('2027-10-31T05:00:00Z'),sunset:null}]);
  assert.equal((await provider.forecast(location,'2099-12-01','2099-12-01')).hourly.length,0);
});
test('disabled, rate-limited and malformed upstream responses are distinguished', async () => {
  await assert.rejects(makeWeatherProvider({}).search('Paris','en'),{status:503,code:'weatherSetup'});
  const throttled = makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async () => new Response('',{status:429}));
  await assert.rejects(throttled.search('Paris','en'),{status:429,code:'weatherBusy'});
  const bad = makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async () => response({results:'invalid'}));
  await assert.rejects(bad.search('Paris','en'),{status:502,code:'weatherError'});
});

test('the Seoul Korean short name reaches the indexed administrative name', async () => {
  const provider = makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async url => {
    assert.equal(url.searchParams.get('name'),'서울특별시, KR');
    return response({results:[]});
  });
  assert.deepEqual(await provider.search('서울, KR','ko'),[]);
});

test('qualified Korean city search enforces the chosen province', async () => {
  const samcheok={id:10,name:'삼척시',admin1:'강원특별자치도',country:'대한민국',latitude:37.45,longitude:129.17,timezone:'Asia/Seoul'};
  const sameNameElsewhere={...samcheok,id:11,admin1:'경기도',population:800000};
  const calls=[];
  const provider=makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async url=>{
    const query=url.searchParams.get('name');
    calls.push(query);
    return response({results:query==='삼척'?[sameNameElsewhere,samcheok]:[sameNameElsewhere]});
  });
  assert.deepEqual((await provider.search('강원도 삼척','ko','KR')).map(row=>row.id),[10]);
  assert.deepEqual(calls,['강원도 삼척','삼척']);
});

test('Busan aliases query the metropolitan city in South Korea', async()=>{
 const busan={id:2,name:'부산광역시',admin1:'부산광역시',country_code:'KR',latitude:35.18,longitude:129.08,timezone:'Asia/Seoul'};
 const provider=makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async url=>{
   assert.equal(url.searchParams.get('name'),'부산광역시');
   assert.equal(url.searchParams.get('countryCode'),'KR');
   return response({results:[{...busan,id:1,name:'부산',country_code:'KP'},busan]});
 });
 for (const name of ['부산','Busan']) assert.deepEqual((await provider.search(name,'ko')).map(row=>row.id),[2]);
});

test('Korean regional-city aliases use the administrative name in geocoding',async()=>{
 for(const [query,name] of [['Wonju','원주시'],['Jinju','진주시'],['Andong','안동시']]){
   const provider=makeWeatherProvider({OPEN_METEO_EVALUATION:'1'},async url=>{
     assert.equal(url.searchParams.get('name'),name);
     assert.equal(url.searchParams.get('countryCode'),'KR');
     return response({results:[{id:1,name,country_code:'KR',latitude:36,longitude:128,timezone:'Asia/Seoul'}]});
   });
   assert.equal((await provider.search(query,'ko'))[0].name,name);
 }
});
