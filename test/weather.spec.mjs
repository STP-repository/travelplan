import { expect, test } from '@playwright/test';

const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const location = {id:1835848,name:'서울',region:'서울특별시 · 대한민국',latitude:37.566,longitude:126.978,timezone:'Asia/Seoul'};

for (const width of [320,1440]) {
  test('search, save and show local hourly forecast at ' + width, async ({page}, info) => {
    await page.setViewportSize({width,height:840});
    await page.addInitScript(() => localStorage.setItem('trip-language','ko'));
    if (process.env.OPEN_METEO_EVALUATION !== '1') {
      await page.route('**/api/destinations?*',route=>route.fulfill({json:[location]}));
      await page.route('**/api/forecast?*',route=>route.fulfill({json:{
        checkedAt:new Date().toISOString(),timezone:location.timezone,sun:[],
        hourly:[{day,timestamp:Date.parse(day+'T00:00:00Z')/1000,temperature_2m:0,apparent_temperature:null,
          relative_humidity_2m:68,precipitation_probability:0,precipitation:0,snowfall:0,wind_speed_10m:4,
          wind_gusts_10m:6,visibility:10000,uv_index:2}],
      }}));
    }
    await page.goto('/planner');
    await page.getByLabel('여행지',{exact:true}).fill('서울');
    await page.locator('#search-destination').click();
    await page.locator('#destination-results button').filter({hasText:'Asia/Seoul'}).first().click();
    await page.locator('[name=start]').fill(day);
    await page.locator('[name=end]').fill(day);
    await page.getByRole('button',{name:'저장',exact:true}).click();
    await expect(page.locator('#weather-location')).toContainText('Asia/Seoul');
    await page.locator('#load-weather').click();
    await page.locator('#weather-content > details > summary').first().click();
    await page.locator('#weather-content details details summary').first().click();
    await expect(page.locator('#weather-content details details[open]').getByText('강수확률',{exact:true})).toBeVisible();
    await expect(page.locator('#weather-content details details[open] dd').first()).not.toBeEmpty();
    if (process.env.OPEN_METEO_EVALUATION !== '1') await expect(page.locator('#weather-content details details[open] dd').first()).toHaveText('0 °C');
    await page.screenshot({path: info.outputPath('forecast-ko.png'),fullPage:true});
    await page.locator('#language').click();
    await expect(page.getByRole('heading',{name:'Hourly destination forecast'})).toBeVisible();
    await expect(page.locator('#weather-content > details').first()).toHaveAttribute('open','');
    await page.locator('#weather-content details details summary').first().click();
    await expect(page.locator('#weather-content details details[open]').getByText('Precipitation chance',{exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.screenshot({path: info.outputPath('forecast-en.png'),fullPage:true});
  });
}
