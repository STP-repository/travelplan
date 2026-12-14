import {expect,test} from '@playwright/test';
import jsQR from 'jsqr';
import {PNG} from 'pngjs';

test('decode a share QR, open it in a separate session and manage permissions after reload',async({page,browser,baseURL},info)=>{
 test.setTimeout(40000);
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('trip-language','en'));
 await page.goto('/planner');
 await page.locator('[name=destination]').fill('Seoul');
 await page.locator('[name=start]').fill('2027-06-01');
 await page.locator('[name=end]').fill('2027-06-02');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.locator('[name=mode]').selectOption('edit');
 await page.getByRole('button',{name:'Create link'}).click();
 const share=page.locator('.link > a');
 await expect(share).toBeVisible();
 const invite=await share.getAttribute('href');
 await page.getByRole('button',{name:'Show share QR code'}).click();
 const qr=page.getByRole('img',{name:'Show share QR code'});
 await expect(qr).toBeVisible();
 const png=PNG.sync.read(Buffer.from((await qr.getAttribute('src')).split(',')[1],'base64'));
 const decoded=jsQR(new Uint8ClampedArray(png.data),png.width,png.height);
 expect(decoded?.data).toBe(invite);
 const file=page.waitForEvent('download');
 await page.getByRole('link',{name:'Save QR image'}).click();
 expect((await file).suggestedFilename()).toBe('world-trip-share.png');
 await page.screenshot({path:info.outputPath('share-qr-en.png'),fullPage:true});
 const recipient=await browser.newContext({baseURL,viewport:{width:390,height:844},locale:'en'});
 await recipient.addInitScript(()=>localStorage.setItem('trip-language','en'));
 try {
   const visitor=await recipient.newPage();
   await visitor.goto(decoded.data);
   await expect(visitor.getByRole('heading',{name:'Edit itinerary'})).toBeVisible();
   await page.reload();
   const manager=page.locator('#managed-shares');
   await manager.getByRole('combobox').selectOption('snapshot');
   await manager.getByRole('button',{name:'Save link permissions'}).click();
   await expect(page.locator('#status')).toHaveText('Link permissions updated.');
   await expect(visitor.getByRole('heading',{name:'Edit itinerary'})).toBeHidden({timeout:18000});
   await expect(visitor.locator('#status')).toContainText('view access');
   await manager.getByRole('button',{name:'Revoke link'}).click();
   await expect(page.locator('#status')).toHaveText('Link revoked.');
   await visitor.reload();
   await expect(visitor.locator('#status')).toContainText('unavailable');
 } finally { await recipient.close(); }
});
