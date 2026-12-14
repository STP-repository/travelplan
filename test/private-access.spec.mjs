import {once} from 'node:events';
import {expect,test} from '@playwright/test';
import {makePrivateAccess} from '../private-access.mjs';
import {makeCodeAccess} from '../code-access.mjs';
import {buildServer} from '../server.mjs';

test('a personal link requires the access passphrase and preserves its trip after unlock',async({page},info)=>{
 const password='browser fixture passphrase';
 const gate=makePrivateAccess({PRIVATE_ACCESS_PASSWORD:password,PRIVATE_ACCESS_ALLOW_LOOPBACK:'1'});
 const server=buildServer(':memory:',undefined,undefined,undefined,undefined,gate);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port;
 try{
   await page.setViewportSize({width:390,height:844});
   await page.addInitScript(()=>localStorage.setItem('trip-language','ko'));
   await page.goto(url + '/planner');
   await expect(page.getByRole('heading',{name:'개인 여행 서비스'})).toBeVisible();
   await page.getByLabel('접속 암호').fill('wrong');
   await page.getByRole('button',{name:'열기'}).click();
   await expect(page.getByRole('status')).toHaveText('접속 암호가 맞지 않습니다.');
   await page.screenshot({path:info.outputPath('private-login-ko.png'),fullPage:true});
   await page.getByLabel('접속 암호').fill(password);
   await page.getByRole('button',{name:'열기'}).click();
   await expect(page.getByRole('button',{name:'로그아웃'})).toBeVisible();
   await page.locator('[name=destination]').fill('서울');
   await page.locator('[name=start]').fill('2027-01-01');
   await page.locator('[name=end]').fill('2027-01-02');
   await page.getByRole('button',{name:'저장',exact:true}).click();
   await expect(page.locator('#timeline > h3')).toHaveText('서울');
   const href=page.url();
   await page.getByRole('button',{name:'로그아웃'}).click();
   await expect(page.getByRole('heading',{name:'개인 여행 서비스'})).toBeVisible();
   expect(page.url()).toBe(href);
   await page.getByLabel('접속 암호').fill(password);
   await page.getByRole('button',{name:'열기'}).click();
   await expect(page.locator('#timeline > h3')).toHaveText('서울');
   await page.getByRole('button',{name:'English'}).click();
   await expect(page.getByRole('button',{name:'Log out'})).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test('a configured admin reaches the dashboard from the planner login and can reopen the travel home',async({page},info)=>{
 const password='admin browser fixture';
 const gate=makeCodeAccess({
   TRIP_ACCESS_USERS:JSON.stringify({STP:password}),PRIVATE_ACCESS_ALLOW_LOOPBACK:'1',
 },Buffer.alloc(32,7));
 const server=buildServer(':memory:',undefined,undefined,undefined,undefined,gate);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 try {
   await page.setViewportSize({width:1440,height:900});
   await page.route('**/api/admin/**',route=>route.fulfill({json:[]}));
   await page.goto(origin+'/planner');
   await expect.poll(()=>page.locator('.access-cover').evaluate(img=>img.complete && img.naturalWidth>0)).toBe(true);
   const left=await page.locator('.access-visual').boundingBox();
   const right=await page.locator('.access-content').boundingBox();
   expect(left.x+left.width).toBeLessThanOrEqual(right.x+1);
   await page.screenshot({path:info.outputPath('desktop-login-ko.png'),fullPage:true});
   await page.getByLabel('아이디').fill('STP');
   await page.getByLabel('비밀번호').fill(password);
   await page.getByRole('button',{name:'열기'}).click();
   await expect(page).toHaveURL(origin+'/admin');
   await expect(page.getByRole('heading',{name:'관리자 대시보드'})).toBeVisible();
   await page.getByRole('link',{name:'여행 화면'}).click();
   await expect(page).toHaveURL(origin+'/?view=home');
   await page.getByRole('link',{name:'관리자 화면'}).click();
   await expect(page).toHaveURL(origin+'/admin');
 } finally {await new Promise(resolve=>server.close(resolve));}
});
