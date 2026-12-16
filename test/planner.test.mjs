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

test('program planning retries an empty typed lookup using the same category',async()=>{
 const requested=[];
 const provider={
   recommendationSearch:async()=>[],
   planningSearch:async(_query,_location,_lang,type)=>{
     requested.push(type);
     return [venue('museum',{types:['museum']})];
   },
 };
 const skip={kind:'skip',choices:[]};
 const slots={breakfast:skip,lunch:skip,dinner:skip,
   morning:{kind:'select',choices:['museum'],first:'10:00',last:'11:00'}};
 const plan=makePlanner(provider,async()=>assert.fail('program recovery invoked AI'));
 const result=await plan({...input,preferences:'',profile:{style:'',slots},
   journey:{kind:'general',start:input.date,end:input.date}});
 assert.ok(requested.includes('museum'));
 assert.ok(requested.length<=2);
 assert.equal(result.visits[0].place.id,'museum');
});

test('structured day trip uses program slots between verified outbound and return travel',async()=>{
 const engine=makePlanner({
   planningSearch:async(_query,_location,_lang,type)=>[venue(type,{types:[type]})],
   route:async()=>({seconds:60,distanceMeters:100}),
 },async()=>assert.fail('structured day invoked AI'));
 const result=await engine({...input,preferences:'',first:'08:00',last:'19:00',
   journey:{kind:'general',origin:'Lyon',start:input.date,end:input.date},
   edgeTravel:[{kind:'departure',time:'09:00',route:{seconds:7200}},{kind:'return',time:'18:00',route:{seconds:7200}}],
   profile:{style:'',slots:{}},
 });
 assert.ok(result.visits.some(visit=>visit.activityKind==='sightseeing'));
 assert.ok(result.visits.every(visit=>visit.time>='11:00' && visit.endTime<='16:00'));
 assert.equal(result.quality['Q-02'],'pass');
 assert.equal(result.quality['Q-09'],'unverified');
});

test('a daily preference preserves trip-wide exclusions when planning and selecting a meal',async()=>{
 const engine=makePlanner({planningSearch:async()=>[
   venue('seafood',{types:['restaurant','seafood_restaurant']}),
   venue('bbq',{types:['restaurant','bbq']}),
   venue('sashimi',{types:['restaurant','sashimi_restaurant']}),
   venue('korean',{types:['restaurant','korean_restaurant']}),
 ]},async({input:args})=>{
   assert.equal(args.tripRequirements,'회 제외, 고기 제외, 해산물 제외');
   assert.equal(args.dayPreferences,'한식 점심');
   assert.deepEqual(args.mealTypes,['korean_restaurant']);
   assert.deepEqual(args.excludedMealTypes,['sashimi_restaurant','bbq','seafood_restaurant']);
   return {visits:[{slot:'lunch',choice:'',time:'12:00',endTime:'13:00',query:'restaurant'}]};
 });
 const result=await engine({...input,preferences:'한식 점심',globalPreferences:'회 제외, 고기 제외, 해산물 제외',
   foodTypes:['sashimi_restaurant','korean_restaurant'],profile:{style:'',slots:{}}});
 assert.deepEqual(result.visits.map(visit=>visit.place.id),['korean']);
});

