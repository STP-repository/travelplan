import {expect,test} from '@playwright/test';

test('the home narrative submits the original text through travel request analysis',async({page})=>{
 const story='남양주에서 부산으로 2박 3일 여행';
 await page.route('**/api/travel-request',route=>route.fulfill({status:503}));
 await page.goto('/');
 await page.locator('#home-story').fill(story);
 const request=page.waitForRequest(req=>new URL(req.url()).pathname==='/api/travel-request');
 await page.locator('#home-story-btn').click();
 expect((await request).postDataJSON()).toMatchObject({text:story,lang:'ko'});
 await expect(page.locator('#prefs-input')).toHaveValue(story);
});

test('today’s shared AI budget is shown as an accessible meter',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.route('**/api/ai-usage',route=>route.fulfill({json:{used:2250,remaining:6750,operatingLimit:9000,resetAt:'2026-12-16T00:00:00Z'}}));
  await page.goto('/');
  const usage=page.locator('#ai-usage');
  await expect(usage.locator('progress')).toHaveAttribute('value','2250');
  await usage.locator('summary').click();
  await expect(usage.locator('small')).toContainText('6,750');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('shared AI budget can recover after an unavailable response',async({page})=>{
  await page.route('**/api/ai-usage',route=>route.fulfill({json:{used:0,remaining:9000,operatingLimit:9000,resetAt:'2026-12-16T00:00:00Z'}}));
  await page.route('**/api/ai-usage',route=>route.fulfill({status:503}),{times:1});
  await page.goto('/');
  const usage=page.locator('#ai-usage');
  const summary=usage.locator('summary');
  await expect(summary).toBeVisible();
  await expect(usage.locator('small')).toContainText('조회할 수 없습니다');
  await expect(usage.locator('progress')).toBeHidden();
  await summary.click();
  await expect(usage.locator('progress')).toBeVisible();
  await expect(usage.locator('small')).toContainText('9,000');
});

test('food theme excludes cities seen in an earlier tab',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('dh-food-rec-history:korea',JSON.stringify([[123,'전주'],[456,'부산'],[789,'순천']])));
  await page.route('**/api/suggestions',route=>route.fulfill({json:{candidates:[]}}));
  await page.goto('/');
  await page.locator('.theme-card[data-theme="food"]').click();
  await page.locator('label[data-scope=korea]').click();
  await page.locator('#wizard-next').click();
  await page.locator('#wizard-next').click();
  const pending=page.waitForRequest(request=>new URL(request.url()).pathname==='/api/suggestions');
  await page.locator('#generate-btn').click();
  expect((await pending).postDataJSON()).toMatchObject({exclude:['전주','부산','순천'],excludeLocationIds:[123,456,789]});
});

test('a Korean narrative fills the next January dates and preserves a manual edit',async({page})=>{
  const requests=[];
  await page.route('**/api/suggestions',route=>{
    requests.push(route.request().postDataJSON());
    return requests.length===1 ? route.fulfill({status:504,json:{error:'aiTimeout'}}) : route.fulfill({json:{candidates:[]}});
  });
  await page.clock.setFixedTime(new Date('2026-12-14T03:00:00Z'));
  await page.goto('/');
  await page.locator('.mode-btn[data-mode="3"]').click();
  await page.locator('#prefs-input').fill('나는 빽패킹가고 싶어 바다 앞이나 섬으로 날짜는 1월1일 부터 2박 가고 싶어');
  await page.locator('#wizard-next').click();
  await expect(page.locator('#date-start')).toHaveValue('2027-01-01');
  await expect(page.locator('#date-end')).toHaveValue('2027-01-03');
  await page.locator('#date-end').fill('2027-01-04');
  await page.locator('#wizard-prev').click();
  await page.locator('#wizard-next').click();
  await expect(page.locator('#date-end')).toHaveValue('2027-01-04');
  await page.locator('#wizard-next').click();
  await page.locator('#generate-btn').click();
  await expect(page.locator('#rec-status')).toContainText('시간이 초과');
  await page.locator('#rec-retry').click();
  await expect(page.locator('#rec-retry')).toBeHidden();
  await expect.poll(()=>requests.length).toBe(2);
  expect(requests[0]).toMatchObject({start:'2027-01-01',end:'2027-01-04',backpacking:{focus:'any'}});
  expect(requests[1]).toEqual(requests[0]);
});

for (const [width,height,lang,description] of [
  [320,568,'ko','부모님과 전남 바닷가에서 여유롭게 쉬고, 꼬막이나 생선구이를 먹고 싶어요.'],
  [1366,768,'en','I want a quiet coastal trip in South Jeolla with my parents and would like to try cockles or grilled fish.'],
]) {
  test(`natural-language AI recommendation and branding in ${lang} at ${width}px`,async({page},info)=>{
    const ko=lang==='ko';
    const reason=ko?'전남 순천의 순천만을 여유롭게 걸으며 꼬막 정식을 즐길 수 있습니다.':
      'Suncheon in South Jeolla offers a quiet wetland walk and regional cockle dishes.';
    await page.setViewportSize({width,height});
    await page.addInitScript(value=>localStorage.setItem('trip-language',value),lang);
    let payload;
    let recommendationCount=0;
    await page.route('**/api/suggestions',route=>{
      payload=route.request().postDataJSON();
      const first=recommendationCount++===0;
      return route.fulfill({json:{candidates:[{location:{
        id:first?1835648:1832157,name:first?(ko?'순천':'Suncheon'):(ko?'여수':'Yeosu'),countryCode:'KR',
        latitude:first?34.95:34.76,longitude:first?127.49:127.66,timezone:'Asia/Seoul',
      },reason}],incomplete:false}});
    });
    const logoResponse=page.waitForResponse(res=>new URL(res.url()).pathname.toLowerCase()==='/logo.png');
    await page.goto('/');
    expect((await logoResponse).ok()).toBe(true);
    const logo=page.getByRole('link',{name:'DH TRAVEL'}).locator('img');
    await expect.poll(()=>logo.evaluate(img=>img.complete && img.naturalWidth>0)).toBe(true);
    await page.locator('.mode-btn[data-mode="3"]').click();
    const prompt=page.locator('#prefs-input');
    await prompt.fill(description);
    await page.locator('#wizard-next').click();
    await page.locator('#date-start').fill('2099-11-01');
    await page.locator('#date-end').fill('2099-11-02');
    await page.locator('label[data-scope=korea]').click();
    await expect(page.getByRole('radio',{name:ko?'국내':'Korea',exact:true})).toBeChecked();
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:info.outputPath(`request-${lang}.png`),fullPage:true});
    await page.locator('#wizard-next').click();
    await page.locator('#generate-btn').click();
    await expect(page.getByText(reason)).toBeVisible();
    expect(payload).toMatchObject({mode:'custom',scope:'korea',lang,preferences:description});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath(`recommendation-${lang}.png`),fullPage:true});
    await page.getByRole('button',{name:ko?/조건 수정/:/Change conditions/}).click();
    await expect(prompt).toHaveValue(description);
    await page.locator('#generate-btn').click();
    await page.getByRole('button',{name:ko?'이 여행지 선택':'Plan this trip'}).click();
    expect(payload.excludeLocationIds).toContain(1835648);
    await expect(page).toHaveURL(/\/planner#id=/);
    await expect(page.locator('#draft-preferences')).toHaveValue(description);
    await page.reload();
    await expect(page.locator('#draft-preferences')).toHaveValue(description);
    await expect(page.getByRole('link',{name:'DH TRAVEL'}).locator('img')).toHaveAttribute('src','/logo.png');
  });
}
