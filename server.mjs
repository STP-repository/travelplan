import { makeOsmProvider } from './osm.mjs';
import { makeKoreanPlaces } from './korean-places.mjs';
import { makePlaceCatalog } from './place-catalog.mjs';
import { makeAdminPlaces } from './admin-places.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { buildRouter } from './router.mjs';
import { openStore } from './store.mjs';
import { openGitHubStore } from './github-store.mjs';
import { makeWeatherProvider } from './weather.mjs';
import { makeMapsProvider } from './maps.mjs';
import { makeTripAI } from './trip-ai.mjs';
import { makePrivateAccess } from './private-access.mjs';
import { makeCloudflareAI } from './cloudflare-ai.mjs';
import { createWeatherMonitor } from './weather-monitor.mjs';
import { makeRateProvider } from './budget.mjs';

const allowsPaid=()=>process.env.ALLOW_BILLABLE_APIS==='1';
const readCatalog=file=>readFile(new URL('./public/'+file,import.meta.url),'utf8');
const catalog=makePlaceCatalog(readCatalog);
const admin=makeAdminPlaces(readCatalog,catalog);
export function buildServer(path, weather = makeWeatherProvider(allowsPaid() ? process.env : {
    OPEN_METEO_EVALUATION:process.env.OPEN_METEO_EVALUATION,
  },fetch,catalog,admin), maps = allowsPaid() ? makeMapsProvider() : makeKoreanPlaces(makeOsmProvider(),process.env,fetch,Date.now,catalog,admin),
  ai = allowsPaid() ? makeTripAI() : makeCloudflareAI(), rate = makeRateProvider(), privateAccess = makePrivateAccess()) {
  const github=process.env.TRIP_STORAGE==='github';
  const store=github ? openGitHubStore(process.env) : openStore(path);
  const monitor=createWeatherMonitor(store,weather);
  const kick=()=>void monitor.run().catch(error=>console.error(error.name));
  const timer=setInterval(kick,github?300000:60000);
  timer.unref();
  const readAsset=file=>readFile(new URL('./public/'+file,import.meta.url));
  const server=createServer(buildRouter({store,weather,maps,ai,rate,privateAccess,readAsset,admin,kick,
    baseUrl:process.env.PUBLIC_BASE_URL,embedKey:allowsPaid()?process.env.GOOGLE_MAPS_EMBED_KEY:undefined}));
  server.on('listening',kick);
  server.on('close',()=>{clearInterval(timer);monitor.stop();store.close();});
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  buildServer(process.env.TRIP_DB ?? 'trips.sqlite').listen(port, process.env.HOST ?? '127.0.0.1', () => {
    console.log('트래블플랜 listening on port ' + port);
  });
}

