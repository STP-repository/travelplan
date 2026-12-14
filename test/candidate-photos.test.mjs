import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {makeCandidatePhotos} from '../candidate-photos.mjs';

test('Jeonju and Busan food galleries retain four credited images during a search outage',async()=>{
  const photos=makeCandidatePhotos(async()=>{throw new Error('unavailable');});
  for (const [latitude,longitude,first,second] of [
    [35.82,127.15,'전주 비빔밥','콩나물국밥'],
    [35.18,129.08,'돼지국밥','부산 물밀면'],
  ]) {
    const result=await photos({topics:['제공자에 없는 제목'],lang:'ko',kind:'food',latitude,longitude});
    assert.deepEqual(result.map(photo=>photo.title),[first,second,first,second]);
    assert.equal(new Set(result.map(photo=>photo.image)).size,4);
    for (const photo of result) {
      assert.ok(photo.author);
      assert.equal(new URL(photo.source).hostname,'commons.wikimedia.org');
      assert.equal(new URL(photo.licenseUrl).hostname,'creativecommons.org');
    }
  }
  // Busan now has a regional attractions gallery — verify it is returned during outage
  const busanAttr=await photos({topics:['해운대'],lang:'ko',kind:'attraction',latitude:35.18,longitude:129.08});
  assert.ok(Array.isArray(busanAttr) && busanAttr.length>0,'Busan regional attractions gallery should be returned during outage');
  // Seoul has no regional attractions gallery — should return empty during outage
  assert.deepEqual(await photos({topics:['경복궁'],lang:'ko',kind:'attraction',latitude:37.57,longitude:126.98}),[]);
});
