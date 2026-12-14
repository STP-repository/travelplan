import { createCipheriv,createDecipheriv,createHash,randomBytes } from 'node:crypto';
import { fault } from './faults.mjs';

const idToken=()=>randomBytes(32).toString('base64url');
const sha=value=>createHash('sha256').update(value).digest('hex');
const empty=()=>({schema:1,trips:{},users:{}});

export function githubContents(env,fetcher=fetch) {
  const match=/^([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100})$/.exec(env.GITHUB_TRIP_REPO ?? '');
  const token=env.GITHUB_TRIP_TOKEN;
  const encoded=env.TRIP_DATA_KEY ?? '';
  if(!match || !token || !/^[A-Za-z0-9_-]{43}$/.test(encoded))throw fault(503,'githubSetup');
  const key=Buffer.from(encoded,'base64url');
  if(key.length!==32)throw fault(503,'githubSetup');
  const repo='https://api.github.com/repos/'+match[1]+'/'+match[2];
  const file=repo+'/contents/world-trip-state.enc.json';
  let verifiedUntil=0;

  async function api(url,method='GET',payload) {
    try{
      const reply=await fetcher(url,{method,redirect:'follow',cache:'no-store',signal:AbortSignal.timeout(8000),
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','User-Agent':'WorldTripAI personal planner',
          'X-GitHub-Api-Version':'2022-11-28',...(payload?{'Content-Type':'application/json'}:{})},
        body:payload ? JSON.stringify(payload) : undefined});
      if(reply.status===429 || (reply.status===403 && reply.headers.get('x-ratelimit-remaining')==='0'))throw fault(429,'githubBusy');
      return reply;
    }catch(error){if(error.status)throw error;throw fault(502,'githubError');}
  }
  async function ensurePrivate() {
    if(Date.now()<verifiedUntil)return;
    const result=await api(repo);
    if(result.status===401||result.status===403)throw fault(502,'githubError');
    if(!result.ok)throw fault(503,'githubSetup');
    const info=await result.json();
    if(info.private!==true || info.archived===true)throw fault(503,'githubPrivate');
    verifiedUntil=Date.now()+60000;
  }
  function encrypt(state) {
    const iv=randomBytes(12);
    const cipher=createCipheriv('aes-256-gcm',key,iv);
    cipher.setAAD(Buffer.from('world-trip-state-v1'));
    const bytes=Buffer.concat([cipher.update(JSON.stringify(state),'utf8'),cipher.final()]);
    if(bytes.length>650000)throw fault(507,'githubFull');
    return JSON.stringify({version:1,iv:iv.toString('base64url'),tag:cipher.getAuthTag().toString('base64url'),
      data:bytes.toString('base64url')});
  }
  function decrypt(value) {
    try{
      const packet=JSON.parse(value);
      if(packet.version!==1)throw new Error();
      const cipher=createDecipheriv('aes-256-gcm',key,Buffer.from(packet.iv,'base64url'));
      cipher.setAAD(Buffer.from('world-trip-state-v1'));
      cipher.setAuthTag(Buffer.from(packet.tag,'base64url'));
      const state=JSON.parse(Buffer.concat([cipher.update(Buffer.from(packet.data,'base64url')),cipher.final()]));
      if(state.schema!==1 || !state.trips || typeof state.trips!=='object' || Array.isArray(state.trips))throw new Error();
      if(!state.users)state.users={};
      return state;
    }catch{throw fault(503,'githubDataKey');}
  }
  return {
    async read(){
      await ensurePrivate();
      const result=await api(file);
      if(result.status===404)return {state:empty(),sha:undefined};
      if(!result.ok)throw fault(502,'githubError');
      const data=await result.json();
      if(data.type!=='file'||data.encoding!=='base64'||typeof data.content!=='string'||!/^[a-f0-9]{40}$/i.test(data.sha)){
        throw fault(502,'githubError');
      }
      return {state:decrypt(Buffer.from(data.content,'base64').toString()),sha:data.sha};
    },
    async write(state,revision){
      await ensurePrivate();
      const content=Buffer.from(encrypt(state)).toString('base64');
      const result=await api(file,'PUT',{message:'Update encrypted travel data',content,...(revision?{sha:revision}:{})});
      if(result.status===409 || result.status===422)throw fault(409,'githubConflict');
      if(!result.ok)throw fault(502,'githubError');
    },
  };
}

