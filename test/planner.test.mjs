import test from 'node:test';
import assert from 'node:assert/strict';
import { designJourney, makePlanner, openingStatus } from '../planner.mjs';

const point=(day,hour,minute=0)=>({day,hour,minute});
const allDay=[{open:point(0,0)}];
const location={name:'Paris',timezone:'Europe/Paris',latitude:48.85,longitude:2.35};
const input={location,date:'2027-05-01',first:'09:00',last:'17:00',preferences:'museum and a cafe',
  limit:5,mode:'WALK',lang:'en',exclude:['visited']};
const venue=(id,options={})=>({id,name:id,address:'Paris',localities:['Paris'],regular:allDay,...options});

test('fully specified time windows use place and hours validation without AI',async()=>{
 const fixed={kind:'select',choices:['museum'],first:'10:00',last:'11:00',fixed:true};
 const paused={kind:'skip',choices:[],first:'',last:'',fixed:false};
 const slots={breakfast:paused,morning:fixed,lunch:paused,afternoon:paused,dinner:paused,evening:paused};
 const engine=makePlanner({planningSearch:async()=>[venue('museum',{types:['museum']})]},async()=>assert.fail('unexpected AI call'));
 const result=await engine({...input,preferences:'',profile:{style:'',slots}});
 assert.deepEqual(result.visits.map(visit=>[visit.place.id,visit.time,visit.endTime,visit.protection]),[['museum','10:00','11:00','fixed']]);
});

test('Pyeongchang December 31 camping uses the trip design for shopping and cooking without forcing every meal',async()=>{
 const location={name:'평창 야영지',timezone:'Asia/Seoul',latitude:37.4,longitude:128.4};
 const journey={start:'2026-12-31',end:'2027-01-01',kind:'autocamp',origin:'서울'};
 const design=await designJourney(async({name})=>{
   assert.equal(name,'travel_overview');
   return {outbound:{focus:'평창 입실과 캠핑 요리',tasks:['shopping','camp_setup','camp_cooking']},
     stay:{focus:'캠핑장 휴식',tasks:['rest']},return:{focus:'정리와 귀가',tasks:['camp_checkout','return']},
     days:[{date:journey.start,focus:'평창 입실과 캠핑 요리',tasks:['shopping','camp_setup','camp_cooking'],blocks:[{kind:'camp_cooking',start:'16:30',minutes:35}]}]};
 },{...journey,destination:location.name,dateProfiles:[{date:journey.start}]});
 const found=[];
 const engine=makePlanner({planningSearch:async(_query,_location,_lang,type)=>{
   found.push(type);return [venue(type,{types:[type],nearby:true})];
 },route:async()=>({seconds:60,distanceMeters:500})},async({input:args})=>{
   assert.equal(args.phasePlan.focus,'평창 입실과 캠핑 요리');
   return {visits:[{slot:'lunch',choice:'',time:'12:00',endTime:'13:00',query:'restaurant'}]};
 });
 const result=await engine({...input,location,journey,design,date:journey.start,first:'09:00',last:'19:00',lang:'ko',mode:'DRIVE',
   occupied:[{time:'15:00',endTime:'16:00'}],profile:{style:'',slots:{}}});
 assert.ok(found.includes('food_shop'));
 assert.deepEqual(result.activities.map(activity=>activity.activityKind),['camp_cooking']);
 assert.equal(result.activities[0].time,'16:30');
 assert.equal(result.activities[0].endTime,'17:05');
});

test('mixed food, sightseeing and rest recover real activities when the model proposes only lunch',async()=>{
 const requested=[];
 const engine=makePlanner({
   planningSearch:async(_query,_location,_lang,type)=>{
     requested.push(type);
     return [venue(type,{types:[type]})];
   },
   route:async()=>({seconds:0,distanceMeters:0}),
 },async()=>({visits:[{slot:'lunch',choice:'',time:'12:00',endTime:'13:00',query:'restaurant'}]}));
 const day={...input,styles:['food','sightseeing','rest'],profile:{style:'',slots:{}}};
 const result=await engine(day);
 assert.deepEqual(requested.sort(),['park','restaurant','tourist_attraction']);
 assert.deepEqual(result.visits.map(visit=>visit.slot),['morning','lunch','afternoon']);
});

test('the model selects an available backup search after an actual provider error',async()=>{
 const searches=[];
 const maps={planningSearch:async()=>{throw new Error('upstream');}};
 const alternate={planningSearch:async(query,city)=>{
   searches.push([query,city.name]);
   return [venue('verified-museum')];
 }};
 const plan=makePlanner(maps,async({name,input:args})=>{
   if (name==='day_visit_slots') return {visits:[{time:'10:00',endTime:'11:00',query:'local museum'}]};
   assert.equal(name,'repair_place_search');
   assert.equal(args.gaps[0].failure,'provider_error');
   assert.ok(args.tools.includes('open_map'));
   return {searches:[{index:0,query:'history museum',tool:'open_map'},{index:99,query:'somewhere else',tool:'open_map'}]};
 },alternate);
 const result=await plan({...input,date:'2027-05-02'});
 assert.deepEqual(searches,[['history museum','Paris']]);
 assert.deepEqual(result.visits.map(visit=>visit.place.id),['verified-museum']);
});

