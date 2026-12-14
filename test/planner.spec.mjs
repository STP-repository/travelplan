import {expect,test} from '@playwright/test';

test('save and reload a trip checklist and reservation note',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
 await page.goto('/planner');
 await page.locator('[name=destination]').fill('제주');
 await page.locator('[name=start]').fill('2027-11-01');
 await page.locator('[name=end]').fill('2027-11-02');
 await page.locator('#trip-preparation summary').click();
 await page.locator('#preparation-add-item').click();
 await page.locator('[data-preparation=preparationItem]').fill('우비');
 await page.locator('[data-preparation=preparationDone]').check();
 await page.locator('#preparation-add-reservation').click();
 await page.locator('[data-preparation=preparationReservation]').fill('숙소');
 await page.locator('[data-preparation=notes]').fill('입실 15시');
 await page.getByRole('button',{name:'저장',exact:true}).click();
 await expect(page.locator('#status')).toHaveText('일정을 저장했습니다.');
 await page.reload();
 await expect(page.locator('[data-preparation=preparationItem]')).toHaveValue('우비');
 await expect(page.locator('[data-preparation=preparationDone]')).toBeChecked();
 await expect(page.locator('[data-preparation=date]')).toHaveValue('2027-11-01');
 await expect(page.locator('[data-preparation=notes]')).toHaveValue('입실 15시');
});

test('preview a one-day draft, preserve another date and save only plan fields and identifiers',async({page,request},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
 const location={id:1,name:'Paris',region:'France',latitude:48.85,longitude:2.35,timezone:'Europe/Paris'};
 await page.route('**/api/destinations?*',route=>route.fulfill({json:[location]}));
 await page.route('**/api/draft?*',route=>{
   expect(route.request().postDataJSON()).toMatchObject({location,date:'2027-11-01',first:'09:00',last:'15:00',mode:'WALK',limit:2,preferences:'박물관'});
   return route.fulfill({json:{visits:[
     {date:'2027-11-01',time:'09:00',endTime:'10:00',place:{id:'museum',name:'Provider museum',address:'Provider address'},hours:'usualHours'},
     {date:'2027-11-01',time:'11:00',endTime:'12:00',place:{id:'library',name:'Provider library',address:'Provider address'},
      hours:'datedHours',mode:'WALK',transfer:{seconds:600,distanceMeters:800,warnings:[]}},
   ],warnings:[{key:'draftNoHours',time:'13:00'}]}});
 });
 await page.goto('/planner');
 await page.locator('[name=destination]').fill('Paris');
 await page.locator('#search-destination').click();
 await page.locator('#destination-results button').first().click();
 await page.locator('[name=start]').fill('2027-11-01');
 await page.locator('[name=end]').fill('2027-11-02');
 await page.locator('#add').click();
 await page.locator('.entry [data-field=date]').fill('2027-11-02');
 await page.locator('.entry [data-field=name]').fill('기존 방문 장소');
 await page.locator('#day-draft summary').click();
 await page.locator('#draft-date').fill('2027-11-01');
 await page.locator('#draft-first').fill('09:00');
 await page.locator('#draft-last').fill('15:00');
 await page.locator('#draft-mode').selectOption('WALK');
 await page.locator('#draft-maximum').fill('2');
 await page.locator('#draft-preferences').fill('박물관');
 await page.locator('#draft-generate').click();
 await expect(page.locator('#draft-preview')).toContainText('0.8 km · 10 분');
 await expect(page.locator('#draft-preview')).toContainText('방문 시간 전체의 영업을 확인하지 못했습니다.');
 await expect(page.locator('.entry')).toHaveCount(1);
 await page.screenshot({path:info.outputPath('draft-ko.png'),fullPage:true});
 await page.locator('#language').click();
 await expect(page.locator('#draft-preview')).toContainText('0.8 km · 10 min');
 await page.locator('#draft-apply').click();
 await expect(page.locator('.entry')).toHaveCount(3);
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('#status')).toHaveText('Itinerary saved.');
 await expect(page.getByRole('heading',{name:'기존 방문 장소'})).toBeVisible();
 const keys=new URLSearchParams(new URL(page.url()).hash.slice(1));
 const source=await request.get('/api/trips/'+keys.get('id'),{headers:{Authorization:'Bearer '+keys.get('key')}});
 const result=await source.json();
 expect(result.data.stops.map(({name,placeId,endTime,mode})=>({name,placeId,endTime,mode}))).toEqual([
  {name:'',placeId:'museum',endTime:'10:00',mode:undefined},
  {name:'',placeId:'library',endTime:'12:00',mode:'WALK'},
  {name:'기존 방문 장소',placeId:undefined,endTime:undefined,mode:undefined},
 ]);
 expect(JSON.stringify(result)).not.toContain('Provider address');
 await expect(page.locator('.route-panel select')).toHaveValue('WALK');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
});
