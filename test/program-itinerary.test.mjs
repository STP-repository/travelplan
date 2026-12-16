import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {makeAdminPlaces} from '../admin-places.mjs';
import {makePlaceCatalog} from '../place-catalog.mjs';
import {makeKoreanPlaces,samePlace} from '../korean-places.mjs';
import {designJourney,makePlanner} from '../planner.mjs';

const read=file=>readFile(new URL('../public/'+file,import.meta.url),'utf8');
const date=index=>new Date(Date.UTC(2099,4,index+1)).toISOString().slice(0,10);
const cases=[
  ['부산',3],['경주',2],['제주시',4],['강릉',7],['전주',2,{styles:['food']}],
  ['속초',1],['안동',2],['부산',1,{rest:true}],['경주',1,{missing:'meal'}],
  ['부산',1,{missing:'activity'}],['안동',1,{aiFailure:true}],['원주',2,{networkFailure:true}],
];
for(const [city,count,options={}] of cases)test('actual catalog itinerary '+city+' '+count+' '+JSON.stringify(options),async()=>{
  let ai=0,external=0;
  const failure=async()=>{ai++;throw Object.assign(new Error('disabled'),{code:'aiQuota'});};
  const fallback=async()=>{external++;throw Object.assign(new Error('blocked'),{code:'mapsBusy'});};
  const original=makePlaceCatalog(read);
  const catalog={...original,search:(query,center,lang,type)=>{
    if(options.missing && (options.missing==='meal')===(type==='restaurant') && type!=='lodging')return Promise.resolve([]);
    return original.search(query,center,lang,type);
  }};
  const admin=makeAdminPlaces(read,catalog);
  const [location]=await admin.search(city,'ko');
  const base={planningSearch:fallback,supportsTravelMode:()=>false};
  const maps=makeKoreanPlaces(base,{},fallback,Date.now,catalog,admin);
  const journey={start:date(0),end:date(count-1),kind:'general'};
  const design=await designJourney(failure,{...journey,lang:'ko',preferences:options.aiFailure?'조용한 여행':''});
  if(options.aiFailure){
    const recovery=await designJourney(failure,{...journey,kind:'backpacking',lang:'ko',preferences:'등산 후 야영'});
    assert.equal(recovery.source,'program');
    assert.equal(recovery.days.length,count);
  }
  assert.equal(design.days.length,count);
  const visited=[];
  const report=[];
  const planner=makePlanner(maps,failure);
  for(let i=0;i<count;i++){
    const first='08:00',last='20:00';
    const slots=options.rest?{afternoon:{kind:'free',choices:[],first:'14:00',last:'16:00',fixed:true}}:{};
    const result=await planner({location,date:date(i),first,last,preferences:'',limit:5,mode:'WALK',lang:'ko',
      exclude:visited.map(row=>row.id),previousPlaces:visited,profile:{slots},design,journey,styles:options.styles});
    const rows=[...result.visits,...(result.activities ?? [])].sort((a,b)=>a.time.localeCompare(b.time));
    let duplicates=0,wrongTypes=0,conflicts=0;
    let meals=0,activities=0;
    for (const visit of result.visits){
      if(visited.some(place=>samePlace(place,visit.place)))duplicates++;
      visited.push(visit.place);
      if(visit.activityKind==='meal')meals++;
      else activities++;
      assert.equal(visit.place.regionCheck,'boundary');
      if(!visit.place.id || !visit.place.source || (visit.activityKind==='meal' && !visit.placeTypes.includes('restaurant')) ||
        (visit.activityKind==='sightseeing' && visit.placeTypes.includes('restaurant')))wrongTypes++;
    }
    rows.forEach((row,index)=>{
      if(row.time<first || row.endTime>last || (index && rows[index-1].endTime>row.time))conflicts++;
      assert.ok(row.activityId && row.durationMinutes>0);
    });
    assert.deepEqual([duplicates,wrongTypes,conflicts],[0,0,0]);
    if(options.rest)assert.ok(rows.some(row=>row.activityKind==='rest' && row.time==='14:00' && row.endTime==='16:00'));
    if(count===1)assert.equal(result.lodgingState,undefined);
    else assert.ok(result.lodgingState);
    if(options.missing==='meal')assert.ok(!meals && activities && result.unresolved?.some(slot=>slot.activityKind==='meal'));
    if(options.missing==='activity')assert.ok(meals && result.unresolved?.some(slot=>slot.activityKind==='sightseeing'));
    if(!options.missing)assert.ok(meals && activities,city+' '+date(i)+' '+JSON.stringify(result.warnings));
    report.push({role:result.dayRole,meals,activities,rest:rows.filter(row=>row.activityKind==='rest').length,
      lodging:result.lodgingState?.status ?? 'n/a',first:rows[0]?.time,last:rows.at(-1)?.endTime,
      duplicates,wrongTypes,conflicts,missingConditions:result.quality['Q-06']==='fail'?1:0,unresolved:result.unresolved?.length ?? 0});
  }
  assert.equal(ai,options.aiFailure?1:0);
  if(process.env.DH_ITINERARY_METRICS)console.log(JSON.stringify({city,count,options,report,external,ai}));
});

test('verified arrival and return bound a day trip without inventing travel minutes',async()=>{
  const catalog=makePlaceCatalog(read);
  const admin=makeAdminPlaces(read,catalog);
  const [location]=await admin.search('부산','ko');
  const missing=async()=>{throw new Error('provider offline');};
  const maps=makeKoreanPlaces({planningSearch:missing,supportsTravelMode:()=>false},{},missing,Date.now,catalog,admin);
  const planner=makePlanner(maps,missing);
  const day=date(0);
  const inputs={location,date:day,first:'08:00',last:'20:00',preferences:'',limit:5,mode:'DRIVE',
    lang:'ko',exclude:[],profile:{slots:{}},journey:{start:day,end:day,kind:'general',origin:'울산'}};
  const result=await planner({...inputs,edgeTravel:[
    {kind:'departure',time:'09:00',route:{seconds:7200}},
    {kind:'return',time:'18:00',route:{seconds:3600}},
  ]});
  assert.ok(result.visits.length && result.visits.every(row=>row.time>='11:00' && row.endTime<='17:00'));
  assert.equal(result.activities.find(row=>row.activityKind==='return').endTime,'18:00');
  assert.equal(result.lodgingState,undefined);
  const pending=await planner({...inputs,edgeTravel:[{kind:'return',time:'18:00'}]});
  assert.ok(pending.unresolved.some(row=>row.activityKind==='return' && !row.endTime));
  assert.ok(pending.visits.every(row=>row.endTime<='18:00' && row.status==='conditional'));
});
