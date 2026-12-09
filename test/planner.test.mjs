import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlanner, openingStatus } from '../planner.mjs';

const point=(day,hour,minute=0)=>({day,hour,minute});
const allDay=[{open:point(0,0)}];
const location={name:'Paris',timezone:'Europe/Paris',latitude:48.85,longitude:2.35};
const input={location,date:'2027-05-01',first:'09:00',last:'17:00',preferences:'museum and a cafe',
  limit:5,mode:'WALK',lang:'en',exclude:['visited']};
const venue=(id,options={})=>({id,name:id,address:'Paris',localities:['Paris'],regular:allDay,...options});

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
 assert.deepEqual(result.visits.map(item=>item.place.id),['museum','park']);
 assert.equal(result.visits[1].transfer.seconds,450);
 assert.equal(result.visits[1].mode,'WALK');
 assert.equal(result.visits[0].place.regular,undefined);
 assert.deepEqual(routes,[['museum','far','WALK'],['museum','park','WALK']]);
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
