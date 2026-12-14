import { createHash,createHmac,randomBytes,timingSafeEqual } from 'node:crypto';
import { fault } from './faults.mjs';

const lifetime=8*3600000;
const digest=value=>createHash('sha256').update(value).digest();
const normalizeId=value=>typeof value==='string'?value.normalize('NFC').trim():'';
const codeId=/^[\p{L}\p{N}\p{M}_-]{1,60}$/u;
const loopback=req=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
  /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(req.headers.host ?? '');

export function makeCodeAccess(env,secret,clock=Date.now,store=null) {
  let configured;
  try{configured=JSON.parse(env.TRIP_ACCESS_USERS);}catch{throw fault(503,'accessSetup');}
  if(!configured||typeof configured!=='object'||Array.isArray(configured))throw fault(503,'accessSetup');
  const users=new Map();
  const accounts=new Map();
  for(const [value,password] of Object.entries(configured)){
    const id=normalizeId(value);
    if(!codeId.test(id)||users.has(id)||typeof password!=='string'||[...password].length<4||password.length>200){
      throw fault(503,'accessSetup');
    }
    const account=createHmac('sha256',secret).update('user:'+id).digest('hex');
    const user={id,account,digest:digest(password)};
    users.set(id,user);
    accounts.set(account,user);
  }
  if(!users.size)throw fault(503,'accessSetup');
  const dummy=digest('invalid-username-dummy');
  let attempts=0,reset=0;
  const signature=(payload,user)=>createHmac('sha256',secret).update(user.digest).update(payload).digest();
  const mobile=req=>env.PRIVATE_ACCESS_ALLOW_LOOPBACK==='1' && loopback(req);
  const cookieName=req=>mobile(req)?'wta-code-local':'__Host-wta-code';
  const cookie=(req,value,max)=>cookieName(req)+'='+value+'; Path=/; HttpOnly; SameSite=Strict'+(max===0?'; Max-Age=0':'')+(mobile(req)?'':'; Secure');

  async function loadRegisteredUser(accountKey){
    if(!store)return null;
    const stored=await store.findUser(accountKey);
    if(!stored)return null;
    const user={id:stored.id,account:accountKey,digest:Buffer.from(stored.passwordDigest,'hex')};
    accounts.set(accountKey,user);
    return user;
  }

  return {
    requiresId:true,
    canRegister:Boolean(store),
    async authenticate(req) {
      const pair=req.headers.cookie?.split(';').map(item=>item.trim()).find(item=>item.startsWith(cookieName(req)+'='));
      const raw=pair?.slice(pair.indexOf('=')+1);
      if(!raw || !/^\d{13}\.[a-f0-9]{64}\.[\w-]{22}\.[\w-]{43}$/.test(raw))return false;
      const [expiry,account,nonce,sig]=raw.split('.');
      const user=accounts.get(account) ?? await loadRegisteredUser(account);
      const time=clock();
      if(!user||Number(expiry)<=time||Number(expiry)>time+lifetime ||
        !timingSafeEqual(signature([expiry,account,nonce].join('.'),user),Buffer.from(sig,'base64url')))return false;
      return {name:user.id,account,admin:users.has(user.id)};
    },
    async login(req,password,idValue) {
      const time=clock();
      if(time>=reset){attempts=0;reset=time+60000;}
      if(attempts>=8)throw fault(429,'privateRate');
      const id=normalizeId(idValue);
      const accountKey=codeId.test(id)?createHmac('sha256',secret).update('user:'+id).digest('hex'):null;
      const user=users.get(id) ?? (accountKey ? await loadRegisteredUser(accountKey) : null);
      const supplied=typeof password==='string'&&password.length<=200 ? digest(password) : dummy;
      if(!timingSafeEqual(supplied,user?.digest ?? dummy)||!user){
        attempts++;
        throw fault(401,'privateInvalid');
      }
      const payload=[time+lifetime,user.account,randomBytes(16).toString('base64url')].join('.');
      return cookie(req,payload+'.'+signature(payload,user).toString('base64url'),lifetime/1000);
    },
    async register(req,loginId,password) {
      const time=clock();
      if(time>=reset){attempts=0;reset=time+60000;}
      if(attempts>=8)throw fault(429,'privateRate');
      const id=normalizeId(loginId);
      if(!codeId.test(id))throw fault(400,'invalidUsername');
      if(typeof password!=='string'||[...password].length<4||password.length>200)throw fault(400,'invalidPassword');
      if(!store)throw fault(503,'registrationDisabled');
      if(users.has(id)){attempts++;throw fault(409,'userExists');}
      const accountKey=createHmac('sha256',secret).update('user:'+id).digest('hex');
      await store.registerUser(accountKey,{id,passwordDigest:digest(password).toString('hex')});
      const user={id,account:accountKey,digest:digest(password)};
      accounts.set(accountKey,user);
      const payload=[time+lifetime,user.account,randomBytes(16).toString('base64url')].join('.');
      return cookie(req,payload+'.'+signature(payload,user).toString('base64url'),lifetime/1000);
    },
    checkAdmin(loginId){return users.has(normalizeId(loginId));},
    logout(req){return cookie(req,'',0);},
  };
}
