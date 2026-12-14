import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {recommendationPurpose,summarizeTravelPatterns,verifyPurposePlaces} from '../recommendation-purpose.mjs';
import {suggestionsWith} from '../suggestions.mjs';

const location={name:'Paris',id:1,countryCode:'FR',latitude:48.85,longitude:2.35,timezone:'Europe/Paris'};
const near={latitude:48.86,longitude:2.36};
test('explicit food choices win over inferred cuisine and saved-travel summaries contain only recognized categories',()=>{
  const purpose=recommendationPurpose({styles:['sightseeing'],preferences:'한식',selectedFoods:['sashimi_restaurant']});
  assert.deepEqual(purpose,{primary:'sightseeing',secondary:['food'],foodTypes:['sashimi_restaurant']});
  assert.deepEqual(summarizeTravelPatterns([
    {styles:['rest','rest','unknown'],foodTypes:['bbq'],request:'private request'},
    {styles:['food'],foodTypes:['bbq']},
    {styles:['food'],foodTypes:['korean_restaurant']},
  ]),{styles:['food','rest'],foodTypes:['bbq','korean_restaurant']});
});
for (const [selection,type] of [
  ['한식','korean_restaurant'],['고기','bbq'],['회','sashimi_restaurant'],
  ['일식','japanese_restaurant'],['중식','chinese_restaurant'],
]) {
  test(selection+' returns only matching verified venue types',async()=>{
    const purpose=recommendationPurpose({styles:['food'],preferences:selection});
    const provider={planningSearch:async(_query,_location,_lang,requested)=>{
      assert.equal(requested,type);
      return [
        {...near,id:'park',name:selection+' 공원',types:['park']},
        {...near,id:'unknown',name:selection+' 전문점'},
        {...near,id:'other',name:'Other restaurant',types:['restaurant']},
        {...near,id:'correct',name:'Matching restaurant',types:['restaurant',type]},
        {latitude:35,longitude:130,id:'distant',name:'Same category, wrong country',types:[type]},
      ];
    }};
    const groups=await verifyPurposePlaces(provider,location,'ko',purpose);
    assert.deepEqual(groups.food.map(place=>place.id),['correct']);
  });
}

test('a sightseeing candidate cannot be confirmed by a restaurant with an attraction name',async()=>{
  const weather={search:async()=>[location]};
  const ai=async()=>({candidates:[{city:'Paris',country:'FR',reason:'Verified places'}]});
  const maps={planningSearch:async()=>[{...near,id:'dining',name:'Museum Restaurant',types:['restaurant']}]};
  const suggest=suggestionsWith(weather,ai,null,null,maps);
  const result=await suggest({scope:'overseas',lang:'en',exclude:[],deferForecast:true,
    purpose:recommendationPurpose({styles:['sightseeing']})});
  assert.deepEqual(result.candidates,[]);
});

test('backpacking stays primary and seafood is a separate secondary purpose',()=>{
  assert.deepEqual(recommendationPurpose({styles:['sightseeing','food'],preferences:'해산물',backpacking:{focus:'island'}}),
    {primary:'backpacking',secondary:['sightseeing','food'],foodTypes:['seafood_restaurant']});
});

test('provider outage and a successful search with no matching venue remain distinguishable',async()=>{
  const purpose=recommendationPurpose({styles:['food'],preferences:'한식'});
  await assert.rejects(verifyPurposePlaces({planningSearch:async()=>{throw new Error();}},location,'ko',purpose),
    {code:'recommendationPlacesUnavailable'});
  assert.deepEqual(await verifyPurposePlaces({planningSearch:async()=>[]},location,'ko',purpose),{food:[]});
});

test('documented fallbacks preserve city and cuisine during provider outage',async()=>{
 const provider={recommendationSearch:async()=>{throw new Error('unavailable');}};
 const seoul={name:'서울특별시',latitude:37.566,longitude:126.978,timezone:'Asia/Seoul'};
 const tokyo={name:'도쿄',latitude:35.68,longitude:139.76,timezone:'Asia/Tokyo'};
 const food=preferences=>recommendationPurpose({styles:['food'],preferences});
 const forSeoul=await verifyPurposePlaces(provider,seoul,'ko',food('고기'));
 const forTokyo=await verifyPurposePlaces(provider,tokyo,'ko',food('일식'));
 assert.ok(forSeoul.food.every(place=>place.type==='bbq' && new URL(place.source).hostname==='english.visitseoul.net'));
 assert.deepEqual(forTokyo.food.map(place=>place.id),['official_tokyo_izuei_honten','official_tokyo_inshotei']);
 await assert.rejects(verifyPurposePlaces(provider,tokyo,'ko',food('중식')),{code:'recommendationPlacesUnavailable'});
});
