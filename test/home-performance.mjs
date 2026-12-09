import { chromium } from '@playwright/test';
import { once } from 'node:events';
import { mkdir,writeFile } from 'node:fs/promises';
import { buildServer } from '../server.mjs';

const server=buildServer(':memory:');
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const median=series=>{
 const ordered=[...series].sort((a,b)=>a-b);
 const mid=Math.floor(ordered.length/2);
 return ordered.length%2 ? ordered[mid] : (ordered[mid-1]+ordered[mid])/2;
};
function summary(series) {
 if (!series.length) return null;
 const ordered=[...series].sort((a,b)=>a-b);
 return {mean:Math.round(series.reduce((sum,value)=>sum+value,0)/series.length),median:Math.round(median(series)),
   p95:Math.round(ordered[Math.ceil(series.length*.95)-1]),max:Math.round(ordered.at(-1))};
}
let browser;
try {
  browser=await chromium.launch({channel:'msedge'});
  const scenarios=[];
  for(const device of ['desktop','mobile-throttled']){
    async function createContext() {
      const mobile=device==='mobile-throttled';
      const context=await browser.newContext({
        viewport:mobile?{width:390,height:844}:{width:1440,height:900},
        isMobile:mobile,hasTouch:mobile,locale:'ko-KR',
      });
      await context.addInitScript(()=>{
        window.lastLcp=null;
        new PerformanceObserver(list=>{
          window.lastLcp=list.getEntries().at(-1)?.startTime ?? window.lastLcp;
        }).observe({type:'largest-contentful-paint',buffered:true});
      });
      const page=await context.newPage();
      if(mobile){
        const client=await context.newCDPSession(page);
        await client.send('Emulation.setCPUThrottlingRate',{rate:4});
        await client.send('Network.emulateNetworkConditions',{
          offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g',
        });
      }
      return {context,page};
    }
    async function sample(page) {
      await page.goto(url,{waitUntil:'load',timeout:8000});
      await page.locator('h1').filter({hasText:'여행 일정'}).waitFor({timeout:4000});
      await page.waitForFunction(()=>window.lastLcp!==null,undefined,{timeout:4000});
      return await page.evaluate(()=>({
        lcp:window.lastLcp,
        load:performance.getEntriesByType('navigation')[0].loadEventEnd,
      }));
    }
    for(const state of ['cold','warm']){
      const measurements=[];
      let failures=0;
      const shared=state==='warm'?await createContext():null;
      try{
        if(shared) await sample(shared.page);
        for(let run=0;run<20;run++){
          const {page,context}=shared ?? await createContext();
          try{measurements.push(await sample(page));}
          catch(error){failures++;console.error(device,state,error.name);}
          finally{if(!shared)await context.close();}
        }
      }finally{await shared?.context.close();}
      scenarios.push({device,state,samples:20,failures,lcpMs:summary(measurements.map(row=>row.lcp)),
        loadMs:summary(measurements.map(row=>row.load))});
    }
  }
  const results={browser:browser.version(),node:process.version,platform:process.platform,recordedAt:new Date().toISOString(),scenarios};
  await mkdir('qa-evidence',{recursive:true});
  await writeFile('qa-evidence/home-performance.json',JSON.stringify(results,null,2));
  console.log(JSON.stringify(results));
  if(scenarios.some(item=>item.failures)) process.exitCode=1;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
