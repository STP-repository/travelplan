import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDayProfile} from '../public/day-preferences.js';
import {makePlanner} from '../planner.mjs';

const rule=(kind,first='',last='',choices=[],fixed=false)=>({kind,first,last,choices,fixed});
const day={date:'2099-05-01',first:'08:00',last:'21:00',mode:'WALK',limit:5,style:'culture',preferences:'Accessible',
  slots:{breakfast:rule('select','08:00','10:00',['korean_restaurant','japanese_restaurant'],true),
    morning:rule('free','10:00','11:00'),lunch:rule('skip'),afternoon:rule('select','12:00','17:00',['museum'])}};

test('automatic meal and activity slots reject cross-purpose and untyped places',async()=>{
 const place={nearby:true,name:'Provider result'};
 const candidate=(id,types)=>({...place,id,types});
 const maps={
   planningSearch:async(_query,_location,_lang,type)=>type==='restaurant'
     ? [candidate('museum-in-meal',['museum']),candidate('unknown',[]),candidate('diner',['restaurant'])]
     : [candidate('restaurant-in-activity',['restaurant']),candidate('gallery',['art_gallery'])],
   route:async()=>({seconds:120,distanceMeters:200,warnings:[]}),
 };
 const engine=makePlanner(maps,async()=>({visits:[
   {time:'09:00',endTime:'10:00',query:'breakfast',slot:'breakfast',choice:''},
   {time:'11:00',endTime:'12:00',query:'sightseeing',slot:'morning',choice:''},
 ]}));
 const {visits}=await engine({...day,profile:{...day,slots:{}},location:{name:'Paris',timezone:'Europe/Paris'},lang:'en',exclude:[]});
 assert.deepEqual(visits.map(({slot,place})=>[slot,place.id]),[['breakfast','diner'],['morning','gallery']]);
});
test('day settings reject cross-category and overlapping reserved windows',()=>{
 assert.deepEqual(parseDayProfile(day,{complete:true}),day);
 const invalid=structuredClone(day);
 invalid.slots.breakfast.choices=['museum'];
 assert.equal(parseDayProfile(invalid),null);
 const overlap=structuredClone(day);
 overlap.slots.morning.first='09:00';
 assert.equal(parseDayProfile(overlap,{complete:true}),null);
});
test('saved meal and activity choices constrain provider types and preserve free time',async()=>{
 const calls=[];
 const engine=makePlanner({
   planningSearch:async(query,_location,_lang,type)=>{
     calls.push([query,type]);
     const place={name:'Fixture',localities:['Paris'],regular:[{open:{day:0,hour:0,minute:0}}]};
     return [{...place,id:'unmatched',types:['park']},{...place,id:type,types:[type]}];
   },
   route:async()=>({seconds:360,distanceMeters:500,warnings:[]}),
 },async({input,schema})=>{
   assert.equal(input.style,'Culture focused');
   assert.equal(input.slots.lunch.kind,'skip');
   assert.equal(schema.properties.visits.items.properties.slot.type,'string');
   return {visits:[
     {time:'08:15',endTime:'09:00',query:'invented place',slot:'breakfast',choice:'korean_restaurant'},
     {time:'10:15',endTime:'10:45',query:'attraction',slot:'morning',choice:''},
     {time:'11:00',endTime:'11:30',query:'lunch',slot:'lunch',choice:''},
     {time:'12:30',endTime:'13:30',query:'gallery',slot:'afternoon',choice:'museum'},
   ]};
 });
 const result=await engine({...day,profile:day,location:{name:'Paris',timezone:'Europe/Paris'},lang:'en',exclude:[]});
 assert.deepEqual(result.visits.map(({place,slot,protection})=>[place.id,slot,protection]),
   [['korean_restaurant','breakfast','fixed'],['museum','afternoon',undefined]]);
 assert.deepEqual(calls,[['Korean restaurant','korean_restaurant'],['Museum','museum']]);
 assert.deepEqual(result.warnings.map(w=>w.key),['daySlotMismatch','daySlotMismatch']);
});

test('daily stop limits match the recommendation UI',()=>{
 for(const limit of [1,5]) assert.equal(parseDayProfile({...day,limit},{complete:true})?.limit,limit);
 for(const limit of [6,7,8]) assert.equal(parseDayProfile({...day,limit},{complete:true})?.limit,5);
 for(const limit of [0,9]) assert.equal(parseDayProfile({...day,limit},{complete:true}),null);
});
