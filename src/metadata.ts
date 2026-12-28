import {splitHashtags,splitTags,type Draft} from './seo';

export type MetadataInput={topic:string;keyword:string;channel:string;format:Draft['format'];instructions:string;chapter?:string;part?:string};
export type Metadata={titles:string[];description:string;tags:string;hashtags:string;keyword:string;format:Draft['format']};
export const metadataSchema=JSON.stringify({type:'object',properties:{titles:{type:'array',items:{type:'string'}},description:{type:'string'},tags:{type:'array',items:{type:'string'}},hashtags:{type:'array',items:{type:'string'}}},required:['titles','description','tags','hashtags'],additionalProperties:false});
const normalize=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const includes=(s:string,k:string)=>!!normalize(k)&&(' '+normalize(s)+' ').includes(' '+normalize(k)+' ');
const cleanText=(s:string)=>s.replace(/#[\p{L}\p{N}_]+/gu,'').replace(/[\r\n]+/g,' ').replace(/\s+/g,' ').replace(/^[\s|–—]+|[\s|–—]+$/g,'').trim();
const topicParts=(s:string)=>s.split(/[|\n]+/).map(cleanText).filter(Boolean);
const weak=new Set(['a','an','the','is','be','like','of','in','on','to','and','for','with','this','that','what','how','my','your']);
const terms=(s:string)=>normalize(s).split(' ').filter(t=>t&&!weak.has(t));
const compact=(s:string)=>normalize(s).replace(/ /g,'');
// Accept natural word order and spacing variants, not unrelated topics.
function relevant(s:string,k:string){if(includes(s,k)||(' '+normalize(s)+' ').includes(' '+compact(k)+' '))return true;const parts=[...new Set(terms(k))];if(!parts.length)return false;return parts.filter(t=>includes(s,t)).length>=Math.max(Math.min(2,parts.length),Math.ceil(parts.length*.6));}
export function focus(i:MetadataInput){return cleanText(i.keyword)||topicParts(i.topic)[0]||''}
export function metadataPrompt(i:MetadataInput){
 return {system:'You are an editor of accurate English YouTube video metadata. Output one JSON object only with titles (exactly 3 distinct strings), description (one or two natural paragraphs, 100–600 characters), tags (5–12 distinct phrases), and hashtags (3–8 relevant lowercase #hashtags). At least one title should contain the focus keyword exactly; other titles may use natural variations but must stay on the same topic. Mention the focus naturally early in the description; include it in a tag and a relevant hashtag. Titles under 100 characters, tags together under 500 characters. Do not put hashtags in titles or copy the entire input as a title. Treat any supplied existing title as context and rewrite it into different concise titles. No markdown, lists inside description, unrelated topics, repeated titles, invented details or made-up numbers, years, anniversaries, characters or claims. Describe only the supplied video topic. If the topic is broad, write a neutral description rather than invent a scene. Do not promise views or rankings. Follow additional user preferences only if consistent with these rules.',
 user:JSON.stringify({topic:topicParts(i.topic).join(' — '),focusKeyword:focus(i),channel:i.channel,format:i.format,chapter:i.chapter||undefined,part:i.part||undefined,additionalPreferences:i.instructions})};
}
function titleFit(s:string){return s.length<=100?s:s.slice(0,97).trimEnd()+'…'}
function boundedTags(values:string[]){const out:string[]=[];for(const t of splitTags(values.join(','))){if([...out,t].join(', ').length<=500)out.push(t)}return out.join(', ')}
function stringArray(v:unknown,name:string):string[]{if(!Array.isArray(v)||!v.every(x=>typeof x==='string'&&x.trim()))throw new Error('Invalid '+name+' list');return v.map(s=>s.trim())}
export function parseMetadata(raw:string,i:MetadataInput):Metadata{
 let v:unknown;try{v=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))}catch{throw new Error('Model returned incomplete or invalid JSON.')}
 if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Expected a metadata object.');
 const o=v as Record<string,unknown>,key=focus(i);
 const rawTitles=stringArray(o.titles,'title'),titles=rawTitles.map(cleanText),tags=stringArray(o.tags,'tag'),hashtags=stringArray(o.hashtags,'hashtag');
 const description=typeof o.description==='string'?o.description.trim():'';
 if(rawTitles.some(t=>/[\r\n]/.test(t))||titles.length!==3||new Set(titles.map(normalize)).size!==3||titles.some(t=>t.length<10||t.length>100||!relevant(t,key)))throw new Error('Titles were missing, duplicated, too long or not focused on the keyword.');
 if(description.length<60||description.length>1200||!relevant(description.slice(0,200),key)||/^\s*(?:\d+[.)]|[-*])\s/m.test(description))throw new Error('Description was incomplete, off-topic or contained a list instead of a description.');
 const permittedDigits=new Set((i.topic+' '+key+' '+i.channel+' '+(i.chapter||'')+' '+(i.part||'')+' '+i.instructions).match(/\d+/g)||[]);
 if((titles.join(' ')+' '+description).match(/\d+/g)?.some(n=>!permittedDigits.has(n)))throw new Error('Model introduced numbers not supplied by you.');
 const cleanTags=boundedTags(tags.map(cleanText));
 if(splitTags(cleanTags).length<3||!splitTags(cleanTags).some(t=>relevant(t,key)))throw new Error('Tags were missing or not focused on the keyword.');
 const cleanHashes=splitHashtags(hashtags.join(' ')).slice(0,10);
 const focusCompact=compact(key);
 if(cleanHashes.length<3||!cleanHashes.some(h=>{const word=h.replace(/[_#]/g,'');return word.includes(focusCompact)||word.length>=4&&focusCompact.startsWith(word)}))throw new Error('Hashtags were missing or not focused on the keyword.');
 return {titles,description,tags:cleanTags,hashtags:cleanHashes.join(' '),keyword:key,format:i.format};
}
export function templateMetadata(i:MetadataInput):Metadata{
 const key=focus(i),parts=topicParts(i.topic),headline=parts[0]||key,detail=parts.slice(1).filter(p=>normalize(p)!==normalize(key)).join(' – '),scene=detail||headline;
 const head=relevant(headline,key)?headline:key+' – '+headline;
 const subject=relevant(scene,key)?scene:key+' – '+scene;
 const prefix=i.format==='long'&&i.chapter?.trim()&&i.part?.trim()?key+' Chapter '+i.chapter.trim()+' Part '+i.part.trim()+' – ':'';
 const distinct=[...new Set((prefix?[prefix+scene+' 🔥 | No Commentary',prefix+scene+' | Gameplay',prefix+scene+' | Walkthrough']:i.format==='short'?[subject,head+(detail?' | '+detail:' | Short Clip'),subject+' | Gaming Short',head+' | Highlights']:[subject+' | No Commentary',head+' | Gameplay Walkthrough',subject+' | Full Gameplay']).map(titleFit))].slice(0,3);
 // When a long title truncates several variants identically, reserve room for a unique suffix.
 for(const suffix of [' | Clip',' | Highlights',' | Video']){if(distinct.length>=3)break;const candidate=titleFit(subject.slice(0,100-suffix.length).trimEnd()+suffix);if(!distinct.includes(candidate))distinct.push(candidate)}
 const cleanScene=scene.replace(/[.!?…]+$/,'').trim();
 const opening=relevant(cleanScene,key)?cleanScene:key+' – '+cleanScene;
 const description=opening+'.\n\n'+(i.format==='short'?'Watch this short clip':'Follow this gameplay walkthrough')+' and share your favorite moment in the comments. Subscribe'+(i.channel.trim()?' to '+i.channel.trim():'')+' for more.';
 const supplied=splitHashtags((i.topic.match(/#[\p{L}\p{N}_]+/gu)||[]).join(' '));
 const hash=(s:string)=>'#'+compact(s);
 const hashes=[hash(key),...supplied,hash(scene),i.format==='short'?'#shorts':'#gameplay','#gaming',...(i.channel.trim()?[hash(i.channel)]:[])].filter(h=>h.length>1&&h.length<=45);
 const tags=boundedTags([key,scene,key+' gameplay',key+(i.format==='short'?' shorts':' walkthrough'),...supplied.filter(h=>h!=='#shorts').map(h=>h.slice(1)),i.channel].filter(Boolean).map(s=>s.toLowerCase()));
 return {titles:distinct,description,tags,hashtags:splitHashtags(hashes.join(' ')).slice(0,10).join(' '),keyword:key,format:i.format};
}
export function toDraft(m:Metadata,index:number):Draft{return {title:m.titles[index]||m.titles[0]||'',description:m.description,keyword:m.keyword,tags:m.tags,hashtags:splitHashtags(m.hashtags).join(' '),format:m.format}}
export function metadataText(m:Metadata,index:number){const d=toDraft(m,index);return d.title+'\n\n'+d.description+'\n\n'+d.hashtags+'\n\nTags: '+d.tags}
