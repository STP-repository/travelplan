import { fault } from './faults.mjs';

export function makeTripAI(env=process.env,fetcher=fetch) {
  const key=env.OPENAI_API_KEY;
  const model=env.OPENAI_TRIP_MODEL;
  let count=0;
  let pending=0;
  let restart=0;
  return async function request({input,signal,instructions,name,schema}) {
    if (!key || !model) throw fault(503,'aiSetup');
    if (Date.now() >= restart) { count=0; restart=Date.now()+60000; }
    if (count >= 8 || pending >= 2) throw fault(429,'aiBusy');
    count++;
    pending++;
    try {
      const upstream=await fetcher('https://api.openai.com/v1/responses',{
        method:'POST',redirect:'follow',signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(18000)]) : AbortSignal.timeout(18000),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
        body:JSON.stringify({
          model,store:false,max_output_tokens:1500,
          instructions,
          input:JSON.stringify(input),
          text:{format:{type:'json_schema',name,strict:true,schema}},
        }),
      });
      if (upstream.status===429) throw fault(429,'aiBusy');
      if (!upstream.ok) throw fault(502,'aiError');
      const output=await upstream.json();
      const content=output.output?.flatMap(item=>Array.isArray(item.content)?item.content:[])?.find(item=>item.type==='output_text')?.text;
      if (output.status!=='completed' || typeof content!=='string') throw fault(502,'aiError');
      return JSON.parse(content);
    } catch (error) {
      if (error.status) throw error;
      throw fault(502,'aiError');
    } finally { pending--; }
  };
}
