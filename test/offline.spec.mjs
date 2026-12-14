import { expect, test } from '@playwright/test';

test('opt-in offline copy reopens, then refreshes from the server after reconnect', async ({browser,baseURL},info) => {
  const ctx = await browser.newContext({baseURL,viewport:{width:390,height:844},locale:'en'});
  const privateContext = await browser.newContext({baseURL,locale:'en'});
  await Promise.all([ctx,privateContext].map(context=>context.addInitScript(()=>localStorage.setItem('trip-language','en'))));
  try {
    const page = await ctx.newPage();
    await page.goto('/planner');
    await page.locator('[name=destination]').fill('Seoul');
    await page.locator('[name=start]').fill('2027-01-01');
    await page.locator('[name=end]').fill('2027-01-02');
    await page.getByRole('button',{name:'Add a stop'}).click();
    await page.getByLabel('Place name').fill('Gyeongbokgung');
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await expect(page.locator('#timeline > h3')).toHaveText('Seoul');
    await page.getByRole('button',{name:'Keep offline on this device'}).click();
    await expect(page.locator('#offline-info')).toContainText('Saved on this device');
    const url = page.url();
    await ctx.setOffline(true);
    await page.close();
    const reopened = await ctx.newPage();
    await reopened.goto(url);
    await expect(reopened.locator('#status')).toContainText('Viewing the offline copy');
    await expect(reopened.getByRole('heading',{name:'Gyeongbokgung'})).toBeVisible();
    await expect(reopened.getByRole('link',{name:'Directions in Google Maps'})).toBeHidden();
    const other = await privateContext.newPage();
    await other.goto(url);
    await other.locator('[name=destination]').fill('Seoul, updated');
    await other.getByRole('button',{name:'Save',exact:true}).click();
    await expect(other.locator('#timeline > h3')).toHaveText('Seoul, updated');
    await reopened.screenshot({path:info.outputPath('offline-en.png'),fullPage:true});
    await ctx.setOffline(false);
    await expect(reopened.locator('#timeline > h3')).toHaveText('Seoul, updated');
    await reopened.getByRole('button',{name:'Remove offline copy from this device'}).click();
    await expect(reopened.locator('#offline-info')).toContainText('Offline copy removed');
    await expect(reopened.getByRole('button',{name:'Remove offline copy from this device'})).toBeHidden();
  } finally {
    await Promise.all([ctx.close(),privateContext.close()]);
  }
});
