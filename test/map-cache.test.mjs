import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { makeMapLookupCache,MapLookupCache } from '../map-cache.mjs';
import { makeOsmProvider } from '../osm.mjs';

test('planning lookups reuse durable entries across provider instances with distinct search keys',async()=>{
  const db=new DatabaseSync(':memory:');
  const sql={exec:(statement,...args)=>{
    const query=db.prepare(statement);
    if(statement.startsWith('SELECT'))return {toArray:()=>query.all(...args)};
    query.run(...args);
  }};
  const object=new MapLookupCache({storage:{sql}});
  const namespace={idFromName:name=>name,get:()=>({fetch:(url,init)=>object.fetch(new Request(url,init))})};
  const cache=makeMapLookupCache(namespace);
  const center={latitude:48.85,longitude:2.35};
  let upstreamCalls=0;
  const fetcher=async()=>{
    upstreamCalls++;
    return Response.json({elements:[{type:'node',id:1,lat:48.85,lon:2.35,tags:{name:'Museum',tourism:'museum'}}]});
  };
  const fresh=()=>makeOsmProvider(fetcher,Date.now,cache);
  try {
    const search=provider=>provider.planningSearch('museum',center,'en','museum');
    assert.equal((await search(fresh()))[0].name,'Museum');
    assert.equal((await search(fresh()))[0].name,'Museum');
    assert.equal(upstreamCalls,1);
    await fresh().planningSearch('museum',center,'ko','museum');
    assert.equal(upstreamCalls,2);
  } finally {db.close();}
});
