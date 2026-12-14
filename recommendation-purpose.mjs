import { fault } from './faults.mjs';
import { officialPlanningMatches } from './official-travel.mjs';
import { parseRecommendationFoods } from './public/day-preferences.js';

const rules={
  korean_restaurant:/한식|korean (?:food|cuisine)/iu,
  japanese_restaurant:/일식|japanese (?:food|cuisine)/iu,
  chinese_restaurant:/중식|chinese (?:food|cuisine)/iu,
  sashimi_restaurant:/(?:^|\s)회(?:를|와|랑|가|\s|$)|횟집|sashimi/iu,
  sushi_restaurant:/초밥|sushi/iu,
  seafood_restaurant:/해산물|seafood/iu,
  bbq:/고기|바비큐|고깃집|\b(?:bbq|barbecue)\b/iu,
};
const categories={
  food:['restaurant'],
  sightseeing:['attraction','museum','park'],
  rest:['spa','park','hiking_area'],
};
const attractionTypes=['attraction','tourist_attraction','museum','park','historical_place','art_gallery','observation_deck'];
const stylePurpose=new Map([
  ['food','food'],['rest','rest'],['sightseeing','sightseeing'],['scenery','sightseeing'],
  ['history','sightseeing'],['experience','sightseeing'],['shopping','sightseeing'],
  ['photo','sightseeing'],['festival','sightseeing'],
]);

export function summarizeTravelPatterns(preferences) {
  function top(values) {
    const counts=new Map();
    for (const value of values) counts.set(value,(counts.get(value) ?? 0)+1);
    return [...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0])).slice(0,3).map(([id])=>id);
  }
  return {
    styles:top(preferences.flatMap(p=>Array.isArray(p.styles)?[...new Set(p.styles.map(style=>stylePurpose.get(style)).filter(Boolean))]:[])),
    foodTypes:top(preferences.flatMap(p=>parseRecommendationFoods(p.foodTypes) ?? [])),
  };
}

export function recommendationPurpose({styles=[],analysis,preferences='',backpacking,selectedFoods}={}) {
  const selected=Array.isArray(styles)?styles.map(style=>stylePurpose.get(style)).filter(Boolean):[];
  const text=analysis?analysis.food ?? '':preferences;
  const explicit=parseRecommendationFoods(selectedFoods);
  const foodTypes=explicit?.length ? explicit : Object.entries(rules).filter(([,rule])=>rule.test(text)).map(([type])=>type);
  if ((foodTypes.length || analysis?.food?.trim()) && !selected.includes('food')) selected.push('food');
  const purposes=[...new Set(selected)];
  return {primary:backpacking?'backpacking':purposes[0] ?? 'automatic',secondary:backpacking?purposes:purposes.slice(1),foodTypes};
}

export async function verifyPurposePlaces(provider,location,lang,purpose) {
  const groups=[purpose.primary,...purpose.secondary].filter(key=>Object.hasOwn(categories,key));
  if (!provider || !groups.length) return {};
  const search=provider.recommendationSearch ?? provider.planningSearch;
  const results={};
  for (const group of groups) {
    const targets=group==='food' && purpose.foodTypes.length ? purpose.foodTypes : categories[group];
    const found=new Map();
    if (group==='sightseeing') {
      for (const place of officialPlanningMatches(location,lang,'','park')) {
        found.set(place.id,{id:place.id,name:place.name,type:'park',source:place.source});
      }
    }
    let succeeded=false;
    for (const type of targets) {
      if (found.size>=3) break;
      const rows=await search.call(provider,type.replaceAll('_',' '),location,lang,type).catch(()=>null);
      if (!Array.isArray(rows)) continue;
      succeeded=true;
      let matches=0;
      for (const row of rows) {
        const types=row.types ?? [];
        const valid=type==='attraction'?types.some(item=>attractionTypes.includes(item)):types.includes(type);
        const nearby=Number.isFinite(row.latitude) && Number.isFinite(row.longitude) &&
          Math.hypot(row.latitude-location.latitude,(row.longitude-location.longitude)*Math.cos(location.latitude*Math.PI/180))<0.17;
        const foodVenue=types.some(item=>['restaurant','cafe','bakery','bbq'].includes(item) || item.endsWith('_restaurant'));
        if (!valid || !nearby || !row.id || !row.name || (group==='sightseeing' && foodVenue)) continue;
        if (found.has(row.id)) continue;
        found.set(row.id,{id:row.id,name:row.name,type,source:row.source});
        matches++;
        if (found.size>=3 || (group==='food' && targets.length>1 && matches===1)) break;
      }
      if (found.size>=3) break;
    }
    if (!found.size && group==='food') {
      for (const type of targets) {
        for (const place of officialPlanningMatches(location,lang,'',type)) {
          found.set(place.id,{id:place.id,name:place.name,type,source:place.source});
        }
      }
    }
    if (!succeeded && !found.size && group===purpose.primary) throw fault(502,'recommendationPlacesUnavailable');
    results[group]=[...found.values()].slice(0,3);
  }
  return results;
}

