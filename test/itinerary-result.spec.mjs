import {expect,test} from '@playwright/test';

test.use({locale:'en-US'});

test('a first visit uses Korean even with an English browser',async({page})=>{
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','ko');
  await expect(page.getByRole('button',{name:/AI에게 여행 이야기하기/})).toBeVisible();
  await page.goto('/planner');
  await expect(page.getByRole('heading',{name:'여행 일정',exact:true})).toBeVisible();
});

test('direct destination uses the same date-by-date itinerary generator',async({page})=>{
  const date='2099-11-01';
  const location={id:4,name:'제주시',region:'제주',countryCode:'KR',latitude:33.49,longitude:126.52,timezone:'Asia/Seoul'};
  await page.route('**/api/destinations?*',route=>route.fulfill({json:[location]}));
  await page.route('**/api/draft?*',route=>{
    const data=route.request().postDataJSON();
    expect(data.location.name).toBe('제주시');
    expect(data.date).toBe(date);
    expect(data.first).toBe('10:00');
    return route.fulfill({json:{visits:[{date,time:'10:00',endTime:'11:00',place:{id:'place_park',name:'산책 장소'},
      hours:'usualHours'}],warnings:[]}});
  });
  await page.goto('/');
  await page.getByRole('button',{name:/목적지 직접 입력/}).click();
  await page.locator('#dest-input').fill('제주시');
  await page.locator('#date-start').fill(date);
  await page.locator('#date-end').fill(date);
  await page.locator('#rec-plan-first').fill('10:00');
  await page.locator('#generate-btn').click();
  await expect(page.locator('#itinerary-preview')).toContainText('산책 장소');
});

test('actual offline-capable search lets the traveler select either Namwon',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/목적지 직접 입력/}).click();
  await page.locator('#dest-input').fill('남원');
  const list=page.locator('#dest-results');
  await expect(list.getByRole('button',{name:/남원시.*전북특별자치도/})).toBeVisible();
  await expect(list.getByRole('button',{name:/남원읍.*제주특별자치도/})).toBeVisible();
  await list.getByRole('button',{name:/남원읍.*제주특별자치도/}).click();
  await expect(page.locator('#dest-input')).toHaveValue('남원읍');
});

test('narrative conditions reach both dates and the result can be saved from the timeline',async({page},info)=>{
  const text='Seoul departure. A quiet trip to Busan, without seafood or a car.';
  const dates=['2099-11-01','2099-11-02'];
  const location={id:1,name:'Busan',region:'Korea',countryCode:'KR',latitude:35.17,longitude:129.07,timezone:'Asia/Seoul'};
  const seen=[];
  await page.setViewportSize({width:1366,height:768});
  await page.addInitScript(()=>localStorage.setItem('trip-language','en'));
  await page.route('https://www.openstreetmap.org/export/embed.html?*',route=>route.fulfill({body:'Map fixture',contentType:'text/html'}));
  await page.route('**/api/destination-photos?*',route=>{
    const request=route.request().postDataJSON();
    expect(request.exactPlace).toBe(true);
    const title=request.topics[0];
    return route.fulfill({json:[{title,image:'/logo.png',source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(title)+'.jpg',author:'Fixture',license:'CC BY 4.0'}]});
  });
  await page.route('**/api/travel-request',route=>route.fulfill({json:{
    departure:'Seoul',destination:'Busan',scope:'korea',start:'',end:'',nights:1,people:0,budget:0,currency:'',
    journey:'Train',localTransport:'TRANSIT',food:'',required:'No car',preferred:'Quiet areas',excluded:'Seafood',
    reservation:'',facilities:'',daily:'',uncertainty:'Dates needed',
  }}));
  await page.route('**/api/suggestions',route=>{
    const input=route.request().postDataJSON();
    expect(input).toMatchObject({preferences:text,origin:'Seoul',analysis:{excluded:'Seafood and shellfish',start:dates[0],end:dates[1]}});
    return route.fulfill({json:{candidates:[{location,reason:'A quiet stay in Busan.'}]}});
  });
  await page.route('**/api/draft?*',route=>{
    const b=route.request().postDataJSON();
    seen.push(b);
    return route.fulfill({json:{visits:[{date:b.date,time:'09:30',endTime:'10:30',slot:'morning',mode:b.mode,hours:'usualHours',
      place:{id:'place_'+b.date.replaceAll('-',''),name:'Busan visit '+b.date,address:'Busan',latitude:35.17,longitude:129.07}}],warnings:[]}});
  });
  await page.goto('/');
  await page.getByRole('button',{name:/Describe your trip to AI/}).click();
  await page.locator('#prefs-input').fill(text);
  await page.locator('#narrative-analyze').click();
  await page.getByLabel('Exclusions').fill('Seafood and shellfish');
  await page.locator('#wizard-next').click();
  await expect(page.locator('#date-start')).toHaveValue('');
  await page.locator('#date-start').fill(dates[0]);
  await page.locator('#date-end').fill(dates[1]);
  await page.locator('#wizard-next').click();
  await page.locator('#generate-btn').click();
  await page.getByRole('button',{name:'Plan this trip'}).click();
  await expect(page.locator('#itinerary-title')).toHaveText('Busan · 1 night, 2 days');
  await expect(page.locator('#multi-results [data-preview-date]')).toHaveCount(2);
  expect(seen.map(b=>b.date)).toEqual(dates);
  for (const b of seen) {
    expect(b.mode).toBe('TRANSIT');
    expect(b.preferences).toContain('Seafood and shellfish');
  }
  await expect(page.getByRole('heading',{name:'Trip directions'})).toBeVisible();
  await expect(page.locator('#itinerary-map')).toBeVisible();
  await expect(page.locator('#itinerary-preview .itinerary-stop-photo img')).toHaveCount(2);
  await page.screenshot({path:info.outputPath('itinerary-result-en.png'),fullPage:true});
  await page.locator('#language').click();
  await expect(page.getByRole('heading',{name:'여행 경로'})).toBeVisible();
  await page.screenshot({path:info.outputPath('itinerary-result-ko.png'),fullPage:true});
  await page.locator('#language').click();
  await page.locator('#itinerary-save').click();
  await expect(page.locator('#timeline .stop')).toHaveCount(2);
  await page.getByRole('button',{name:/Day 2/}).click();
  await expect(page.locator('#timeline .stop:visible')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#timeline .stop')).toHaveCount(2);
});
