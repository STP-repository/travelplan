import {expect,test} from '@playwright/test';

test('different day preferences reach the planner, preserve existing stops and persist after reload',async({page,request},info)=>{
 const first='2099-11-01',second='2099-11-02',existing='2099-11-03';
 const location={id:1,name:'Paris',region:'France',latitude:48.85,longitude:2.35,timezone:'Europe/Paris'};
 const seen=[];
 const lodging=[{id:'osm_node_1',name:'Fixture hotel',website:'https://example.com/hotel'}];
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','en'));
 await page.route('**/api/destinations?*',route=>route.fulfill({json:[location]}));
 await page.route('**/api/draft?*',route=>{
   const body=route.request().postDataJSON();
   seen.push(body);
   const choice=body.profile.slots.breakfast.choices[0];
   const placeId='place_'+choice;
   if (body.occupied?.length) return route.fulfill({json:{visits:[{
     date:body.date,time:'11:00',endTime:'12:00',place:{id:'gap_'+choice,name:'Gap stop'},hours:'usualHours',
   }],warnings:[],...(body.date===first?{lodging}:{})}});
   return route.fulfill({json:{visits:[{date:body.date,time:'09:00',endTime:'10:00',slot:'breakfast',
     place:{id:body.exclude.includes(placeId)?'replacement_'+choice:placeId,name:'Fixture '+choice,address:'Paris'},hours:'usualHours',
     protection:body.profile.slots.breakfast.fixed?'fixed':undefined}],
     warnings:body.date===first?[{key:'draftLodgingPending'}]:[],
     ...(body.date===first?{lodging}:{})}});
 });
 await page.goto('/planner');
 await page.locator('[name=destination]').fill('Paris');
 await page.locator('#search-destination').click();
 await page.locator('#destination-results button').first().click();
 await page.locator('[name=start]').fill(first);
 await page.locator('[name=end]').fill('2099-11-20');
 await page.locator('#add').click();
 await page.locator('.entry [data-field=date]').fill(existing);
 await page.locator('.entry [data-field=name]').fill('Original reservation');
 await page.locator('.entry [data-field=protection]').selectOption('reserved');
 await page.locator('#multi-day > summary').click();
 async function fillDate(date,mode,type,fixed=false){
   await page.locator('#multi-dates [data-date="'+date+'"]').click();
   const card=page.locator('#multi-day-editor');
   await card.getByLabel('Create a draft for this date').check();
   await card.getByLabel('Earliest visit start').fill('08:00');
   await card.getByLabel('Latest visit end').fill('17:00');
   await card.getByLabel('Local travel mode').selectOption(mode);
   await card.getByLabel('Maximum number of stops (1–5)').fill('2');
   const slot=card.locator('[data-slot=breakfast]');
   await slot.locator(':scope > summary').click();
   await slot.getByLabel('Slot preference').selectOption('select');
   await slot.getByLabel(type,{exact:true}).check();
   if(fixed)await slot.getByLabel('Protect the stop for this slot').check();
 }
 await fillDate(first,'WALK','Korean restaurant',true);
 await fillDate(second,'TRANSIT','Japanese restaurant');
 await page.getByRole('button',{name:'Next dates'}).click();
 await expect(page.locator('#multi-dates [data-date="2099-11-08"]')).toBeVisible();
 await page.getByRole('button',{name:'Previous dates'}).click();
 await page.getByRole('button',{name:'Draft selected dates'}).click();
 await expect(page.locator('#multi-results section')).toHaveCount(2);
 await page.getByText('View lodging candidates',{exact:true}).click();
 await expect(page.getByText('Fixture hotel',{exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Lodging website'})).toHaveAttribute('href','https://example.com/hotel');
 expect(seen.map(({date,mode,profile})=>[date,mode,profile.slots.breakfast.choices[0]])).toEqual([
   [first,'WALK','korean_restaurant'],[second,'TRANSIT','japanese_restaurant'],
 ]);
 expect(seen[1].exclude).toContain('place_korean_restaurant');
 await page.screenshot({path:info.outputPath('multi-day-en.png'),fullPage:true});
 await page.getByRole('button',{name:'Add reviewed dates to editor'}).click();
 await expect(page.locator('.entry')).toHaveCount(3);
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('#status')).toHaveText('Itinerary saved.');
 const values=new URLSearchParams(new URL(page.url()).hash.slice(1));
 const response=await request.get('/api/trips/'+values.get('id'),{headers:{Authorization:'Bearer '+values.get('key')}});
 const trip=await response.json();
 expect(trip.data.dayProfiles.map(day=>day.date)).toEqual([first,second]);
 expect(trip.data.stops[0].protection).toBe('fixed');
 expect(trip.data.stops[2].name).toBe('Original reservation');
 expect(JSON.stringify(trip)).not.toContain('Fixture');
 await page.reload();
 await page.locator('#multi-day > summary').click();
 await page.locator('#multi-dates [data-date="'+second+'"]').click();
 await expect(page.locator('#multi-day-editor').getByLabel('Local travel mode')).toHaveValue('TRANSIT');
 await page.locator('#multi-day-editor').getByLabel('Create a draft for this date').check();
 await page.locator('#multi-dates [data-date="'+first+'"]').click();
 await page.locator('#multi-day-editor').getByLabel('Create a draft for this date').check();
 await page.locator('#multi-replace-existing').check();
 await page.getByRole('button',{name:'Draft selected dates'}).click();
 await expect(page.getByText('Dates with fixed, booked or visited stops cannot be replaced in full.')).toBeVisible();
 await expect(page.getByText('Applying this draft replaces the existing stops on this date.')).toBeVisible();
 await page.getByRole('button',{name:'Add reviewed dates to editor'}).click();
 await expect(page.locator('.entry[data-place-id="replacement_japanese_restaurant"]')).toHaveCount(1);
 await expect(page.locator('.entry[data-place-id="place_korean_restaurant"]')).toHaveCount(1);
 await expect(page.locator('.entry')).toHaveCount(3);
 await page.locator('#multi-replace-existing').uncheck();
 await page.locator('#multi-dates [data-date="'+second+'"]').click();
 await page.locator('#multi-day-editor').getByLabel('Create a draft for this date').uncheck();
 await page.getByRole('button',{name:'Draft selected dates'}).click();
 await expect(page.getByText('This draft fills gaps while keeping existing stops.')).toBeVisible();
 expect(seen.at(-1).occupied).toEqual([{time:'09:00',endTime:'10:00',placeId:'place_korean_restaurant'}]);
 await page.getByRole('button',{name:'Add reviewed dates to editor'}).click();
 await expect(page.locator('.entry[data-place-id="gap_korean_restaurant"]')).toHaveCount(1);
 await expect(page.locator('.entry[data-place-id="place_korean_restaurant"] [data-field=protection]')).toHaveValue('fixed');
 await expect(page.locator('.entry')).toHaveCount(4);
 await page.locator('#multi-dates [data-date="'+second+'"]').click();
 await page.locator('#multi-day-editor').getByLabel('Create a draft for this date').check();
 await page.getByRole('button',{name:'Draft selected dates'}).click();
 await page.getByText('View lodging candidates',{exact:true}).click();
 for (const [label,value] of [['Check-in start','15:00'],['Check-in end','15:30'],['Checkout start','08:30'],['Checkout end','09:00']]) {
   await page.getByLabel(label,{exact:true}).fill(value);
 }
 await page.getByRole('button',{name:'Add lodging to itinerary'}).click();
 await expect(page.locator('.entry[data-activity-kind="lodging_checkin"]')).toHaveCount(1);
 await expect(page.locator('.entry[data-activity-kind="lodging_checkout"]')).toHaveCount(1);
 await expect.poll(()=>seen.findLast(body=>body.date===second)?.dayOrigin).toEqual({placeId:'osm_node_1',time:'08:00'});
 await expect(page.getByRole('button',{name:'Draft selected dates'})).toBeEnabled();
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('#status')).toHaveText('Itinerary saved.');
 await page.reload();
 await expect(page.locator('.entry[data-activity-kind="lodging_checkout"]')).toHaveCount(1);
 await page.locator('#language').click();
 await expect(page.getByText('여러 날짜 일정과 시간대별 조건')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
});
