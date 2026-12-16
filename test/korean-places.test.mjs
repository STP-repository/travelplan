import assert from 'node:assert/strict';
import test from 'node:test';
import { makeKoreanPlaces,placeFitsActivity } from '../korean-places.mjs';
import { makePlanner } from '../planner.mjs';

const location={latitude:35.18,longitude:129.07,countryCode:'KR',timezone:'Asia/Seoul'};
const museum={contentid:'123',contenttypeid:'14',title:'지역 역사박물관',cat3:'A02060100',mapx:'129.07',mapy:'35.18'};
const tour=rows=>Response.json({response:{header:{resultCode:'0000'},body:{items:{item:rows}}}});
const local=(id,name,type)=>({id,place_name:name,category_group_code:type,category_name:'음식점 > 한식',x:'129.07',y:'35.18'});

test('TourAPI categories, lookups coalescing, deduplication, hours and licensed photos',async ()=>{
  const duplicate={id:'osm_node_700',name:museum.title,...location,types:['museum']};
  const calls=[];
  const maps=makeKoreanPlaces({planningSearch:async()=>[duplicate]}, {TOURAPI_KEY:'test'},async url=>{
    calls.push(url.pathname);
    assert.equal(url.searchParams.get('serviceKey'),'test');
    if (url.pathname.endsWith('detailIntro2'))return tour([{usetimeculture:'매일 09:00~18:00'}]);
    if (url.pathname.endsWith('detailImage2'))return tour([
      {cpyrhtDivCd:'Type1',originimgurl:'https://example.org/licensed.jpg'},
      {originimgurl:'https://example.org/unlicensed.jpg'},
    ]);
    assert.equal(url.searchParams.get('contentTypeId'),'14');
    return tour([museum,{...museum,contentid:'124',mapy:'37.18'}]);
  },()=>Date.UTC(2026,0,1));
  const search=()=>maps.planningSearch('박물관',location,'ko','museum');
  const [first,second]=await Promise.all([search(),search()]);
  assert.deepEqual(first,second);
  assert.equal(calls.length,1);
  assert.deepEqual(first.map(place=>place.id),['tour_14_123']);
  assert.equal((await maps.planningDetails(first[0])).regular.length,7);
  assert.deepEqual((await maps.photos(first[0].id,'ko')).map(row=>row.image),['https://example.org/licensed.jpg']);
  assert.deepEqual(await maps.planningSearch('museum',{...location,countryCode:'JP'},'en','museum'),[duplicate]);
});

test('Kakao ignores banquet venues and leaves hours and prices unknown',async ()=>{
  const maps=makeKoreanPlaces({recommendationSearch:async()=>[]},{KAKAO_REST_KEY:'test'},async (url,options)=>{
    assert.equal(url.hostname,'dapi.kakao.com');
    assert.equal(options.headers.Authorization,'KakaoAK test');
    assert.equal(url.searchParams.get('category_group_code'),'FD6');
    return Response.json({documents:[local('91','지역 식당','FD6'),local('92','중앙예식장','FD6'),local('93','계약 카페','CE7') ]});
  });
  const places=await maps.recommendationSearch('restaurant',location,'ko','restaurant');
  assert.deepEqual(places.map(place=>place.id),['kakao_91']);
  assert.equal(places[0].openingStatus,'unknown');
  assert.equal(places[0].priceStatus,'unknown');
});

test('limits preserve OSM fallback and are distinct from an empty result',async ()=>{
  let count=0;
  let fallback=[{id:'osm_node_321',name:'미술관',types:['attraction']}];
  const maps=makeKoreanPlaces({planningSearch:async()=>fallback},{TOURAPI_KEY:'test'},async ()=>{
    count++;
    return new Response(null,{status:429,headers:{'Retry-After':'60'}});
  });
  assert.equal((await maps.planningSearch('박물관',location,'ko','museum')).length,1);
  fallback=[];
  await assert.rejects(maps.planningSearch('공연장',location,'ko','performing_arts_theater'),{code:'mapsBusy'});
  assert.equal(count,1);
  for(const [type,types,name] of [
    ['restaurant',['restaurant','wedding_venue'],'한마음'],
    ['restaurant',['restaurant','lodging'],'호텔'],
    ['tourist_attraction',['attraction','restaurant'],'식당'],
    ['tourist_attraction',['attraction','sports_facility'],'운동장'],
    ['tourist_attraction',['attraction'],'중앙 어린이공원'],
    ['food_shop',['food_shop','convenience_store'],'편의점'],
  ]) assert.equal(placeFitsActivity({name,types},type),false);
});

test('the itinerary engine incorporates an appropriately typed TourAPI place with published hours',async ()=>{
  const maps=makeKoreanPlaces({planningSearch:async()=>[]},{TOURAPI_KEY:'test'},async url=>
    url.pathname.endsWith('detailIntro2')?tour([{usetimeculture:'매일 09:00~18:00'}]):tour([museum]));
  const skip={kind:'skip',choices:[]};
  const plan=makePlanner(maps,async()=>assert.fail('fixed program slot needs no AI'));
  const result=await plan({location:{...location,name:'부산광역시'},date:'2027-05-01',first:'09:00',last:'17:00',
    preferences:'',limit:3,mode:'WALK',lang:'ko',exclude:[],profile:{style:'',slots:{
      breakfast:skip,lunch:skip,dinner:skip,afternoon:skip,evening:skip,
      morning:{kind:'select',choices:['museum'],first:'10:00',last:'11:00',fixed:true},
    }}});
  assert.deepEqual(result.visits.map(visit=>[visit.place.id,visit.time]),[['tour_14_123','10:00']]);
});
