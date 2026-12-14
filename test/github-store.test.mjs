import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash,generateKeyPairSync,sign} from 'node:crypto';
import {openGitHubStore} from '../github-store.mjs';
import {makeWorkerRuntime} from '../worker.mjs';

const response=(data,status=200)=>Response.json(data,{status});
function repository(){
 let version,content;
 let privateRepo=true;
 let conflict=false;
 const fetcher=async(url,init={})=>{
   assert.match(url,/^https:\/\/api\.github\.com\/repos\/owner\/trip-data/);
   if (!url.includes('/contents/')) return response({private:privateRepo,archived:false});
   if (init.method==='GET')return content ? response({type:'file',encoding:'base64',content,sha:version}) : response({},404);
   const data=JSON.parse(init.body);
   if(conflict){conflict=false;return response({},409);}
   if(data.sha!==version)return response({},409);
   content=data.content;
   version=createHash('sha1').update(content).digest('hex');
   return response({},200);
 };
 return {fetcher,state:()=>Buffer.from(content,'base64').toString(),public:()=>{privateRepo=false;},collide:()=>{conflict=true;}};
}
const env=()=>({GITHUB_TRIP_REPO:'owner/trip-data',GITHUB_TRIP_TOKEN:'fixture-token',
  TRIP_DATA_KEY:randomBytes(32).toString('base64url')});
const trip={destination:'Confidential travel',start:'2099-01-01',end:'2099-01-02',stops:[]};
const owner={account:'account-a'},member={account:'account-b'};

test('encrypted GitHub storage isolates identities, retries Git SHA conflicts and imports a separate copy',async()=>{
 const fake=repository(),settings=env();
 const first=openGitHubStore(settings,fake.fetcher),second=openGitHubStore(settings,fake.fetcher);
 fake.collide();
 const created=await first.create(trip,owner.account);
 assert.equal(created.key,undefined);
 assert.equal((await second.read(created.id,owner)).data.destination,trip.destination);
 assert.equal((await second.listAccount(member.account)).length,0);
 assert.deepEqual(await first.setFavorite(owner.account,'fixture_favorite',true),{saved:true});
 assert.deepEqual(await second.listFavorites(owner.account),['fixture_favorite']);
 assert.deepEqual(await second.listFavorites(member.account),[]);
 assert.ok(!fake.state().includes('fixture_favorite'));
 await second.setFavorite(owner.account,'fixture_favorite',false);
 assert.deepEqual(await first.listFavorites(owner.account),[]);
 await assert.rejects(second.read(created.id,member),{status:404});
 const invite=await first.share(created.id,owner,{permission:'view',snapshot:true,hours:2});
 const withInvite={...member,capability:invite.secret};
 const copy=await second.importShare(created.id,withInvite);
 assert.notEqual(copy.id,created.id);
 await second.update(copy.id,member,1,{...trip,destination:'My copy'});
 assert.equal((await first.read(created.id,owner)).data.destination,trip.destination);
 assert.equal((await second.listAccount(member.account))[0].destination,'My copy');
 await first.revoke(created.id,owner,invite.secret);
 await assert.rejects(second.read(created.id,withInvite),{status:404});
 assert.equal((await second.read(copy.id,member)).data.destination,'My copy');
 assert.ok(!fake.state().includes('Confidential travel'));
 assert.ok(!fake.state().includes(invite.secret));
 await assert.rejects(openGitHubStore(env(),fake.fetcher).read(copy.id,member),{code:'githubDataKey'});
 fake.public();
 await assert.rejects(openGitHubStore(settings,fake.fetcher).read(copy.id,member),{code:'githubPrivate'});
});

