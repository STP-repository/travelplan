import assert from 'node:assert/strict';
import test from 'node:test';
import { makeSuggestions, suggestionsWith } from '../suggestions.mjs';

const input={start:'2027-05-01',end:'2027-05-04',mode:'custom',scope:'korea',origin:'Busan',lang:'ko',preferences:'도보 여행',exclude:['Seoul']};
test('Samcheok in the narrative stays fixed even when seen before',async()=>{
  const busan={id:2,name:'부산광역시',countryCode:'KR'};
  const samcheok={id:1,name:'삼척시',countryCode:'KR'};
  const run=rows=>suggestionsWith({search:async name=>{assert.equal(name,'삼척');return rows;}},
    async()=>assert.fail('a fixed destination must not request alternate cities'));
  const fixed={...input,preferences:'나는 삼척으로 가고 싶어.',excludeLocationIds:[1]};
  const result=await run([busan,samcheok])(fixed);
  assert.deepEqual(result.candidates.map(entry=>entry.location.name),['삼척시']);
  await assert.rejects(run([busan])(fixed),{code:'fixedDestinationUnavailable'});
});
test('AI timeout returns independently checked operator links without calling them matches',async()=>{
  const weather={search:async area=>area==='무주'?[{id:1,name:'무주군',timezone:'Asia/Seoul'}]:[]};
  const suggestions=suggestionsWith(weather,async()=>{throw Object.assign(new Error('timeout'),{code:'aiTimeout'});},null,
    async()=>[{name:'official site',source:'https://reservation.knps.or.kr/'}]);
  const result=await suggestions({...input,backpacking:{focus:'island',transport:'transit',toilet:true}});
  assert.deepEqual(result.candidates,[]);
  assert.equal(result.aiUnavailable,true);
  assert.equal(result.campingNotes[0].backpacking.unverifiedSites[0].name,'official site');
});
test('the model output stays provisional until city and country are verified',async()=>{
 const checked=[];
 const weather={search:async(query)=>{
  checked.push(query);
  return query==='Jeonju'?[{id:1,name:'Jeonju-si',countryCode:'KR'}]:
   [{id:2,name:'Other place',countryCode:'KR'}];
 }, forecast:async()=>({hourly:[{day:input.start,temperature_2m:18,precipitation_probability:0}],checkedAt:'2026-12-09T00:00:00Z'})};
 const model=makeSuggestions(weather,{OPENAI_API_KEY:'fixture',OPENAI_TRIP_MODEL:'fixture-model'},async(url,init)=>{
   assert.equal(url,'https://api.openai.com/v1/responses');
   const body=JSON.parse(init.body);
   assert.equal(body.store,false);
   assert.equal(body.text.format.strict,true);
   assert.deepEqual(JSON.parse(body.input),{
     scope:'korea',lang:'ko',preferences:'도보 여행',exclude:['Seoul'],origin:'Busan',
     travelDates:'2027-05-01 to 2027-05-04',
   });
   assert.match(body.instructions,/inside South Korea/);
   const candidates=[
     {city:'Seoul',country:'KR',reason:'이미 표시됨'},
     {city:'Tokyo',country:'JP',reason:'다른 범위'},
     {city:'Jeonju',country:'KR',reason:'도보 여행 아이디어'},
     {city:'Mystery',country:'KR',reason:'확인되지 않음'},
     {city:'Jeonju',country:'KR',reason:'중복'},
   ];
   return new Response(JSON.stringify({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({candidates})}]}]}));
 });
 assert.deepEqual(await model(input),{candidates:[{location:{id:1,name:'전주',countryCode:'KR'},reason:'도보 여행 아이디어',forecast:{days:1,minC:18,maxC:18,maxRainChance:0,checkedAt:'2026-12-09T00:00:00Z'}}],incomplete:false});
 assert.deepEqual(checked,['Jeonju','Mystery']);
});
test('missing configuration and refusal produce explicit requests errors',async()=>{
 await assert.rejects(makeSuggestions({},{})(input),{status:503,code:'aiSetup'});
 const model=makeSuggestions({},{OPENAI_API_KEY:'fixture',OPENAI_TRIP_MODEL:'fixture'},async()=>new Response(
   JSON.stringify({status:'completed',output:[{content:[{type:'refusal'}]}]})));
 await assert.rejects(model(input),{status:502,code:'aiError'});
});
test('Korean names returned by AI are verified with the Korean place index',async()=>{
 const {suggestionsWith}=await import('../suggestions.mjs');
 const weather={
   search:async(name,lang)=>{
     assert.deepEqual([name,lang],['순천','ko']);
     return [{id:1,name:'순천시',countryCode:'KR'},{id:2,name:'순천시',countryCode:'KP'}];
   },
   forecast:async()=>{throw new Error('outside forecast range');},
 };
 const result=await suggestionsWith(weather,async()=>({candidates:[{city:'순천',country:'KR',reason:'전남의 꼬막 정식'}]}))(input);
 assert.deepEqual(result.candidates,[{location:{id:1,name:'순천시',countryCode:'KR'},reason:'전남의 꼬막 정식',forecast:null}]);
});

test('Korean suggestions replace English AI copy and use the local city name',async()=>{
 const {suggestionsWith}=await import('../suggestions.mjs');
 const place={id:1,name:'Sunch’ŏn',countryCode:'KR'};
 const weather={search:async()=>[place],locationById:async()=>place};
 const ai=async()=>({candidates:[{city:'Suncheon',country:'KR',reason:'Visit 순천 for a relaxed weekend.'}]});
 const {candidates}=await suggestionsWith(weather,ai)({...input,deferForecast:true});
 assert.equal(candidates[0].location.name,'순천');
 assert.match(candidates[0].reason,/^순천.*세부 추천 이유는 확인하지 못했습니다/);
});
