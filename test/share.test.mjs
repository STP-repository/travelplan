import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import test from 'node:test';
import { buildServer } from '../server.mjs';

const data = {destination:'서울',start:'2027-01-01',end:'2027-01-03',stops:[
  {date:'2027-01-02',time:'10:00',name:'경복궁',notes:'방문 일정'},
]};

test('HTTP itinerary sharing, permissions, conflicts and restart persistence', async () => {
  const temp = await mkdtemp(join(tmpdir(),'world-trip-'));
  let server;
  async function start() {
    server = buildServer(join(temp,'travel.sqlite'));
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
  }
  async function stop() {
    if (server?.listening) {
      const closed = once(server,'close');
      server.close();
      await closed;
    }
  }
  async function request(path, method, status, body, key) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + path,{
      method, headers:{ 'Content-Type':'application/json', ...(key ? {authorization:'Bearer ' + key} : {}) },
      body:body ? JSON.stringify(body) : undefined,
    });
    assert.equal(response.status,status);
    return response.json();
  }
  try {
    await start();
    await request('/api/trips','POST',400,{...data,start:'2027-02-30'});
    await request('/api/trips','POST',400,{...data,stops:[...data.stops,...data.stops]});
    const overlapping={...data,stops:[
      {...data.stops[0],endTime:'11:00'},
      {...data.stops[0],time:'10:30',name:'Second'},
    ]};
    assert.equal((await request('/api/trips','POST',400,overlapping)).error,'overlappingTime');
    assert.equal((await request('/api/trips','POST',400,{...data,stops:[
      {...data.stops[0],endTime:'08:00'},
    ]})).error,'invalid');
    const {id,key} = await request('/api/trips','POST',201,data);
    const path = '/api/trips/' + id;
    await request(path,'GET',404);
    const share = async (permission,snapshot) => (await request(path+'/shares','POST',201,{permission,snapshot,hours:1},key)).secret;
    const viewer = await share('view',false);
    const managed=await request(path+'/shares','GET',200,undefined,key);
    assert.equal(managed.length,1);
    assert.match(managed[0].managementId,/^[a-f0-9]{64}$/);
    assert.equal(managed[0].secret,undefined);
    assert.match((await request(path+'/share-qr','POST',200,{secret:viewer},key)).image,/^data:image\/png;base64,/);
    await request(path+'/share-qr','POST',403,{secret:viewer},viewer);
    await request(path+'/shares','GET',403,undefined,viewer);
    await request(path+'/shares','PATCH',403,{managementId:managed[0].managementId,permission:'edit',snapshot:false},viewer);
    const editor = await share('edit',false);
    const snapshot = await share('view',true);
    await request(path,'PUT',403,{...data,version:1},viewer);
    await request(path+'/shares','POST',403,{permission:'edit',snapshot:false,hours:1},editor);
    const changed = {...data,destination:'부산',version:1};
    assert.equal((await request(path,'PUT',200,changed,editor)).version,2);
    await request(path,'PUT',409,changed,key);
    assert.equal((await request(path,'GET',200,undefined,viewer)).data.destination,'부산');
    assert.equal((await request(path,'GET',200,undefined,snapshot)).data.destination,'서울');
    await stop();
    await start();
    assert.equal((await request(path,'GET',200,undefined,key)).version,2);
    const updated=await request(path+'/shares','PATCH',200,{managementId:managed[0].managementId,permission:'view',snapshot:true},key);
    assert.equal(updated.find(row=>row.managementId===managed[0].managementId).snapshot,true);
    assert.equal((await request(path,'GET',200,undefined,viewer)).version,2);
    await request(path+'/shares','DELETE',200,{managementId:managed[0].managementId},key);
    await request(path,'GET',404,undefined,viewer);
  } finally {
    await stop();
    await rm(temp,{recursive:true,force:true});
  }
});

