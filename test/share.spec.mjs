import { expect, test } from '@playwright/test';

test('owner, viewer, snapshot and editor in separate browser sessions', async ({browser,baseURL}, info) => {
  const owner = await browser.newContext({baseURL,viewport:{width:1366,height:768},locale:'en'});
  const mobile = await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'en'});
  const editor = await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ko'});
  await Promise.all([owner,mobile].map(context=>context.addInitScript(()=>localStorage.setItem('trip-language','en'))));
  try {
    const page = await owner.newPage();
    await page.goto('/planner');
    await page.locator('[name=destination]').fill('서울 Seoul');
    await page.locator('[name=start]').fill('2027-11-01');
    await page.locator('[name=end]').fill('2027-11-02');
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await expect(page.getByRole('status')).toHaveText('Itinerary saved.');
    let count = 0;
    async function link(mode) {
      await page.locator('[name=mode]').selectOption(mode);
      await page.getByRole('button',{name:'Create link'}).click();
      await expect(page.locator('.link > a')).toHaveCount(++count);
      const selector = page.locator('.link > a').last();
      await expect(selector).toBeVisible();
      return selector.getAttribute('href');
    }
    const live = await link('view');
    const snapshot = await link('snapshot');
    const invite = await link('edit');
    for (const href of [live,snapshot,invite]) expect(new URL(href).pathname).toBe('/planner');
    expect(new Set([live,snapshot,invite]).size).toBe(3);
    const viewer = await mobile.newPage();
    await viewer.goto(live);
    await expect(viewer.getByRole('status')).toHaveText('This link grants view access.');
    await expect(viewer.getByRole('heading',{name:'Edit itinerary'})).toBeHidden();
    const legacy = new URL(live);
    legacy.pathname = '/';
    await viewer.goto(legacy.href);
    await expect(viewer).toHaveURL(live);
    await expect(viewer.locator('#timeline h3')).toHaveText('서울 Seoul');
    const frozen = await mobile.newPage();
    await frozen.goto(snapshot);
    await expect(frozen.locator('#timeline h3')).toHaveText('서울 Seoul');
    const collaborator = await editor.newPage();
    await collaborator.goto(invite);
    await expect(collaborator.getByRole('heading',{name:'일정 편집'})).toBeVisible();
    await collaborator.locator('[name=destination]').fill('부산 Busan');
    await collaborator.getByRole('button',{name:'저장',exact:true}).click();
    await expect(collaborator.getByRole('status')).toHaveText('일정을 저장했습니다.');
    await expect(viewer.locator('#timeline h3')).toHaveText('부산 Busan',{timeout:20000});
    await frozen.reload();
    await expect(frozen.locator('#timeline h3')).toHaveText('서울 Seoul');
    await viewer.screenshot({path:info.outputPath('viewer-en.png'),fullPage:true});
    await collaborator.screenshot({path:info.outputPath('collaborator-ko.png'),fullPage:true});
    await page.getByRole('button',{name:'Revoke link'}).first().click();
    await viewer.reload();
    await expect(viewer.getByRole('status')).toContainText('unavailable');
  } finally {
    await Promise.all([owner.close(),mobile.close(),editor.close()]);
  }
});

