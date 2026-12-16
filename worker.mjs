import { makeCodeAccess } from './code-access.mjs';
import { makeAccessIdentity } from './access-identity.mjs';
import { createHmac } from 'node:crypto';
import { buildRouter } from './router.mjs';
import { openGitHubStore } from './github-store.mjs';
import { makePrivateAccess } from './private-access.mjs';
import { makeWeatherProvider } from './weather.mjs';
import { makeOsmProvider } from './osm.mjs';
import { makeKoreanPlaces } from './korean-places.mjs';
import { makePlaceCatalog } from './place-catalog.mjs';
import { makeAdminPlaces } from './admin-places.mjs';
import { makeMapLookupCache } from './map-cache.mjs';
export { MapLookupCache } from './map-cache.mjs';
import { makeMapsProvider } from './maps.mjs';
import { makeAiUsage,makeCloudflareAI } from './cloudflare-ai.mjs';
export { AiUsageBudget } from './cloudflare-ai.mjs';
import { makeCandidatePhotos } from './candidate-photos.mjs';
import { makeRateProvider } from './budget.mjs';
import { makeYouTubeProvider } from './youtube.mjs';
import { createWeatherMonitor } from './weather-monitor.mjs';
import { fault } from './faults.mjs';

export function makeWorkerRuntime(env,fetcher=fetch) {
  const useCodes=Boolean(env.TRIP_ACCESS_USERS);
  const useAccess=!useCodes && Boolean(env.ACCESS_TEAM_DOMAIN || env.ACCESS_AUDIENCE);
  if(!useCodes && !useAccess && !env.PRIVATE_ACCESS_PASSWORD)throw fault(503,'accessSetup');
  const key=Buffer.from(env.TRIP_DATA_KEY ?? '','base64url');
  if(key.length!==32)throw fault(503,'githubSetup');
  const secret=purpose=>createHmac('sha256',key).update(purpose).digest();
  const store=openGitHubStore(env,fetcher);
  const allowBillable=env.ALLOW_BILLABLE_APIS==='1';
  const readCatalog=async file=>{
    const response=await env.ASSETS.fetch(new Request('https://catalog.invalid/'+file));
    return response.ok?response.json():null;
  };
  const catalog=makePlaceCatalog(readCatalog);
  const admin=makeAdminPlaces(readCatalog,catalog);
  const weather=makeWeatherProvider({OPEN_METEO_EVALUATION:env.OPEN_METEO_EVALUATION},fetcher,catalog,admin);
  const openMaps=makeKoreanPlaces(makeOsmProvider(fetcher,Date.now,makeMapLookupCache(env.MAP_LOOKUP_CACHE)),env,fetcher,Date.now,catalog,admin);
  const maps=allowBillable && env.GOOGLE_MAPS_SERVER_KEY ? makeMapsProvider(env,fetcher) : openMaps;
  const aiUsage=makeAiUsage(env.AI_USAGE);
  const ai=makeCloudflareAI(env,fetcher,aiUsage);
  const candidatePhotos=makeCandidatePhotos(fetcher);
  const youtube=env.YOUTUBE_API_KEY ? makeYouTubeProvider(env,fetcher) : null;
  const privateAccess=useCodes ? makeCodeAccess({TRIP_ACCESS_USERS:env.TRIP_ACCESS_USERS},secret('code-access'),Date.now,store) :
    useAccess ? null : makePrivateAccess({PRIVATE_ACCESS_PASSWORD:env.PRIVATE_ACCESS_PASSWORD},
    Date.now,secret('private-access:'+env.PRIVATE_ACCESS_PASSWORD));
  const identify=useAccess ? makeAccessIdentity(env,fetcher) : null;
  const rate=makeRateProvider(fetcher);
  const monitor=createWeatherMonitor(store,weather);
  return {
    async handle(request,ctx) {
      const accountData=identify ? await identify(request.headers) : null;
      const identity=accountData ? {email:accountData.email,account:secret('account:'+accountData.subject).toString('hex')} : undefined;
      const origin=new URL(request.url).origin;
      const readAsset=async filename=>{
        const response=await env.ASSETS.fetch(new Request(origin+'/'+filename));
        if(!response.ok)throw fault(response.status,'unavailable');
        return await response.arrayBuffer();
      };
      const router=buildRouter({store,weather,maps,ai,aiUsage,rate,privateAccess,readAsset,admin,stableSecret:secret('weather-approval'),
        embedKey:allowBillable ? env.GOOGLE_MAPS_EMBED_KEY : undefined,youtube,backpackingProvider:openMaps,candidatePhotos,
        baseUrl:env.PUBLIC_BASE_URL || origin,kick:()=>ctx.waitUntil(monitor.run().catch(error=>console.error(error.name)))});
      const url=new URL(request.url);
      const headers=Object.fromEntries(request.headers);
      headers.host=url.host;
      const req={
        url:url.pathname+url.search,method:request.method,headers,identity,socket:{remoteAddress:''},
        async *[Symbol.asyncIterator](){if(request.body)yield* request.body;},
      };
      const resultHeaders=new Headers();
      let status=500,body=null;
      const res={
        headersSent:false,destroyed:false,
        setHeader(name,value){resultHeaders.set(name,value);},
        writeHead(code,values={}){
          status=code;
          for(const [key,value] of Object.entries(values))resultHeaders.set(key,value);
          this.headersSent=true;
        },
        end(value=null){body=value;},
        once(name,callback){if(name==='close')request.signal.addEventListener('abort',callback,{once:true});},
      };
      await router(req,res);
      return new Response(body,{status,headers:resultHeaders});
    },
    scheduled(){return monitor.run();},
  };
}

const runtimes=new WeakMap();
function runtime(env) {
  if(!runtimes.has(env))runtimes.set(env,makeWorkerRuntime(env));
  return runtimes.get(env);
}
export default {
  async fetch(request,env,ctx) {
    if (request.method==='GET' && new URL(request.url).pathname==='/api/build') {
      return Response.json({version:env.DEPLOYMENT_VERSION?.id ?? null},{headers:{'Cache-Control':'no-store'}});
    }
    try{return await runtime(env).handle(request,ctx);}
    catch(error){
      if(request.method==='GET' && new URL(request.url).pathname==='/' && error.status===503){
        return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>트래블플랜</title><main><h1>트래블플랜</h1><p>접속 주소가 연결되었습니다. 사용자 로그인과 비공개 여행 저장소를 설정하는 중입니다.</p></main></html>',{
          status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
            'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"},
        });
      }
      return Response.json({error:error.status ? error.code : 'serverError'},{status:error.status ?? 500,
        headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
    }
  },
  scheduled(_event,env,ctx){ctx.waitUntil(runtime(env).scheduled());},
};
