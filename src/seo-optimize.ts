import {audit,splitHashtags,splitTags,type Draft} from './seo';
import {toDraft,type Metadata} from './metadata';

const normalize=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains=(s:string,k:string)=>!!normalize(k)&&(' '+normalize(s)+' ').includes(' '+normalize(k)+' ');
const trim=(s:string,max:number)=>{
 if(s.length<=max)return s;
 const part=s.slice(0,max).replace(/[\uD800-\uDBFF]$/,'');
 const boundary=part.lastIndexOf(' ');
 return (boundary>max*.65?part.slice(0,boundary):part).trimEnd().replace(/[|–—,;:]+$/,'').trimEnd();
};
const clean=(s:string)=>s.replace(/#[\p{L}\p{N}_]+/gu,'').replace(/\s+/g,' ').trim().replace(/^[|–—\s]+|[|–—\s]+$/g,'');
export function optimizeDraft(d:Draft):Draft{
 const keyword=d.keyword.trim().replace(/\s+/g,' ');
 // Do not silently replace an impossible or vague focus phrase, or manufacture metadata for an empty draft.
 if(!normalize(keyword)||keyword.length>80||(!d.title.trim()&&!d.description.trim()))return {...d};
 let title=clean(d.title),description=d.description.trim();
 if(title){
  if(title.length>100)title=trim(title,100);
  if(!contains(title,keyword)){
   // Remove redundant shared game/subject prefix (e.g. GTA 6: ... | GTA 6 Funny Moments).
   const match=title.match(/^(.{1,70}?)\s*[:|–—]\s*(.+)$/u);
   if(match&&contains(keyword,match[1]))title=match[2].trim();
   title=trim(title,100-keyword.length-3)+' | '+keyword;
   title=title.replace(/^\s*\|\s*/,'');
  }
  if(title.length<25)title=trim(title+(d.format==='short'?' | Short Clip':' | Video'),100);
 }
 if(description){
  if(!contains(description.slice(0,160),keyword))description=keyword+' — '+description;
  if(description.length<100)description+='\n\nWatch the video and share your thoughts on this moment in the comments.';
  description=trim(description,5000);
 }
 const existing=splitTags(d.tags),tags:string[]=[],seen=new Set<string>();
 const appendTag=(s:string)=>{s=s.trim();const n=normalize(s);if(n&&!seen.has(n)&&[...tags,s].join(', ').length<=500){seen.add(n);tags.push(s)}};
 appendTag(keyword.replace(/,/g,' ').replace(/\s+/g,' '));
 existing.forEach(appendTag);
 if(tags.length<3&&title)appendTag(trim(clean(title.replace(keyword,'')),80));
 if(tags.length<3)appendTag(keyword+(d.format==='short'?' shorts':' video'));
 if(tags.length<3)appendTag(keyword+' highlights');
 const focused='#'+normalize(keyword).replace(/ /g,'');
 const hashes=splitHashtags(d.hashtags);
 const matching=hashes.findIndex(h=>h.replace(/_/g,'').includes(focused.slice(1)));
 if(matching<0)hashes.unshift(focused);else if(matching>=9)hashes.unshift(...hashes.splice(matching,1));
 if(d.format==='short'&&!hashes.includes('#shorts'))hashes.splice(1,0,'#shorts');
 return {...d,keyword,title,description,tags:tags.join(', '),hashtags:hashes.slice(0,10).join(' ')};
}
export function optimizeMetadata(m:Metadata):Metadata{
 // Apply shared fields once; evaluate each title against the exact same audit rules.
 const first=optimizeDraft(toDraft(m,0));
 return {...m,keyword:first.keyword,titles:m.titles.map(t=>optimizeDraft({...first,title:t}).title),description:first.description,tags:first.tags,hashtags:first.hashtags};
}
export function metadataScores(m:Metadata){return m.titles.map((_,index)=>audit(toDraft(m,index)).score)}
