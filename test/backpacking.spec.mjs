import {expect,test} from '@playwright/test';

for (const [lang,width,height] of [['ko',320,568],['en',1366,768]]) {
 test(`backpacking filters and source links in ${lang}`,async({page},info)=>{
   await page.setViewportSize({width,height});
   await page.addInitScript(value=>localStorage.setItem('trip-language',value),lang);
   let request;
   await page.route('**/api/suggestions',route=>{
     request=route.request().postDataJSON();
     return route.fulfill({json:{candidates:[{location:{id:1846266,name:'Jeju',countryCode:'KR',latitude:33.5,longitude:126.5,timezone:'Asia/Seoul'},
       reason:'Jeju',backpacking:{status:'found',sites:[{name:'캠핑장',latitude:33.4,longitude:126.4,toilets:'yes',
         checkIn:'14:00',checkOut:'12:00',
         source:'https://www.openstreetmap.org/node/1',booking:{status:'unknown',url:'https://reservation.knps.or.kr/reservation/searchCampRemainSite.do'},
         food:[{name:'주변 식당',km:1.2,source:'https://www.openstreetmap.org/node/2'}]}]}}]}});
   });
   await page.goto('/');
   await expect(page.locator('.theme-card[data-theme="autocamp"] .theme-title')).toHaveText(lang==='ko'?'오토캠핑':'Car camping');
   const backpackTheme=page.locator('.theme-card[data-theme="backpack"]');
   await expect(backpackTheme.locator('.theme-title')).toHaveText(lang==='ko'?'백패킹':'Backpacking');
   await backpackTheme.click();
   await page.locator('#date-start').fill('2099-11-01');
   await page.locator('#date-end').fill('2099-11-02');
   await page.locator('#origin-input').fill('서울');
   await page.locator('#wizard-next').click();
   await expect(page.locator('#backpack-focus')).toBeVisible();
   await page.locator('#backpack-focus').selectOption('island');
   await page.locator('#backpack-transport').selectOption(lang==='ko'?'transit':'driving');
   await page.locator('#backpack-toilet').check();
   await page.locator('#wizard-next').click();
   await page.locator('#generate-btn').click();
   const card=page.locator('.rec-card');
   await expect(card.getByText(/지도에 등록됨|Toilets listed/)).toBeVisible();
   await expect(card.getByRole('link',{name:'주변 식당'})).toHaveAttribute('href',/openstreetmap.org/);
   await expect(card.getByText(/예약 잔여 미확인|Availability unconfirmed/)).toBeVisible();
   await expect(card.getByRole('link',{name:/공식 사이트에서 확인|Check on the official site/})).toHaveAttribute('href',/reservation\.knps\.or\.kr/);
   const modes=(await card.locator('a[href*="google.com"]').evaluateAll(links=>links.map(link=>new URL(link.href).searchParams.get('travelmode'))));
   expect(modes).toEqual(lang==='ko'?['transit','walking']:['driving']);
   expect(request.backpacking).toEqual({focus:'island',transport:lang==='ko'?'transit':'driving',toilet:true});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
   await page.screenshot({path:info.outputPath(`backpacking-${lang}.png`),fullPage:true});
   if (lang==='ko') {
     const pending=page.waitForResponse(res=>new URL(res.url()).pathname==='/api/trips' && res.request().method()==='POST');
     await card.locator('.rec-select-btn').click();
     const saved=await pending;
     expect(saved.status()).toBe(201);
     expect(saved.request().postDataJSON()).toMatchObject({destination:'캠핑장',stops:[
       {name:'캠핑장 · 도착 및 설치',date:'2099-11-01',time:'14:00',endTime:'15:00',protection:'fixed'},
       {name:'캠핑장 · 정리 및 출발',date:'2099-11-02',time:'12:00',endTime:'12:30',protection:'fixed'},
     ]});
     await expect(page).toHaveURL(/\/planner#/);
   }
 });
}

test('the home car camping card opens campsite facilities separately from backpacking',async({page})=>{
  const design={outbound:{focus:'마트를 거쳐 캠핑장 도착',tasks:['shopping','camp_setup','camp_cooking']},
    stay:{focus:'산책과 휴식',tasks:['rest']},return:{focus:'철수 후 귀가',tasks:['camp_checkout','return']}};
  await page.route('**/api/journey-design?*',route=>route.fulfill({json:design}));
  await page.route('**/api/suggestions',route=>route.fulfill({json:{candidates:[],campingNotes:[{
    location:{id:1000000123,name:'캠핑장',latitude:35,longitude:129,timezone:'Asia/Seoul'},backpacking:{status:'unconfirmed',unverifiedSites:[{
      name:'캠핑장',address:'캠핑장 주소',source:'https://www.gocamping.or.kr/bsite/camp/info/read.do?c_no=1',
      sourceLabel:'고캠핑',missing:['sea_view','private_toilet'],vehicleVerified:true,
    }]},
  }]}}));
  await page.route('**/api/draft?*',route=>route.fulfill({json:{visits:[],warnings:[]}}));
  await page.goto('/');
  await page.locator('.theme-card[data-theme="autocamp"]').click();
  await page.locator('#wizard-next').click();
  await expect(page.locator('#camping-row input[value="private_toilet"]')).toBeVisible();
  await expect(page.locator('#camping-row input[value="private_shower"]')).toBeVisible();
  await expect(page.locator('#backpack-focus')).toBeHidden();
  const sea=page.locator('#camping-view-chips input[value="sea_view"]');
  for (const width of [1440,320]) {
    await page.setViewportSize({width,height:800});
    expect((await sea.boundingBox()).width).toBeLessThan(24);
    const chip=page.locator('#camping-view-chips label').first();
    expect((await chip.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await sea.focus();
  await sea.press('Space');
  await expect(sea).toBeChecked();
  await page.locator('#wizard-next').click();
  await page.locator('#generate-btn').click();
  await expect(page.locator('#rec-camping-notes')).toContainText('확인 필요 · 바다뷰, 개별 화장실');
  await expect(page.locator('#rec-camping-notes').getByRole('link',{name:'고캠핑'})).toBeVisible();
  const draft=page.waitForRequest(req=>new URL(req.url()).pathname==='/api/draft');
  await page.locator('[data-camp-note]').click();
  await expect(page).toHaveURL(/\/planner#/);
  expect((await draft).postDataJSON()).toMatchObject({mode:'DRIVE',location:{name:'캠핑장'},journey:{kind:'autocamp'},
    design,profile:{slots:{}},occupied:[{time:'15:00',endTime:'16:00'}]});
});
