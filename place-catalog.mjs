import { fault } from './faults.mjs';

const GRID=4;
export const catalogCell=(latitude,longitude)=>[Math.floor(latitude*GRID),Math.floor(longitude*GRID)];
export function catalogGroup(type) {
  if(type==='locality')return 'areas';
  if(['lodging','hotel','hostel','guesthouse','resort','pension','camp_site','trailhead','hiking_area','drinking_water'].includes(type))return 'stay';
  if(['restaurant','cafe','bbq','bakery','breakfast_restaurant'].includes(type) || type?.endsWith('_restaurant'))return 'food';
  if(['shopping_mall','market','night_market','supermarket','food_shop','convenience_store'].includes(type))return 'shops';
  return 'sights';
}
const groups=['food','sights','stay','shops','areas'];
const normalize=value=>(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
export const localityKey=normalize;
export const localityBucket=name=>'names-'+(name.codePointAt(0)%32);

function shardDistance(key,center,range,cos) {
  const [y,x,,...quadrants]=key.split('-');
  let south=Number(y)/GRID,west=Number(x)/GRID,size=1/GRID;
  for (const quadrant of quadrants) {
    size/=2;
    south+=Math.floor(Number(quadrant)/2)*size;
    west+=Number(quadrant)%2*size;
  }
  const latitudeGap=Math.max(south-center.latitude,center.latitude-south-size,0);
  const longitudeGap=Math.max(west-center.longitude,center.longitude-west-size,0)*cos;
  const distance=Math.hypot(latitudeGap,longitudeGap);
  return distance<=range?distance:Infinity;
}

export function makePlaceCatalog(read,clock=Date.now) {
  const cache=new Map(),pending=new Map(),places=new Map();
  let manifest;
  const readJson=async file=>{
    const raw=await read('place-catalog/'+file+'.json');
    return typeof raw==='string'?JSON.parse(raw):raw;
  };
  function load(key) {
    if(cache.has(key))return Promise.resolve(cache.get(key));
    if(!pending.has(key)) {
      pending.set(key,readJson(key).then(shard=>{
        if(!Array.isArray(shard?.rows) || !Array.isArray(shard?.types))return null;
        if(cache.size>=48)cache.delete(cache.keys().next().value);
        cache.set(key,shard);
        return shard;
      }).catch(()=>null).finally(()=>pending.delete(key)));
    }
    return pending.get(key);
  }
  async function search(query,center,lang,type) {
    if(!Number.isFinite(center?.latitude) || !Number.isFinite(center?.longitude))return [];
    const range=0.12,cos=Math.cos(center.latitude*Math.PI/180);
    const [south,west]=catalogCell(center.latitude-range,center.longitude-range/cos);
    const [north,east]=catalogCell(center.latitude+range,center.longitude+range/cos);
    const keys=[];
    for(let y=south;y<=north;y++)for(let x=west;x<=east;x++)for(const group of type?[catalogGroup(type)]:groups)keys.push(y+'-'+x+'-'+group);
    if(keys.length>60)throw fault(400,'invalid');
    manifest ??= readJson('manifest').then(data=>Array.isArray(data?.cells)?{cells:new Set(data.cells),parts:data.parts ?? {}}:null)
      .catch(()=>null);
    const known=await manifest;
    const term=type?'':normalize(query);
    const rows=[];
    const files=keys.filter(key=>!known || known.cells.has(key))
      .flatMap(key=>known?.parts[key] ?? [key]).map(key=>({key,distance:shardDistance(key,center,range,cos)}))
      .filter(file=>Number.isFinite(file.distance)).sort((a,b)=>a.distance-b.distance)
      .slice(0,type?16:36).map(file=>file.key);
    for(const shard of await Promise.all(files.map(load))){
      if(!shard)continue;
      const wanted=type?shard.types.indexOf(type):-1;
      if(type && wanted<0)continue;
      for(const row of shard.rows){
        const [,ko,original,en,latitude,longitude,indexes]=row;
        const distance=Math.hypot(latitude-center.latitude,(longitude-center.longitude)*cos);
        if(distance>range || (type && !indexes.includes(wanted)))continue;
        const exact=term && [ko,original,en].some(name=>normalize(name)===term);
        if(term && !exact && ![ko,original,en].some(name=>normalize(name).includes(term)))continue;
        rows.push({row,distance,exact,types:shard.types});
      }
    }
    const priority=type && catalogGroup(type)==='sights'?entry=>entry.row[11] ?? 0:()=>0;
    const sorted=rows.sort((a,b)=>Number(b.exact||0)-Number(a.exact||0)||priority(b)-priority(a)||a.distance-b.distance);
    const unique=new Map();
    for(const entry of sorted) {
      if(!unique.has(entry.row[0]))unique.set(entry.row[0],entry);
      if(unique.size===24)break;
    }
    return [...unique.values()].map(({row,types})=>{
      const [id,nameKo,originalName,en,latitude,longitude,indexes,address,updated,cuisine,region]=row;
      const [,osmType,osmId]=id.split('_');
      const checkedAt=updated?new Date(updated*1000).toISOString():undefined;
      const place={id,name:(lang==='ko'?nameKo:en)||originalName,nameKo,nameEn:en,originalName,latitude,longitude,
        address,cuisine,region,countryCode:'KR',types:indexes.map(index=>types[index]),nearby:true,
        sourceKind:'osm',source:'https://www.openstreetmap.org/'+osmType+'/'+osmId,
        catalog:true,sourceLicense:'ODbL-1.0',sourceUpdatedAt:checkedAt,openingStatus:'unknown',priceStatus:'unknown'};
      if(places.size>=320)places.delete(places.keys().next().value);
      places.set(id,{place,expires:clock()+600000});
      return place;
    });
  }
  async function locality(name,language){
    const key=localityKey(name);
    if (!key)return [];
    const shard=await load(localityBucket(key));
    return (shard?.rows ?? []).filter(row=>row[0]===key).slice(0,8)
      .map(([,id,ko,original,en,latitude,longitude,region])=>({id:Number(id.split('_')[2]),
        name:(language==='ko'?ko:en)||original,region,latitude,longitude,timezone:'Asia/Seoul',countryCode:'KR'}));
  }
  return {search,locality,details:(id,lang)=>{
    const entry=places.get(id);
    if(!entry || entry.expires<=clock())return null;
    const place=entry.place;
    return {...place,name:(lang==='ko'?place.nameKo:place.nameEn)||place.originalName};
  }};
}
