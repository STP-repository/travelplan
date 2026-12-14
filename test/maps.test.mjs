import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMapsProvider } from '../maps.mjs';

const place = {id:'place_one',displayName:{text:'Palais du Louvre'},formattedAddress:'Paris, France'};
const reply = value => new Response(JSON.stringify(value));
test('Places search sends a narrow field mask and keeps attribution',async()=>{
 const maps=makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async(url,init)=>{
   assert.equal(url,'https://places.googleapis.com/v1/places:searchText');
   assert.equal(init.headers['X-Goog-Api-Key'],'fixture');
   assert.match(init.headers['X-Goog-FieldMask'],/places.attributions/);
   const body=JSON.parse(init.body);
   assert.equal(body.languageCode,'fr');
   assert.match(body.textQuery,/Paris/);
   return reply({places:[{...place,attributions:[{provider:'Data Partner',providerUri:'https://example.com/'}]},
     {...place,id:'closed',businessStatus:'CLOSED_PERMANENTLY'}]});
 });
 const matches=await maps.search('museum','Paris','fr',{latitude:48.85,longitude:2.35});
 assert.deepEqual(matches,[{id:'place_one',name:'Palais du Louvre',address:'Paris, France',businessStatus:'',
   attributions:[{provider:'Data Partner',uri:'https://example.com/'}]}]);
});
test('Routes preserves the chosen travel mode and returns real upstream units',async()=>{
 const maps=makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async(url,init)=>{
   assert.equal(url,'https://routes.googleapis.com/directions/v2:computeRoutes');
   assert.deepEqual(JSON.parse(init.body),{origin:{placeId:'one'},destination:{placeId:'two'},travelMode:'TRANSIT',languageCode:'en',units:'METRIC',polylineEncoding:'GEO_JSON_LINESTRING'});
   assert.match(init.headers['X-Goog-FieldMask'],/routes\.polyline\.geoJsonLinestring/);
   return reply({routes:[{distanceMeters:3200,duration:'900.25s',warnings:['Fixture warning'],polyline:{geoJsonLinestring:{type:'LineString',coordinates:[[2.35,48.85],[2.36,48.86]]}}}]});
 });
 assert.deepEqual(await maps.route('one','two','TRANSIT','en'),{distanceMeters:3200,seconds:900.25,travelMode:'TRANSIT',warnings:['Fixture warning'],geometry:{type:'LineString',coordinates:[[2.35,48.85],[2.36,48.86]]}});
});
test('missing credentials, no route, and unexpected place identity stay distinguishable',async()=>{
 await assert.rejects(makeMapsProvider({}).search('museum','Paris','en'),{status:503,code:'mapsSetup'});
 const maps=makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async()=>reply({}));
 assert.equal(await maps.route('one','two','WALK','en'),null);
 await assert.rejects(makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async()=>reply(place)).details('different','en'),{status:502});
});

test('place photos request fresh names, allowlist image hosts and keep author and source metadata',async()=>{
 const calls=[];
 const maps=makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async(url,init)=>{
   calls.push([url,init.headers]);
   if(url.includes('/media?')) return reply({photoUri:'https://lh3.googleusercontent.com/one'});
   return reply({id:'place_one',photos:[
     {name:'places/foreign/photos/other'},
     {name:'places/place_one/photos/photo_one',googleMapsUri:'https://www.google.com/maps/example',
       authorAttributions:[{displayName:'Photographer',uri:'https://www.google.com/maps/contrib/1',
         photoUri:'https://lh3.googleusercontent.com/avatar'}]},
   ]});
 });
 const pictures=await maps.photos('place_one','ko');
 assert.equal(calls.length,2);
 assert.equal(calls[0][1]['X-Goog-FieldMask'],'id,photos');
 assert.match(calls[1][0],/places\/place_one\/photos\/photo_one\/media\?/);
 assert.match(calls[1][0],/skipHttpRedirect=true/);
 assert.equal(calls[1][1]['X-Goog-Api-Key'],'fixture');
 assert.deepEqual(pictures,[{image:'https://lh3.googleusercontent.com/one',source:'https://www.google.com/maps/example',
   authors:[{name:'Photographer',profile:'https://www.google.com/maps/contrib/1',avatar:'https://lh3.googleusercontent.com/avatar'}]}]);
 const blocked=makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async(url)=>url.includes('/media?') ?
   reply({photoUri:'https://googleusercontent.com.example/one'}) :
   reply({id:'place_one',photos:[{name:'places/place_one/photos/photo_one'}]}));
 await assert.rejects(blocked.photos('place_one','ko'),{code:'mapsError'});
});

test('Google search retains valid geographic coordinates',async()=>{
 const maps=makeMapsProvider({GOOGLE_MAPS_SERVER_KEY:'fixture'},async(url,init)=>{
   assert.match(init.headers['X-Goog-FieldMask'],/places\.location/);
   return reply({places:[{...place,location:{latitude:48.86,longitude:2.35}}]});
 });
 const [result]=await maps.search('museum','Paris','en');
 assert.equal(result.latitude,48.86);
 assert.equal(result.longitude,2.35);
});
