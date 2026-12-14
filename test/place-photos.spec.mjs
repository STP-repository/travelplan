import {expect,test} from '@playwright/test';

test('place details and photo gallery load on demand and show attribution and broken-media state',async({page,request},info)=>{
 const saved=await (await request.post('/api/trips',{data:{
   destination:'Paris',start:'2099-01-01',end:'2099-01-01',
   stops:[{date:'2099-01-01',time:'09:00',name:'Museum',notes:'',placeId:'place_one'}],
 }})).json();
 let photoCalls=0;
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','en'));
 await page.route('**/api/maps/place?*',route=>route.fulfill({json:{
   id:'place_one',name:'Fixture museum',address:'Paris',businessStatus:'OPERATIONAL',
   regularHours:['Monday: 09:00–17:00'],phone:'+33 1 23 45 67 89',website:'https://example.com/',
   source:'https://www.google.com/maps/place/example',parking:{paidParkingLot:true},reservable:true,
 }}));
 await page.route('**/api/maps/photos?*',route=>{
   photoCalls++;
   return route.fulfill({json:[
     {image:'https://lh3.googleusercontent.com/fixture-success',source:'https://www.google.com/maps/example',
       authors:[{name:'Fixture photographer',profile:'https://www.google.com/maps/contrib/1'}]},
     {image:'https://lh3.googleusercontent.com/fixture-failure',authors:[]},
   ]});
 });
 await page.route('https://lh3.googleusercontent.com/fixture-success',route=>route.fulfill({
   contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXecAAAAASUVORK5CYII=','base64'),
 }));
 await page.route('https://lh3.googleusercontent.com/fixture-failure',route=>route.fulfill({status:404}));
 await page.goto('/planner#'+new URLSearchParams({id:saved.id,key:saved.key}));
 await page.getByRole('button',{name:'Look up place details'}).click();
 await expect(page.getByText('Regular opening hours')).toBeVisible();
 await expect(page.getByText('Paid parking lot')).toBeVisible();
 expect(photoCalls).toBe(0);
 await page.getByRole('button',{name:'Show place photos'}).click();
 await expect(page.getByRole('link',{name:'Fixture photographer'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Original photo on Google Maps'})).toBeVisible();
 await page.locator('.place-gallery figure').last().scrollIntoViewIfNeeded();
 await expect(page.getByText('This photo could not be loaded.')).toBeVisible();
 await expect(page.locator('.place-gallery figure > img')).toHaveCount(1);
 await page.screenshot({path:info.outputPath('place-photos-en.png'),fullPage:true});
});
