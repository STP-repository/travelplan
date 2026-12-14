import { randomBytes, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const token = () => randomBytes(32).toString('base64url');
const hash = value => createHash('sha256').update(value).digest('hex');
import { fault } from './faults.mjs';
export { fault } from './faults.mjs';

export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS favorites (
      account TEXT NOT NULL, place TEXT NOT NULL, PRIMARY KEY(account,place)
    );
  `);
  // R09 — add account column if not present (safe migration)
  const cols=db.prepare('PRAGMA table_info(trips)').all();
  if(!cols.some(c=>c.name==='account')) db.exec('ALTER TABLE trips ADD COLUMN account TEXT');
  db.exec(`
    CREATE TABLE IF NOT EXISTS shares (
      secret TEXT PRIMARY KEY, trip TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      permission TEXT NOT NULL, expires INTEGER NOT NULL, snapshot TEXT
    );
    CREATE TABLE IF NOT EXISTS weather_watch (
      trip TEXT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
      interval INTEGER NOT NULL, due INTEGER, lease TEXT, result TEXT
    );
    CREATE INDEX IF NOT EXISTS weather_watch_due ON weather_watch(due);
    CREATE TABLE IF NOT EXISTS weather_undo (
      trip TEXT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
      version INTEGER NOT NULL, previous TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS history (
      trip TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      version INTEGER NOT NULL, changed INTEGER NOT NULL, reason TEXT NOT NULL,
      PRIMARY KEY (trip, version)
    );
  `);

  // key may be a string token or {capability, account} object
  const capability = key => typeof key === 'object' && key !== null ? key.capability : key;

  function access(id, key) {
    const cap = capability(key);
    if (!cap) throw fault(404, 'unavailable');
    const row = db.prepare('SELECT * FROM trips WHERE id=?').get(id);
    if (!row) throw fault(404, 'unavailable');
    if (row.owner === hash(cap)) return { row, permission: 'owner' };
    const share = db.prepare('SELECT * FROM shares WHERE secret=? AND trip=? AND expires>?')
      .get(hash(cap), id, Date.now());
    if (!share) throw fault(404, 'unavailable');
    return { row, permission: share.permission, snapshot: share.snapshot };
  }

  function read(id, key) {
    const { row, permission, snapshot } = access(id, key);
    return { ...(snapshot ? JSON.parse(snapshot) : { version: row.version, data: JSON.parse(row.data) }), permission };
  }

  return {
    create(data, account) {
      const id = token();
      const key = token();
      db.prepare('INSERT INTO trips (id,owner,version,data,account) VALUES (?,?,1,?,?)').run(id, hash(key), JSON.stringify(data), account ?? null);
      return { id, key, version: 1, data, permission: 'owner' };
    },
    listAccount(account) {
      if (!account) throw fault(401, 'privateRequired');
      return db.prepare('SELECT id,data FROM trips WHERE account=? ORDER BY rowid DESC LIMIT 200').all(account)
        .map(row => { const d=JSON.parse(row.data); return {id:row.id,destination:d.destination,start:d.start,end:d.end}; });
    },
    readAccountTravelPreferences(account) {
      if (!account) return [];
      return db.prepare('SELECT data FROM trips WHERE account=? ORDER BY rowid DESC LIMIT 100').all(account)
        .map(row=>JSON.parse(row.data)).flatMap(data=>data.stops?.length && data.travelPreferences?[data.travelPreferences]:[]);
    },
    listFavorites(account) {
      if (!account) throw fault(401,'privateRequired');
      return db.prepare('SELECT place FROM favorites WHERE account=? ORDER BY rowid DESC').all(account).map(row=>row.place);
    },
    setFavorite(account,placeId,saved) {
      if (!account) throw fault(401,'privateRequired');
      if (saved) {
        const existing=db.prepare('SELECT 1 FROM favorites WHERE account=? AND place=?').get(account,placeId);
        if (!existing && db.prepare('SELECT count(*) AS count FROM favorites WHERE account=?').get(account).count>=200) {
          throw fault(400,'favoritesLimit');
        }
        db.prepare('INSERT OR IGNORE INTO favorites(account,place) VALUES (?,?)').run(account,placeId);
      } else {
        db.prepare('DELETE FROM favorites WHERE account=? AND place=?').run(account,placeId);
      }
      return {saved};
    },
    deleteTrip(id, key) {
      const { permission } = access(id, key);
      if (permission !== 'owner') throw fault(403, 'ownerOnly');
      db.prepare('DELETE FROM trips WHERE id=?').run(id);
    },
    duplicateTrip(id, key) {
      const { row } = access(id, key);
      const newId = token();
      const newKey = token();
      const acc = typeof key === 'object' && key !== null ? key.account : null;
      db.prepare('INSERT INTO trips (id,owner,version,data,account) VALUES (?,?,1,?,?)').run(newId, hash(newKey), row.data, acc ?? null);
      return { id: newId, key: newKey };
    },
    read,
    update(id, key, version, data, reason='manual') {
      db.exec('BEGIN IMMEDIATE');
      try {
        const { row, permission } = access(id, key);
        if (permission === 'view') throw fault(403, 'readOnly');
        if (reason!=='manual' && permission!=='owner') throw fault(403,'ownerOnly');
        const { changes } = db.prepare('UPDATE trips SET data=?, version=version+1 WHERE id=? AND version=?')
          .run(JSON.stringify(data), id, version);
        if (!changes) throw fault(409, 'conflict');
        const previous=JSON.parse(row.data);
        const locationKey=value=>JSON.stringify([value.start,value.end,value.location]);
        if (locationKey(previous)!==locationKey(data)) {
          if (data.location) db.prepare('UPDATE weather_watch SET due=?, lease=NULL, result=NULL WHERE trip=?').run(Date.now(),id);
          else db.prepare('DELETE FROM weather_watch WHERE trip=?').run(id);
        }
        if (reason==='weatherSwap') {
          db.prepare('INSERT INTO weather_undo VALUES (?,?,?) ON CONFLICT(trip) DO UPDATE SET version=excluded.version,previous=excluded.previous')
            .run(id,version+1,row.data);
        } else {
          db.prepare('DELETE FROM weather_undo WHERE trip=?').run(id);
        }
        db.prepare('INSERT INTO history VALUES (?, ?, ?, ?)').run(id, version + 1, Date.now(), reason);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return read(id, key);
    },
    weatherHistory(id,key) {
      const {snapshot,permission,row}=access(id,key);
      if (snapshot) return {history:[],canRestore:false};
      const history=db.prepare('SELECT version,changed,reason FROM history WHERE trip=? AND reason<>? ORDER BY version DESC LIMIT 20')
        .all(id,'manual');
      const canRestore=permission==='owner' && Boolean(db.prepare('SELECT 1 FROM weather_undo WHERE trip=? AND version=?').get(id,row.version));
      return {history,canRestore};
    },
    undoWeatherSwap(id,key,version) {
      if (read(id,key).permission!=='owner') throw fault(403,'ownerOnly');
      const undo=db.prepare('SELECT previous FROM weather_undo WHERE trip=? AND version=?').get(id,version);
      if (!undo) throw fault(409,'swapStale');
      return this.update(id,key,version,JSON.parse(undo.previous),'weatherRestore');
    },
    share(id, key, { permission, snapshot, hours }) {
      const current = read(id, key);
      if (current.permission !== 'owner') throw fault(403, 'ownerOnly');
      const secret = token();
      db.prepare('INSERT INTO shares VALUES (?, ?, ?, ?, ?)').run(
        hash(secret), id, permission, Date.now() + hours * 3600000,
        snapshot ? JSON.stringify({ version: current.version, data: current.data }) : null,
      );
      return { secret, managementId:hash(secret) };
    },
    listShares(id,key) {
      if (read(id,key).permission!=='owner') throw fault(403,'ownerOnly');
      return db.prepare('SELECT secret AS managementId,permission,expires,snapshot IS NOT NULL AS snapshot FROM shares WHERE trip=? ORDER BY expires DESC')
        .all(id).map(row=>({...row,snapshot:Boolean(row.snapshot)}));
    },
    configureShare(id,key,managementId,{permission,snapshot}) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const current=read(id,key);
        if (current.permission!=='owner') throw fault(403,'ownerOnly');
        const now=Date.now();
        const row=db.prepare('SELECT snapshot FROM shares WHERE trip=? AND secret=? AND expires>?').get(id,managementId,now);
        if (!row) throw fault(404,'unavailable');
        const content=snapshot ? (row.snapshot ?? JSON.stringify({version:current.version,data:current.data})) : null;
        db.prepare('UPDATE shares SET permission=?,snapshot=? WHERE trip=? AND secret=?').run(permission,content,id,managementId);
        db.exec('COMMIT');
      } catch(error) { db.exec('ROLLBACK'); throw error; }
    },
    verifyShare(id,key,secret) {
      if (read(id,key).permission!=='owner') throw fault(403,'ownerOnly');
      const found=db.prepare('SELECT 1 FROM shares WHERE trip=? AND secret=? AND expires>?').get(id,hash(secret),Date.now());
      if(!found) throw fault(404,'unavailable');
    },
    revoke(id, key, secret, managementId) {
      if (read(id, key).permission !== 'owner') throw fault(403, 'ownerOnly');
      db.prepare('DELETE FROM shares WHERE trip=? AND secret=?').run(id, managementId ?? hash(secret));
    },
    readWeather(id,key) {
      const {snapshot,permission}=access(id,key);
      if (snapshot) return {interval:null,result:null};
      const watch=db.prepare('SELECT interval, result FROM weather_watch WHERE trip=?').get(id);
      return {interval:watch?.interval ?? null,result:watch?.result ? JSON.parse(watch.result) : null,permission};
    },
    watchWeather(id,key,interval,now) {
      const {row,permission}=access(id,key);
      if (permission!=='owner') throw fault(403,'ownerOnly');
      if (interval===null) {
        db.prepare('DELETE FROM weather_watch WHERE trip=?').run(id);
        return;
      }
      if (!JSON.parse(row.data).location) throw fault(400,'weatherNoLocation');
      db.prepare('INSERT INTO weather_watch(trip,interval,due) VALUES (?,?,?) ON CONFLICT(trip) DO UPDATE SET interval=excluded.interval,due=excluded.due,lease=NULL,result=NULL')
        .run(id,interval,now);
    },
    claimWeather(now) {
      const due=db.prepare('SELECT w.trip AS id,w.interval,w.result,t.data FROM weather_watch w JOIN trips t ON t.id=w.trip WHERE w.due<=? ORDER BY w.due LIMIT 4').all(now);
      const claim=db.prepare('UPDATE weather_watch SET due=?,lease=? WHERE trip=? AND due<=?');
      return due.flatMap(row=>{
        const lease=token();
        return claim.run(now+600000,lease,row.id,now).changes ?
          [{...row,data:JSON.parse(row.data),previous:row.result ? JSON.parse(row.result) : null,lease}] : [];
      });
    },
    finishWeather(id,lease,next,result) {
      db.prepare('UPDATE weather_watch SET due=?,result=?,lease=NULL WHERE trip=? AND lease=?')
        .run(next,JSON.stringify(result),id,lease);
    },
    failWeather(id,lease,retry,next,at) {
      const previous=db.prepare('SELECT result FROM weather_watch WHERE trip=? AND lease=?').get(id,lease);
      if (!previous) return;
      const result=previous.result ? JSON.parse(previous.result) : {};
      const failures=result.state==='weatherFailed' ? (result.failures ?? 0)+1 : 1;
      this.finishWeather(id,lease,failures<3 ? retry : next,{...result,state:'weatherFailed',failedAt:at,failures:failures<3 ? failures : 0});
    },
    close() { db.close(); },
  };
}
