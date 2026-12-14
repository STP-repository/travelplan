import {expect,test} from '@playwright/test';

test('favorite places open an editable visit in an existing itinerary',async({page})=>{
 const tripId='t'.repeat(43),place='fixture_favorite';
 await page.route('**/api/favorites',route=>route.fulfill({json:[place]}));
 await page.route('**/api/my-trips',route=>route.fulfill({json:[{id:tripId,destination:'제주 여행',start:'2099-11-01',end:'2099-11-02'}]}));
 await page.route('**/api/maps/place?*',route=>route.fulfill({json:{id:place,name:'제주 산책로',sourceKind:'osm'}}));
 await page.route('**/api/trips/'+tripId,route=>route.fulfill({json:{version:1,permission:'owner',
   data:{destination:'제주 여행',start:'2099-11-01',end:'2099-11-02',stops:[]}}}));
 await page.goto('/');
 await page.getByRole('button',{name:'찜한 장소',exact:true}).click();
 await expect(page.getByRole('heading',{name:'제주 산책로'})).toBeVisible();
 await page.getByRole('combobox',{name:'여행 일정을 선택하세요'}).selectOption(tripId);
 await page.getByRole('button',{name:'여행 일정에 추가'}).click();
 await expect(page.locator('.entry [data-field=name]')).toHaveValue('제주 산책로');
 await expect(page.locator('.entry [data-field=time]')).toHaveValue('');
 await expect(page.locator('#status')).toContainText('날짜와 시간을 확인');
});
