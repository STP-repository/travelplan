import assert from 'node:assert/strict';
import test from 'node:test';
import {makeCloudflareAI} from '../cloudflare-ai.mjs';

const input={name:'test',instructions:'Extract a city',input:{date:'2099-01-01'},
 schema:{type:'object',properties:{city:{type:'string'}},required:['city']}};
const account='a'.repeat(32);
test('Workers AI binding accepts the chat completion envelope without a REST token',async()=>{
 const call=makeCloudflareAI({AI:{run:async(model,body)=>{
   assert.match(model,/^@cf\//);
   assert.deepEqual(JSON.parse(body.messages[1].content),input.input);
   assert.equal(body.max_tokens,1500);
   assert.deepEqual(body.response_format,{type:'json_schema',json_schema:input.schema});
   return {choices:[{message:{content:'```json\n{"city":"Paris"}\n```'}}]};
 }}});
 assert.deepEqual(await call(input),{city:'Paris'});
});
test('Workers AI structured object responses and account quota are distinct',async()=>{
 const bound=makeCloudflareAI({AI:{run:async()=>({response:{city:'Paris'}})}});
 assert.deepEqual(await bound(input),{city:'Paris'});
 const limited=makeCloudflareAI({AI:{run:async()=>{throw new Error('AiError: 3036: account limited');}}});
 await assert.rejects(limited(input),{status:429,code:'aiQuota'});
});
test('free AI requests stay on the Cloudflare model and use structured output',async()=>{
 const call=makeCloudflareAI({CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_AI_TOKEN:'fixture-only'},async(url,init)=>{
   assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/'+account+'/ai/run/@cf/meta/llama-3.1-8b-instruct');
   const body=JSON.parse(init.body);
   assert.equal(body.response_format.type,'json_schema');
   assert.deepEqual(body.response_format.json_schema,input.schema);
   return new Response(JSON.stringify({success:true,result:{response:{city:'Paris'}}}));
 });
 assert.deepEqual(await call(input),{city:'Paris'});
});
test('free AI setup and quota failure are explicit and do not fall back to OpenAI',async()=>{
 let calls=0;
 const denied=makeCloudflareAI({},async()=>{calls++;});
 await assert.rejects(denied(input),{code:'freeAiSetup'});
 assert.equal(calls,0);
 const limited=makeCloudflareAI({CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_AI_TOKEN:'fixture-only'},async()=>{
   calls++;
   return new Response('',{status:429});
 });
 await assert.rejects(limited(input),{code:'aiBusy'});
 assert.equal(calls,1);
});
