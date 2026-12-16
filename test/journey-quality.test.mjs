import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeJourneyQuality } from '../public/day-preferences.js';

test('whole itinerary quality marks missing dates and cannot pass an unknown budget',()=>{
  const quality=Object.fromEntries(Array.from({length:9},(_,index)=>['Q-0'+(index+1),'pass']));
  const start='2027-03-01',end='2027-03-02';
  const arrival={date:start,quality};
  const partial=summarizeJourneyQuality({start,end,days:[arrival],budget:{hasCeiling:true}});
  assert.equal(partial['Q-01'],'fail');
  assert.equal(partial['Q-02'],'unverified');
  assert.equal(partial['Q-09'],'unverified');
  const complete=summarizeJourneyQuality({start,end,days:[arrival,{date:end,quality}],budget:{hasCeiling:true,over:true}});
  assert.equal(complete['Q-01'],'pass');
  assert.equal(complete['Q-02'],'pass');
  assert.equal(complete['Q-09'],'fail');
});
