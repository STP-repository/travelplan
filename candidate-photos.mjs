import regionalFood from './regional-food.mjs';
import regionalAttractions from './regional-attractions.mjs';

const normalize=value=>value.normalize('NFKC').trim().replace(/[ _]+/g,' ').toLowerCase();
const metadataText=value=>String(value ?? '').replace(/<[^>]*>/g,'').replaceAll('&amp;','&').trim().slice(0,180);
const wikiHeaders={'User-Agent':'DH Travel personal trip planner/1.0 (travelplan.world-trip-ai.workers.dev)'};
const catalogs={food:regionalFood,attraction:regionalAttractions};
const assetPath=(kind,name)=>'regional-'+(kind==='food'?'food':'attractions')+'/'+name;
export const regionalPhotoAssets=new Set(Object.entries(catalogs).flatMap(([kind,areas])=>
  areas.flatMap(area=>area.files.map(file=>'/'+assetPath(kind,file.name)))));

export function regionalGallery(kind,latitude,longitude) {
  return catalogs[kind]?.find(area=>Math.hypot(area.latitude-latitude,area.longitude-longitude)<0.16);
}

function supportsUrl(value,host) {
  try {const url=new URL(value);return url.protocol==='https:' && url.hostname===host && !url.username && !url.password;}
  catch{return false;}
}

