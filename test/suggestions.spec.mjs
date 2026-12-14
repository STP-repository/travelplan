import { expect, test } from '@playwright/test';

test('automatic and custom suggestions respect scope, retain preferences and transfer location',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
 const seen=[];
 await page.route('**/api/suggestions?*',route=>{
   const query=route.request().postDataJSON();
   seen.push(query);
   const city=query.exclude.length?'Jeonju':'Busan';
   return route.fulfill({json:{candidates:[{location:{
     id:city==='Busan'?1:2,name:city,region:'대한민국',latitude:35,longitude:128,timezone:'Asia/Seoul',
   },reason:'도보 여행 아이디어'}],incomplete:false}});
 });
 await page.goto('/planner');
 await page.locator('[name=start]').fill('2027-11-01');
 await page.locator('[name=end]').fill('2027-11-02');
 await page.getByText('AI 여행지 후보 찾기',{exact:true}).click();
 await page.getByRole('button',{name:'여행지 후보 검색'}).click();
 await expect(page.locator('#recommend-results h3')).toContainText('Busan');
 await page.locator('#recommend-mode').selectOption('custom');
 await page.locator('#recommend-scope').selectOption('korea');
 await page.locator('#recommend-preference').fill('도보 여행');
 await page.getByRole('button',{name:'여행지 후보 검색'}).click();
 await expect.poll(()=>seen.length).toBe(2);
 await page.getByRole('button',{name:'이 후보들을 제외하고 다시 검색'}).click();
 await expect(page.locator('#recommend-results h3')).toContainText('Jeonju');
 expect(seen[0]).toMatchObject({mode:'auto',preferences:''});
 expect(seen[2]).toMatchObject({scope:'korea',mode:'custom',preferences:'도보 여행',exclude:['Busan']});
 await page.getByRole('button',{name:'이 여행지 선택'}).click();
 await expect(page.locator('[name=destination]')).toHaveValue('Jeonju');
 await expect(page.locator('[name=start]')).toHaveValue('2027-11-01');
 await page.screenshot({path:info.outputPath('suggestions-ko.png'),fullPage:true});
 await page.locator('#language').click();
 await expect(page.getByRole('button',{name:'Select this destination'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
});