test('Cloudflare account gate requires signed user identities and imports only a shared plan',async()=>{
 const fake=repository();
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk={...publicKey.export({format:'jwk'}),kid:'sample',alg:'RS256',use:'sig'};
 const cfg={...env(),ACCESS_TEAM_DOMAIN:'team.cloudflareaccess.com',ACCESS_AUDIENCE:'app-test',
   ASSETS:{fetch:async()=>new Response('<h1>Planner</h1>')}};
 const issuer='https://team.cloudflareaccess.com';
 const worker=makeWorkerRuntime(cfg,async(url,init)=>url===issuer+'/cdn-cgi/access/certs' ? response({keys:[jwk]}) : fake.fetcher(url,init));
 const ctx={waitUntil(){}};
 function jwt(name,extra={}){
   const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
   const header=encode({alg:'RS256',kid:jwk.kid});
   const payload=encode({iss:issuer,aud:[cfg.ACCESS_AUDIENCE],exp:Math.floor(Date.now()/1000)+1000,
     sub:name,email:name+'@example.com',...extra});
   const pair=header+'.'+payload;
   return pair+'.'+sign('sha256',Buffer.from(pair),privateKey).toString('base64url');
 }
 const alice=jwt('alice'),bob=jwt('bob');
 async function hit(path,method,status,identity,body,key){
   const result=await worker.handle(new Request('https://planner.workers.dev'+path,{method,headers:{
     ...(identity?{'Cf-Access-Jwt-Assertion':identity}:{}),...(key?{Authorization:'Bearer '+key}:{}),
     'Content-Type':'application/json',
   },body:body?JSON.stringify(body):undefined}),ctx);
   assert.equal(result.status,status);
   return result.json();
 }
 await assert.rejects(hit('/api/my-trips','GET',401,null),{status:401});
 await assert.rejects(hit('/api/my-trips','GET',401,jwt('alice',{aud:['different']})),{status:401});
 const forged=alice.slice(0,-8)+'AAAAAAAA';
 await assert.rejects(hit('/api/my-trips','GET',401,forged),{status:401});
 const saved=await hit('/api/trips','POST',201,alice,trip);
 const path='/api/trips/'+saved.id;
 await hit(path,'GET',404,bob);
 const invitation=await hit(path+'/shares','POST',201,alice,{permission:'view',snapshot:false,hours:1});
 const result=await hit(path+'/import','POST',201,bob,null,invitation.secret);
 assert.notEqual(result.id,saved.id);
 assert.deepEqual((await hit('/api/my-trips','GET',200,bob)).map(item=>item.id),[result.id]);
 assert.deepEqual((await hit('/api/my-trips','GET',200,alice)).map(item=>item.id),[saved.id]);
 await hit(path,'PUT',403,bob,{...trip,version:1},invitation.secret);
 await hit(path,'DELETE',403,bob,null,invitation.secret);
 await hit(path,'DELETE',200,alice,null,saved.key);
 await hit(path,'GET',404,alice,null,saved.key);
 await hit(path,'GET',404,bob,null,invitation.secret);
 await hit('/api/trips/'+result.id,'GET',200,bob);
});

test('password and Korean or numeric usernames authenticate independent accounts',async()=>{
 const fake=repository();
 const cfg={...env(),TRIP_ACCESS_USERS:JSON.stringify({'여행123':'fixture passphrase for first','2048':'fixture passphrase for second'}),
   ASSETS:{fetch:async request=>new Response(new URL(request.url).pathname.includes('private-login')?'Login screen':'Planner')}};
 const worker=makeWorkerRuntime(cfg,fake.fetcher);
 const ctx={waitUntil(){}};
 async function call(path,method,cookie,data,capability){
   return worker.handle(new Request('https://test-workers.workers.dev'+path,{method,headers:{
     ...(cookie?{cookie}:{}),...(capability?{Authorization:'Bearer '+capability}:{}),'Content-Type':'application/json',
   },body:data?JSON.stringify(data):undefined}),ctx);
 }
 const settings=await (await call('/api/login-settings','GET')).json();
 assert.equal(settings.requiresId,true);
 assert.match(await (await call('/','GET')).text(),/Login screen/);
 assert.equal((await call('/api/private-login','POST',null,{loginId:'여행123',password:'incorrect'})).status,401);
 async function login(loginId,password){
   const result=await call('/api/private-login','POST',null,{loginId,password});
   assert.equal(result.status,200);
   assert.match(result.headers.get('set-cookie'),/; Secure/);
   return result.headers.get('set-cookie').split(';')[0];
 }
 const alice=await login('여행123','fixture passphrase for first');
 const bob=await login('2048','fixture passphrase for second');
 assert.equal((await (await call('/api/private-status','GET',alice)).json()).username,'여행123');
 const created=await (await call('/api/trips','POST',alice,trip)).json();
 const path='/api/trips/'+created.id;
 assert.equal((await call(path,'GET',bob)).status,404);
 const invite=await (await call(path+'/shares','POST',alice,{permission:'view',snapshot:false,hours:1})).json();
 assert.equal((await call(path,'GET',bob,null,invite.secret)).status,200);
 const imported=await (await call(path+'/import','POST',bob,null,invite.secret)).json();
 assert.notEqual(imported.id,created.id);
 assert.deepEqual((await (await call('/api/my-trips','GET',bob)).json()).map(item=>item.id),[imported.id]);
 const reset={...cfg,TRIP_ACCESS_USERS:JSON.stringify({'여행123':'changed fixture password only','2048':'fixture passphrase for second'})};
 const afterReset=makeWorkerRuntime(reset,fake.fetcher);
 assert.equal((await afterReset.handle(new Request('https://test-workers.workers.dev/api/private-status',{headers:{cookie:alice}}),ctx)).status,401);
 assert.equal((await afterReset.handle(new Request('https://test-workers.workers.dev/api/private-status',{headers:{cookie:bob}}),ctx)).status,200);
});
