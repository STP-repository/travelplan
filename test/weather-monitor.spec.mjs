import {expect,test} from '@playwright/test';

test('configure a scheduled weather check and show a saved summary',async({page,request},info)=>{
 const response=await request.post('/api/trips',{data:{
   destination:'Paris',start:'2027-11-01',end:'2027-11-05',stops:[],
   location:{id:1,name:'Paris',region:'France',latitude:48.85,longitude:2.35,timezone:'Europe/Paris'},
 }});
 const {id,key}=await response.json();
 let interval=null;
 await page.route('**/api/trips/*/weather',route=>{
   if (route.request().method()==='PUT') interval=route.request().postDataJSON().interval;
   return route.fulfill({json:{interval,result:interval ? {
     state:'checked',checkedAt:'2027-10-31T15:00:00Z',days:[{date:'2027-11-01',maxRainChance:45,totalPrecipitation:0.8}],
   }:null}});
 });
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
 await page.goto('/planner#'+new URLSearchParams({id,key}));
 await page.locator('#watch-interval').selectOption('6');
 await page.getByRole('button',{name:'재확인 설정 저장'}).click();
 await expect(page.locator('#weather-watch-status')).toContainText('45 %');
 expect(interval).toBe(6);
 await page.screenshot({path:info.outputPath('weather-watch-ko.png'),fullPage:true});
 await page.locator('#language').click();
 await expect(page.locator('#weather-watch-status')).toContainText('Forecast checked.');
 await page.locator('#watch-interval').selectOption('');
 await page.getByRole('button',{name:'Save check schedule'}).click();
 await expect(page.locator('#weather-watch-status')).toBeEmpty();
 expect(interval).toBeNull();
});
