import assert from 'node:assert/strict';
import test from 'node:test';
import {makeRateProvider,parseBudget,parseCost} from '../budget.mjs';

test('travel expenses distinguish unknown amounts from an explicit zero',()=>{
 assert.equal(parseCost(null),undefined);
 assert.deepEqual(parseCost({value:'0',kind:'food',unit:'person',certainty:'confirmed'}),
   {value:'0',kind:'food',unit:'person',certainty:'confirmed'});
 assert.throws(()=>parseCost({value:'',kind:'food',unit:'person',certainty:'estimated'}),{code:'budgetInvalid'});
 assert.throws(()=>parseBudget({currency:'JPY',people:0,ceiling:''}),{code:'budgetInvalid'});
});
test('reference rates validate currency direction and deduplicate calls',async()=>{
 let calls=0;
 const provider=makeRateProvider(async url=>{
   calls++;
   assert.equal(url,'https://api.frankfurter.dev/v2/rate/EUR/KRW');
   return new Response(JSON.stringify({date:'2027-01-04',base:'EUR',quote:'KRW',rate:1500}));
 });
 const [a,b]=await Promise.all([provider('EUR','KRW'),provider('EUR','KRW')]);
 assert.deepEqual(a,{date:'2027-01-04',base:'EUR',quote:'KRW',rate:1500});
 assert.deepEqual(a,b);
 await provider('EUR','KRW');
 assert.equal(calls,1);
 assert.equal((await provider('EUR','EUR')).rate,1);
});
