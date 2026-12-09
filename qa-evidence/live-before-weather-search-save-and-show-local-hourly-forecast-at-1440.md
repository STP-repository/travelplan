# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: weather.spec.mjs >> search, save and show local hourly forecast at 1440
- Location: test\weather.spec.mjs:7:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('#destination-results button').filter({ hasText: 'Asia/Seoul' }).first()

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - banner [ref=e2]:
    - link "WORLD TRIP AI" [ref=e3] [cursor=pointer]:
      - /url: /
    - button "English" [ref=e4] [cursor=pointer]
  - main [ref=e5]:
    - generic [ref=e6]:
      - heading "여행 일정" [level=1] [ref=e7]
      - paragraph [ref=e8]: 여행 날짜와 방문 장소를 기록하고 동행자에게 공유하세요.
    - status
    - generic [ref=e9]:
      - generic [ref=e10]:
        - heading "일정 편집" [level=2] [ref=e11]
        - generic [ref=e12]:
          - generic [ref=e13]:
            - generic [ref=e14]: 여행지
            - textbox "여행지" [ref=e15]: 서울
          - button "지도에서 여행지 찾기" [active] [ref=e16] [cursor=pointer]
          - status [ref=e17]: 일치하는 여행지가 없습니다.
          - generic [ref=e18]:
            - generic [ref=e19]:
              - generic [ref=e20]: 시작일
              - textbox "시작일" [ref=e21]
            - generic [ref=e22]:
              - generic [ref=e23]: 종료일
              - textbox "종료일" [ref=e24]
          - generic [ref=e25]:
            - button "방문 장소 추가" [ref=e26] [cursor=pointer]
            - button "저장" [ref=e27] [cursor=pointer]
      - generic [ref=e28]:
        - heading "저장한 일정" [level=2] [ref=e30]
        - paragraph [ref=e32]: 저장한 일정이 여기에 표시됩니다.
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | 
  3  | const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  4  | const location = {id:1835848,name:'서울',region:'서울특별시 · 대한민국',latitude:37.566,longitude:126.978,timezone:'Asia/Seoul'};
  5  | 
  6  | for (const width of [320,1440]) {
  7  |   test('search, save and show local hourly forecast at ' + width, async ({page}, info) => {
  8  |     await page.setViewportSize({width,height:840});
  9  |     await page.addInitScript(() => localStorage.setItem('trip-language','ko'));
  10 |     if (process.env.OPEN_METEO_EVALUATION !== '1') {
  11 |       await page.route('**/api/destinations?*',route=>route.fulfill({json:[location]}));
  12 |       await page.route('**/api/forecast?*',route=>route.fulfill({json:{
  13 |         checkedAt:new Date().toISOString(),timezone:location.timezone,sun:[],
  14 |         hourly:[{day,timestamp:Date.parse(day+'T00:00:00Z')/1000,temperature_2m:0,apparent_temperature:null,
  15 |           relative_humidity_2m:68,precipitation_probability:0,precipitation:0,snowfall:0,wind_speed_10m:4,
  16 |           wind_gusts_10m:6,visibility:10000,uv_index:2}],
  17 |       }}));
  18 |     }
  19 |     await page.goto('/');
  20 |     await page.getByLabel('여행지',{exact:true}).fill('서울');
  21 |     await page.locator('#search-destination').click();
> 22 |     await page.locator('#destination-results button').filter({hasText:'Asia/Seoul'}).first().click();
     |                                                                                              ^ Error: locator.click: Test timeout of 30000ms exceeded.
  23 |     await page.locator('[name=start]').fill(day);
  24 |     await page.locator('[name=end]').fill(day);
  25 |     await page.getByRole('button',{name:'저장',exact:true}).click();
  26 |     await expect(page.locator('#weather-location')).toContainText('Asia/Seoul');
  27 |     await page.locator('#load-weather').click();
  28 |     await page.locator('#weather-content > details > summary').first().click();
  29 |     await page.locator('#weather-content details details summary').first().click();
  30 |     await expect(page.getByText('강수확률',{exact:true})).toBeVisible();
  31 |     await expect(page.locator('#weather-content dd').first()).not.toBeEmpty();
  32 |     if (process.env.OPEN_METEO_EVALUATION !== '1') await expect(page.locator('#weather-content dd').first()).toHaveText('0 °C');
  33 |     await page.screenshot({path: info.outputPath('forecast-ko.png'),fullPage:true});
  34 |     await page.locator('#language').click();
  35 |     await expect(page.getByRole('heading',{name:'Hourly destination forecast'})).toBeVisible();
  36 |     await expect(page.locator('#weather-content > details').first()).toHaveAttribute('open','');
  37 |     await page.locator('#weather-content details details summary').first().click();
  38 |     await expect(page.getByText('Precipitation chance',{exact:true})).toBeVisible();
  39 |     expect(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  40 |     await page.screenshot({path: info.outputPath('forecast-en.png'),fullPage:true});
  41 |   });
  42 | }
  43 | 
```