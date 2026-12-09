import assert from 'node:assert/strict';
import { once } from 'node:events';
import { buildServer } from '../server.mjs';
import { makeWeatherProvider } from '../weather.mjs';

assert.equal(process.env.OPEN_METEO_EVALUATION,'1','Enable the non-commercial evaluation service explicitly');
const server=buildServer(':memory:',makeWeatherProvider({OPEN_METEO_EVALUATION:'1'}));
server.listen(0,'127.0.0.1');
await once(server,'listening');

try {
  const base='http://127.0.0.1:'+server.address().port;
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const headers={'Content-Type':'application/json'};
  const creation=await fetch(base+'/api/trips',{method:'POST',headers,body:JSON.stringify({
    destination:'Seoul',start:date,end:date,stops:[],
    location:{id:1835848,name:'Seoul',region:'South Korea',latitude:37.566,longitude:126.978,timezone:'Asia/Seoul'},
  })});
  assert.equal(creation.status,201);
  const {id,key}=await creation.json();
  const path=base+'/api/trips/'+id+'/weather';
  const options={headers:{...headers,Authorization:'Bearer '+key}};
  const configured=await fetch(path,{...options,method:'PUT',body:JSON.stringify({interval:6})});
  assert.equal(configured.status,200);
  let active;
  for(let i=0;i<24;i++){
    active=await (await fetch(path,options)).json();
    if(active.result)break;
    await new Promise(resolve=>setTimeout(resolve,350));
  }
  assert.equal(active?.result?.state,'checked');
  assert.equal(active.result.days.length,1);
  assert.equal(active.result.days[0].date,date);
  console.log(JSON.stringify({state:active.result.state,days:active.result.days.length,source:'Open-Meteo evaluation'}));
} finally {
  await new Promise(resolve=>server.close(resolve));
}
