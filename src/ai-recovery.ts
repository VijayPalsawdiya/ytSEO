import {focus,metadataPrompt,templateMetadata,type Metadata,type MetadataInput} from './metadata';
import {splitHashtags,splitTags} from './seo';

export type MetadataField='titles'|'description'|'tags'|'hashtags';
const fields:MetadataField[]=['titles','description','tags','hashtags'];
type PartialDraft={titles:string[];description:string;tags:string;hashtags:string};
export type AIDiagnostic={attempt:number;requested:MetadataField[];finishReason:string;raw:string;notes:string[]};
export type AIResult={metadata:Metadata;source:Record<MetadataField,'AI'|'Template'|'Mixed'>;diagnostics:AIDiagnostic[];model:string};
export type InferenceRequest={system:string;user:string;schema?:string;attempt:number};
export type InferenceResponse={raw:string;finishReason:string};
const norm=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const compact=(s:string)=>norm(s).replace(/ /g,'');
const noise=new Set('a an the i you your my in of on with for to and or is was were not be like this that what how funny moments moment gameplay gaming game games short shorts video clip videos attack'.split(' '));
// SEO phrase match is a soft quality signal, not a prerequisite for every title.
function grounded(s:string,i:MetadataInput){
 const words=new Set(norm(s).split(' '));
 const key=focus(i);
 if(key&&(' '+norm(s)+' ').includes(' '+norm(key)+' '))return true;
 const anchors=[...new Set(norm(i.topic+' '+key).split(' '))].filter(w=>w.length>=3&&!noise.has(w));
 return anchors.some(w=>words.has(w)||[...words].some(v=>v.length>=4&&(v===w+'s'||w===v+'s')))||norm(key).split(' ').filter(w=>w&&!noise.has(w)).some(w=>w.length>=2&&[...words].some(v=>v.startsWith(w)&&/^\d+$/.test(v.slice(w.length))));
}
function permitted(s:string,i:MetadataInput){
 const digits=new Set((i.topic+' '+i.keyword+' '+i.channel+' '+(i.chapter||'')+' '+(i.part||'')).match(/\d+/g)||[]);
 return !(s.match(/\d+/g)||[]).some(n=>!digits.has(n));
}
function cleanTitle(s:string){return s.replace(/^[\s*"-]*(?:\d+[.)]\s+|title\s*\d*\s*:\s*)?/i,'').replace(/#[\p{L}\p{N}_]+/gu,'').replace(/\*\*/g,'').replace(/[\s|–—]+$/g,'').trim()}
function safeTitle(s:string,i:MetadataInput){return s.length>=8&&s.length<=100&&!/[\r\n]/.test(s)&&grounded(s,i)&&permitted(s,i)}
function strings(v:unknown,separator:RegExp){return Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'):typeof v==='string'?v.split(separator):[]}
function objectFrom(raw:string):Record<string,unknown>|null{
 // Find a complete JSON object even when the model wraps it in Markdown or prose.
 const start=raw.indexOf('{');if(start<0)return null;
 let depth=0,quoted=false,escape=false;
 for(let n=start;n<raw.length;n++){
  const c=raw[n];if(quoted){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quoted=false;continue}
  if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0){try{const o=JSON.parse(raw.slice(start,n+1));return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch{return null}}
 }return null;
}
// On unconstrained retry, accept clearly labeled sections without treating the whole reply as a description.
function labeledFields(raw:string):Record<string,unknown>|null{
 const out:Record<string,string>={};let active:string|undefined;
 for(const line of raw.split(/\r?\n/)){
  const cleaned=line.replace(/^\s*#{1,6}\s*/,'').replace(/\*\*/g,'').trim();
  const match=cleaned.match(/^(titles?|description|tags|hashtags)\s*:\s*(.*)$/i);
  if(match){active=match[1].toLowerCase();if(active==='title')active='titles';out[active]=match[2];}
  else if(active&&cleaned)out[active]+=(out[active]?'\n':'')+cleaned;
 }
 return Object.keys(out).length?out:null;
}
function merge(raw:string,i:MetadataInput,p:PartialDraft,requested:MetadataField[]){
 const notes:string[]=[],o=objectFrom(raw)??labeledFields(raw);
 if(!o){notes.push('No complete JSON object or labeled metadata sections could be parsed.');return notes}
 if(requested.includes('titles')){
  const candidates=strings(o.titles??o.title,/\r?\n/).map(cleanTitle);
  for(const t of candidates)if(p.titles.length<3&&safeTitle(t,i)&&!p.titles.some(x=>norm(x)===norm(t)))p.titles.push(t);
  if(p.titles.length<3)notes.push('Accepted '+p.titles.length+'/3 distinct titles; missing or invalid titles will be retried.');
 }
 if(requested.includes('description')&&!p.description){
  const d=typeof o.description==='string'?o.description.trim().replace(/\*\*/g,''):'';
  if(d.length>=30&&d.length<=1200&&grounded(d,i)&&permitted(d,i)&&!/^\s*(?:\d+[.)]|[-*])\s/m.test(d))p.description=d;
  else notes.push('Description missing, too short, list-like, or not grounded in the input.');
 }
 if(requested.includes('tags')&&!p.tags){
  const seen=new Set<string>(),tags:string[]=[];
  for(const t of strings(o.tags,/[,\n]+/).map(s=>s.trim().replace(/^#/,'')).filter(s=>s&&s.length<=90&&permitted(s,i))){
   if(!seen.has(norm(t))&&[...tags,t].join(', ').length<=500){seen.add(norm(t));tags.push(t)}
  }
  if(tags.length>=2&&tags.some(t=>grounded(t,i)))p.tags=tags.join(', ');else notes.push('Tags missing or not tied to the supplied topic.');
 }
 if(requested.includes('hashtags')&&!p.hashtags){
  const hash=splitHashtags(strings(o.hashtags,/[,\s]+/).map(x=>x.trim().replace(/^#+/,'')).filter(x=>x&&/^[\p{L}\p{N}_]+$/u.test(x)&&x.length<=45&&permitted(x,i)).map(x=>'#'+x).join(' ')).slice(0,10);
  const anchors=norm(i.topic+' '+focus(i)).split(' ').filter(w=>w.length>=3&&!noise.has(w));
  if(hash.length>=2&&hash.some(h=>anchors.some(a=>compact(h).includes(a))))p.hashtags=hash.join(' ');else notes.push('Hashtags missing or not tied to the supplied topic.');
 }
 return notes;
}
const missing=(p:PartialDraft)=>fields.filter(f=>f==='titles'?p.titles.length<3:!p[f]);
const schemaFor=(wanted:MetadataField[])=>JSON.stringify({type:'object',properties:Object.fromEntries(wanted.map(f=>[f,f==='description'?{type:'string'}:{type:'array',items:{type:'string'}}])),required:wanted,additionalProperties:false});
export async function generateMetadataDraft(i:MetadataInput,model:string,infer:(r:InferenceRequest)=>Promise<InferenceResponse>,progress:(s:string)=>void):Promise<AIResult>{
 const partial:PartialDraft={titles:[],description:'',tags:'',hashtags:''},diagnostics:AIDiagnostic[]=[];
 const base=metadataPrompt(i);
 for(let attempt=1;attempt<=2;attempt++){
  const wanted=missing(partial);if(!wanted.length)break;
  progress(attempt===1?'Generating draft locally…':'Retrying only missing fields: '+wanted.join(', ')+'…');
  const task=wanted.map(f=>f==='titles'?'titles: '+(3-partial.titles.length)+' new, distinct titles of 25–100 characters; include the focus phrase naturally once where possible':f==='description'?'description: one natural paragraph, 100–350 characters; put the focus phrase within the first 160 characters':f==='tags'?'tags: 5 short relevant phrases including the complete focus phrase':'hashtags: 3–6 relevant lowercase hashtags including the focus phrase without spaces').join('; ');
  const request:InferenceRequest={attempt,schema:attempt===1?schemaFor(wanted):undefined,system:'Write accurate YouTube metadata from the supplied scene. '+(attempt===1?'Return one JSON object only, using the requested fields.':'Return one JSON object, or clearly labeled sections (Titles:, Description:, Tags:, Hashtags:) for only the requested fields.')+' No invented facts, numbers, or unrelated topics. No Markdown. Use the complete focus phrase naturally, without keyword stuffing. If the scene is more important, prioritize factual accuracy; the local editor can fix missing keyword placement. '+task+'.',user:base.user+(partial.titles.length?'\nExisting titles to avoid repeating: '+JSON.stringify(partial.titles):'')};
  try{
   const res=await infer(request);
   const notes=merge(res.raw,i,partial,wanted);
   if(res.finishReason==='length')notes.push('Model reached its output limit.');
   diagnostics.push({attempt,requested:wanted,finishReason:res.finishReason,raw:res.raw.slice(0,10000),notes});
  }catch(e){
   diagnostics.push({attempt,requested:wanted,finishReason:'error',raw:'',notes:[e instanceof Error?e.message:String(e)]});
  }
 }
 const fallback=templateMetadata(i);
 const aiCount=partial.titles.length;
 const titles=[...partial.titles];
 for(const t of fallback.titles)if(titles.length<3&&!titles.some(s=>norm(s)===norm(t)))titles.push(t);
 const source:AIResult['source']={titles:aiCount===0?'Template':aiCount===3?'AI':'Mixed',description:partial.description?'AI':'Template',tags:partial.tags?'AI':'Template',hashtags:partial.hashtags?'AI':'Template'};
 return {metadata:{...fallback,titles,description:partial.description||fallback.description,tags:partial.tags||fallback.tags,hashtags:partial.hashtags||fallback.hashtags},source,diagnostics,model};
}
