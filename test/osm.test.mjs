import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOsmProvider} from '../osm.mjs';

test('free place category parameters are limited to the query area and OSM route uses the selected profile',async()=>{
 const calls=[];
 const rows=[
   {type:'node',id:1,lat:48.85,lon:2.35,tags:{name:'Museum',tourism:'museum',opening_hours:'Mo-Fr 09:00-17:00'}},
   {type:'way',id:2,center:{lat:48.86,lon:2.34},tags:{name:'Library',amenity:'library',opening_hours:'24/7'}},
 ];
 const maps=makeOsmProvider(async(url,init)=>{
   calls.push([url,init.body?.get('data')]);
   return Response.json(url.includes('interpreter')?{elements:rows}:{code:'Ok',routes:[{distance:680.4,duration:440}]});
 });
 const items=await maps.planningSearch('Museum',{latitude:48.85,longitude:2.35},'en','museum');
 assert.match(calls[0][1],/around:12000,48.85,2.35.*tourism.*museum/);
 assert.deepEqual(items[0].types,['museum']);
 assert.equal(items[0].regular.length,5);
 assert.equal(items[0].nearby,true);
 assert.equal((await maps.route('osm_node_1','osm_way_2','WALK','en')).distanceMeters,680);
 assert.match(calls[1][0],/routed-foot\/route\/v1\/foot\/2.35,48.85;2.34,48.86/);
 assert.equal(await maps.route('osm_node_1','osm_way_2','TRANSIT','en'),null);
});
