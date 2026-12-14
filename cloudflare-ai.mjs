import { fault } from './faults.mjs';

// Cloudflare Workers AI — free tier, no external credentials needed.
// Requires wrangler.jsonc: "ai": { "binding": "AI" }
const model = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export function makeCloudflareAI(env = process.env, fetcher = fetch) {
  const ai = env.AI;
  if (!ai) return makeCloudflareRestAI(env, fetcher);
  let requests = 0;
  let active = 0;
  let reset = 0;

  return async function run({ input, signal, instructions, schema }) {
    if (Date.now() >= reset) { requests = 0; reset = Date.now() + 60000; }
    if (requests >= 8 || active >= 2) throw fault(429, 'aiBusy');
    requests++;
    active++;
    try {
      signal?.throwIfAborted();
      const result = await ai.run(model, {
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content: JSON.stringify(input) },
        ],
        max_tokens: 1500,
        response_format: { type: 'json_schema', json_schema: schema },
        stream: false,
      });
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
