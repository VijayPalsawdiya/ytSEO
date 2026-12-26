type Entry={key:string;value:unknown;at:number};
const TTL=15*60*1000;
const DB='ytseo-cache';
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('responses',{keyPath:'key'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function transact<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('responses',mode);const req=run(tx.objectStore('responses'));tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onerror=()=>{db.close();reject(tx.error)};tx.onabort=()=>{db.close();reject(tx.error)};});}
export async function getCache<T>(key:string){try{const e=await transact<Entry|undefined>('readonly',s=>s.get(key));if(e&&Date.now()-e.at<TTL)return {data:e.value as T,at:e.at,cached:true};if(e)await transact('readwrite',s=>s.delete(key));}catch{/* storage unavailable: fetch normally */}return null;}
export async function setCache(key:string,value:unknown,at:number){try{await transact('readwrite',s=>s.put({key,value,at}));}catch{/* optional cache */}}
export async function clearCache(){await transact('readwrite',s=>s.clear());}
export async function pruneCache(){try{const entries=await transact<Entry[]>('readonly',s=>s.getAll());await Promise.all(entries.filter(e=>Date.now()-e.at>=TTL).map(e=>transact('readwrite',s=>s.delete(e.key))));}catch{/* optional cache */}}
