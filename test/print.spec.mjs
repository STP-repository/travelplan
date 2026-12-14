import { expect, test } from '@playwright/test';

test('print a multi-page itinerary in Korean and English', async ({page,request},info) => {
  const response = await request.post('/api/trips',{data:{
    destination:'서울 Seoul',start:'2027-01-01',end:'2027-01-02',
    stops:Array.from({length:12},(_,i)=>({
      date:i < 6 ? '2027-01-01' : '2027-01-02',
      time:String(9+i%6).padStart(2,'0') + ':30',
      name:'경복궁 Gyeongbokgung ' + (i+1),
      notes:'장소 상세 및 방문 메모. Notes for the scheduled stop.',
    })),
  }});
  expect(response.status()).toBe(201);
  const {id,key} = await response.json();
  await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
  await page.goto('/planner#'+new URLSearchParams({id,key}));
  await expect(page.locator('.stop')).toHaveCount(12);
  await page.evaluate(()=>{ window.print = () => { document.body.dataset.printCalled = 'true'; }; });
  await page.locator('#print').click();
  await expect(page.locator('body')).toHaveAttribute('data-print-called','true');
  for (const lang of ['ko','en']) {
    if (lang === 'en') await page.locator('#language').click();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await page.emulateMedia({media:'print'});
    await expect(page.locator('#editor')).toBeHidden();
    await expect(page.locator('.stop').last()).toBeVisible();
    const pdf = await page.pdf({path:info.outputPath('itinerary-'+lang+'.pdf'),preferCSSPageSize:true,printBackground:true});
    expect(pdf.subarray(0,5).toString()).toBe('%PDF-');
    await page.emulateMedia({media:'screen'});
  }
});
