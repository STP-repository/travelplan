import { createReadStream } from 'node:fs';
import { mkdir,readFile,readdir,unlink,writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { osmPlace } from '../osm.mjs';
import { catalogCell,catalogGroup,localityBucket,localityKey } from '../place-catalog.mjs';

const input=process.argv[2];
if (!input) throw new Error('Usage: node scripts/build-place-catalog.mjs extract.jsonl');
const directory=new URL('../public/place-catalog/',import.meta.url);
const shards=new Map();
const counts={food:0,sights:0,stay:0,shops:0,areas:0};
const ids=new Set();
for await (const line of createInterface({input:createReadStream(input),crlfDelay:Infinity})) {
  const item=JSON.parse(line);
  const place=osmPlace(item,'ko','as');
  if(!place)continue;
  const types=item.tags.place?[...place.types,'locality']:place.types;
  if(!types.length)continue;
  const [y,x]=catalogCell(place.latitude,place.longitude);
  const grouped=Object.groupBy(types,catalogGroup);
  ids.add(place.id);
  for(const group of Object.keys(grouped)) {
    counts[group]++;
    const key=[y,x,group].join('-')+'.json';
    if(!shards.has(key))shards.set(key,{types:[],rows:[]});
    const shard=shards.get(key);
    const indexes=types.map(type=>{
      if(!shard.types.includes(type))shard.types.push(type);
      return shard.types.indexOf(type);
    });
    const distinction=Number(Boolean(item.tags.heritage))*2+Number(Boolean(item.tags.wikidata));
    shard.rows.push([place.id,place.nameKo || '',place.originalName || place.name,item.tags['name:en'] || '',
      place.latitude,place.longitude,indexes,place.address,item.updated,place.cuisine || '',place.region || '',distinction]);
  }
  if (item.type==='node' && ['state','province','county','municipality','city','town','village'].includes(item.tags.place)) {
    const keys=[place.nameKo,place.originalName,item.tags['name:en']];
    if (['city','town','county'].includes(item.tags.place))keys.push(place.name.replace(/(?:특별자치시|특별시|광역시|[시군])$/u,''));
    for (const key of new Set(keys.map(localityKey).filter(Boolean))) {
      const file=localityBucket(key)+'.json';
      if(!shards.has(file))shards.set(file,{types:[],rows:[]});
      shards.get(file).rows.push([key,place.id,place.nameKo || '',place.originalName || place.name,
        item.tags['name:en'] || '',place.latitude,place.longitude,place.region || '대한민국']);
    }
  }
}
if (!shards.size || shards.size>4000)throw new Error('Invalid catalog shard count');
const parts={};
const outputFiles=new Map();
function writeSized(file,shard,depth=0) {
  const value=JSON.stringify(shard)+'\n';
  if(Buffer.byteLength(value)<=420000) {
    outputFiles.set(file,value);
    return [file.slice(0,-5)];
  }
  if(depth>=4 || file.startsWith('names-'))throw new Error('Shard exceeds size budget: '+file);
  const buckets=Object.groupBy(shard.rows,row=>{
    const grid=4*2**(depth+1);
    return Math.floor(row[4]*grid)%2*2+Math.floor(row[5]*grid)%2;
  });
  return Object.entries(buckets).flatMap(([index,rows])=>writeSized(file.slice(0,-5)+'-'+index+'.json',
    {...shard,rows},depth+1));
}
let rows=0;
for(const [file,shard] of shards) {
  shard.rows.sort((a,b)=>a[0].localeCompare(b[0],'en'));
  const files=writeSized(file,shard);
  if (files[0]!==file.slice(0,-5))parts[file.slice(0,-5)]=files;
  rows+=shard.rows.length;
}
await mkdir(directory,{recursive:true});
let changed=0;
for(const [file,value] of outputFiles) {
  const target=new URL(file,directory);
  if(await readFile(target,'utf8').catch(()=>null)!==value) {
    await writeFile(target,value);
    changed++;
  }
}
for(const file of await readdir(directory)) {
  if(/^(?:\d+-\d+-(?:food|sights|stay|shops|areas)(?:-[0-3]){0,4}|names-\d{1,2})\.json$/.test(file) &&
      !outputFiles.has(file))await unlink(new URL(file,directory));
}
const manifest={license:'ODbL-1.0',attribution:'© OpenStreetMap contributors',
  licenseUrl:'https://opendatacommons.org/licenses/odbl/1-0/',
  source:'https://download.geofabrik.de/asia/south-korea.html',
  ...(process.argv[3]?{snapshotAt:process.argv[3],replicationSequence:Number(process.argv[4])}:{}),
  places:ids.size,groups:counts,parts,
  cells:[...shards.keys()].map(file=>file.slice(0,-5)).sort()};
const manifestPath=new URL('manifest.json',directory);
const serialized=JSON.stringify(manifest)+'\n';
if(await readFile(manifestPath,'utf8').catch(()=>null)!==serialized)await writeFile(manifestPath,serialized);
console.log(JSON.stringify({shards:outputFiles.size,indexedRows:rows,changed}));
