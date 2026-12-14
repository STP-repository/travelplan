let users=[], trips=[];
const byId=id=>document.getElementById(id);

function switchTab(tab){
  byId('section-users').style.display=tab==='users'?'block':'none';
  byId('section-trips').style.display=tab==='trips'?'block':'none';
  byId('tab-users').classList.toggle('active',tab==='users');
  byId('tab-trips').classList.toggle('active',tab==='trips');
}
byId('tab-users').addEventListener('click',()=>switchTab('users'));
byId('tab-trips').addEventListener('click',()=>switchTab('trips'));

byId('logout-btn').addEventListener('click',async()=>{
  await fetch('/api/private-logout',{method:'POST'});
  location.href='/';
});

function setStatus(msg){byId('status-msg').textContent=msg;}
function kb(bytes){return bytes>=1024?(bytes/1024).toFixed(1)+' KB':bytes+' B';}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function updateBulkBar(kind){
  const list=byId(kind+'-list');
  const all=list.querySelectorAll('.'+kind.slice(0,-1)+'-cb');
  const checked=list.querySelectorAll('.'+kind.slice(0,-1)+'-cb:checked');
  byId(kind+'-select-all').checked=all.length>0 && checked.length===all.length;
  byId(kind+'-select-all').indeterminate=checked.length>0 && checked.length<all.length;
  byId(kind+'-del-selected').style.display=checked.length>0?'':'none';
}

function renderUsers(){
  byId('users-count').textContent=`등록된 회원: ${users.length}명`;
  byId('users-del-all').style.display=users.length?'':'none';
  byId('users-del-selected').style.display='none';
  byId('users-select-all').checked=false;
  byId('users-select-all').indeterminate=false;
  const container=byId('users-list');
  if(!users.length){container.innerHTML='<p class="empty-msg">등록된 회원이 없습니다.</p>';return;}
  container.innerHTML=users.map(u=>`
    <div class="item-row" id="user-${esc(u.accountKey)}">
      <label class="item-cb-wrap"><input type="checkbox" class="user-cb" value="${esc(u.accountKey)}"></label>
      <div class="info"><div class="label">${esc(u.id)}</div></div>
      <button class="del-btn" data-del-user="${esc(u.accountKey)}" data-name="${esc(u.id)}">삭제</button>
    </div>`).join('');
}

function renderTrips(){
  byId('trips-count').textContent=`저장된 여행: ${trips.length}건`;
  byId('trips-del-all').style.display=trips.length?'':'none';
  byId('trips-del-selected').style.display='none';
  byId('trips-select-all').checked=false;
  byId('trips-select-all').indeterminate=false;
  const container=byId('trips-list');
  if(!trips.length){container.innerHTML='<p class="empty-msg">저장된 여행이 없습니다.</p>';return;}
  container.innerHTML=trips.map(t=>`
    <div class="item-row" id="trip-${esc(t.id)}">
      <label class="item-cb-wrap"><input type="checkbox" class="trip-cb" value="${esc(t.id)}"></label>
      <div class="info">
        <div class="label">${esc(t.destination)}</div>
        <div class="meta">${t.start} ~ ${t.end}${t.account?'':' (비회원)'}</div>
      </div>
      <button class="del-btn" data-del-trip="${esc(t.id)}" data-name="${esc(t.destination)}">삭제</button>
    </div>`).join('');
}

// 체크박스 변경 → 선택 삭제 버튼 표시 갱신
byId('users-list').addEventListener('change',e=>{
  if(!e.target.classList.contains('user-cb'))return;
  updateBulkBar('users');
});
byId('trips-list').addEventListener('change',e=>{
  if(!e.target.classList.contains('trip-cb'))return;
  updateBulkBar('trips');
});

// 전체 선택
byId('users-select-all').addEventListener('change',e=>{
  for(const cb of byId('users-list').querySelectorAll('.user-cb'))cb.checked=e.target.checked;
  updateBulkBar('users');
});
byId('trips-select-all').addEventListener('change',e=>{
  for(const cb of byId('trips-list').querySelectorAll('.trip-cb'))cb.checked=e.target.checked;
  updateBulkBar('trips');
});

