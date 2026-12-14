import {expect,test} from '@playwright/test';

test('travel expense calculation, missing costs and exchange reference',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','en'));
 await page.route('**/api/rate?*',route=>{
   const query=new URL(route.request().url()).searchParams;
   expect(query.get('base')).toBe('EUR');
   expect(query.get('quote')).toBe('KRW');
   return route.fulfill({json:{date:'2027-10-31',base:'EUR',quote:'KRW',rate:1500}});
 });
 await page.goto('/planner');
 await page.locator('[name=destination]').fill('Paris');
 await page.locator('[name=start]').fill('2027-11-01');
 await page.locator('[name=end]').fill('2027-11-01');
 await page.locator('#budget-settings summary').click();
 await page.locator('#budget-currency').fill('EUR');
 await page.locator('#budget-people').fill('2');
 await page.locator('#budget-ceiling').fill('30');
 for (const [i,time,title] of [[0,'09:00','Breakfast'],[1,'12:00','Museum'],[2,'15:00','Park']]) {
   await page.locator('#add').click();
   const entry=page.locator('.entry').nth(i);
   await entry.locator('[data-field=time]').fill(time);
   await entry.locator('[data-field=name]').fill(title);
   if (i<2) {
     await entry.locator('.stop-cost summary').click();
     await entry.locator('[data-cost=costAmount]').fill(i===0?'10.50':'15');
     await entry.locator('[data-cost=costUnit]').selectOption(i===0?'person':'party');
     await entry.locator('[data-cost=costCertainty]').selectOption(i===0?'confirmed':'estimated');
   }
 }
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('#status')).toHaveText('Itinerary saved.');
 const totals=page.locator('#budget-totals');
 await expect(totals).toContainText('€36.00');
 await expect(totals).toContainText('€18.00');
 await expect(totals).toContainText('€21.00');
 await expect(totals).toContainText('Stops without an expense · 1');
 await expect(totals).toContainText('exceeds the trip budget');
 await page.locator('#convert-currency').fill('KRW');
 await page.getByRole('button',{name:'Convert using a reference rate'}).click();
 await expect(page.locator('#budget-rate-info')).toContainText('54,000');
 await expect(page.locator('#budget-rate-info')).toContainText('2027-10-31');
 await page.screenshot({path:info.outputPath('budget-en.png'),fullPage:true});
 await page.locator('#language').click();
 await expect(totals).toContainText('비용 미입력 일정 수 · 1');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
});
