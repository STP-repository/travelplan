import {expect,test} from '@playwright/test';

test('show rain alternatives and approve or undo without changing protected visits',async({page,request},info)=>{
 const date='2099-01-07';
 const common={date,notes:''};
 const data={destination:'Paris',start:date,end:date,location:{
   id:1,name:'Paris',region:'France',latitude:48.85,longitude:2.35,timezone:'Europe/Paris',
 },stops:[
   {...common,time:'08:00',endTime:'09:00',name:'Reserved breakfast',placeId:'reserved',protection:'reserved'},
   {...common,time:'10:00',endTime:'11:00',name:'Outdoor walk',placeId:'outdoor'},
 ]};
 const created=await (await request.post('/api/trips',{data})).json();
 let trip=created;
 let history=[];
 const path='/api/trips/'+created.id;
 const headers={Authorization:'Bearer '+created.key};
 async function save(replacement,reason) {
   const serverData=await request.put(path,{headers,data:{...replacement,version:trip.version}});
   expect(serverData.ok()).toBeTruthy();
   trip=await serverData.json();
   history.unshift({reason,changed:Date.now(),version:trip.version});
   return trip;
 }
 await page.route('**/weather-swap',async route=>{
   if (route.request().method()==='POST') {
     expect(route.request().postDataJSON()).toMatchObject({time:'10:00',kind:'museum',mode:'WALK'});
     return route.fulfill({json:{forecastAvailable:true,checkedAt:new Date().toISOString(),
       affected:[{timestamp:4071459600,precipitation:1}],choices:[
         {place:{id:'museum',name:'Fixture City Museum',address:'Paris'},hours:'usualHours',
           routes:[{distanceMeters:650,seconds:600,mode:'WALK',warnings:[]}],ticket:'fixture'},
       ]}});
   }
   expect(route.request().postDataJSON()).toEqual({ticket:'fixture'});
   return route.fulfill({json:await save({...data,stops:[data.stops[0],{...data.stops[1],name:'',placeId:'museum'}]},'weatherSwap')});
 });
 await page.route('**/weather-history',async route=>{
   if (route.request().method()==='POST') return route.fulfill({json:await save(data,'weatherRestore')});
   return route.fulfill({json:{history,canRestore:history[0]?.reason==='weatherSwap'}});
 });
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
 await page.goto('/planner#'+new URLSearchParams({id:created.id,key:created.key}));
 await expect(page.locator('.swap-box')).toHaveCount(1);
 await expect(page.locator('.stop').first()).toContainText('예약');
 await page.locator('.swap-box summary').click();
 await page.getByRole('button',{name:'영업시간과 경로를 확인해 대안 찾기'}).click();
 await expect(page.getByText('Fixture City Museum')).toBeVisible();
 await expect(page.getByText('도보 · 0.7 km · 10 분')).toBeVisible();
 await page.screenshot({path:info.outputPath('weather-swap-ko.png'),fullPage:true});
 await page.locator('#language').click();
 await expect(page.getByText('Fixture City Museum')).toBeVisible();
 await page.getByRole('button',{name:'Apply this alternative'}).click();
 await expect(page.locator('#status')).toHaveText('The approved alternative has been applied.');
 await expect(page.getByRole('heading',{name:'Reserved breakfast'})).toBeVisible();
 await page.getByRole('button',{name:'Undo the last weather change'}).click();
 await expect(page.getByRole('heading',{name:'Outdoor walk'})).toBeVisible();
 await expect(page.locator('#weather-history-list')).toContainText('restored the itinerary');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
});
