import { fault } from './faults.mjs';

export function makeAccessIdentity(env,fetcher=fetch,clock=Date.now) {
  const team=String(env.ACCESS_TEAM_DOMAIN ?? '').replace(/^https:\/\//,'').replace(/\/$/,'');
  const audience=env.ACCESS_AUDIENCE;
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(team) || typeof audience!=='string' || !audience) {
    throw fault(503,'accessSetup');
  }
  const issuer='https://'+team;
  const keys=new Map();
  let refreshed=0;
  let pending;
  const authError=()=>fault(401,'privateRequired');

  async function fetchKeys(){
    if(!pending)pending=(async()=>{
      try{
        const response=await fetcher(issuer+'/cdn-cgi/access/certs',{signal:AbortSignal.timeout(5000),redirect:'follow'});
        if(!response.ok)throw new Error();
        const result=await response.json();
        if(!Array.isArray(result.keys))throw new Error();
        const trusted=new Map();
        for(const item of result.keys.slice(0,12)){
          if(item.kty==='RSA' && typeof item.kid==='string'){
            try{trusted.set(item.kid,await crypto.subtle.importKey('jwk',item,
              {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']));}catch{}
          }
        }
        if(!trusted.size)throw new Error();
        keys.clear();
        for(const [kid,key] of trusted)keys.set(kid,key);
        refreshed=clock();
      }catch{throw fault(503,'accessUnavailable');}
    })().finally(()=>{pending=undefined;});
    return pending;
  }

  return async function identify(headers) {
    const token=headers.get('cf-access-jwt-assertion');
    if(!token || token.length>12000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))throw authError();
    const [header,body,signature]=token.split('.');
    let info,claim;
    try{
      info=JSON.parse(Buffer.from(header,'base64url'));
      claim=JSON.parse(Buffer.from(body,'base64url'));
    }catch{throw authError();}
    const now=Math.floor(clock()/1000);
    if(info?.alg!=='RS256' || typeof info.kid!=='string' ||
        claim?.iss!==issuer || !Array.isArray(claim.aud) || !claim.aud.includes(audience) ||
        !Number.isSafeInteger(claim.exp) || claim.exp<=now ||
        (claim.nbf!==undefined && (!Number.isSafeInteger(claim.nbf)||claim.nbf>now+10)) ||
        typeof claim.sub!=='string' || !claim.sub || claim.sub.length>200 ||
        typeof claim.email!=='string' || claim.email.length>254 || !claim.email.includes('@'))throw authError();
    if(!keys.size || clock()-refreshed>3600000 || (!keys.has(info.kid)&&clock()-refreshed>30000))await fetchKeys();
    const key=keys.get(info.kid);
    if(!key || !(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,Buffer.from(signature,'base64url'),new TextEncoder().encode(header+'.'+body)))){
      throw authError();
    }
    return {subject:claim.sub,email:claim.email};
  };
}
