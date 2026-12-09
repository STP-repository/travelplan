import { createHash,createHmac,randomBytes,timingSafeEqual } from 'node:crypto';
import { fault } from './faults.mjs';

const eightHours=8*3600000;
const digest=value=>createHash('sha256').update(value).digest();
const isLoopback=value=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(value);

export function makePrivateAccess(env=process.env,clock=Date.now,secret=randomBytes(32)) {
  const value=env.PRIVATE_ACCESS_PASSWORD;
  if(!value)return null;
  if(value.length<16 || value.length>200) throw new Error('PRIVATE_ACCESS_PASSWORD must have 16–200 characters');
  const password=digest(value);
  let tries=0,nextReset=0;
  const sign=payload=>createHmac('sha256',secret).update(payload).digest();
  function local(req) {
    const host=req.headers.host ?? '';
    return env.PRIVATE_ACCESS_ALLOW_LOOPBACK==='1' && isLoopback(req.socket.remoteAddress) &&
      /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host);
  }
  const cookieName=req=>local(req)?'wta-private-local':'__Host-wta-private';
  function cookie(req,value,max){
    return cookieName(req)+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+max+(local(req)?'':'; Secure');
  }
  function authenticate(req){
    const pair=req.headers.cookie?.split(';').map(part=>part.trim()).find(part=>part.startsWith(cookieName(req)+'='));
    const token=pair?.slice(pair.indexOf('=')+1);
    if(!token || !/^\d{13}_[\w-]{22}\.[\w-]{43}$/.test(token))return false;
    const [payload,signature]=token.split('.');
    const expiry=Number(payload.split('_')[0]);
    const time=clock();
    return expiry>time && expiry<=time+eightHours && timingSafeEqual(sign(payload),Buffer.from(signature,'base64url'));
  }
  return {
    authenticate,
    login(req,input){
      const time=clock();
      if(time>=nextReset){tries=0;nextReset=time+60000;}
      if(tries>=8)throw fault(429,'privateRate');
      if(typeof input!=='string'||input.length>200||!timingSafeEqual(digest(input),password)){
        tries++;
        throw fault(401,'privateInvalid');
      }
      tries=0;
      const payload=String(time+eightHours)+'_'+randomBytes(16).toString('base64url');
      return cookie(req,payload+'.'+sign(payload).toString('base64url'),eightHours/1000);
    },
    logout(req){return cookie(req,'',0);},
  };
}
