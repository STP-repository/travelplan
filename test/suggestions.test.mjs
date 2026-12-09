import assert from 'node:assert/strict';
import test from 'node:test';
import { makeSuggestions } from '../suggestions.mjs';

const input={start:'2027-05-01',end:'2027-05-04',mode:'custom',scope:'korea',origin:'Busan',lang:'ko',preferences:'도보 여행',exclude:['Seoul']};
test('the model output stays provisional until city and country are verified',async()=>{
 const checked=[];
 const weather={search:async(query)=>{
  checked.push(query);
  return query==='Jeonju, KR'?[{id:1,name:'Jeonju',countryCode:'KR'}]:
   [{id:2,name:'Other place',countryCode:'KR'}];
 }, forecast:async()=>({hourly:[{day:input.start,temperature_2m:18,precipitation_probability:0}],checkedAt:'2026-12-09T00:00:00Z'})};
 const model=makeSuggestions(weather,{OPENAI_API_KEY:'fixture',OPENAI_TRIP_MODEL:'fixture-model'},async(url,init)=>{
   assert.equal(url,'https://api.openai.com/v1/responses');
   const body=JSON.parse(init.body);
   assert.equal(body.store,false);
   assert.equal(body.text.format.strict,true);
   assert.deepEqual(JSON.parse(body.input),input);
   const candidates=[
     {city:'Seoul',country:'KR',reason:'이미 표시됨'},
     {city:'Tokyo',country:'JP',reason:'다른 범위'},
     {city:'Jeonju',country:'KR',reason:'도보 여행 아이디어'},
     {city:'Mystery',country:'KR',reason:'확인되지 않음'},
     {city:'Jeonju',country:'KR',reason:'중복'},
   ];
   return new Response(JSON.stringify({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({candidates})}]}]}));
 });
 assert.deepEqual(await model(input),{candidates:[{location:{id:1,name:'Jeonju',countryCode:'KR'},reason:'도보 여행 아이디어',forecast:{days:1,minC:18,maxC:18,maxRainChance:0,checkedAt:'2026-12-09T00:00:00Z'}}],incomplete:false});
 assert.deepEqual(checked,['Jeonju, KR','Mystery, KR']);
});
test('missing configuration and refusal produce explicit requests errors',async()=>{
 await assert.rejects(makeSuggestions({},{})(input),{status:503,code:'aiSetup'});
 const model=makeSuggestions({},{OPENAI_API_KEY:'fixture',OPENAI_TRIP_MODEL:'fixture'},async()=>new Response(
   JSON.stringify({status:'completed',output:[{content:[{type:'refusal'}]}]})));
 await assert.rejects(model(input),{status:502,code:'aiError'});
});
