export function readLocal<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem('ytseo:v2:'+key)??'null')??fallback}catch{return fallback}}
export function writeLocal(key:string,value:unknown){try{localStorage.setItem('ytseo:v2:'+key,JSON.stringify(value));return true}catch{return false}}
export function quotaDay(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export type Quota={day:string;search:number;other:number;analytics:number;uploads?:number;writes?:number};
export function getQuota(now=new Date()):Quota{const day=quotaDay(now);const q=readLocal<Quota>('quota',{day,search:0,other:0,analytics:0});return q.day===day?q:{day,search:0,other:0,analytics:0}}
export function countRequest(resource:string,cost=1){const q=getQuota();if(resource==='search')q.search++;else if(resource==='analytics')q.analytics++;else if(resource==='upload')q.uploads=(q.uploads||0)+1;else if(resource==='mutation'){q.other+=cost;q.writes=(q.writes||0)+1}else q.other+=cost;writeLocal('quota',q)}
export function dateRange(days:number,now=new Date()){const end=new Date(now.getTime()-2*86400000);return {start:new Date(end.getTime()-(days-1)*86400000).toISOString().slice(0,10),end:end.toISOString().slice(0,10)}}
export function videoId(input:string){const s=input.trim();if(/^[\w-]{11}$/.test(s))return s;try{const u=new URL(s);const id=u.hostname==='youtu.be'?u.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1]:null;if(id&&/^[\w-]{11}$/.test(id))return id}catch{}throw new Error('Enter a YouTube video ID or URL.')}
export function progress(value:number,target:number){return Math.min(100,Math.max(0,value/target*100))}
export function csv(rows:(string|number)[][]){return rows.map(row=>row.map(v=>{let s=String(v);if(typeof v==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(',')).join('\r\n')}
export function convertTime(date:string,time:string,source:string,target:string){
  // Resolve the wall clock by matching exact formatted input; detect gaps and ambiguous DST hours.
  const base=Date.parse(date+'T'+time+':00Z');if(!Number.isFinite(base))throw new Error('Choose a valid date and time.');
  const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:source,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const matches:number[]=[];for(let off=-14*60;off<=14*60;off+=15){const instant=base+off*60000;const parts=Object.fromEntries(fmt.formatToParts(instant).map(p=>[p.type,p.value]));if(parts.year+'-'+parts.month+'-'+parts.day===date&&parts.hour+':'+parts.minute===time)matches.push(instant)}
  if(!matches.length)throw new Error('This local time does not exist (daylight saving transition). Choose another time.');
  return matches.map(t=>new Intl.DateTimeFormat('en-GB',{timeZone:target,dateStyle:'full',timeStyle:'short'}).format(t));
}