// 개별 삭제
byId('users-list').addEventListener('click',async e=>{
  const btn=e.target.closest('[data-del-user]');
  if(!btn)return;
  const accountKey=btn.dataset.delUser, name=btn.dataset.name;
  if(!confirm(`"${name}" 회원을 삭제하시겠습니까?\n로그인 불가 상태가 됩니다.`))return;
  setStatus('삭제 중...');
  try{
    const r=await fetch('/api/admin/users/'+accountKey,{method:'DELETE'});
    if(!r.ok){const e=await r.json();setStatus('삭제 실패: '+(e.error??'오류'));return;}
    users=users.filter(u=>u.accountKey!==accountKey);
    byId('user-'+accountKey)?.remove();
    byId('users-count').textContent=`등록된 회원: ${users.length}명`;
    if(!users.length)byId('users-del-all').style.display='none';
    updateBulkBar('users');
    setStatus('"'+name+'" 삭제 완료.');
  }catch{setStatus('서버 오류');}
});

byId('trips-list').addEventListener('click',async e=>{
  const btn=e.target.closest('[data-del-trip]');
  if(!btn)return;
  const id=btn.dataset.delTrip, name=btn.dataset.name;
  if(!confirm(`"${name}" 여행을 삭제하시겠습니까?\n복구할 수 없습니다.`))return;
  setStatus('삭제 중...');
  try{
    const r=await fetch('/api/admin/trips/'+id,{method:'DELETE'});
    if(!r.ok){const e=await r.json();setStatus('삭제 실패: '+(e.error??'오류'));return;}
    trips=trips.filter(t=>t.id!==id);
    byId('trip-'+id)?.remove();
    byId('trips-count').textContent=`저장된 여행: ${trips.length}건`;
    if(!trips.length)byId('trips-del-all').style.display='none';
    updateBulkBar('trips');
    setStatus('"'+name+'" 삭제 완료.');
  }catch{setStatus('서버 오류');}
});

// 선택 삭제
byId('users-del-selected').addEventListener('click',async()=>{
  const checked=[...byId('users-list').querySelectorAll('.user-cb:checked')];
  if(!checked.length)return;
  const names=checked.map(cb=>users.find(u=>u.accountKey===cb.value)?.id??cb.value);
  if(!confirm(`선택한 회원 ${checked.length}명을 삭제하시겠습니까?\n${names.join(', ')}`))return;
  setStatus('삭제 중...');
  let ok=0,fail=0;
  await Promise.all(checked.map(async cb=>{
    try{
      const r=await fetch('/api/admin/users/'+cb.value,{method:'DELETE'});
      if(r.ok){users=users.filter(u=>u.accountKey!==cb.value);byId('user-'+cb.value)?.remove();ok++;}
      else fail++;
    }catch{fail++;}
  }));
  byId('users-count').textContent=`등록된 회원: ${users.length}명`;
  if(!users.length)byId('users-del-all').style.display='none';
  updateBulkBar('users');
  setStatus(fail?`${ok}명 삭제, ${fail}명 실패`:`${ok}명 삭제 완료.`);
});

byId('trips-del-selected').addEventListener('click',async()=>{
  const checked=[...byId('trips-list').querySelectorAll('.trip-cb:checked')];
  if(!checked.length)return;
  const names=checked.map(cb=>trips.find(t=>t.id===cb.value)?.destination??cb.value);
  if(!confirm(`선택한 여행 ${checked.length}건을 삭제하시겠습니까?\n복구할 수 없습니다.\n${names.join(', ')}`))return;
  setStatus('삭제 중...');
  let ok=0,fail=0;
  await Promise.all(checked.map(async cb=>{
    try{
      const r=await fetch('/api/admin/trips/'+cb.value,{method:'DELETE'});
      if(r.ok){trips=trips.filter(t=>t.id!==cb.value);byId('trip-'+cb.value)?.remove();ok++;}
      else fail++;
    }catch{fail++;}
  }));
  byId('trips-count').textContent=`저장된 여행: ${trips.length}건`;
  if(!trips.length)byId('trips-del-all').style.display='none';
  updateBulkBar('trips');
  setStatus(fail?`${ok}건 삭제, ${fail}건 실패`:`${ok}건 삭제 완료.`);
});

