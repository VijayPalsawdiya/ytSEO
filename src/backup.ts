import {validDraft} from './creator-utils';
const prefix='ytseo:v2:';
const text=(x:unknown,n=10000):x is string=>typeof x==='string'&&x.length<=n;
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const arr=(x:unknown,valid:(v:unknown)=>boolean,max=500)=>Array.isArray(x)&&x.length<=max&&x.every(valid);
const id=(v:unknown)=>text(v,100)&&!!v;
export const backupValidators:Record<string,(v:unknown)=>boolean>={
 'ytseo:draft':validDraft,
 'ytseo:channel':v=>text(v,200),
 [prefix+'keywords']:v=>arr(v,x=>text(x,500)),
 [prefix+'keyword-history']:v=>arr(v,x=>text(x,500),50),
 [prefix+'watchlist']:v=>arr(v,x=>record(x)&&typeof x.id==='string'&&/^UC[\w-]{22}$/.test(x.id)&&text(x.note)),
 [prefix+'calendar']:v=>arr(v,x=>record(x)&&id(x.id)&&text(x.title,1000)&&typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&typeof x.time==='string'&&/^\d{2}:\d{2}$/.test(x.time)&&['Short','Long form','Live'].includes(String(x.format))&&['Idea','Draft','Ready','Published'].includes(String(x.status))&&text(x.notes)),
 [prefix+'monetization']:v=>record(v)&&['subs','hours','shorts','uploads'].every(k=>typeof v[k]==='string'&&/^\d*$/.test(v[k] as string))&&text(v.updated,100),
 [prefix+'ai-instructions']:v=>text(v,10000),
 [prefix+'draft-library']:v=>arr(v,x=>record(x)&&id(x.id)&&text(x.at,100)&&validDraft(x.draft),200)
};
const pick=(obj:Record<string,unknown>,keys:string[])=>Object.fromEntries(keys.map(k=>[k,obj[k]]));
function clean(key:string,v:unknown):unknown{
 if(key==='ytseo:draft')return pick(v as Record<string,unknown>,['title','description','keyword','tags','hashtags','format']);
 if(key===prefix+'draft-library')return (v as Record<string,unknown>[]).map(d=>({id:d.id,at:d.at,draft:clean('ytseo:draft',d.draft)}));
 if(key===prefix+'watchlist')return (v as Record<string,unknown>[]).map(d=>pick(d,['id','note']));
 if(key===prefix+'calendar')return (v as Record<string,unknown>[]).map(d=>pick(d,['id','title','date','time','format','status','notes']));
 if(key===prefix+'monetization')return pick(v as Record<string,unknown>,['subs','hours','shorts','uploads','updated']);
 return v;
}
export type Backup={version:1;createdAt:string;data:Record<string,unknown>};
export function exportBackup(storage:Pick<Storage,'getItem'>):Backup{
 const data:Record<string,unknown>={};for(const [key,valid] of Object.entries(backupValidators)){try{const raw=storage.getItem(key);if(raw!==null){const v=JSON.parse(raw);if(valid(v))data[key]=clean(key,v)}}catch{}}
 return {version:1,createdAt:new Date().toISOString(),data}
}
export function validateBackup(raw:string):Backup{
 if(raw.length>5_000_000)throw new Error('Backup file too large.');
 const b:unknown=JSON.parse(raw);
 if(!record(b)||b.version!==1||!text(b.createdAt,100)||!record(b.data))throw new Error('Unsupported backup format.');
 for(const [key,value] of Object.entries(b.data)){if(!Object.hasOwn(backupValidators,key)||!backupValidators[key](value))throw new Error('Invalid or disallowed backup field: '+key)}
 return {version:1,createdAt:b.createdAt,data:Object.fromEntries(Object.entries(b.data).map(([k,v])=>[k,clean(k,v)]))};
}
export function restoreBackup(raw:string,storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>){
 const b=validateBackup(raw);const previous=new Map<string,string|null>();
 try{for(const [key,v] of Object.entries(b.data)){previous.set(key,storage.getItem(key));storage.setItem(key,JSON.stringify(v))}}catch(e){for(const [key,v] of previous){try{if(v===null)storage.removeItem(key);else storage.setItem(key,v)}catch{}}throw new Error('Could not restore backup; storage may be full. Check your local data.')}
 return Object.keys(b.data).length;
}
