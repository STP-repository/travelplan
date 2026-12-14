import { fault } from './faults.mjs';

export const currencyCode = value => typeof value==='string' && /^[A-Z]{3}$/.test(value);
const amounts=/^(?:0|[1-9]\d{0,8})(?:\.\d{1,3})?$/;
export const amount = value => typeof value==='string' && amounts.test(value);
export const costKinds=['food','hotel','transport','admission','activity','other'];
export const unitTypes=['person','party'];
export const certaintyTypes=['estimated','confirmed'];

export function parseBudget(body) {
  if (body==null) return;
  const {currency,people,ceiling}=body;
  if (!currencyCode(currency) || !Number.isSafeInteger(people) || people<1 || people>999 ||
      (ceiling!=='' && !amount(ceiling))) throw fault(400,'budgetInvalid');
  return {currency,people,ceiling};
}
export function parseCost(body) {
  if (body==null) return;
  const {value,kind,unit,certainty}=body;
  if (!amount(value) || !costKinds.includes(kind) || !unitTypes.includes(unit) || !certaintyTypes.includes(certainty)) {
    throw fault(400,'budgetInvalid');
  }
  return {value,kind,unit,certainty};
}
export function makeRateProvider(fetcher=fetch) {
  const cache=new Map();
  const pending=new Map();
  return async (base,quote)=>{
    if(base===quote) return {base,quote,rate:1,date:null};
    const key=base+'/'+quote;
    const now=Date.now();
    const existing=cache.get(key);
    if(existing?.until>now) return existing.data;
    if(pending.has(key)) return pending.get(key);
    if(pending.size>=6) throw fault(429,'rateError');
    const work=(async()=>{
      try {
        const response=await fetcher('https://api.frankfurter.dev/v2/rate/'+key,{signal:AbortSignal.timeout(5000),redirect:'follow'});
        if(!response.ok) throw fault(502,'rateError');
        const data=await response.json();
        if(data.base!==base || data.quote!==quote || !Number.isFinite(data.rate) || data.rate<=0 ||
           typeof data.date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) throw fault(502,'rateError');
        if(cache.size>=128) cache.delete(cache.keys().next().value);
        cache.set(key,{data:{date:data.date,base,quote,rate:data.rate},until:now+15*60000});
        return cache.get(key).data;
      } catch (error) {
        if(error.status) throw error;
        throw fault(502,'rateError');
      }
    })();
    pending.set(key,work);
    try { return await work; } finally { pending.delete(key); }
  };
}
