// In-process guard; use an API gateway or Redis-backed limiter in multi-instance deployments.
const usage=new Map();
export function permitted(req,scope,max=8){const key=scope+':'+(req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'local');const now=Date.now();if(usage.size>5000)for(const [k,v] of usage)if(v.until<now)usage.delete(k);const prev=usage.get(key);if(!prev||prev.until<now){usage.set(key,{until:now+60000,count:1});return true}if(prev.count>=max)return false;prev.count++;return true;}
