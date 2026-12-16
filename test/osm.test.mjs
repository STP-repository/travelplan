import test from 'node:test';
import assert from 'node:assert/strict';
import {makeOsmProvider} from '../osm.mjs';

test('a throttled lookup can reuse recent place identity without stale opening hours',async()=>{
 let now=0;
 let blocked=false;
 const maps=makeOsmProvider(async()=>blocked?new Response(null,{status:429}):Response.json({elements:[
   {type:'node',id:1,lat:48.85,lon:2.35,tags:{name:'Museum',tourism:'museum',opening_hours:'24/7'}},
 ]}),()=>now);
 const search=()=>maps.planningSearch('museum',{latitude:48.85,longitude:2.35},'en','museum');
 const [fresh]=await search();
 assert.ok(fresh.regular.length);
 now=180000;
 blocked=true;
 const [stale]=await search();
 assert.equal(stale.id,fresh.id);
 assert.equal(stale.stale,true);
 assert.equal(stale.regular,undefined);
 now=660000;
 await assert.rejects(search(),{code:'mapsBusy'});
});

test('OSM-linked photos use Commons credits and reject an unverified image URL',async()=>{
 const provider=makeOsmProvider(async url=>{
   if (new URL(url).hostname==='commons.wikimedia.org') return Response.json({query:{pages:[
     {title:'File:Free museum.jpg',imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/museum.jpg',
       descriptionurl:'https://commons.wikimedia.org/wiki/File:Free_museum.jpg',
       extmetadata:{Artist:{value:'Museum photographer'},LicenseShortName:{value:'CC BY 4.0'},
         LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'}}}]},
     {title:'File:Restricted museum.jpg',imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/restricted.jpg',
       descriptionurl:'https://commons.wikimedia.org/wiki/File:Restricted_museum.jpg',
       extmetadata:{Artist:{value:'Photographer'},LicenseShortName:{value:'All rights reserved'}}}]},
   ]}});
   return Response.json({elements:[
     {type:'node',id:1,lat:48.85,lon:2.35,tags:{name:'Museum',tourism:'museum',wikimedia_commons:'Category:Museum'}},
     {type:'node',id:2,lat:48.86,lon:2.34,tags:{name:'Other museum',tourism:'museum',image:'https://example.org/photo.jpg'}},
   ]});
 });
 const [known,unknown]=await provider.planningSearch('museum',{latitude:48.85,longitude:2.35},'en','museum');
 assert.deepEqual((await provider.photos(known.id,'en')).map(photo=>[photo.author,photo.license]),[['Museum photographer','CC BY 4.0']]);
 assert.deepEqual(await provider.photos(unknown.id,'en'),[]);
});

test('a provider runtime error is retried through the public backup with a bounded city query',async()=>{
 const calls=[];
 const provider=makeOsmProvider(async(url,{body})=>{
   const host=new URL(url).hostname;
   calls.push(host);
   assert.match(body.get('data'),/nwr\(37\.\d+,126\.\d+,37\.\d+,127\.\d+\)/);
   if (host==='ovp.dresel.systems') return Response.json({elements:[],remark:'dispatcher unavailable'});
   if (host==='overpass.private.coffee') return new Response('<html>runtime error</html>');
   return Response.json({elements:[
     {type:'node',id:1,lat:37.57,lon:126.98,tags:{name:'Restaurant',amenity:'restaurant',cuisine:'barbecue'}},
   ]});
 });
 const results=await provider.recommendationSearch('bbq',{latitude:37.57,longitude:126.98},'ko','bbq');
 assert.deepEqual(calls,['ovp.dresel.systems','overpass.private.coffee','overpass-api.de']);
 assert.ok(results[0].types.includes('bbq'));
});

test('official attractions use the same real route provider without an OSM identifier lookup',async()=>{
 const provider=makeOsmProvider(async url=>{
   const request=new URL(url);
   assert.equal(request.hostname,'routing.openstreetmap.de');
   assert.match(request.pathname,/126\.51199,33\.51604;126\.49178,33\.46927$/);
   return Response.json({code:'Ok',routes:[{distance:6020,duration:5780}]});
 });
 const result=await provider.route('official_jeju_yongduam','official_jeju_halla_arboretum','WALK','ko');
 assert.equal(result.distanceMeters,6020);
 assert.equal(result.seconds,5780);
});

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
 assert.match(calls[0][1],/around:15000,48.85,2.35.*tourism.*museum/);
 assert.deepEqual(items[0].types,['museum','tourist_attraction']);
 assert.equal(items[0].regular.length,5);
 assert.equal(items[0].nearby,true);
 assert.equal((await maps.route('osm_node_1','osm_way_2','WALK','en')).distanceMeters,680);
 assert.match(calls[1][0],/routed-foot\/route\/v1\/foot\/2.35,48.85;2.34,48.86/);
 assert.equal(await maps.route('osm_node_1','osm_way_2','TRANSIT','en'),null);
});
