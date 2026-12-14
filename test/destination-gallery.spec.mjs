import {expect,test} from '@playwright/test';

async function startDomesticRecommendation(page) {
 await page.goto('/');
 await page.locator('.mode-btn[data-mode="0"]').click();
 await page.locator('.auto-type-card[data-type="domestic"]').click();
 await page.locator('#date-start').fill('2099-11-01');
 await page.locator('#date-end').fill('2099-11-02');
 await page.locator('#generate-btn').click();
}

test('purpose groups stay separate and the Korean food gallery loads real bundled media',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/suggestions',route=>route.fulfill({json:{candidates:[{
   location:{id:10,name:'부산',latitude:35.18,longitude:129.08,countryCode:'KR'},
   reason:'맛집과 명소를 각각 확인했습니다.',photoKind:'food',photoTopics:[],
   placesByPurpose:{food:[{id:'r1',name:'식당 표본',type:'restaurant'}],sightseeing:[{id:'p1',name:'명소 표본',type:'park'}]},
 }]}}));
 await startDomesticRecommendation(page);
 await page.getByRole('heading',{name:'대표 음식 사진'}).scrollIntoViewIfNeeded();
 const images=page.locator('.rec-photo-gallery img');
 await expect(images).toHaveCount(4);
 await expect.poll(()=>images.evaluateAll(items=>items.every(image=>image.complete && image.naturalWidth>0))).toBe(true);
 const foodHeading=page.getByRole('heading',{name:'유형이 확인된 음식점'});
 await expect(foodHeading.locator('..')).toContainText('식당 표본');
 await expect(foodHeading.locator('..')).not.toContainText('명소 표본');
 await expect(page.getByRole('heading',{name:'유형이 확인된 관광지'}).locator('..')).toContainText('명소 표본');
 await page.locator('.rec-card').screenshot({path:info.outputPath('purpose-food-ko.png')});
});

test('Korean recommendation has four themed photos and reroll excludes earlier destinations',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 const seen=[];
 const topics=['돼지국밥','밀면','어묵','씨앗호떡'];
 const location={id:10,name:'부산',latitude:35.17,longitude:129.07,countryCode:'KR'};
 await page.route('**/api/suggestions',route=>{
  const body=route.request().postDataJSON();
  seen.push(body);
  const initial={location,reason:'대표 먹거리',photoKind:'food',photoTopics:topics};
  return route.fulfill({json:{candidates:seen.length===1?[initial]:[initial,{location:{...location,id:11,name:'전주'},reason:'한식'}]}});
 });
 await page.route('**/api/destination-photos',route=>{
  expect(route.request().postDataJSON()).toMatchObject({kind:'food',topics,lang:'ko'});
  return route.fulfill({json:topics.map((title,index)=>({title,image:'/logo.png?fixture='+index,
   source:'https://commons.wikimedia.org/wiki/File:Fixture.jpg',license:'CC BY 4.0',author:'Fixture'}))});
 });
 await startDomesticRecommendation(page);
 await expect(page.getByRole('heading',{name:'부산',exact:true})).toBeVisible();
 await page.getByRole('heading',{name:'대표 음식 사진'}).scrollIntoViewIfNeeded();
 await expect(page.locator('.rec-photo-gallery img')).toHaveCount(4);
 await expect(page.getByRole('img',{name:'밀면'})).toBeVisible();
 await page.screenshot({path:info.outputPath('destination-gallery-ko.png'),fullPage:true});
 await page.getByRole('button',{name:'다른 여행지 추천'}).click();
 await expect(page.getByRole('heading',{name:'전주',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'부산',exact:true})).toHaveCount(0);
 expect(seen[1]).toMatchObject({exclude:['부산'],excludeLocationIds:[10],start:seen[0].start,end:seen[0].end,scope:seen[0].scope});
});