test('car camping keeps provisions, cooking, and sightseeing when the AI omits them',async()=>{
 const engine=makePlanner({
   planningSearch:async(_query,_location,_lang,type)=>[venue(type,{types:[type]})],
   route:async()=>({seconds:60,distanceMeters:100}),
 },async()=>({visits:[]}));
 const journey={kind:'autocamp',start:input.date,end:'2027-05-03'};
 const camp={...input,preferences:'',last:'20:00',journey,profile:{style:'',slots:{}}};
 const arrival=await engine(camp);
 assert.ok(arrival.visits.some(visit=>visit.activityKind==='shopping'));
 assert.ok(arrival.activities.some(activity=>activity.activityKind==='camp_cooking'));
 const stay=await engine({...camp,date:'2027-05-02'});
 assert.ok(stay.visits.some(visit=>visit.activityKind==='sightseeing'));
 const excluded=await engine({...camp,preferences:'장보기 생략, 취사 금지'});
 assert.deepEqual(excluded.visits,[]);
 assert.equal(excluded.activities,undefined);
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

test('the same Paris date gets different activity searches for food, sightseeing and rest',async()=>{
 const activityTypes=[];
 const engine=makePlanner({
   planningSearch:async(_query,_location,_lang,type)=>[venue(type,{types:[type]})],
   route:async()=>({seconds:0,distanceMeters:0}),
 },async()=>({visits:[{slot:'lunch',choice:'',time:'12:00',endTime:'13:00',query:'restaurant'}]}));
 for (const style of ['food','sightseeing','rest']) {
   const result=await engine({...input,preferences:'',styles:[style],profile:{style:'',slots:{}}});
   activityTypes.push(result.visits.map(visit=>visit.place.id));
 }
 assert.deepEqual(activityTypes,[['restaurant'],['tourist_attraction','restaurant'],['park','restaurant']]);
});

test('an unavailable or malformed AI response still produces a partial itinerary',async()=>{
 let calls=0;
 const engine=makePlanner({
   planningSearch:async(_query,_location,_lang,type)=>[venue(type,{types:[type]})],
   route:async()=>({seconds:60,distanceMeters:100}),
 },async()=>{if(++calls===1)throw Object.assign(new Error('busy'),{status:429});return {};});
 for(let run=0;run<2;run++){
   const result=await engine({...input,styles:['sightseeing'],profile:{style:'',slots:{}}});
   assert.ok(result.visits.some(visit=>visit.place.id==='tourist_attraction'));
   assert.ok(result.warnings.some(warning=>warning.key==='draftAiFallback'));
 }
 assert.equal(calls,2);
});

test('five new drafts use different eligible candidates while past places remain usable',async()=>{
 const candidates=Array.from({length:5},(_,i)=>venue('restaurant_'+i,{types:['restaurant']}));
 const engine=makePlanner({planningSearch:async()=>candidates},async()=>({
   visits:[{slot:'lunch',choice:'',time:'12:00',endTime:'13:00',query:'restaurant'}],
 }));
 const recentPlaces=[];
 for (let i=0;i<5;i++) {
   const result=await engine({...input,recentPlaces,profile:{style:'',slots:{}}});
   recentPlaces.push(result.visits[0].place);
 }
 assert.equal(new Set(recentPlaces.map(place=>place.id)).size,5);
 const result=await engine({...input,recentPlaces,profile:{style:'',slots:{}}});
 assert.equal(result.visits.length,1);
});

test('a fixed campsite with coordinates constrains the next visit without a place ID',async()=>{
 const campsite={time:'09:00',endTime:'10:00',latitude:48.84,longitude:2.32};
 const place=venue('museum',{types:['museum'],latitude:48.86,longitude:2.36});
 const plan=makePlanner({
   planningSearch:async()=>[place],
   routePoints:async(from,to,mode)=>{
     assert.equal(from.latitude,campsite.latitude);
     assert.equal(to.longitude,place.longitude);
     assert.equal(mode,'WALK');
     return {seconds:1800};
   },
 },async()=>({visits:[{time:'10:00',endTime:'11:00',query:'museum'}]}));
 const result=await plan({...input,occupied:[campsite]});
 assert.deepEqual(result.visits,[]);
 assert.ok(result.warnings.some(warning=>warning.key==='draftNoTransfer'));
});

test('an overnight hotel search returns matching candidates without implying a reservation',async()=>{
 const provider={planningSearch:async(_query,_location,_lang,type)=>type==='hotel'?
   [venue('mapped-hotel',{types:['hotel'],source:'https://www.openstreetmap.org/node/1'}),
     venue('unrelated-camp',{types:['camp_site']})]:[]};
 const plan=makePlanner(provider,async()=>({visits:[]}));
 const result=await plan({...input,journey:{kind:'general',start:input.date,end:'2027-05-02',accommodation:'hotel'}});
 assert.deepEqual(result.lodging.map(place=>place.id),['mapped-hotel']);
 assert.ok(result.warnings.some(warning=>warning.key==='draftLodgingPending'));
 assert.equal(result.lodging[0].price,undefined);
 assert.deepEqual(result.visits,[]);
});

test('the first visit allows enough travel time from the previous night’s lodging',async()=>{
 const provider={
   planningSearch:async()=>[venue('museum')],
   route:async(from,to,mode)=>{
     assert.deepEqual([from,to,mode],['hotel','museum','WALK']);
     return {seconds:3600,distanceMeters:4000};
   },
 };
 const plan=makePlanner(provider,async()=>({visits:[{time:'10:00',endTime:'11:00',query:'museum'}]}));
 const valid=await plan({...input,dayOrigin:{placeId:'hotel',time:'09:00'}});
 assert.equal(valid.visits[0].transfer.seconds,3600);
 const tooEarly=await plan({...input,first:'09:30',dayOrigin:{placeId:'hotel',time:'09:30'}});
 assert.deepEqual(tooEarly.visits,[]);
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
