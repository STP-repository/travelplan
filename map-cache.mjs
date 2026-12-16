import { createHash } from 'node:crypto';

export class MapLookupCache {
  constructor(state) {
    this.sql=state.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY, expires INTEGER NOT NULL, body TEXT NOT NULL)');
  }

  async fetch(request) {
    const key=new URL(request.url).pathname.slice(1);
    const now=Date.now();
    if (!/^[a-f0-9]{64}$/.test(key)) return new Response(null,{status:400});
    if (request.method==='GET') {
      const row=this.sql.exec('SELECT body FROM cache WHERE key = ? AND expires > ?',key,now).toArray()[0];
      return row?new Response(row.body,{headers:{'Content-Type':'application/json'}}):new Response(null,{status:404});
    }
    if (request.method!=='PUT') return new Response(null,{status:405});
    const body=await request.text();
    const expires=Number(request.headers.get('expires-at'));
    if (body.length>220000 || !Number.isSafeInteger(expires) || expires<=now || expires>now+600000) {
      return new Response(null,{status:400});
    }
    this.sql.exec('DELETE FROM cache WHERE expires <= ?',now);
    this.sql.exec('INSERT OR REPLACE INTO cache VALUES (?, ?, ?)',key,expires,body);
    this.sql.exec('DELETE FROM cache WHERE key IN (SELECT key FROM cache ORDER BY expires DESC LIMIT -1 OFFSET 256)');
    return new Response(null,{status:204});
  }
}

export function makeMapLookupCache(namespace) {
  if (!namespace) return;
  const objectId=namespace.idFromName('public-osm');
  const address=key=>'https://map-cache.internal/'+createHash('sha256').update(key).digest('hex');
  return {
    async get(key) {
      try {
        const result=await namespace.get(objectId).fetch(address(key));
        return result.ok?await result.json():null;
      } catch {return null;}
    },
    async put(key,value,expires) {
      try {
        await namespace.get(objectId).fetch(address(key),{
          method:'PUT',headers:{'expires-at':String(expires)},body:JSON.stringify(value),
        });
      } catch {}
    },
  };
}
