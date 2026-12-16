export function addTripBulkDelete(container,trips,{lang,onDeleted}) {
  if (!trips.length) return;
  const ko=lang==='ko';
  const toolbar=document.createElement('div');
  toolbar.className='trip-bulk-toolbar';
  const status=document.createElement('div');
  status.setAttribute('role','status');
  const controls=trips.map(({id,name,row})=>{
    const label=document.createElement('label');
    label.className='trip-select-control';
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';
    checkbox.setAttribute('aria-label',ko?`${name} 선택`:`Select ${name}`);
    label.append(checkbox);
    row.prepend(label);
    return {id,row,checkbox};
  });
  const button=text=>{
    const control=document.createElement('button');
    control.type='button';
    control.className='secondary trip-delete-btn';
    control.textContent=text;
    toolbar.append(control);
    return control;
  };
  const selected=button(ko?'선택 삭제':'Delete selected');
  const all=button(ko?'전체 삭제':'Delete all');
  const active=()=>controls.filter(item=>item.row.parentElement===container);
  let deleting=false;
  function update() {
    const remaining=active();
    all.disabled=deleting || !remaining.length;
    selected.disabled=deleting || !remaining.some(item=>item.checkbox.checked);
  }
  async function remove(items) {
    if (deleting || !items.length || !confirm(ko
      ? `저장된 여행 ${items.length}건을 삭제하시겠습니까? 삭제한 일정은 복구할 수 없습니다.`
      : `Permanently delete ${items.length} saved itineraries?`)) return;
    deleting=true;
    update();
    const rowControls=active().flatMap(({row})=>[...row.querySelectorAll('button:not(:disabled),input:not(:disabled)')]);
    rowControls.forEach(control=>{control.disabled=true;});
    const removed=[];
    status.textContent=ko?'삭제 중…':'Deleting…';
    for (const item of items) {
      try {
        const response=await fetch(`/api/trips/${encodeURIComponent(item.id)}`,{
          method:'DELETE',signal:AbortSignal.timeout(10000),
        });
        if (!response.ok) continue;
        removed.push(item.id);
        item.row.remove();
      } catch {}
    }
    rowControls.forEach(control=>{control.disabled=false;});
    deleting=false;
    update();
    const failed=items.length-removed.length;
    status.textContent=ko
      ? `${removed.length}건 삭제${failed?` · ${failed}건 실패. 남은 일정을 다시 삭제할 수 있습니다.`:''}`
      : `${removed.length} deleted${failed?` · ${failed} failed. You can retry the remaining itineraries.`:''}`;
    onDeleted(removed);
  }
  for (const {checkbox} of controls) checkbox.addEventListener('change',update);
  selected.addEventListener('click',()=>void remove(active().filter(item=>item.checkbox.checked)));
  all.addEventListener('click',()=>void remove(active()));
  container.prepend(toolbar,status);
  update();
}