export function openGitHubStore(env,fetcher=fetch) {
  const contents=githubContents(env,fetcher);
  const now=Date.now;
  let writes=Promise.resolve();
  let userCacheTime=0;
  let usersSnapshot={};
  function mutate(change) {
    const operation=writes.then(async()=>{
      for(let i=0;i<3;i++){
        const {state,sha}=await contents.read();
        const {value,changed=true}=change(state);
        if(!changed)return value;
        try{await contents.write(state,sha);return value;}
        catch(error){if(error.code!=='githubConflict')throw error;}
      }
      throw fault(409,'conflict');
    });
    writes=operation.catch(()=>{});
    return operation;
  }
  async function inspect(query) {
    const {state}=await contents.read();
    return query(state);
  }
  function access(state,id,key) {
    const trip=state.trips[id];
    if(!trip)throw fault(404,'unavailable');
    const capability=typeof key==='string' ? key : key?.capability;
    const account=typeof key==='object' ? key?.account : undefined;
    if(trip.account && account===trip.account)return {trip,permission:'owner'};
    if(!capability)throw fault(404,'unavailable');
    const secret=sha(capability);
    if(!trip.account && trip.owner===secret)return {trip,permission:'owner'};
    const share=trip.shares[secret];
    if(!share || share.expires<=now())throw fault(404,'unavailable');
    return {trip,permission:share.permission,snapshot:share.snapshot};
  }
  function owner(state,id,key) {
    const {trip,permission}=access(state,id,key);
    if(permission!=='owner')throw fault(403,'ownerOnly');
    return trip;
  }
  function visible(trip,permission,snapshot) {
    return {...(snapshot ?? {data:trip.data,version:trip.version}),permission};
  }
  function update(trip,version,data,reason='manual'){
    if(trip.version!==version)throw fault(409,'conflict');
    const weatherKey=value=>JSON.stringify([value.start,value.end,value.location]);
    if(trip.weather && weatherKey(trip.data)!==weatherKey(data)){
      trip.weather=data.location ? {interval:trip.weather.interval,due:now(),result:null} : null;
    }
    trip.undo=reason==='weatherSwap' ? {version:version+1,previous:trip.data} : null;
    trip.data=data;
    trip.version++;
    if(reason!=='manual'){
      trip.history.unshift({version:trip.version,changed:now(),reason});
      if(trip.history.length>20)trip.history.length=20;
    }
  }
  const shares=trip=>Object.entries(trip.shares).map(([managementId,row])=>({
    managementId,permission:row.permission,expires:row.expires,snapshot:Boolean(row.snapshot),
  })).sort((a,b)=>b.expires-a.expires);
  function finish(state,id,lease,next,result) {
    const weather=state.trips[id]?.weather;
    if(!weather || weather.lease!==lease)return {changed:false};
    Object.assign(weather,{lease:null,due:next,result});
    return {};
  }
  return {
    create(data,account){
      const id=idToken(),key=idToken();
      return mutate(state=>{
        state.trips[id]={owner:sha(key),...(account ? {account} : {}),data,version:1,shares:{},weather:null,history:[],undo:null};
        return {value:{id,...(account ? {} : {key}),data,version:1,permission:'owner'}};
      });
    },
    listAccount(account) {
      if(!account)throw fault(401,'privateRequired');
      return inspect(state=>Object.entries(state.trips).filter(([,trip])=>trip.account===account)
        .map(([id,trip])=>({id,destination:trip.data.destination,start:trip.data.start,end:trip.data.end}))
        .sort((a,b)=>b.start.localeCompare(a.start)));
    },
    readAccountTravelPreferences(account) {
      if (!account) return [];
      return inspect(state=>Object.values(state.trips).filter(trip=>trip.account===account &&
        trip.data.stops?.length && trip.data.travelPreferences)
        .sort((a,b)=>b.data.start.localeCompare(a.data.start)).slice(0,100).map(trip=>trip.data.travelPreferences));
    },
    listFavorites(account) {
      if (!account) throw fault(401,'privateRequired');
      return inspect(state=>state.favorites?.[account] ?? []);
    },
    setFavorite(account,placeId,saved) {
      if (!account) throw fault(401,'privateRequired');
      return mutate(state=>{
        state.favorites ??= {};
        const current=state.favorites[account] ?? [];
        if (current.includes(placeId)===saved) return {value:{saved},changed:false};
        if (saved && current.length>=200) throw fault(400,'favoritesLimit');
        state.favorites[account]=saved?[placeId,...current]:current.filter(id=>id!==placeId);
        return {value:{saved}};
      });
    },
    importShare(id,key){
      const account=key?.account;
      if(!account)throw fault(401,'privateRequired');
      const copyId=idToken();
      return mutate(state=>{
        const {trip,permission,snapshot}=access(state,id,key);
        if(permission==='owner')throw fault(400,'importOwner');
        const data=structuredClone(snapshot?.data ?? trip.data);
        state.trips[copyId]={account,owner:sha(idToken()),data,version:1,shares:{},weather:null,history:[],undo:null};
        return {value:{id:copyId,data,version:1,permission:'owner'}};
      });
    },
    read(id,key){return inspect(state=>{
      const {trip,permission,snapshot}=access(state,id,key);
      return visible(trip,permission,snapshot);
    });},
    update(id,key,version,data,reason='manual'){
      return mutate(state=>{
        const {trip,permission}=access(state,id,key);
        if(permission==='view')throw fault(403,'readOnly');
        if(reason!=='manual'&&permission!=='owner')throw fault(403,'ownerOnly');
        update(trip,version,data,reason);
        return {value:visible(trip,permission)};
      });
    },
    share(id,key,{permission,snapshot,hours}){
      const secret=idToken(),managementId=sha(secret);
      return mutate(state=>{
        const trip=owner(state,id,key);
        trip.shares[managementId]={permission,expires:now()+hours*3600000,
          snapshot:snapshot ? {version:trip.version,data:trip.data} : null};
        return {value:{secret,managementId}};
      });
    },
    listShares(id,key){return inspect(state=>shares(owner(state,id,key)));},
    configureShare(id,key,managementId,{permission,snapshot}){
      return mutate(state=>{
        const trip=owner(state,id,key);
        const row=trip.shares[managementId];
        if(!row||row.expires<=now())throw fault(404,'unavailable');
        row.permission=permission;
        row.snapshot=snapshot ? row.snapshot ?? {version:trip.version,data:trip.data} : null;
        return {};
      });
    },
    verifyShare(id,key,secret){
      return inspect(state=>{
        const share=owner(state,id,key).shares[sha(secret)];
        if(!share || share.expires<=now())throw fault(404,'unavailable');
      });
    },
    revoke(id,key,secret,managementId){
      return mutate(state=>{
        const trip=owner(state,id,key);
        const ref=managementId ?? sha(secret);
        if(!trip.shares[ref])return {changed:false};
        delete trip.shares[ref];
        return {};
      });
    },
    weatherHistory(id,key){return inspect(state=>{
      const {trip,permission,snapshot}=access(state,id,key);
      return snapshot ? {history:[],canRestore:false} :
        {history:trip.history,canRestore:permission==='owner' && trip.undo?.version===trip.version};
    });},
    undoWeatherSwap(id,key,version){
      return mutate(state=>{
        const trip=owner(state,id,key);
        if(trip.undo?.version!==version)throw fault(409,'swapStale');
        update(trip,version,trip.undo.previous,'weatherRestore');
        return {value:visible(trip,'owner')};
      });
    },
    readWeather(id,key){return inspect(state=>{
      const {trip,permission,snapshot}=access(state,id,key);
      return snapshot ? {interval:null,result:null} : {interval:trip.weather?.interval ?? null,result:trip.weather?.result ?? null,permission};
    });},
    watchWeather(id,key,interval,time){
      return mutate(state=>{
        const trip=owner(state,id,key);
        if(interval!==null && !trip.data.location)throw fault(400,'weatherNoLocation');
        trip.weather=interval===null ? null : {interval,due:time,result:null};
        return {};
      });
    },
    claimWeather(time){
      return mutate(state=>{
        const jobs=Object.entries(state.trips).filter(([,trip])=>Number.isFinite(trip.weather?.due) && trip.weather.due<=time)
          .sort(([,a],[,b])=>a.weather.due-b.weather.due).slice(0,4);
        return {changed:jobs.length>0,value:jobs.map(([id,{data,weather}])=>{
          const lease=idToken();
          Object.assign(weather,{lease,due:time+600000});
          return {id,lease,data,interval:weather.interval,previous:weather.result};
        })};
      });
    },
    finishWeather(id,lease,next,result){return mutate(state=>finish(state,id,lease,next,result));},
    failWeather(id,lease,retry,next,at){
      return mutate(state=>{
        const result=state.trips[id]?.weather?.result ?? {};
        const failures=result.state==='weatherFailed' ? (result.failures ?? 0)+1 : 1;
        return finish(state,id,lease,failures<3?retry:next,{...result,state:'weatherFailed',failedAt:at,failures:failures<3?failures:0});
      });
    },
    deleteTrip(id,key){
      return mutate(state=>{
        const{permission}=access(state,id,key);
        if(permission!=='owner')throw fault(403,'ownerOnly');
        delete state.trips[id];
        return{};
      });
    },
    deleteAnyTrip(id){
      return mutate(state=>{
        if(!state.trips[id])throw fault(404,'unavailable');
        delete state.trips[id];
        return{};
      });
    },
    listUsers(){
      return inspect(state=>Object.entries(state.users??{}).map(([accountKey,u])=>({accountKey,id:u.id})));
    },
    deleteUser(accountKey){
      return mutate(state=>{
        if(!state.users||!state.users[accountKey])throw fault(404,'unavailable');
        delete state.users[accountKey];
        if (state.favorites) delete state.favorites[accountKey];
        delete usersSnapshot[accountKey];
        return{};
      });
    },
    listAllTrips(){
      return inspect(state=>Object.entries(state.trips)
        .map(([id,trip])=>({id,destination:trip.data.destination,start:trip.data.start,end:trip.data.end,account:trip.account??null}))
        .sort((a,b)=>b.start.localeCompare(a.start)));
    },
    async getStorageInfo(){
      const{state}=await contents.read();
      const usedBytes=Buffer.byteLength(JSON.stringify(state),'utf8');
      return{usedBytes,limitBytes:650000};
    },
    async findUser(accountKey){
      if(now()<userCacheTime)return usersSnapshot[accountKey]??null;
      const{state}=await contents.read();
      usersSnapshot=state.users??{};
      userCacheTime=now()+30000;
      return usersSnapshot[accountKey]??null;
    },
    registerUser(accountKey,userData){
      return mutate(state=>{
        if(!state.users)state.users={};
        if(state.users[accountKey])throw fault(409,'userExists');
        state.users[accountKey]=userData;
        usersSnapshot={...usersSnapshot,[accountKey]:userData};
        userCacheTime=now()+30000;
        return{value:{ok:true}};
      });
    },
    close(){},
  };
}
