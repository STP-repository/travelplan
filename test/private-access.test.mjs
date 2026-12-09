import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {buildServer} from '../server.mjs';
import {makePrivateAccess} from '../private-access.mjs';

const password='local integration passphrase';
const local={headers:{host:'127.0.0.1:3000'},socket:{remoteAddress:'127.0.0.1'}};
test('private cookie is HTTPS-only by default, expiring and signed',()=>{
 let now=Date.parse('2027-01-01T00:00:00Z');
 const gate=makePrivateAccess({PRIVATE_ACCESS_PASSWORD:password},()=>now);
 const set=gate.login(local,password);
 assert.match(set,/^__Host-wta-private=/);
 assert.match(set,/; Secure/);
 assert.match(set,/; HttpOnly/);
 assert.match(set,/; SameSite=Strict/);
 const cookie=set.split(';')[0];
 const req={...local,headers:{...local.headers,cookie}};
 assert.equal(gate.authenticate(req),true);
 req.headers.cookie=cookie.replace(/(=\d{13}_)./,'$1Z');
 if(req.headers.cookie===cookie) req.headers.cookie=cookie.replace(/(=\d{13}_)./,'$1Y');
 assert.equal(gate.authenticate(req),false);
 req.headers.cookie=cookie;
 now+=8*3600000;
 assert.equal(gate.authenticate(req),false);
});
test('an optional personal passphrase gates trip and share APIs independently of trip keys',async()=>{
 const gate=makePrivateAccess({PRIVATE_ACCESS_PASSWORD:password,PRIVATE_ACCESS_ALLOW_LOOPBACK:'1'});
 const server=buildServer(':memory:',undefined,undefined,undefined,undefined,gate);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const root='http://127.0.0.1:'+server.address().port;
 const headers={'Content-Type':'application/json'};
 try{
   assert.match(await (await fetch(root)).text(),/private-login/);
   assert.equal((await fetch(root+'/api/private-status')).status,401);
   const wrong=await fetch(root+'/api/private-login',{method:'POST',headers,body:JSON.stringify({password:'wrong'})});
   assert.equal(wrong.status,401);
   const access=await fetch(root+'/api/private-login',{method:'POST',headers,body:JSON.stringify({password})});
   const cookie=access.headers.get('set-cookie').split(';')[0];
   assert.match(cookie,/^wta-private-local=/);
   const created=await fetch(root+'/api/trips',{method:'POST',headers:{...headers,cookie},body:JSON.stringify({
     destination:'Seoul',start:'2027-01-01',end:'2027-01-02',stops:[],
   })});
   assert.equal(created.status,201);
   const {id,key}=await created.json();
   assert.equal((await fetch(root+'/api/trips/'+id,{headers:{Authorization:'Bearer '+key}})).status,401);
   assert.equal((await fetch(root+'/api/trips/'+id,{headers:{Authorization:'Bearer '+key,cookie}})).status,200);
   assert.match((await fetch(root+'/api/private-logout',{method:'POST',headers:{cookie}})).headers.get('set-cookie'),/Max-Age=0/);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
