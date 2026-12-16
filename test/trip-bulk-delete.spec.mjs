import {expect,test} from '@playwright/test';

test('bulk deletion keeps unselected and failed itineraries until explicitly retried',async({page})=>{
  const rows=['부산','제주','서울'].map((destination,index)=>({
    id:String(index+1),destination,start:'2027-01-01',end:'2027-01-02',
  }));
  const deleted=[];
  let failSeoul=true;
  await page.route('**/api/private-status',route=>route.fulfill({json:{enabled:true,username:'test'}}));
  await page.route('**/api/my-trips',route=>route.fulfill({json:rows.filter(row=>!deleted.includes(row.id))}));
  await page.route('**/api/trips/*',async route=>{
    const id=new URL(route.request().url()).pathname.split('/').at(-1);
    expect(route.request().method()).toBe('DELETE');
    if (id==='3' && failSeoul) return route.fulfill({status:503});
    deleted.push(id);
    return route.fulfill({json:{ok:true}});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'전체 보기',exact:true}).click();
  const list=page.locator('#mytrips-list');
  const selected=list.getByRole('button',{name:'선택 삭제',exact:true});
  const all=list.getByRole('button',{name:'전체 삭제',exact:true});
  await expect(selected).toBeDisabled();
  await list.getByRole('checkbox',{name:'부산 선택'}).check();
  page.once('dialog',dialog=>dialog.dismiss());
  await selected.click();
  await expect(list.getByRole('checkbox')).toHaveCount(3);
  expect(deleted).toEqual([]);
  page.once('dialog',dialog=>dialog.accept());
  await selected.click();
  await expect(list.getByRole('checkbox')).toHaveCount(2);
  expect(deleted).toEqual(['1']);
  page.once('dialog',dialog=>dialog.accept());
  await all.click();
  await expect(list.getByRole('status')).toContainText('1건 실패');
  await expect(list.getByRole('checkbox',{name:'서울 선택'})).toBeVisible();
  failSeoul=false;
  page.once('dialog',dialog=>dialog.accept());
  await all.click();
  await expect(list.getByText('저장된 여행 일정이 없습니다.')).toBeVisible();
  expect(deleted).toEqual(['1','2','3']);
});
