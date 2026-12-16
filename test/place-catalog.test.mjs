import assert from 'node:assert/strict';
import test from 'node:test';
import { makePlaceCatalog,catalogCell,localityBucket } from '../place-catalog.mjs';
import { makeKoreanPlaces } from '../korean-places.mjs';
import { makePlanner } from '../planner.mjs';
import { makeWeatherProvider } from '../weather.mjs';

const center={name:'경상북도 지역',latitude:36.62,longitude:128.73,countryCode:'KR',timezone:'Asia/Seoul'};
const cell=catalogCell(center.latitude,center.longitude).join('-');
const shard=types=>({types,rows:Array.from({length:7},(_,i)=>[
  'osm_node_'+(12400+i)+'_as','',types[0]+i,'',36.62+i/1000,128.73,[0],'',1700000000,'','',
])});
const manifest={cells:[cell+'-sights',cell+'-food',cell+'-stay']};

test('concurrent catalog queries use a shared shard and use no provider for sufficient coverage',async()=>{
  const reads=[];
  const catalog=makePlaceCatalog(async file=>{
    reads.push(file);
    if(file.endsWith('/manifest.json'))return manifest;
    if(file.endsWith(cell+'-food.json'))return shard(['restaurant']);
    return null;
  });
  const noExternal=async()=>assert.fail('external provider called for populated catalog');
  const maps=makeKoreanPlaces({planningSearch:noExternal},{KAKAO_REST_KEY:'fixture'},noExternal,Date.now,catalog);
  const search=()=>maps.planningSearch('restaurant',center,'ko','restaurant');
  const [first,second]=await Promise.all([search(),search()]);
  assert.deepEqual(first,second);
  assert.equal(first.length,7);
  assert.deepEqual(reads,['place-catalog/manifest.json','place-catalog/'+cell+'-food.json']);
  assert.equal(first[0].sourceLicense,'ODbL-1.0');
  assert.equal(first[0].openingStatus,'unknown');
  assert.equal(first[0].regular,undefined);
});

test('program-generated draft retains known places with unknown hours when services are unavailable',async()=>{
  const catalog=makePlaceCatalog(async file=>{
    if(file.endsWith('/manifest.json'))return manifest;
    if(file.endsWith(cell+'-sights.json'))return {...shard(['museum']),rows:shard(['museum']).rows.slice(0,1)};
    return null;
  });
  const failed=async()=>{throw Object.assign(new Error('limited'),{code:'mapsBusy'});};
  const maps=makeKoreanPlaces({planningSearch:failed},{TOURAPI_KEY:'fixture'},failed,Date.now,catalog);
  const plan=makePlanner(maps,failed);
  const skip={kind:'skip',choices:[]};
  const result=await plan({location:center,date:'2027-05-01',first:'09:00',last:'17:00',
    preferences:'',limit:3,mode:'WALK',lang:'ko',exclude:[],profile:{style:'',slots:{
      breakfast:skip,lunch:skip,dinner:skip,afternoon:skip,evening:skip,
      morning:{kind:'select',choices:['museum'],first:'10:00',last:'11:00',fixed:true},
    }}});
  assert.deepEqual(result.visits.map(visit=>[visit.place.id,visit.hours,visit.transfer]),[['osm_node_12400_as','unknown',undefined]]);
});

test('unambiguous Korean administrative entries use the local name index',async()=>{
  const key='테스트지역';
  const catalog=makePlaceCatalog(async file=>file.endsWith(localityBucket(key)+'.json')?
    {types:[],rows:[[key,'osm_node_123_as',key,key,'',36.62,128.73,'대한민국']]}:null);
  const weather=makeWeatherProvider({},async()=>assert.fail('unexpected external geocoder'),catalog);
  const [location]=await weather.search(key,'ko','KR');
  assert.equal(location.name,key);
  assert.equal(location.countryCode,'KR');
  assert.equal(location.latitude,36.62);
});

test('dense cells load only relevant subshards and keep each place once',async()=>{
  const local={latitude:37.26,longitude:127.01};
  const key=catalogCell(local.latitude,local.longitude).join('-')+'-food';
  const reads=[];
  const catalog=makePlaceCatalog(async file=>{
    reads.push(file);
    if(file.endsWith('/manifest.json'))return {cells:[key],parts:{[key]:[key+'-00',key+'-33']}};
    const row=['osm_node_456_as','여행식당','여행식당','',37.26,127.01,[0],'',1700000000,'',''];
    return {types:['restaurant'],rows:[row,row]};
  });
  assert.equal((await catalog.search('',local,'ko','restaurant')).length,1);
  assert.deepEqual(reads,['place-catalog/manifest.json','place-catalog/'+key+'-00.json']);
});
