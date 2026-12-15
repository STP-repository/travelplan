import { fault } from './faults.mjs';

// Cloudflare Workers AI — free tier, no external credentials needed.
// Requires wrangler.jsonc: "ai": { "binding": "AI" }
const model = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const maxTokens=1500;
const budgetLimit=9000;
const neurons=(input,output)=>Math.ceil((input*26668+output*204805)/1e6);

export class AiUsageBudget {
  constructor(state) {this.storage=state.storage;}
  async fetch(request) {
    const operation=new URL(request.url).pathname;
    const payload=request.method==='POST'?await request.json():{};
    const now=new Date();
    const day=now.toISOString().slice(0,10);
    const result=await this.storage.transaction(async tx=>{
      let state=await tx.get('daily');
      if (state?.day!==day) state={day,used:0,measured:0,input:0,output:0,calls:0,unmetered:0,pending:{},samples:{}};
      state.samples ??={};
      if (operation==='/reserve') {
        const {id,cost,name}=payload;
        if (!Number.isSafeInteger(cost) || cost<1 || state.used+cost>budgetLimit) return {allowed:false};
        state.used+=cost;state.calls++;
        state.pending[id]={cost,name};
        await tx.put('daily',state);
        return {allowed:true};
      }
      if (operation==='/settle') {
        const {id,input,output}=payload;
        const held=state.pending[id];
        if (!held) return {ok:true};
        delete state.pending[id];
        if (Number.isSafeInteger(input) && input>=0 && Number.isSafeInteger(output) && output>=0) {
          const actual=neurons(input,output);
          state.used+=actual-held.cost;state.measured+=actual;state.input+=input;state.output+=output;
          if (['travel_overview','day_visit_slots'].includes(held.name)) {
            const sample=state.samples[held.name] ??= {count:0,total:0};
            sample.count++;sample.total+=actual;
          }
        } else state.unmetered++;
        await tx.put('daily',state);
        return {ok:true};
      }
      const mean=name=>state.samples[name]?.count?state.samples[name].total/state.samples[name].count:null;
      const overview=mean('travel_overview'),draft=mean('day_visit_slots'),remaining=Math.max(0,budgetLimit-state.used);
      return {model,operatingLimit:budgetLimit,used:state.used,measured:state.measured,
        inputTokens:state.input,outputTokens:state.output,calls:state.calls,unmetered:state.unmetered,
        pending:Object.keys(state.pending).length,remaining,
        estimatedTrips:overview>0 && draft>0 ? Math.floor(remaining/(overview+draft)) : null,
        resetAt:new Date(Date.parse(day)+86400000).toISOString()};
    });
    return Response.json(result);
  }
}

export function makeAiUsage(namespace) {
  if (!namespace) return null;
  const id=namespace.idFromName('travelplan-ai-usage');
  return async (path,body)=>{
    const stub=namespace.get(id);
    const response=await stub.fetch('https://usage.internal/'+path,body?{method:'POST',body:JSON.stringify(body)}:{});
    if (!response.ok) throw fault(503,'aiBusy');
    return response.json();
  };
}

export function makeCloudflareAI(env = process.env, fetcher = fetch, usage = null) {
  const ai = env.AI;
  if (!ai) return makeCloudflareRestAI(env, fetcher);
  let requests = 0;
  let active = 0;
  let reset = 0;

  return async function run({ input, signal, instructions, schema, name }) {
    if (Date.now() >= reset) { requests = 0; reset = Date.now() + 60000; }
    if (requests >= 8 || active >= 2) throw fault(429, 'aiBusy');
    requests++;
    active++;
    let reservation;
    let counts;
    try {
      signal?.throwIfAborted();
      const payload={
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content: JSON.stringify(input) },
        ],
        max_tokens:maxTokens,
        response_format: { type: 'json_schema', json_schema: schema },
        stream: false,
      };
      if (usage) {
        const id=crypto.randomUUID();
        const ceiling=new TextEncoder().encode(JSON.stringify(payload)).length+512;
        const decision=await usage('reserve',{id,cost:neurons(ceiling,maxTokens),name});
        if (!decision.allowed) throw fault(429,'aiQuota');
        reservation=id;
      }
      const result=await ai.run(model,payload);
      counts={input:result?.usage?.prompt_tokens,output:result?.usage?.completion_tokens};
      signal?.throwIfAborted();
      const raw = typeof result === 'string' ? result :
        (result?.choices?.[0]?.message?.content ?? result?.response ?? result?.generated_text);
      const object = typeof raw === 'string' ? JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')) : raw;
      if (!object || typeof object !== 'object' || Array.isArray(object)) throw fault(502, 'aiError');
      return object;
    } catch (err) {
      signal?.throwIfAborted();
      if (err.code && Number.isInteger(err.status)) throw err;
      const providerCode = Number(err.code) || Number(String(err.message ?? '').match(/\b(3036|3040|3007|3008)\b/)?.[1]);
      if (providerCode === 3036) throw fault(429, 'aiQuota');
      if (providerCode === 3040 || err.status === 429) throw fault(429, 'aiBusy');
      if (providerCode === 3007 || providerCode === 3008 || err.status === 408) throw fault(504, 'aiTimeout');
      throw fault(502, 'aiError');
    } finally {
      active--;
      if (reservation) await usage('settle',{id:reservation,...counts}).catch(()=>null);
    }
  }

}

const freeModel='@cf/meta/llama-3.1-8b-instruct';

function makeCloudflareRestAI(env,fetcher) {
  const account=env.CLOUDFLARE_ACCOUNT_ID ?? '';
  const token=env.CLOUDFLARE_AI_TOKEN;
  let requests=0;
  let active=0;
  let reset=0;
  return async function run({input,signal,instructions,schema}) {
    if (!/^[a-f0-9]{32}$/i.test(account) || !token) throw fault(503,'freeAiSetup');
    if (Date.now()>=reset) {requests=0;reset=Date.now()+60000;}
    if(requests>=8 || active>=2)throw fault(429,'aiBusy');
    requests++;
    active++;
    try{
      const timeout=AbortSignal.timeout(20000);
      const response=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+account+'/ai/run/'+freeModel,{
        method:'POST',redirect:'error',signal:signal?AbortSignal.any([signal,timeout]):timeout,
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({
          max_tokens:1500,messages:[
            {role:'system',content:instructions+' Return JSON matching the supplied schema.'},
            {role:'user',content:JSON.stringify(input)},
          ],
          response_format:{type:'json_schema',json_schema:schema},
        }),
      });
      if (response.status===429) throw fault(429,'aiBusy');
      if ([401,403].includes(response.status)) throw fault(503,'freeAiSetup');
      if(!response.ok)throw fault(502,'aiError');
      const envelope=await response.json();
      if (envelope.success!==true) throw fault(502,'aiError');
      const result=envelope.result?.response;
      const object=typeof result==='string' ? JSON.parse(result) : result;
      if(!object||typeof object!=='object'||Array.isArray(object))throw fault(502,'aiError');
      return object;
    } catch(error) {
      if(error.status) throw error;
      throw fault(502,'aiError');
    } finally {active--;}
  };
}
