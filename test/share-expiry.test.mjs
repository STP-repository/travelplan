import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from '../store.mjs';

test('a link loses access at its expiry boundary and cannot be reconfigured or encoded',context=>{
 const now=Date.parse('2027-01-01T00:00:00Z');
 context.mock.timers.enable({apis:['Date'],now});
 const store=openStore(':memory:');
 try {
   const {id,key}=store.create({destination:'Seoul'});
   const {secret,managementId}=store.share(id,key,{permission:'edit',snapshot:false,hours:1});
   context.mock.timers.setTime(now+3599999);
   assert.equal(store.read(id,secret).permission,'edit');
   context.mock.timers.setTime(now+3600000);
   assert.throws(()=>store.read(id,secret),{status:404});
   assert.throws(()=>store.verifyShare(id,key,secret),{status:404});
   assert.throws(()=>store.configureShare(id,key,managementId,{permission:'view',snapshot:false}),{status:404});
   assert.equal(store.listShares(id,key)[0].expires,Date.now());
 } finally { store.close(); }
});
