import { expect, test } from '@playwright/test';

test('link place identifiers, load fresh details and calculate an inter-stop route',async({page,request},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','en'));
 const a={id:'place_a',name:'First provider name',address:'First provider address',attributions:[]};
 const b={id:'place_b',name:'Second provider name',address:'Second provider address',attributions:[]};
 await page.route('**/api/maps/search?*',route=>route.fulfill({json:route.request().postDataJSON().query==='museum'?[a]:[b]}));
 await page.route('**/api/maps/place?*',route=>route.fulfill({json:a}));
 await page.route('**/api/maps/route?*',route=>{
   expect(new URL(route.request().url()).searchParams.get('mode')).toBe('WALK');
   return route.fulfill({json:{distanceMeters:1700,seconds:1002,warnings:[]}});
 });
 await page.route('**/api/maps/embed?*',route=>route.fulfill({json:{key:'public-fixture'}}));
 await page.route('https://www.google.com/maps/embed/v1/directions?*',route=>route.fulfill({
   body:'Controlled map frame',contentType:'text/html',
 }));
 await page.goto('/planner');
 await page.locator('[name=destination]').fill('Paris');
 await page.locator('[name=start]').fill('2027-11-01');
 await page.locator('[name=end]').fill('2027-11-01');
 await page.getByRole('button',{name:'Add a stop'}).click();
 await page.getByRole('button',{name:'Add a stop'}).click();
 for (const [index,query,place] of [[0,'museum',a],[1,'cafe',b]]) {
   const row=page.locator('.entry').nth(index);
   await row.getByLabel('Google Maps place search').fill(query);
   await row.getByRole('button',{name:'Search for a place'}).click();
   await expect(row.getByText(place.address)).toBeVisible();
   await row.getByRole('button',{name:place.name}).click();
 }
 await page.locator('.entry').nth(1).getByLabel('Time',{exact:true}).fill('12:00');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('#status')).toHaveText('Itinerary saved.');
 const keys=new URLSearchParams(new URL(page.url()).hash.slice(1));
 const stored=await (await request.get('/api/trips/'+keys.get('id'),{headers:{Authorization:'Bearer '+keys.get('key')}})).json();
 expect(stored.data.stops.map(({placeId,name})=>[placeId,name])).toEqual([[a.id,''],[b.id,'']]);
 expect(JSON.stringify(stored)).not.toContain('provider address');
 await page.reload();
 const first=page.locator('.stop').first();
 await first.getByRole('button',{name:'Look up place details'}).click();
 await expect(first.getByText(a.address)).toBeVisible();
 await first.getByLabel('Travel mode for this leg').selectOption('WALK');
 await first.getByRole('button',{name:'Check travel time to next stop'}).click();
 await expect(first.getByText('1.7 km · 16.7 min')).toBeVisible();
 await first.getByRole('button',{name:'Open route map'}).click();
 const frame = first.locator('iframe');
 await expect(frame).toHaveAttribute('src',/key=public-fixture.*mode=walking/);
 await expect(frame).toHaveAttribute('referrerpolicy','strict-origin-when-cross-origin');
 await first.getByRole('button',{name:'Close route map'}).click();
 await expect(frame).toHaveCount(0);
 const link=first.locator('.route-panel a');
 await expect(link).toHaveAttribute('href',/origin_place_id=place_a.*travelmode=walking/);
 await page.getByRole('button',{name:'Map',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Trip directions'})).toBeVisible();
 await expect(page.locator('#directions-stops a').first()).toHaveAttribute('href',/destination_place_id=place_a/);
 await expect(first).toBeHidden();
 await page.getByRole('button',{name:'Itinerary',exact:true}).click();
 await expect(first).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('places-en.png'),fullPage:true});
 await page.locator('#language').click();
 await expect(page.getByRole('button',{name:'다음 장소까지 이동시간 확인'})).toBeVisible();
});
