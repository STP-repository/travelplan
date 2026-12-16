import { choicesForSlot, groupsForSlot, dayModes, dayStyles, isCalendarDate, meals, parseDayProfile, scheduledChoices, slotLabels, slotNames,summarizeJourneyQuality } from './day-preferences.js';

const dayMs=86400000;
const pageSize=7;
const defaultSlot=()=>({kind:'auto',choices:[],first:'',last:'',fixed:false});
const defaultDay=date=>({date,first:'',last:'',mode:'',style:'',limit:0,preferences:'',slots:{}});
const modeLabels={WALK:'walk',DRIVE:'drive',BICYCLE:'cycle',TRANSIT:'transit'};

export function initMultiDay(ui) {
  const {byId,node,button,translated,t,form,provider,getLang,onDirty,readLocation,existingDate,existingIds,placeCard,accept}=ui;
  const editor=byId('multi-day-editor');
  const results=byId('multi-results');
  const status=byId('multi-status');
  const dates=byId('multi-dates');
  const slotTable=byId('multi-slot-table');
  const generate=byId('multi-generate');
  const applyButton=byId('multi-apply');
  const cancel=byId('multi-cancel');
  const labelled=label=>label[getLang()==='ko'?0:1];
  const profileMap=new Map();
  const selected=new Set();
  let journeyKind='general';
  const tripDesigns=new Map();
  const previews=new Map();
  let active;
  let copied;
  let pageIndex=0;
  let running;

  function message(key) {
    status.replaceChildren(...(key?[translated('p',key)]:[]));
  }
  function range() {
    const {start,end}=form.elements;
    const a=start.value,b=end.value;
    return isCalendarDate(a) && isCalendarDate(b) && a<=b ? {a,b,count:(Date.parse(b)-Date.parse(a))/dayMs+1} : null;
  }
  const dateAt=(start,index)=>new Date(Date.parse(start)+index*dayMs).toISOString().slice(0,10);
  const printable=value=>new Intl.DateTimeFormat(getLang(),{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
  const locationKey=()=>JSON.stringify(readLocation() ?? null);
  function profile(date) {
    if (!profileMap.has(date)) profileMap.set(date,defaultDay(date));
    return profileMap.get(date);
  }
  function saveDate() {
    onDirty();
  }
  function labelInput(parent,key,type,value,change,options=[]) {
    const label=node('label');
    const field=node(type==='select'?'select': type==='textarea'?'textarea':'input');
    if (field.tagName==='INPUT') field.type=type;
    for (const [value,title] of options) {
      const option=node('option',title);
      option.value=value;
      field.append(option);
    }
    field.value=value;
    field.addEventListener('input',()=>change(field.value));
    label.append(translated('span',key),field);
    parent.append(label);
    return field;
  }
  function showSlots(day) {
    const area=node('div');
    area.className='day-slots';
    for (const slot of slotNames) {
      const rule=day.slots[slot] ?? defaultSlot();
      function keepRule() { day.slots[slot]=rule; saveDate(); }
      const panel=node('details');
      panel.className='day-slot';
      panel.dataset.slot=slot;
      const summary=node('summary',labelled(slotLabels[slot]));
      panel.append(summary);
      const options=['auto','select','skip',...(meals.includes(slot)?[]:['free','transit'])];
      const kind=labelInput(panel,'multiSlotRule','select',rule.kind,value=>{
        rule.kind=value;
        choicesContainer.hidden=value!=='select';
        if(value==='select' && !rule.choices.length){
          const first=choicesContainer.querySelector('.multi-group');
          if(first) first.open=true;
        }
        slots.hidden=value==='skip';
        keepRule();
      },options.map(value=>[value,t('multiRule_'+value)]));
      kind.className='multi-kind';
      const slots=node('div');
      slots.className='multi-window';
      slots.hidden=rule.kind==='skip';
      labelInput(slots,'multiSlotFrom','time',rule.first,value=>{rule.first=value;keepRule();});
      labelInput(slots,'multiSlotUntil','time',rule.last,value=>{rule.last=value;keepRule();});
      const hold=node('label');
      hold.className='multi-check';
      const fixed=node('input');
      fixed.type='checkbox';
      fixed.checked=rule.fixed;
      fixed.addEventListener('change',()=>{rule.fixed=fixed.checked;keepRule();});
      hold.append(fixed,translated('span','multiFixed'));
      slots.append(hold);
      panel.append(slots);
      const choiceMap=choicesForSlot(slot);
      const groups=groupsForSlot(slot);

      // R14.3 — search input, clear button, and selection count
      const choicesContainer=node('div');
      choicesContainer.hidden=rule.kind!=='select';
      choicesContainer.className='multi-choices-container';

      const choicesHead=node('div');
      choicesHead.className='multi-choices-head';
      const searchInput=node('input');
      searchInput.type='search';
      searchInput.placeholder=t('multiSearch');
      searchInput.setAttribute('aria-label',t('multiSearch'));
      searchInput.className='multi-search';
      const clearBtn=node('button',t('multiClearChoices'));
      clearBtn.type='button';
      clearBtn.className='multi-clear-btn';
      const countSpan=node('span');
      countSpan.className='multi-count';
      choicesHead.append(searchInput,clearBtn,countSpan);
      choicesContainer.append(choicesHead);

      const allCheckboxes=[];

      function updateCount(){
        const n=rule.choices.length;
        countSpan.textContent=n ? t('multiSelected').replace('{n}',String(n)) : '';
        clearBtn.disabled=!n;
      }

      function applySearch(){
        const q=searchInput.value.trim().toLowerCase();
        for(const cb of allCheckboxes){
          const text=cb.closest('label')?.textContent.toLowerCase() ?? '';
          const match=!q || text.includes(q);
          cb.closest('label').hidden=!match;
        }
        // hide empty group sections
        for(const section of choicesContainer.querySelectorAll('.multi-group')){
          const anyVisible=[...section.querySelectorAll('label')].some(l=>!l.hidden);
          section.hidden=!anyVisible;
        }
      }

      searchInput.addEventListener('input',applySearch);
      clearBtn.addEventListener('click',()=>{
        for(const cb of allCheckboxes) cb.checked=false;
        rule.choices=[];
        keepRule();
        updateCount();
      });

      // R14.3 — group sections with expand/collapse
      for(const group of groups){
        const groupSection=node('details');
        groupSection.className='multi-group';
        groupSection.open=group.keys.some(k=>rule.choices.includes(k));
        const groupSummary=node('summary',labelled(group.label));
        groupSection.append(groupSummary);

        for(const key of group.keys){
          const languages=choiceMap[key];
          if(!languages) continue;
          const label=node('label');
          label.className='multi-check';
          const checkbox=node('input');
          checkbox.type='checkbox';
          checkbox.value=key;
          checkbox.checked=rule.choices.includes(key);
          checkbox.addEventListener('change',()=>{
            rule.choices=checkbox.checked ? [...rule.choices,key] : rule.choices.filter(x=>x!==key);
            keepRule();
            updateCount();
          });
          label.append(checkbox,node('span',labelled(languages)));
          groupSection.append(label);
          allCheckboxes.push(checkbox);
        }
        choicesContainer.append(groupSection);
      }

      updateCount();
      panel.append(choicesContainer);
      area.append(panel);
    }
    return area;
  }
  function renderEditor() {
    editor.replaceChildren();
    if (!active) return;
    const day=profile(active);
    const panel=node('div');
    panel.className='multi-card';
    const select=node('label');
    select.className='multi-check';
    const check=node('input');
    check.type='checkbox';
    check.checked=selected.has(day.date);
    check.addEventListener('change',()=>{if(check.checked)selected.add(day.date);else selected.delete(day.date);});
    select.append(check,translated('span','multiInclude'));
    panel.append(node('h3',printable(day.date)),select);
    const window=node('div');
    window.className='dates';
    labelInput(window,'draftFirst','time',day.first,value=>{day.first=value;saveDate();});
    labelInput(window,'draftLast','time',day.last,value=>{day.last=value;saveDate();});
    panel.append(window);
    const settings=node('div');
    settings.className='multi-settings';
    labelInput(settings,'draftMode','select',day.mode,value=>{day.mode=value;saveDate();},
      [['',t('draftChooseMode')],...dayModes.map(mode=>[mode,t(modeLabels[mode])])]);
    labelInput(settings,'multiStyle','select',day.style,value=>{day.style=value;saveDate();},
      [['',t('multiRule_auto')],...Object.entries(dayStyles).map(([id,labels])=>[id,labelled(labels)])]);
    const count=labelInput(settings,'draftMaximum','number',day.limit||'',value=>{day.limit=Number(value);saveDate();});
    count.min='1';count.max='5';
    const notes=labelInput(settings,'draftPreferences','textarea',day.preferences,value=>{day.preferences=value;saveDate();});
    notes.maxLength=1200;
    const controls=node('div');
    controls.className='actions';
    controls.append(button('multiCopy',()=>{copied=structuredClone(day);paste.disabled=false;message('multiCopied');}));
    const paste=button('multiPaste',()=>{
      if (!copied) return;
      profileMap.set(day.date,{...structuredClone(copied),date:day.date});
      saveDate();
      renderEditor();
    });
    paste.disabled=!copied;
    const copyAll=button('multiCopySelected',()=>{
      for(const date of selected) if(date!==day.date) profileMap.set(date,{...structuredClone(day),date});
      saveDate();
      message('multiCopied');
    });
    controls.append(paste,copyAll,button('multiReset',()=>{
      profileMap.set(day.date,defaultDay(day.date));selected.delete(day.date);previews.delete(day.date);
      saveDate();renderEditor();renderPreviews();
    }));
    panel.append(settings,showSlots(day),controls);
    editor.append(panel);
  }
  function renderTable() {
    slotTable.replaceChildren();
    const valid=range();
    if (!valid || !byId('multi-day').open) return;
    const tbl=node('table');
    tbl.className='multi-day-tbl';
    const thead=node('thead');
    const hrow=node('tr');
    const th0=node('th');
    th0.className='multi-tbl-lh';
    hrow.append(th0);
    const start=pageIndex*pageSize;
    const end=Math.min(start+pageSize,valid.count);
    for(let i=start;i<end;i++){
      const value=dateAt(valid.a,i);
      const th=node('th');
      th.scope='col';
      const btn=node('button',printable(value));
      btn.type='button';
      btn.setAttribute('aria-pressed',String(value===active));
      if(selected.has(value)) btn.dataset.selected='true';
      btn.addEventListener('click',()=>{active=value;renderDates();});
      th.append(btn);
      hrow.append(th);
    }
    thead.append(hrow);
    tbl.append(thead);
    const tbody=node('tbody');
    for(const slot of slotNames){
      const tr=node('tr');
      const th=node('th');
      th.scope='row';
      th.className='multi-tbl-lh';
      th.textContent=labelled(slotLabels[slot]);
      tr.append(th);
      for(let i=start;i<end;i++){
        const value=dateAt(valid.a,i);
        const day=profile(value);
        const td=node('td');
        if(value===active) td.className='multi-tbl-active';
        const opts=['auto','select','skip',...(meals.includes(slot)?[]:['free','transit'])];
        const sel=node('select');
        sel.setAttribute('aria-label',labelled(slotLabels[slot])+': '+printable(value));
        for(const opt of opts){
          const o=node('option',t('multiRule_'+opt));
          o.value=opt;
          sel.append(o);
        }
        sel.value=(day.slots[slot]??defaultSlot()).kind;
        const badge=node('span');
        badge.className='multi-tbl-count';
        const refreshBadge=()=>{
          const r=day.slots[slot];
          const n=r&&r.choices&&r.choices.length;
          badge.textContent=n&&r.kind==='select'?'('+n+')':'';
        };
        refreshBadge();
        sel.addEventListener('change',()=>{
          if(!day.slots[slot]) day.slots[slot]=defaultSlot();
          day.slots[slot].kind=sel.value;
          saveDate();
          refreshBadge();
          if(active===value) renderEditor();
        });
        td.addEventListener('click',e=>{if(e.target===td){active=value;renderDates();}});
        td.append(sel,badge);
        tr.append(td);
      }
      tbody.append(tr);
    }
    tbl.append(tbody);
    slotTable.append(tbl);
  }
  function renderDates() {
    const valid=range();
    dates.replaceChildren();
    dates.setAttribute('aria-label',t('multiTitle'));
    byId('multi-prev').disabled=!valid || pageIndex===0;
    byId('multi-next').disabled=!valid || (pageIndex+1)*pageSize>=valid.count;
    if (!valid) {active=undefined;renderEditor();slotTable.replaceChildren();return;}
    if (!active || active<valid.a || active>valid.b) active=valid.a;
    const start=pageIndex*pageSize;
    for(let i=start;i<Math.min(start+pageSize,valid.count);i++){
      const value=dateAt(valid.a,i);
      const item=node('button',printable(value));
      item.type='button';
      item.setAttribute('aria-pressed',String(value===active));
      item.setAttribute('aria-label',(selected.has(value)?'✓ ':'')+printable(value));
      item.dataset.date=value;
      item.dataset.selected=String(selected.has(value));
      item.addEventListener('click',()=>{
        active=value;
        renderDates();
        dates.querySelector('[aria-pressed="true"]')?.focus();
      });
      dates.append(item);
    }
    renderEditor();
    renderTable();
  }
  function selectAllDates(select) {
    const valid=range();
    if (!valid) return;
    if (select) for(let i=0;i<valid.count;i++) selected.add(dateAt(valid.a,i));
    else selected.clear();
    renderDates();
  }
  function renderPreviews() {
    results.replaceChildren();
    const valid=range();
    const checks=[...previews].filter(([,entry])=>entry.signature===locationKey() && entry.result?.quality);
    if (valid && checks.length) {
      const ko=getLang()==='ko';
      const overall=summarizeJourneyQuality({start:valid.a,end:valid.b,
        days:checks.map(([date,{result}])=>({date,quality:result.quality})),
        savedDates:ui.getSavedDates?.() ?? [],
        budget:ui.getBudgetStatus?.(checks.filter(([,entry])=>entry.replacement!==undefined && entry.result.visits.length).map(([date])=>date))});
      const labels=ko?['전체 날짜','출발·귀가','장소 좌표','시간과 이동','영업시간','필수·제외 조건','유형별 활동','식사·활동 균형','예산']:
        ['All dates','Departure and return','Place coordinates','Timing and transfers','Opening hours','Requirements and exclusions','Required activities','Meals and activities','Budget'];
      const states=ko?{pass:'통과',fail:'미충족',unverified:'미확인',not_applicable:'해당 없음'}:
        {pass:'Passed',fail:'Unmet',unverified:'Unverified',not_applicable:'Not applicable'};
      const details=node('details');
      const list=node('ul');
      details.append(node('summary',ko?'전체 여행 품질 검사':'Whole itinerary checks'),list);
      for(const [index,state] of Object.values(overall).entries()) list.append(node('li',labels[index]+' · '+states[state]));
      results.append(details);
    }
    for(const [date,entry] of [...previews].sort(([a],[b])=>a.localeCompare(b))){
      const panel=node('section');
      panel.className='multi-card';
      panel.dataset.previewDate=date;
      panel.append(node('h3',printable(date)));
      if (entry.phase?.focus) panel.append(node('p',entry.phase.focus));
      if (entry.designUnavailable) panel.append(node('p',getLang()==='ko'?'전체 여행 설계를 확인하지 못해 이날의 부분 초안을 표시합니다.':'Trip-wide planning was unavailable. This day is a partial draft.'));
      if (entry.replacement!==undefined) panel.append(translated('p','multiReplaceReview'));
      else if (entry.occupiedSignature!==undefined) panel.append(translated('p','multiFillReview'));
      if(entry.error) panel.append(translated('p',entry.error));
      else {
        const quality=Object.entries(entry.result.quality ?? {}).filter(([,state])=>state==='fail' || state==='unverified');
        const reviewNeeded=quality.length || entry.result.unresolved?.length || entry.result.warnings.some(issue=>['draftPlaceError','draftNoPlace','dayUnmetSlot','draftNoTransfer','draftExistingTransferUnknown','mapsBusy','draftLodgingPending','draftLodgingMissing'].includes(issue.key));
        if (reviewNeeded) panel.append(node('p',getLang()==='ko'?'부분 일정 · 장소 또는 이동 경로 확인 필요':'Partial itinerary · Some places or routes need verification'));
        if (quality.length) {
          const ko=getLang()==='ko';
          const names=ko?['일정 존재','출발·귀가','장소 좌표','시간과 이동','영업시간','제외 조건','유형별 필수 활동','식사·관광 균형','예산']:
            ['Planned stops','Departure and return','Place coordinates','Timing and transfers','Opening hours','Exclusions','Required activities','Meals and sightseeing','Budget'];
          const checks=node('details');
          const list=node('ul');
          checks.append(node('summary',ko?'일정 확인 항목':'Itinerary checks'),list);
          for (const [key,state] of quality) list.append(node('li',names[Number(key.slice(2))-1]+' · '+
            (state==='fail'?(ko?'조건 미충족':'Requirement unmet'):(ko?'미확인':'Unverified'))));
          panel.append(checks);
        }
        const activities=entry.result.activities ?? [];
        if (entry.result.access?.length) {
          const access=node('details');
          access.append(node('summary',getLang()==='ko'?'주변 역·터미널·선착장 · 운행 미확인':'Nearby stations and terminals · Services unverified'));
          for (const stop of entry.result.access) {
            const link=node('a',stop.name);link.href=stop.source;link.target='_blank';link.rel='noopener';
            access.append(link,node('br'));
          }
          panel.append(access);
        }
        if(entry.result.trail){
          const ko=getLang()==='ko';
          const {entrance,water,walk}=entry.result.trail;
          const details=node('details');
          details.append(node('summary',ko?'백패킹 도보 접근과 식수':'Backpacking walking access and water'));
          for(const place of [entrance,water].filter(Boolean)){
            const info=node('p');
            const link=node('a',place.name);
            link.href=place.source;link.target='_blank';link.rel='noopener';
            info.append(link);
            if(Number.isFinite(place.elevationMeters))info.append(' · '+place.elevationMeters+' m');
            details.append(info);
          }
          if(walk) details.append(node('p',(ko?'등산로 입구에서 야영장까지 지도상 도보 경로':'Mapped walk from trailhead to campsite')+
            ' · '+(walk.distanceMeters/1000).toFixed(1)+' km · '+Math.ceil(walk.seconds/60)+(ko?'분':' min')));
          details.append(node('p',ko?'야영 허용, 통제 여부, 식수 이용 가능 여부 및 하산 경로는 방문 전에 확인하세요.':
            'Confirm camping permission, access restrictions, water availability, and the descent route before visiting.'));
          panel.append(details);
        }
        const timedCards=[];
        if (!entry.result.visits.length && !activities.length) panel.append(translated('p','draftEmpty'));
        for(const visit of entry.result.visits){
          const card=placeCard(visit.place);
          ui.previewPhoto?.(visit.place,card);
          card.prepend(node('p',(visit.slot ? labelled(slotLabels[visit.slot])+' · ' : '')+visit.time+' – '+visit.endTime),
            translated('p',visit.hours));
          if(visit.place.stale)card.append(node('p',getLang()==='ko'?'이전 장소 조회 결과 · 영업 정보 미확인':'Earlier lookup result · Opening information unverified'));
          if (visit.protection) card.append(translated('p',visit.protection));
          if (visit.transfer) {
            const number=new Intl.NumberFormat(getLang(),{maximumFractionDigits:1});
            card.append(node('p',number.format(visit.transfer.distanceMeters/1000)+' km · '+
              number.format(visit.transfer.seconds/60)+' '+t('minutes')));
            for(const warning of visit.transfer.warnings ?? []) card.append(node('p',warning));
          }
          timedCards.push({time:visit.time,card});
        }
        for (const activity of activities) {
          const card=node('div');card.className='provider-result';
          card.append(node('p',`${activity.time} – ${activity.endTime}`),node('strong',activity.name));
          if (activity.location) card.append(node('p',activity.location));
          timedCards.push({time:activity.time,card});
        }
        panel.append(...timedCards.sort((a,b)=>a.time.localeCompare(b.time)).map(entry=>entry.card));
        if (entry.result.lodging?.length) {
          const lodging=node('details');
          lodging.append(node('summary',getLang()==='ko'?'숙소 후보 보기':'View lodging candidates'));
          for (const place of entry.result.lodging) {
            const card=placeCard(place);
            ui.previewPhoto?.(place,card);
            if (place.website && /^https?:\/\//i.test(place.website)) {
              const link=node('a',getLang()==='ko'?'숙소 웹사이트':'Lodging website');
              link.href=place.website;link.target='_blank';link.rel='noopener';
              card.append(link);
            }
            const inputs=['체크인 시작','체크인 종료','체크아웃 시작','체크아웃 종료'].map((ko,index)=>{
              const label=node('label',getLang()==='ko'?ko:['Check-in start','Check-in end','Checkout start','Checkout end'][index]);
              const input=node('input');input.type='time';
              label.append(input);card.append(label);return input;
            });
            const feedback=node('p');
            feedback.setAttribute('role','status');
            const select=node('button',getLang()==='ko'?'숙소를 일정에 추가':'Add lodging to itinerary');
            select.type='button';
            select.addEventListener('click',()=>{
              if(running)return;
              const valid=range();
              const [time,endTime,outTime,outEnd]=inputs.map(input=>input.value);
              const checkIn={date,time,endTime,activityKind:'lodging_checkin'};
              const checkOut={date:valid?.b,time:outTime,endTime:outEnd,activityKind:'lodging_checkout'};
              if(!valid || date!==valid.a || valid.a===valid.b || entry.signature!==locationKey() ||
                !time || !endTime || !outTime || !outEnd || time>=endTime || outTime>=outEnd ||
                !ui.addLodging?.(place,checkIn,checkOut)){
                feedback.textContent=getLang()==='ko'?'시간 범위와 기존 일정 또는 숙소 중복을 확인해 주세요.':'Check the times, existing stops, and lodging already added.';
                return;
              }
              byId('multi-replace-existing').checked=false;
              renderDates();
              generate.click();
            });
            card.append(select,feedback);
            lodging.append(card);
          }
          panel.append(lodging);
        }
        const warnings=entry.result.warnings;
        if(entry.result.lodgingState && entry.result.lodgingState.status!=='selected') {
          const labels=getLang()==='ko'?{lodging_checkin:'숙소 체크인',lodging_checkout:'숙소 체크아웃',lodging_return:'숙소 복귀'}:
            {lodging_checkin:'Check-in',lodging_checkout:'Checkout',lodging_return:'Return to lodging'};
          panel.append(node('p',labels[entry.result.lodgingState.kind]+' · '+(getLang()==='ko'?'미확정':'Unconfirmed')));
        }
        for(const slot of entry.result.unresolved ?? []) {
          const label=slot.slot?labelled(slotLabels[slot.slot]):getLang()==='ko'?'이동':'Travel';
          panel.append(node('p',[slot.time,slot.endTime,label,getLang()==='ko'?'미확정':'Unconfirmed'].filter(Boolean).join(' · ')));
        }
        const missing=warnings.filter(issue=>['draftPlaceError','draftNoPlace','dayUnmetSlot'].includes(issue.key));
        if (missing.length) {
          const review=node('details');
          const slots=[...new Set(missing.map(issue=>issue.slot?labelled(slotLabels[issue.slot]):issue.time).filter(Boolean))];
          review.append(node('summary',getLang()==='ko'?'장소를 확인하지 못한 활동':'Activities without a verified place'),
            node('p',slots.join(' · ')),node('p',getLang()==='ko'?'해당 날짜의 시간이나 활동 조건을 조정해 이 날짜만 다시 조회할 수 있습니다.':'Adjust the time or activity and search again for this date.'));
          panel.append(review);
        }
        for(const issue of warnings.filter(issue=>!missing.includes(issue))){
          const line=node('p');
          if (issue.slot) line.append(node('strong',labelled(slotLabels[issue.slot])+' · '));
          if (issue.time) line.append(node('span',issue.time+' · '));
          line.append(translated('span',issue.key));
          panel.append(line);
        }
        for (const pending of entry.result.unverified ?? []) {
          const item=node('div');
          item.className='provider-result';
          const flag=pending.check ?? 'draftUnverifiedHours';
          item.append(node('strong',pending.place.name),node('p',pending.time+' – '+pending.endTime),translated('p',flag));
          const url=pending.place.website || pending.place.source;
          if (url && /^https:\/\//i.test(url)) {
            const link=translated('a','draftCheckPlace');
            link.href=url;
            link.target='_blank';
            link.rel='noopener';
            item.append(link);
          }
          if (!entry.result.visits.length) item.append(button('draftUseUnverified',()=>{
            const valid=range();
            if(!valid || date<valid.a || date>valid.b || entry.signature!==locationKey() ||
              JSON.stringify(parseDayProfile(profile(date),{complete:true}))!==entry.day ||
              existingIds().includes(pending.place.id) || ui.overlapsVisit(pending) ||
              entry.result.visits.some(visit=>visit.time<pending.endTime && pending.time<visit.endTime)) {
              message('draftChanged');
              return;
            }
            accept(pending,t(flag));
            entry.result.unverified=entry.result.unverified.filter(candidate=>candidate!==pending);
            onDirty();
            renderPreviews();
            message('draftAdded');
          }));
          panel.append(item);
        }
      }
      results.append(panel);
    }
    applyButton.hidden=![...previews.values()].some(entry=>entry.result?.visits.length || entry.result?.activities?.length);
    ui.onPreview?.([...previews.values()].flatMap(entry=>entry.result?.visits ?? []));
  }
  byId('multi-select-all').addEventListener('click',()=>selectAllDates(true));
  byId('multi-deselect-all').addEventListener('click',()=>selectAllDates(false));
  byId('multi-prev').addEventListener('click',()=>move(-1));
  byId('multi-next').addEventListener('click',()=>move(1));
  function move(direction) {
    const valid=range();
    if(!valid)return;
    pageIndex+=direction;
    active=dateAt(valid.a,pageIndex*pageSize);
    renderDates();
  }
  for(const input of [form.elements.start,form.elements.end])input.addEventListener('input',()=>{
    const valid=range();
    if (valid && active>=valid.a && active<=valid.b) pageIndex=Math.floor((Date.parse(active)-Date.parse(valid.a))/dayMs/pageSize);
    else pageIndex=0;
    renderDates();
  });
  byId('multi-day').addEventListener('toggle',()=>{ if (byId('multi-day').open) renderDates(); });
  generate.addEventListener('click',async()=>{
    if (running) return;
    const valid=range(),location=readLocation();
    const days=[...selected].filter(date=>valid && valid.a<=date && date<=valid.b).sort();
    if (!location || !days.length) return message('multiNeedDays');
    const filter=[...existingIds()];
    const replaceExisting=byId('multi-replace-existing').checked;
    const signature=locationKey();
    const signalController=running=new AbortController();
    const requestStarted=performance.now();
    let firstResult=false;
    generate.disabled=true;cancel.hidden=false;
    try {
      const origin=ui.getOrigin?.();
      const context=ui.getJourneyContext?.() ?? {};
      const journey={start:valid.a,end:valid.b,kind:journeyKind,...(origin?{origin}:{}),
        ...(context.accommodation?{accommodation:context.accommodation}:{}),
        ...(context.departureTime?{departureTime:context.departureTime}:{}),
        ...(context.returnTime?{returnTime:context.returnTime}:{}),
        ...(context.maxTravelHours?{maxTravelHours:context.maxTravelHours}:{}),
        ...(context.travelMode?{travelMode:context.travelMode}:{}),
        ...(context.mustVisit?{mustVisit:context.mustVisit}:{}),
        ...(context.exclude?{exclude:context.exclude}:{})};
      const historyKey=JSON.stringify([location.latitude,location.longitude,journey.start,journey.end]);
      let recentPlaces=[];
      try {
        const saved=JSON.parse(sessionStorage.getItem('dh-recent-draft'));
        if (saved?.key===historyKey && Array.isArray(saved.places)) recentPlaces=saved.places;
      } catch {}
      const generatedPlaces=[];
      const tripPreferences=ui.getGlobalPreferences?.() ?? '';
      const designInput={
        ...journey,destination:location.name,mode:profile(days[0]).mode,lang:getLang(),
        preferences:tripPreferences,
        context,
      };
      const fullyScheduled=valid.a===valid.b && !designInput.preferences && !origin && journey.kind==='general' &&
        !(ui.getFoodTypes?.() ?? []).length && Object.values(designInput.context).every(value=>value===undefined || (Array.isArray(value) && !value.length)) &&
        days.every(date=>{const day=profile(date);return !day.preferences.trim() && scheduledChoices(day.slots,day.limit);});
      let summary;
      for (const [index,date] of days.entries()) {
        if (signalController.signal.aborted) break;
        if (!fullyScheduled && index%5===0) {
          const dateProfiles=days.slice(index,index+5).map(profile).filter(day=>parseDayProfile(day,{complete:true})).map(({date,first,last,mode,preferences})=>({date,first,last,mode,preferences}));
          const payload={...designInput,dateProfiles};
          const key=JSON.stringify([location.id,payload]);
          summary=tripDesigns.get(key) ?? await provider('journey-design',{},signalController.signal,payload,23000).catch(()=>null);
          if (summary && !signalController.signal.aborted) {
            if (tripDesigns.size>=12) tripDesigns.delete(tripDesigns.keys().next().value);
            tripDesigns.set(key,summary);
          }
        }
        let replacement;
        let occupied;
        if (existingDate(date)) {
          if (replaceExisting) {
            replacement=ui.replacementSignature?.(date);
            if (replacement===undefined) {previews.set(date,{error:'multiReplaceProtected'});renderPreviews();continue;}
          } else {
            occupied=ui.occupiedForDate(date);
            if (!occupied || occupied.length>200) {previews.set(date,{error:'multiFillNeedTime'});renderPreviews();continue;}
          }
        }
        const day=parseDayProfile(profile(date),{complete:true});
        if (!day) {previews.set(date,{error:'dayInvalid'});renderPreviews();continue;}
        status.textContent=getLang()==='ko'?`일정 생성 중 (${index+1}/${days.length})`:`Generating itinerary (${index+1}/${days.length})`;
        const used=[...new Set([...filter,...[...previews].filter(([key])=>key!==date)
          .flatMap(([,entry])=>entry.result?.visits.map(visit=>visit.place.id) ?? [])])];
        try {
          const {first,last,preferences,mode,limit}=day;
          const foodTypes=ui.getFoodTypes?.() ?? [];
          const styles=ui.getTravelStyles?.() ?? [];
          const dayOrigin=ui.lodgingOrigin?.(date,first);
          const phase=summary?.days?.find(day=>day.date===date) ?? summary?.[date===journey.start?'outbound':date===journey.end?'return':'stay'];
          const previousPlaces=[...previews].filter(([key,entry])=>key!==date && entry.signature===signature)
            .flatMap(([,entry])=>(entry.result?.visits ?? []).map(({place})=>({
              id:place.id,name:place.name.slice(0,200),latitude:place.latitude,longitude:place.longitude,
            }))).slice(-200);
          const result=await provider('draft',{},signalController.signal,{location,date,first,last,preferences,globalPreferences:tripPreferences,mode,limit,recentPlaces,previousPlaces,
            profile:day,lang:getLang(),exclude:used,journey,...(dayOrigin?{dayOrigin}:{}),...(summary?{design:summary}:{}),...(foodTypes.length?{foodTypes}:{}),...(styles.length?{styles}:{}),...(occupied?{occupied}:{})},60000);
          if (!signalController.signal.aborted) previews.set(date,{result,signature,day:JSON.stringify(day),replacement,phase,designUnavailable:!fullyScheduled&&!summary,
            occupiedSignature:occupied?JSON.stringify(occupied):undefined});
          if (!signalController.signal.aborted) generatedPlaces.push(...result.visits.map(({place})=>({
            id:place.id,name:place.name.slice(0,200),latitude:place.latitude,longitude:place.longitude,
          })));
        } catch(error) {
          if (!signalController.signal.aborted) previews.set(date,{error:error.message});
          if (['aiSetup','mapsSetup','freeAiSetup'].includes(error.message)) break;
        } finally {
          renderPreviews();
          if (!firstResult && previews.get(date)?.result?.visits.length) {
            firstResult=true;
            performance.measure('travel-itinerary-first-result',{start:requestStarted,end:performance.now()});
          }
        }
      }
      if (generatedPlaces.length) {
        const places=[...new Map([...recentPlaces,...generatedPlaces].reverse().map(place=>[place.id,place])).values()].slice(0,60);
        try {sessionStorage.setItem('dh-recent-draft',JSON.stringify({key:historyKey,places}));} catch {}
      }
      const resultsForRun=days.map(date=>previews.get(date)?.result);
      const generated=resultsForRun.some(result=>result?.visits.length || result?.activities?.length);
      const datesCovered=new Set([...(ui.getSavedDates?.() ?? []),...[...previews].filter(([,entry])=>entry.signature===signature &&
        (entry.result?.visits.length || entry.result?.activities?.length)).map(([date])=>date)].filter(date=>valid.a<=date && date<=valid.b));
      const partial=resultsForRun.some(result=>!result || !(result.visits.length || result.activities?.length) ||
        Object.values(result.quality ?? {}).some(state=>state==='fail' || state==='unverified')) || datesCovered.size<valid.count;
      if (signalController.signal.aborted) message('multiCancelled');
      else if (!generated) message('multiNoVerified');
      else if (partial) status.textContent=getLang()==='ko'?'부분 일정입니다. 날짜별 미확정 항목을 확인하세요.':'Partial itinerary. Review the unverified items for each date.';
      else message('multiReview');
      if(!signalController.signal.aborted) performance.measure('travel-itinerary-finished',{start:requestStarted,end:performance.now()});
    } finally {
      if (status.textContent.startsWith('일정 생성 중') || status.textContent.startsWith('Generating itinerary')) status.replaceChildren();
      running=null;
      generate.disabled=false;cancel.hidden=true;
      ui.onGenerationDone?.();
    }
  });
  cancel.addEventListener('click',()=>running?.abort());
  applyButton.addEventListener('click',()=>{
    const valid=range();
    const used=new Set(existingIds());
    let added=false,skipped=false;
    for(const [date,entry] of previews){
      if(!entry.result?.visits.length && !entry.result?.activities?.length) continue;
      const replacing=entry.replacement!==undefined;
      const filling=entry.occupiedSignature!==undefined;
      if(!valid || date<valid.a || date>valid.b || entry.signature!==locationKey() ||
          JSON.stringify(parseDayProfile(profile(date),{complete:true}))!==entry.day ||
          (replacing ? !selected.has(date) || !byId('multi-replace-existing').checked ||
            ui.replacementSignature?.(date)!==entry.replacement : filling ?
            !selected.has(date) || byId('multi-replace-existing').checked ||
              JSON.stringify(ui.occupiedForDate(date))!==entry.occupiedSignature ||
              [...entry.result.visits,...(entry.result.activities ?? [])].some(ui.overlapsVisit) : existingDate(date)) ||
          entry.result.visits.some(visit=>used.has(visit.place.id))) {skipped=true;continue;}
      if (replacing) ui.removeDateStops(date);
      for(const visit of entry.result.visits){accept(visit);used.add(visit.place.id);}
      for(const activity of entry.result.activities ?? []) ui.acceptActivity(activity);
      previews.delete(date);added=true;
    }
    if(added)onDirty();
    renderPreviews();
    message(skipped?'draftChanged':added?'draftAdded':null);
    if (added) ui.saveAppliedDraft?.();
  });
  return {
    render(){renderDates();renderPreviews();},
    startRecommendation(settings,preferences) {
      const valid=range();
      if (!valid || running) return 0;
      journeyKind=settings.journeyKind ?? (settings.camping?'autocamp':'general');
      selected.clear();
      const count=Math.min(valid.count,pageSize);
      for (let index=0;index<count;index++) {
        const date=dateAt(valid.a,index);
        profileMap.set(date,{...defaultDay(date),...settings,preferences});
        selected.add(date);
      }
      renderDates();
      generate.click();
      return valid.count-count;
    },
    confirmSaved() {
      if (!running) message(null);
    },
    restore(profiles,{keepOutside=false}={}){
      if(!keepOutside)profileMap.clear();
      for(const item of profiles ?? [])profileMap.set(item.date,structuredClone(item));
      running?.abort();
      selected.clear();previews.clear();message();renderDates();renderPreviews();
    },
    collect(){
      const valid=range();
      if(!valid)return [];
      return [...profileMap.values()].filter(day=>day.date>=valid.a && day.date<=valid.b &&
        (day.first || day.last || day.mode || day.style || day.limit || day.preferences || Object.keys(day.slots).length));
    },
  };
}
