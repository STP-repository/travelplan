const idBase=100_000_000_000;
const codePattern=/^(?:\d{2}|\d{5}|\d{10})$/;
const suffix=/(특별자치도|특별자치시|광역시|특별시|[시군구읍면동도])$/u;
const key=value=>String(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
const older={'강원특별자치도':['강원도'],'전북특별자치도':['전라북도','전북도'],'제주특별자치도':['제주도'],
  '경상남도':['경남'],'경상북도':['경북'],'전라남도':['전남'],'충청남도':['충남'],'충청북도':['충북']};
const alternative=value=>[value,value.replace(suffix,''),...(older[value] ?? [])].map(key);
const asId=code=>idBase+Number(code.padEnd(10,'0'));
const location=(row,language)=>({id:asId(row[0]),adminCode:row[0],adminLevel:row[1],nameKo:row[2],
  name:language==='en'?row[3]:row[2],region:[...row[4],...(row[4].length?[]:[row[2]]),'대한민국'].join(' · '),
  latitude:row[5],longitude:row[6],timezone:'Asia/Seoul',countryCode:'KR',boundarySource:row[7]?'SGIS-2026-04':'SGIS'});

function ringContains(ring,x,y) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[i],[bx,by]=ring[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

export function withinAdmin(polygons,place){
  const {longitude:x,latitude:y}=place;
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  return polygons.some(([[west,south,east,north],rings])=>x>=west && x<=east && y>=south && y<=north &&
    ringContains(rings[0],x,y) && !rings.slice(1).some(ring=>ringContains(ring,x,y)));
}

export function makeAdminPlaces(read,catalog){
  const cache=new Map();
  function load(path){
    if(!cache.has(path)){
      if(cache.size>=48)cache.delete(cache.keys().next().value);
      cache.set(path,Promise.resolve().then(()=>read('place-catalog/admin-'+path+'.json'))
        .then(raw=>typeof raw==='string'?JSON.parse(raw):raw).catch(()=>null));
    }
    return cache.get(path);
  }
  const byCode=async code=>codePattern.test(String(code))?load(String(code)):null;
  async function search(input,language){
    const words=input.normalize('NFKC').replace(/[,]\s*(?:대한민국|south korea|kr)$/iu,'').trim().split(/[\s,]+/u);
    if(!words[0] || words.length>8)return [];
    for(let start=0;start<words.length;start++){
      const term=key(words.slice(start).join(' '));
      if(!term)continue;
      const rows=await load('names-'+term.codePointAt(0)%64);
      const qualifiers=words.slice(0,start).map(key);
      const matches=(rows ?? []).filter(([alias,,row])=> alias===term &&
        qualifiers.every(parent=>row[8]?.includes(parent) || row[4].some(value=>alternative(value).includes(parent))));
      if(!matches.length)continue;
      const rank=Math.max(...matches.map(row=>row[1]));
      const ranked=matches.filter(row=>row[1]===rank).map(row=>row[2]).sort((a,b)=>a[1]-b[1]);
      const strongest=ranked[0][1];
      return ranked.filter(row=>row[1]===strongest || (
        !(row[1]===3 && (strongest===1 || row[2].endsWith('동'))) &&
        !ranked.some(parent=>parent[1]<row[1] && row[4].includes(parent[2]))
      )).slice(0,12).map(row=>location(row,language));
    }
    if(words.length!==1 || !catalog)return [];
    const local=await catalog.locality(input,language);
    return local.map(row=>({...row,boundarySource:'point'}));
  }
  async function locationById(id,language) {
    if(!Number.isSafeInteger(id)||id<idBase||id>=idBase+10_000_000_000)return null;
    const padded=String(id-idBase).padStart(10,'0');
    for(const length of [2,5,10]){
      const code=padded.slice(0,length);
      if(asId(code)!==id)continue;
      const found=await byCode(code);
      if(found)return location(found[0],language);
    }
    return null;
  }
  async function confirm(center,language='ko'){
    if(!center || (center.countryCode && center.countryCode!=='KR') ||
      (center.timezone && center.timezone!=='Asia/Seoul'))return center;
    const stored=await byCode(center.adminCode);
    if(stored) {
      const official=location(stored[0],language);
      if(center.id===official.id || alternative(official.nameKo).includes(key(center.name))) {
        return {...official,...(withinAdmin(stored[1],center)?
          {latitude:center.latitude,longitude:center.longitude}:{}),allowNearby:center.allowNearby===true};
      }
    }
    if(!center.name)return center;
    const candidates=await search(center.name,language);
    const qualified=candidates.filter(candidate=>candidate.adminCode &&
      center.region?.split(' · ').some(name=>name!=='대한민국' && candidate.region.split(' · ').includes(name)));
    const comparable=qualified.length?qualified:candidates;
    for(const candidate of comparable){
      const entry=await byCode(candidate.adminCode);
      if(entry && withinAdmin(entry[1],center))return {...candidate,latitude:center.latitude,longitude:center.longitude};
    }
    return comparable.length===1 && comparable[0].adminCode?comparable[0]:center;
  }
  async function filter(center,rows,{nearby=false}={}){
    const entry=nearby?null:await byCode(center?.adminCode);
    const northern=nearby && center?.countryCode==='KR' && center.latitude>=37.7 && rows.some(row=>!row.countryCode && row.latitude>=37.7)?
      (await Promise.all(['28','41','51'].map(byCode))).filter(Boolean):[];
    const checked=rows.filter(place=>{
      if(center?.countryCode && place.countryCode && center.countryCode!==place.countryCode)return false;
      if(northern.length && !place.countryCode && place.latitude>=37.7 && !northern.some(row=>withinAdmin(row[1],place)))return false;
      if(!entry) {
        if(!center?.countryCode || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude))return true;
        const km=111*Math.hypot(place.latitude-center.latitude,
          (place.longitude-center.longitude)*Math.cos(center.latitude*Math.PI/180));
        return km<=(center.radiusKm ?? (nearby || center.countryCode!=='KR'?28:16));
      }
      return Boolean(place.id && withinAdmin(entry[1],place));
    });
    return checked.map(place=>({...place,regionCheck:entry?'boundary':
      center?.countryCode && Number.isFinite(place.latitude) && Number.isFinite(place.longitude)?'radius':'unverified'}));
  }
  async function matchesDescription(candidate,description){
    const [entry,provinces]=await Promise.all([byCode(candidate?.adminCode),load('provinces')]);
    if(!entry || !provinces)return true;
    const row=entry[0];
    const allowed=new Set([key(row[2]),...(row[8] ?? []),...alternative(row[2])]);
    const text=description.normalize('NFKC');
    const names=provinces.flatMap(([code,aliases])=>aliases.map(name=>({code,name})))
      .filter(({name})=>name.length>=3?text.includes(name):
        new RegExp('(?:^|[^가-힣])'+name+'(?=$|[\\s,·]|의|에서|에\\s)','u').test(text));
    return names.filter(item=>!names.some(other=>other.name!==item.name && other.name.includes(item.name)))
      .every(({code,name})=>code===row[0] || allowed.has(key(name)));
  }
  return {search,confirm,filter,locationById,matchesDescription};
}