export function makeCandidatePhotos(fetcher=fetch) {
  const cache=new Map();
  async function query(host,parameters) {
    const url='https://'+host+'/w/api.php?'+new URLSearchParams({action:'query',format:'json',formatversion:'2',...parameters});
    const response=await fetcher(url,{headers:wikiHeaders,signal:AbortSignal.timeout(6500)});
    if (!response.ok) throw new Error('mediaUnavailable');
    return (await response.json()).query ?? {};
  }
  const details={prop:'imageinfo|categories',cllimit:'max',iiprop:'url|mime|extmetadata',iiurlwidth:'640',
    iiextmetadatafilter:'LicenseShortName|LicenseUrl|Artist|Restrictions'};
  async function load({topics,lang,latitude,longitude,kind,official,exactPlace}) {
    if (official) topics=[official.name];
    const selection=!official && !exactPlace && regionalGallery(kind,latitude,longitude);
    if (selection) return selection.files.map(({name,ko,en,author,license,licenseUrl,source})=>({
      title:lang==='ko'?ko:en,author,license,licenseUrl,source,image:'/'+assetPath(kind,name),
    }));
    const articleData=async()=>{
      const results=await Promise.all(['ko','en'].map(language=>{
        const exact=topics.filter(topic=>(/\p{Script=Hangul}/u.test(topic)?'ko':'en')===(language));
        return exact.length?query(language+'.wikipedia.org',{
          titles:exact.join('|'),redirects:'1',prop:'pageimages|coordinates|pageprops',pilicense:'free',piprop:'name',colimit:'max',ppprop:'wikibase_item',
        }).catch(()=>({})):null;
      }));
      return Object.fromEntries(['pages','redirects','normalized'].map(key=>[key,results.flatMap(result=>result?.[key] ?? [])]));
    };
    const seen=new Set();
    if (official?.category) return categoryPhotos(official.category,official.name);
    const {pages=[],redirects=[],normalized=[]}=official ? {pages:[{ns:0,title:official.name,pageimage:official.photoFile}]} :
      await articleData();
    const aliases=new Map([...redirects,...normalized].map(item=>[normalize(item.from),normalize(item.to)]));
    const resolved=new Set(topics.map(topic=>{
      const key=normalize(topic);
      return aliases.get(aliases.get(key)) ?? aliases.get(key) ?? key;
    }));
    const nearby=page=>page.coordinates?.some(({lat,lon})=>{
      const longDifference=Math.min(Math.abs(lon-longitude),360-Math.abs(lon-longitude));
      return Math.hypot((lat-latitude)*111,longDifference*111*Math.cos(latitude*Math.PI/180))<=(exactPlace?3:45);
    });
    const byFile=new Map();
    const exactPages=[];
    for (const page of pages) {
      if (page.ns!==0 || !resolved.has(normalize(page.title)) || (!official && kind!=='food' && !nearby(page))) continue;
      exactPages.push(page);
      if (page.pageimage) byFile.set(normalize('File:'+page.pageimage),{file:'File:'+page.pageimage,title:page.title});
    }
    const media=byFile.size?await query('commons.wikimedia.org',{
      ...details,titles:[...byFile.values()].map(item=>item.file).join('|'),
    }).catch(()=>({})):{};
    function convert(file,title) {
      const info=file.imageinfo?.[0],license=info?.extmetadata?.LicenseShortName?.value;
      const author=metadataText(info?.extmetadata?.Artist?.value);
      const licenseUrl=info?.extmetadata?.LicenseUrl?.value?.replace(/^http:\/\//,'https://');
      const flagged=file.categories?.some(category=>/^Category:(?:NoFoP|FoP-warning|Media with copyright restrictions|Files with no machine-readable license)/i.test(category.title));
      if (!title || !info || !['image/jpeg','image/png','image/webp'].includes(info.mime) ||
          flagged || info.extmetadata?.Restrictions?.value?.trim() ||
          !/^(?:CC BY(?:-SA)?[ -]|CC\s?0|Public domain$)/i.test(license ?? '') ||
          (/^CC BY/i.test(license) && !author) || !['upload.wikimedia.org','thumb.wikimedia.org'].some(host=>supportsUrl(info.thumburl,host)) ||
          !supportsUrl(info.descriptionurl,'commons.wikimedia.org') || seen.has(info.thumburl)) return [];
      seen.add(info.thumburl);
      return [{title,image:info.thumburl,source:info.descriptionurl,license,author,
        ...(supportsUrl(licenseUrl,'creativecommons.org')?{licenseUrl}:{})}];
    }
    const lead=(media.pages ?? []).flatMap(file=>convert(file,byFile.get(normalize(file.title))?.title));
    if (official || exactPlace || lead.length>=4) return lead;
    const indexed=exactPages.filter(page=>/^Q\d+$/.test(page.pageprops?.wikibase_item ?? '')).slice(0,4);
    async function categoryPhotos(category,title) {
      if (!/^Category:[^|]{1,200}$/.test(category)) return [];
      const result=await query('commons.wikimedia.org',{...details,generator:'categorymembers',gcmtitle:category,
        gcmtype:'file',gcmnamespace:'6',gcmlimit:'6'});
      return (result.pages ?? []).flatMap(file=>convert(file,title));
    }
    async function directFoodCategories() {
      if (kind!=='food') return [];
      const results=await Promise.allSettled(topics.slice(0,4).map(title=>categoryPhotos('Category:'+title,title)));
      return results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
    }
    if (!indexed.length) return lead.concat(await directFoodCategories()).slice(0,6);
    try {
      const response=await fetcher('https://www.wikidata.org/w/api.php?'+new URLSearchParams({
        action:'wbgetentities',format:'json',ids:indexed.map(page=>page.pageprops.wikibase_item).join('|'),
        props:'sitelinks|claims',sitefilter:'commonswiki',
      }),{headers:wikiHeaders,signal:AbortSignal.timeout(5000)});
      if (!response.ok) return lead.concat(await directFoodCategories()).slice(0,6);
      const {entities={}}=await response.json();
      const related=await Promise.allSettled(indexed.map(async page=>{
        const entity=entities[page.pageprops.wikibase_item];
        const category=entity?.sitelinks?.commonswiki?.title ||
          ('Category:'+(entity?.claims?.P373?.[0]?.mainsnak?.datavalue?.value ?? ''));
        return categoryPhotos(category,page.title);
      }));
      return lead.concat(related.flatMap(result=>result.status==='fulfilled'?result.value:[])).slice(0,6);
    } catch {return lead.concat(await directFoodCategories()).slice(0,6);}
  }
  return async function photos(input) {
    const key=JSON.stringify(input);
    const cached=cache.get(key);
    if (cached?.until>Date.now()) return cached.work;
    if (cache.size>=128) cache.delete(cache.keys().next().value);
    const work=load(input).catch(()=>[]);
    cache.set(key,{work,until:Date.now()+300000});
    return work;
  };
}
