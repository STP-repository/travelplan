import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkBackpacking,parseBackpacking} from '../backpacking.mjs';
import {makeOsmProvider} from '../osm.mjs';
test('official auto-camping lookup separates site rates from booking availability',async()=>{
  const official=makeOfficialCamping(async url=>{
    assert.equal(new URL(url).searchParams.get('deptId'),'B051007');
    return new Response('<h4>덕유대2 야영장</h4><p>전북 무주군 설천면 삼공리 산 60-5</p><p>입/퇴실시간 오후 2시~ 익일 낮 12시(정오)</p><p>자동차야영지(B~H구역) 30,000원 20,000원 전기제공</p><p>화장실 2동</p>');
  });
  const [site]=await official({name:'무주군',timezone:'Asia/Seoul'},'ko',{kind:'autocamp'});
  assert.equal(site.vehicleVerified,true);
  assert.deepEqual(site.facilities,{electricity:'verified'});
  assert.deepEqual(site.price,{weekday:20000,peak:30000});
  assert.equal(site.booking.status,'unknown');
  assert.equal(site.checkIn,'14:00');
  assert.equal(site.checkOut,'12:00');
});

const center={latitude:34.8,longitude:127.7};
test('explicit camping conditions survive validation and require official evidence',async()=>{
  const trail=parseBackpacking({focus:'mountain',transport:'transit',toilet:true,ferry:'none',difficulty:'moderate',legalOnly:true});
  assert.deepEqual(trail,{focus:'mountain',transport:'transit',toilet:true,ferry:'none',difficulty:'moderate',legalOnly:true});
  const options=parseBackpacking({focus:'camp_site',transport:'driving',toilet:false,kind:'autocamp',requiredFacilities:['electricity'],requiredViews:['sea_view']});
  const site={name:'official',vehicleVerified:true,facilities:{electricity:'verified'}};
  const unconfirmed=await checkBackpacking(null,center,'ko',options,async()=>[site]);
  assert.deepEqual(unconfirmed.sites,[]);
  assert.deepEqual(unconfirmed.unverifiedSites,[{...site,missing:['sea_view']}]);
  const confirmed=await checkBackpacking(null,center,'ko',options,async()=>[{...site,verifiedViews:['sea_view']}]);
  assert.equal(confirmed.status,'found');
});
const node=(id,name,lat,lon,tags)=>({type:'node',id,lat,lon,tags:{name,...tags}});

test('backpacking uses mapped camps and toilets, and links only nearby mapped food',async()=>{
 const provider=makeOsmProvider(async(_url,init)=>{
   assert.match(init.body.get('data'),/"tourism"="camp_site"/);
   return Response.json({elements:[
     node(1,'Camp with toilets',34.8,127.7,{tourism:'camp_site',toilets:'yes'}),
     node(2,'Camp with no facility data',34.801,127.7,{tourism:'camp_site'}),
     node(3,'Nearby café',34.81,127.7,{amenity:'cafe'}),
     node(4,'Distant restaurant',34.90,127.7,{amenity:'restaurant'}),
   ]});
 });
 const options=parseBackpacking({focus:'island',transport:'transit',toilet:true});
 assert.deepEqual(options,{focus:'island',transport:'transit',toilet:true});
 assert.equal(parseBackpacking({...options,transport:'flight'}),null);
 const result=await checkBackpacking(provider,center,'en',options);
 assert.equal(result.status,'unconfirmed');
 assert.deepEqual(result.sites,[]);
 assert.equal(result.unverifiedSites[0].campingPermission,'unconfirmed');
 assert.deepEqual(result.unverifiedSites.map(site=>[site.name,site.toilets,site.food.map(food=>food.name)]),
   [['Camp with toilets','yes',['Nearby café']]]);
 const optional=await checkBackpacking(provider,center,'en',{...options,toilet:false});
 assert.equal(optional.unverifiedSites[1].toilets,'unknown');
 const unavailable=await checkBackpacking({backpackingSearch:async()=>{throw new Error();}},center,'en',options);
 assert.deepEqual(unavailable,{status:'unavailable',sites:[]});
});

test('the operator facility result survives a map outage and does not imply availability',async()=>{
 const facility=makeOfficialCamping(async url=>{
   assert.match(url,/reservation\.knps\.or\.kr\/contents\/C\/serviceGuide/);
   return new Response('<h4>덕유대1 야영장</h4><p>전북 무주군 설천면 삼공리 산 60-5</p><p>화장실 9동</p>');
 });
 const result=await checkBackpacking({backpackingSearch:async()=>{throw new Error();}},
   {name:'무주',timezone:'Asia/Seoul'},'ko',{toilet:true},facility);
 assert.equal(result.status,'found');
 assert.equal(result.sites[0].toilets,'yes');
 assert.equal(result.sites[0].booking.status,'unknown');
 assert.match(result.sites[0].booking.url,/reservation\.knps\.or\.kr/);
});
import {makeOfficialCamping} from '../camping-official.mjs';
