import { fault } from './faults.mjs';
import { placeFitsActivity } from './korean-places.mjs';
import { officialPlanningMatches } from './official-travel.mjs';
import { parseRecommendationFoods } from './public/day-preferences.js';

const rules={
  korean_restaurant:/한식|korean (?:food|cuisine)/iu,
  japanese_restaurant:/일식|japanese (?:food|cuisine)/iu,
  chinese_restaurant:/중식|chinese (?:food|cuisine)/iu,
  sashimi_restaurant:/(?:^|[^가-힣])회(?=를|와|랑|가|[^가-힣]|$)|횟집|sashimi/iu,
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
  const positive=new Set();
  const negative=new Set();
  for (const clause of [preferences,analysis?.food ?? ''].join('\n').split(/[.!?;\n]|(?:하지만|대신|\bbut\b)/iu)) {
    const exclusion=/(?:제외|빼고|빼줘|먹지\s*않|먹기\s*싫|못\s*먹|피해\s*줘|금지|\b(?:no|without|exclude|avoid)\b)/giu;
    let start=0;
    for (const match of clause.matchAll(exclusion)) {
      const prefix=/^(?:no|without|exclude|avoid)$/iu.test(match[0]);
      const trailing=clause.slice(match.index+match[0].length);
      const adjacent=prefix?trailing.split(/[,，]/u)[0]:clause.slice(start,match.index).split(/[,，]/u).at(-1);
      for (const [type,rule] of Object.entries(rules)) if (rule.test(adjacent)) negative.add(type);
      start=match.index+match[0].length;
    }
    for (const [type,rule] of Object.entries(rules)) if (rule.test(clause)) positive.add(type);
  }
  for (const [type,rule] of Object.entries(rules)) if (rule.test(analysis?.excluded ?? '')) negative.add(type);
  const excludedFoodTypes=[...negative];
  if (negative.has('seafood_restaurant')) excludedFoodTypes.push('sashimi_restaurant');
  const explicit=parseRecommendationFoods(selectedFoods);
  const foodTypes=(explicit?.length?explicit:[...positive]).filter(type=>!excludedFoodTypes.includes(type));
  if (foodTypes.length && !selected.includes('food')) selected.push('food');
  const purposes=[...new Set(selected)];
  return {primary:backpacking?'backpacking':purposes[0] ?? 'automatic',secondary:backpacking?purposes:purposes.slice(1),foodTypes,
    ...(excludedFoodTypes.length?{excludedFoodTypes:[...new Set(excludedFoodTypes)]}:{})};
}

export function matchesExcludedCuisine(place,excludedFoodTypes=[]) {
  const text=[place.name,place.cuisine].flat().filter(Boolean).join(' ');
  return excludedFoodTypes.some(type=>(place.types ?? []).includes(type) || rules[type]?.test(text) ||
    (type==='seafood_restaurant' && /해물|물회|횟집|수산|대구탕|코다리|생선|조개|새우|게장|shellfish|fish and chips/iu.test(text)));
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
        if (!valid || !nearby || !row.id || !row.name || !placeFitsActivity(row,type,group==='food') || (group==='sightseeing' && foodVenue) ||
            (group==='food' && matchesExcludedCuisine(row,purpose.excludedFoodTypes))) continue;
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
          if (matchesExcludedCuisine(place,purpose.excludedFoodTypes)) continue;
          found.set(place.id,{id:place.id,name:place.name,type,source:place.source});
        }
      }
    }
    if (!succeeded && !found.size && group===purpose.primary) throw fault(502,'recommendationPlacesUnavailable');
    results[group]=[...found.values()].slice(0,3);
  }
  return results;
}

