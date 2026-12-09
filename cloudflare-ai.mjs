import { fault } from './faults.mjs';

const freeModel='@cf/meta/llama-3.1-8b-instruct';

export function makeCloudflareAI(env=process.env,fetcher=fetch) {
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