// 전체 삭제
byId('users-del-all').addEventListener('click',async()=>{
  if(!users.length)return;
  if(!confirm(`등록된 회원 ${users.length}명을 모두 삭제하시겠습니까?\n이 작업은 복구할 수 없습니다.`))return;
  setStatus('삭제 중...');
  const all=[...users];
  let ok=0,fail=0;
  await Promise.all(all.map(async u=>{
    try{
      const r=await fetch('/api/admin/users/'+u.accountKey,{method:'DELETE'});
      if(r.ok){users=users.filter(x=>x.accountKey!==u.accountKey);ok++;}
      else fail++;
    }catch{fail++;}
  }));
  renderUsers();
  setStatus(fail?`${ok}명 삭제, ${fail}명 실패`:`전체 ${ok}명 삭제 완료.`);
});

byId('trips-del-all').addEventListener('click',async()=>{
  if(!trips.length)return;
  if(!confirm(`저장된 여행 ${trips.length}건을 모두 삭제하시겠습니까?\n이 작업은 복구할 수 없습니다.`))return;
  setStatus('삭제 중...');
  const all=[...trips];
  let ok=0,fail=0;
  await Promise.all(all.map(async t=>{
    try{
      const r=await fetch('/api/admin/trips/'+t.id,{method:'DELETE'});
      if(r.ok){trips=trips.filter(x=>x.id!==t.id);ok++;}
      else fail++;
    }catch{fail++;}
  }));
  renderTrips();
  setStatus(fail?`${ok}건 삭제, ${fail}건 실패`:`전체 ${ok}건 삭제 완료.`);
});

async function loadAll(){
  setStatus('불러오는 중...');
  try{
    const [ur,tr,sr]=await Promise.all([
      fetch('/api/admin/users',{cache:'no-store'}),
      fetch('/api/admin/trips',{cache:'no-store'}),
      fetch('/api/admin/storage',{cache:'no-store'}),
    ]);
    if(ur.status===403||tr.status===403){setStatus('관리자 계정으로 로그인하세요.');return;}
    if(!ur.ok||!tr.ok){
      const e1=ur.ok?'':` [회원:${ur.status}]`;
      const e2=tr.ok?'':` [여행:${tr.status}]`;
      const j1=!ur.ok?await ur.json().catch(()=>({})):{};
      const j2=!tr.ok?await tr.json().catch(()=>({})):{};
      setStatus('데이터 로드 실패'+e1+(j1.error?' '+j1.error:'')+e2+(j2.error?' '+j2.error:''));
      return;
    }
    users=await ur.json();
    trips=await tr.json();
    setStatus('');
    renderUsers();
    renderTrips();
    if(sr.ok){
      const{usedBytes,limitBytes}=await sr.json();
      const pct=Math.min(100,Math.round(usedBytes/limitBytes*100));
      byId('storage-label').textContent=`${kb(usedBytes)} / ${kb(limitBytes)} (${pct}%)`;
      byId('storage-fill').style.width=pct+'%';
      byId('storage-fill').style.background=pct>=90?'#c0392b':pct>=70?'#e67e22':'#16765d';
      byId('storage-bar').style.display='block';
    }
  }catch(err){setStatus('서버에 연결할 수 없습니다. ('+err.message+')');}
}

if(sessionStorage.getItem('wta-s')){
  loadAll();
}else{
  await fetch('/api/private-logout',{method:'POST'}).catch(()=>{});
  location.replace('/');
}