test('opening hour proofs respect planned date, closures, split periods and week wrap',()=>{
 const regular=[{open:point(1,9),close:point(1,12)},{open:point(1,14),close:point(1,18)}];
 assert.equal(openingStatus({regular},'2027-05-03',600,660,'2027-04-24'),'usualHours');
 assert.equal(openingStatus({regular},'2027-05-03',690,870,'2027-04-24'),null);
 assert.equal(openingStatus({regular,current:[]},'2027-05-03',600,660,'2027-05-01'),null);
 const date={year:2027,month:5,day:3};
 const current=[{open:{...point(1,10),date},close:{...point(1,11),date}}];
 assert.equal(openingStatus({regular,current},'2027-05-03',600,660,'2027-05-01'),'datedHours');
 assert.equal(openingStatus({regular,current},'2027-05-03',630,661,'2027-05-01'),null);
 const overnight=[{open:point(6,22),close:point(0,2)}];
 assert.equal(openingStatus({regular:overnight},'2027-05-02',20,100,'2027-04-24'),'usualHours');
 assert.equal(openingStatus({regular:allDay},'2027-05-02',20,100,'2027-04-24'),'usualHours');
});
test('only in-area unique places with open hours and sufficient transfers appear in the draft',async()=>{
 const routes=[];
 const places={
   museum:[venue('visited'),venue('other',{localities:['Lyon']}),venue('museum')],
   bakery:[venue('bakery',{regular:[]})],
   park:[venue('museum'),venue('far'),venue('park')],
 };
 const engine=makePlanner({
   planningSearch:async query=>places[query],
   route:async(from,to,mode)=>{
     routes.push([from,to,mode]);
     return {seconds:to==='far'?10800:450,distanceMeters:500,travelMode:mode};
   },
 },async({input:prompt,schema})=>{
   assert.equal(prompt.preferences,input.preferences);
   assert.equal(schema.additionalProperties,false);
   return {visits:[
     {time:'08:30',endTime:'09:00',query:'early'},
     {time:'09:00',endTime:'10:00',query:'museum'},
     {time:'10:30',endTime:'11:00',query:'bakery'},
     {time:'11:30',endTime:'12:30',query:'park'},
   ]};
 });
 const result=await engine(input);
 assert.deepEqual(result.visits.map(item=>item.place.id),['museum','bakery','park']);
 assert.equal(result.visits[1].transfer.seconds,450);
 assert.equal(result.visits[1].mode,'WALK');
 assert.equal(result.visits[0].place.regular,undefined);
 assert.equal(result.visits[1].hours,'unknown');
 assert.deepEqual(routes,[['museum','bakery','WALK'],['bakery','far','WALK'],['bakery','park','WALK']]);
 assert.deepEqual(result.warnings.map(item=>item.key),['draftInvalidSlot','draftNoHours']);
});
test('missing route does not produce an invented route or put the next place in the draft',async()=>{
 const engine=makePlanner({planningSearch:async query=>[venue(query)],route:async()=>null},async()=>({visits:[
  {time:'09:00',endTime:'10:00',query:'museum'},{time:'11:00',endTime:'12:00',query:'cafe'},
 ]}));
 const result=await engine(input);
 assert.deepEqual(result.visits.map(item=>item.place.id),['museum']);
 assert.deepEqual(result.warnings,[{key:'draftNoTransfer',time:'11:00'}]);
});

test('filling an itinerary gap excludes overlaps and checks both neighboring journeys',async()=>{
 const occupied=[
  {time:'09:00',endTime:'10:00',placeId:'reserved'},
  {time:'13:00',endTime:'14:00',placeId:'fixed'},
 ];
 const routes=[];
 const engine=makePlanner({
  planningSearch:async query=>query==='museum'?[venue('slow'),venue('close')]:[venue(query)],
  route:async(from,to)=>{
   routes.push([from,to]);
   return {seconds:from==='slow'?7200:900,distanceMeters:450};
  },
 },async({input:prompt})=>{
  assert.deepEqual(prompt.availableWindows,[{first:'10:00',last:'13:00'},{first:'14:00',last:'17:00'}]);
  return {visits:[
   {time:'09:30',endTime:'10:15',query:'overlap'},
   {time:'11:00',endTime:'12:00',query:'museum'},
  ]};
 });
 const result=await engine({...input,occupied});
 assert.deepEqual(result.visits.map(visit=>visit.place.id),['close']);
 assert.deepEqual(result.warnings,[{key:'draftOccupied',time:'09:30'}]);
 assert.deepEqual(routes,[['reserved','slow'],['slow','fixed'],['reserved','close'],['close','fixed']]);
});

test('known closed venues do not become unconfirmed visits when there is no open candidate',async()=>{
 const regular=Array.from({length:7},(_,day)=>({open:point(day,12),close:point(day,14)}));
 const engine=makePlanner({planningSearch:async()=>[venue('closed',{regular})]},async()=>({visits:[
   {time:'09:00',endTime:'10:00',query:'closed venue'},
 ]}));
 const result=await engine(input);
 assert.deepEqual(result.visits,[]);
 assert.deepEqual(result.warnings,[{key:'draftNoHours',time:'09:00'}]);
});
