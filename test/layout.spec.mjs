import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const desktop = [[2560,1440],[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[768,1024]];
const mobile = [[320,568],[360,800],[375,667],[390,844],[412,915],[430,932]];
const sizes = [...desktop,...mobile,...mobile.map(([w,h])=>[h,w])];

async function checkLayout(page) {
  expect(await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const problems = [];
    if (document.documentElement.scrollWidth > width) problems.push('document overflow');
    for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main button, main input, main select, main textarea, main a')) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const parent = el.closest('.panel')?.getBoundingClientRect();
      if (rect.left < (parent?.left ?? 0) - 1 || rect.right > (parent?.right ?? width) + 1) {
        problems.push(el.textContent || el.getAttribute('name') || el.tagName);
      }
      if (!['INPUT','TEXTAREA','SELECT'].includes(el.tagName) && el.clientWidth && el.scrollWidth > el.clientWidth + 1) {
        problems.push('text clipping ' + el.textContent);
      }
    }
    return problems;
  })).toEqual([]);
}

for (const [width,height] of sizes) {
  test('itinerary layout ' + width + 'x' + height, async ({ page },info) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize({width,height});
    await page.addInitScript(() => localStorage.setItem('trip-language','ko'));
    await page.goto('/planner');
    await expect(page.getByRole('heading',{name:'여행 일정',exact:true})).toBeVisible();
    await page.screenshot({path:info.outputPath('home-ko.png'),fullPage:true});
    await page.locator('[name=destination]').fill('대한민국의 긴 여행지 이름 '.repeat(8));
    await page.locator('[name=start]').fill('2027-11-01');
    await page.locator('[name=end]').fill('2027-12-15');
    await page.getByRole('button',{name:'방문 장소 추가'}).click();
    await page.getByLabel('장소 이름').fill('非常に長い場所名 ' + 'An exceptionally long restaurant name '.repeat(8));
    await page.getByLabel('메모',{exact:true}).fill('긴 주소와 상세 요청 '.repeat(70));
    await page.getByRole('button',{name:'저장',exact:true}).click();
    await expect(page.getByRole('status')).toHaveText('일정을 저장했습니다.');
    await expect(page.locator('#language')).toHaveCSS('color','rgb(20, 47, 43)');
    await checkLayout(page);
    await page.screenshot({path:info.outputPath('saved-ko.png'),fullPage:true});
    await page.getByRole('button',{name:'English'}).click();
    await expect(page.getByRole('heading',{name:'Your travel itinerary'})).toBeVisible();
    await expect(page.getByLabel('Place name')).toHaveValue(/exceptionally long/);
    await expect(page.locator('#language')).toHaveCSS('color','rgb(20, 47, 43)');
    await checkLayout(page);
    await page.getByRole('button',{name:'Create link'}).click();
    await expect(page.locator('.link > a')).toBeVisible();
    await expect(page.locator('#language')).toHaveCSS('color','rgb(20, 47, 43)');
    await checkLayout(page);
    await page.screenshot({path:info.outputPath('saved-and-share-en.png'),fullPage:true});
    if ([320,1440,1920].includes(width)) {
      const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      expect(result.violations).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

