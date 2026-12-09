import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {buildServer} from '../server.mjs';
import {makeSwapReview} from '../weather-swap.mjs';

const date='2099-01-07';
const location={id:1,name:'Paris',region:'France',latitude:48.85,longitude:2.35,timezone:'Europe/Paris'};
const stops=[
 {date,time:'08:00',endTime:'09:00',name:'Reserved stop',notes:'Tickets',placeId:'reserved',protection:'reserved'},
 {date,time:'10:00',endTime:'11:00',name:'Outdoor stop',notes:'Meeting point',placeId:'outside',
   cost:{value:'10',kind:'admission',unit:'party',certainty:'confirmed'}},
 {date,time:'12:00',endTime:'13:00',name:'Fixed stop',notes:'Keep',placeId:'fixed',mode:'TRANSIT',protection:'fixed'},
];
const body={destination:'Paris',start:date,end:date,location,stops,budget:{currency:'EUR',people:2,ceiling:''}};
const timestamp=Date.parse(date+'T09:00:00Z')/1000;
const weather={forecast:async()=>({checkedAt:new Date().toISOString(),hourly:[{day:date,timestamp,precipitation:1,weather_code:61}]})};
const periods=[{open:{day:0,hour:0,minute:0}}];
const candidate=(id,type)=>({id,name:'Sample '+id,localities:['Paris'],regular:periods,types:[type]});

test('owner approval is versioned, protects booked stops and can restore the previous itinerary',async()=>{
 const routes=[];
 const maps={
  planningSearch:async()=>[candidate('outside','museum'),candidate('restaurant','restaurant'),candidate('museum','museum')],
  route:async(from,to,mode)=>{
   routes.push([from,to,mode]);
   return {distanceMeters:500,seconds:600,travelMode:mode,warnings:[]};
  },
 };
 const server=buildServer(':memory:',weather,maps);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 async function request(path,method,status,key,data){
   const response=await fetch(base+path,{method,headers:{
      'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{}),
   },body:data ? JSON.stringify(data) : undefined});
   assert.equal(response.status,status);
   return response.json();
 }
 try {
   const {id,key}=await request('/api/trips','POST',201,null,body);
   const path='/api/trips/'+id;
   const sub=path+'/weather-swap';
   const args={date,time:'10:00',kind:'museum',mode:'WALK',lang:'en'};
   const view=await request(path+'/shares','POST',201,key,{permission:'view',snapshot:false,hours:2});
   const snapshot=await request(path+'/shares','POST',201,key,{permission:'view',snapshot:true,hours:2});
   await request(sub,'POST',403,view.secret,args);
   await request(sub,'POST',409,key,{...args,time:'08:00'});
   const {choices}=await request(sub,'POST',200,key,args);
   assert.deepEqual(choices.map(choice=>choice.place.id),['museum']);
   assert.deepEqual(routes,[['reserved','museum','WALK'],['museum','fixed','TRANSIT']]);
   await request(sub,'PUT',400,key,{ticket:'a.'+'A'.repeat(43)});
   const result=await request(sub,'PUT',200,key,{ticket:choices[0].ticket});
   assert.equal(result.version,2);
   assert.equal(result.data.stops[1].placeId,'museum');
   assert.equal(result.data.stops[1].cost,undefined);
   assert.deepEqual(result.data.stops[0],stops[0]);
   assert.deepEqual(result.data.stops[2],stops[2]);
   await request(sub,'PUT',409,key,{ticket:choices[0].ticket});
   assert.equal((await request(path,'GET',200,view.secret)).data.stops[1].placeId,'museum');
   assert.equal((await request(path,'GET',200,snapshot.secret)).data.stops[1].placeId,'outside');
   assert.equal((await request(path+'/weather-history','GET',200,view.secret)).history[0].reason,'weatherSwap');
   assert.equal((await request(path+'/weather-history','GET',200,snapshot.secret)).history.length,0);
   await request(path+'/weather-history','POST',403,view.secret,{version:2});
   const restored=await request(path+'/weather-history','POST',200,key,{version:2});
   assert.equal(restored.version,3);
   assert.deepEqual(restored.data.stops,stops);
   await request(path+'/weather-history','POST',409,key,{version:2});
 } finally { await new Promise(resolve=>server.close(resolve)); }
});

test('no forecast and thunder advisory do not search for a replacement',async()=>{
 const maps={planningSearch:async()=>assert.fail('No place call expected')};
 const opts={date,time:'10:00',kind:'museum',mode:'WALK',lang:'en'};
 const trip={version:1,data:body};
 const absent=makeSwapReview(maps,{forecast:async()=>({hourly:[]})});
 assert.equal((await absent.review('trip',trip,opts)).forecastAvailable,false);
 const storm=makeSwapReview(maps,{forecast:async()=>({hourly:[{day:date,timestamp,precipitation:3,weather_code:95}]})});
 assert.equal((await storm.review('trip',trip,opts)).advisory,true);
});
