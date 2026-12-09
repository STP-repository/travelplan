import { fault } from './faults.mjs';
import { choicesForSlot, dayStyles, slotNames } from './public/day-preferences.js';

const minute = value => Number(value.slice(0,2))*60+Number(value.slice(3));
export const planTime = value => typeof value==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const dayMinutes=1440;
const week=7*dayMinutes;
const normalize = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const schema={
  type:'object',additionalProperties:false,required:['visits'],
  properties:{visits:{type:'array',items:{
    type:'object',additionalProperties:false,required:['time','endTime','query'],
    properties:{time:{type:'string'},endTime:{type:'string'},query:{type:'string'}},
  }}},
};

const profileSchema={
  ...schema,
  properties:{visits:{type:'array',items:{
    ...schema.properties.visits.items,
    required:['time','endTime','query','slot','choice'],
    properties:{...schema.properties.visits.items.properties,slot:{type:'string',enum:slotNames},choice:{type:'string'}},
  }}},
};
export function rulesForProfile(profile) {
  if (!profile) return;
  return Object.fromEntries(slotNames.map(slot=>[slot,profile.slots[slot] ?? {kind:'auto',choices:[],first:'',last:'',fixed:false}]));
}

function pointTime(point) {
  if (!point || !Number.isInteger(point.hour) || point.hour<0 || point.hour>23 ||
      !Number.isInteger(point.minute) || point.minute<0 || point.minute>59) return null;
  return point.hour*60+point.minute;
}
function weeklyPoint(point) {
  const time=pointTime(point);
  return time!==null && Number.isInteger(point.day) && point.day>=0 && point.day<=6 ? point.day*dayMinutes+time : null;
}
function datedPoint(point) {
  const time=pointTime(point);
  const {year,month,day}=point?.date ?? {};
  if (time===null || !Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  const date=[String(year).padStart(4,'0'),String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
  const stamp=Date.parse(date);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10)===date ? stamp/60000+time : null;
}
export function openingStatus(place,date,start,end,today) {
  const days=(Date.parse(date)-Date.parse(today))/86400000;
  if (days>=0 && days<=6 && Array.isArray(place.current)) {
    const base=Date.parse(date)/60000;
    const known=place.current.some(period=> {
      const open=datedPoint(period?.open),close=datedPoint(period?.close);
      return open!==null && close!==null && open<=base+start && base+end<=close;
    });
    if (known) return 'datedHours';
    if (!place.current.length || place.current.every(p=>datedPoint(p?.open)!==null && datedPoint(p?.close)!==null)) return null;
  }
  if (!Array.isArray(place.regular)) return null;
  const base=new Date(date).getUTCDay()*dayMinutes;
  const known=place.regular.some(period=>{
    const open=weeklyPoint(period?.open), close=weeklyPoint(period?.close);
    if (open===0 && period.close==null && place.regular.length===1) return true;
    if (open===null || close===null || open===close) return false;
    const endOfPeriod=close<open ? close+week : close;
    return [base,base+week].some(day=>open<=day+start && day+end<=endOfPeriod);
  });
  return known ? 'usualHours' : null;
}

export function makePlanner(maps,request) {
  return async function plan(input,signal) {
    const {location,date,first,last,preferences,limit,mode,lang,exclude,profile}=input;
    const rules=rulesForProfile(profile);
    const proposed=await request({signal,name:'day_visit_slots',schema:rules ? profileSchema : schema,input:{
      destination:location.name,date,first,last,preferences,maxVisits:limit,mode,language:lang,
      ...(rules ? {style:dayStyles[profile.style]?.[1] ?? '',slots:rules} : {}),
    },instructions:[
      'Draft a single day of local activities. The user will review a provisional itinerary.',
      'Return at most maxVisits chronological non-overlapping visits in the inclusive local first/last time window.',
      'Each visit must include a local 24-hour time, endTime and a short Google Maps place category query or a known venue name.',
      'Leave room for transit or walking between visits. Do not assert opening hours, prices, available tickets, or route details.',
      'Use travel preferences only to choose activity, food, accessibility or timing requirements. Omit activities if the constraints cannot be met.',
      'Do not return rest or transport as visit queries.',
      ...(rules ? ['Return at most one visit per slot. Exclude skip, free and transit slots. Respect every provided window and do not use the time reserved for non-visits.',
        'For a selected slot return one of the given Google place type IDs as choice. For auto slots return an empty choice.'] : []),
    ].join(' ')});
    if (!Array.isArray(proposed?.visits) || proposed.visits.length>limit) throw fault(502,'aiError');
    const warnings=[];
    let lastTime=first;
    const slots=[];
    const draftedSlots=new Set();
    for (const row of proposed.visits) {
      if (!planTime(row?.time) || !planTime(row?.endTime) || row.time<lastTime || row.endTime<=row.time ||
          row.endTime>last || typeof row.query!=='string' || !row.query.trim() || row.query.length>140) {
        warnings.push({key:'draftInvalidSlot'});
        continue;
      }
      let query=row.query.trim();
      let type;
      let protection;
      if (rules) {
        const rule=Object.hasOwn(rules,row.slot) ? rules[row.slot] : null;
        const overlapping=Object.entries(rules).some(([slot,other])=>slot!==row.slot && other.first && other.last &&
          other.kind!=='skip' && row.time<other.last && other.first<row.endTime);
        if (!rule || draftedSlots.has(row.slot) || ['skip','free','transit'].includes(rule.kind) || overlapping ||
            (rule.first && (row.time<rule.first || row.endTime>rule.last)) ||
            (rule.kind==='select' && !rule.choices.includes(row.choice))) {
          warnings.push({key:'daySlotMismatch',time:row.time});
          continue;
        }
        if (rule.kind==='select') {
          type=row.choice;
          query=choicesForSlot(row.slot)[type][1];
        }
        protection=rule.fixed?'fixed':undefined;
        draftedSlots.add(row.slot);
      }
      slots.push({time:row.time,endTime:row.endTime,query,type,protection,slot:rules?row.slot:undefined});
      lastTime=row.endTime;
    }
    signal?.throwIfAborted();
    const matches=await Promise.allSettled(slots.map(slot=>maps.planningSearch(slot.query,location,lang,slot.type)));
    if (matches.length && matches.every(item=>item.status==='rejected')) throw matches[0].reason;
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:location.timezone}).format(new Date());
    const accepted=[];
    const used=new Set(exclude);
    const town=normalize(location.name);

    for (const [index,slot] of slots.entries()) {
      signal?.throwIfAborted();
      const result=matches[index];
      const issue=key=>warnings.push({key,time:slot.time});
      if (result.status!=='fulfilled') { issue('draftPlaceError'); continue; }
      const candidates=result.value.filter(place=>!used.has(place.id) && (!slot.type || place.types?.includes(slot.type)) && (place.nearby || place.localities.some(name=>normalize(name)===town)));
      const choices=candidates.map(place=>({place,hours:openingStatus(place,date,minute(slot.time),minute(slot.endTime),today)}))
        .filter(candidate=>candidate.hours);
      if (!choices.length) { issue(candidates.length ? 'draftNoHours' : 'draftNoPlace'); continue; }
      const previous=accepted.at(-1);
      let selected;
      let transfer;
      // Bound paid route calls per planned slot. Unverified alternatives stay out of the draft.
      for (const choice of choices.slice(0,2)) {
        if (!previous) { selected=choice; break; }
        try { transfer=await maps.route(previous.place.id,choice.place.id,mode,lang); }
        catch { transfer=null; }
        const gap=60*(minute(slot.time)-minute(previous.endTime));
        if (transfer && transfer.seconds<=gap) { selected=choice; break; }
      }
      if (!selected) { issue('draftNoTransfer'); continue; }
      used.add(selected.place.id);
      const {localities,regular,current,types,nearby,...place}=selected.place;
      accepted.push({date,time:slot.time,endTime:slot.endTime,place,hours:selected.hours,slot:slot.slot,protection:slot.protection,
        ...(previous ? {mode,transfer} : {})});
    }
    if (rules) {
      const filled=new Set(accepted.map(visit=>visit.slot));
      for (const [slot,rule] of Object.entries(rules)) if (rule.kind==='select' && !filled.has(slot)) {
        warnings.push({key:'dayUnmetSlot',slot});
      }
    }
    return {visits:accepted,warnings};
  };
}
