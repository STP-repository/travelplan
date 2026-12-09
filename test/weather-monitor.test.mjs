import { strict as assert } from 'node:assert';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { openStore } from '../store.mjs';
import { createWeatherMonitor,nextWeatherCheck } from '../weather-monitor.mjs';

const trip={destination:'서울',start:'2027-05-08',end:'2027-05-10',location:{
 id:1,name:'서울',region:'대한민국',latitude:37,longitude:127,timezone:'Asia/Seoul',
},stops:[]};
const stamp=value=>Date.parse(value);
test('checks run on local dates seven, three and one days ahead, on departure and during travel',()=>{
 const steps=['2027-04-30T15:00:00Z','2027-05-04T15:00:00Z','2027-05-06T15:00:00Z','2027-05-07T15:00:00Z'];
 let now=stamp('2027-04-28T00:00:00Z');
 for (const date of steps) {
   const due=nextWeatherCheck(trip,6,now);
   assert.ok(Math.abs(due-stamp(date))<1000);
   now=stamp(date);
 }
 assert.equal(nextWeatherCheck(trip,6,now),stamp('2027-05-07T21:00:00Z'));
 assert.equal(nextWeatherCheck(trip,6,stamp('2027-05-10T12:00:00Z')),null);
 assert.equal(nextWeatherCheck(trip,6,stamp('2027-05-11T01:00:00Z')),null);
});
test('worker restores a persisted subscription and separates owner control from live and snapshot sharing',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'world-trip-weather-'));
 const db=join(dir,'trips.sqlite');
 let store=openStore(db);
 let now=stamp('2027-05-07T16:00:00Z');
 try {
   const {id,key}=store.create(trip);
   const view=store.share(id,key,{permission:'view',snapshot:false,hours:100});
   const snapshot=store.share(id,key,{permission:'view',snapshot:true,hours:100});
   assert.throws(()=>store.watchWeather(id,view.secret,6,now),{status:403});
   store.watchWeather(id,key,6,now);
   store.close();
   store=openStore(db);
   const forecast={checkedAt:new Date(now).toISOString(),hourly:[
     {day:trip.start,precipitation_probability:80,precipitation:1.5},
     {day:trip.start,precipitation_probability:0,precipitation:0},
   ]};
   let calls=0;
   const monitor=createWeatherMonitor(store,{forecast:async()=>{calls++; return forecast;}},()=>now);
   await Promise.all([monitor.run(),monitor.run()]);
   assert.equal(calls,1);
   assert.deepEqual(store.readWeather(id,view.secret).result.days,[{date:trip.start,maxRainChance:80,totalPrecipitation:1.5}]);
   assert.equal(store.readWeather(id,snapshot.secret).result,null);
   now+=6*3600000;
   const failing=createWeatherMonitor(store,{forecast:async()=>{throw new Error('fixture');}},()=>now);
   await failing.run();
   assert.equal(store.readWeather(id,key).result.state,'weatherFailed');
   assert.equal(store.readWeather(id,key).result.checkedAt,forecast.checkedAt);
   for(let i=0;i<2;i++){
     now+=15*60000;
     await failing.run();
   }
   assert.equal(store.claimWeather(now+15*60000).length,0);
   store.watchWeather(id,key,null,now);
   assert.equal(store.readWeather(id,view.secret).interval,null);
 } finally {
   store.close();
   await rm(dir,{recursive:true,force:true});
 }
});
