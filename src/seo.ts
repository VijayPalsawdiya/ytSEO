export type Draft={title:string;description:string;keyword:string;tags:string;hashtags:string;format:'short'|'long'};
export const emptyDraft:Draft={title:'',description:'',keyword:'',tags:'',hashtags:'',format:'short'};
export const splitTags=(s:string)=>[...new Set(s.split(/[,\n]+/).map(x=>x.trim()).filter(Boolean))];
export const splitHashtags=(s:string)=>[...new Set(s.split(/\s+/).filter(x=>/^#[\p{L}\p{N}_]+$/u.test(x)).map(x=>x.toLowerCase()))];
const normalize=(s:string)=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains=(s:string,k:string)=>!!normalize(k)&&(' '+normalize(s)+' ').includes(' '+normalize(k)+' ');
export function audit(d:Draft){
  const tags=splitTags(d.tags), hashes=splitHashtags(d.hashtags);
  const checks=[
    {label:'Title length',points:15,ok:d.title.trim().length>=25&&d.title.length<=100,tip:'Aim for 25–100 characters; put the main idea first.'},
    {label:'Keyword in title',points:20,ok:contains(d.title,d.keyword),tip:'Include the focus keyword naturally in your title.'},
    {label:'Description quality',points:15,ok:d.description.trim().length>=100&&d.description.length<=5000,tip:'Write at least 100 useful characters and stay within 5,000.'},
    {label:'Keyword in opening description',points:20,ok:contains(d.description.slice(0,160),d.keyword),tip:'Mention the topic in the first 160 characters.'},
    {label:'Relevant tag set',points:15,ok:tags.length>=3&&tags.join(',').length<=500&&tags.some(t=>contains(t,d.keyword)),tip:'Use at least 3 focused tags, one containing your keyword; keep total under 500 characters.'},
    {label:'Focused hashtags',points:15,ok:hashes.length>=1&&hashes.length<=10&&hashes.some(h=>h.replace(/_/g,'').includes(normalize(d.keyword).replace(/ /g,'')))&&!!normalize(d.keyword),tip:'Choose 1–10 relevant hashtags, including a version of your keyword.'}
  ];
  return {score:checks.reduce((n,c)=>n+(c.ok?c.points:0),0),checks};
}
const titleCase=(s:string)=>s.replace(/(^|\s)[a-z]/g,x=>x.toUpperCase());
const hash=(s:string)=>'#'+s.toLowerCase().replace(/[^\p{L}\p{N}_]/gu,'');
export function generate(topic:string,keyword:string,format:Draft['format'],channel:string,chapter:string,part:string){
  topic=topic.trim(); keyword=keyword.trim()||topic; channel=channel.trim();
  const subject=titleCase(keyword), detail=titleCase(topic);
  const head=normalize(topic).includes(normalize(keyword))?detail:subject+' – '+detail;
  const prefix=format==='long'&&chapter.trim()&&part.trim()?subject+' Chapter '+chapter.trim()+' Part '+part.trim()+' – ': '';
  const fit=(s:string)=>s.length>100?s.slice(0,97).trimEnd()+'…':s;
  const titles=(format==='short'?[head+' 😂 | #shorts',head+' – Watch What Happens!',head+' 🔥']:prefix?[prefix+detail+' 🔥 | No Commentary',prefix+detail+' | Gameplay',prefix+detail+' | Walkthrough']: [head+' 🔥 | No Commentary',head+' | Gameplay Walkthrough',head+' | Full Gameplay']).map(fit);
  const descriptor=format==='short'?'short clip':'gameplay walkthrough';
  const description=keyword+' – '+topic+'.\n\nWatch this '+descriptor+' and share your favorite moment in the comments. If you enjoy this video, like and subscribe'+(channel?' to '+channel:'')+' for more.'+(format==='long'?'\n\nExplore the channel for more walkthroughs and episodes.':'');
  const tags=[keyword,topic,keyword+' gameplay',keyword+' moments',keyword+(format==='short'?' shorts':' walkthrough'),format==='short'?'gaming shorts':'no commentary',...(channel?[channel]:[])].filter(Boolean);
  const unique=[...new Set(tags.map(t=>t.toLowerCase()))];
  const hashtags=[...new Set([hash(keyword),hash(topic),hash(keyword+' gameplay'),format==='short'?'#shorts':'#gameplay', '#gaming',...(channel?[hash(channel)]:[])])].filter(x=>x.length>1);
  return {titles,description,tags:unique.join(', ').slice(0,500),hashtags:hashtags.join(' ')};
}
export function keywordIdeas(seed:string){return [...new Set([seed,seed+' gameplay',seed+' funny moments',seed+' walkthrough',seed+' shorts',seed+' tips',seed+' highlights',seed+' guide',seed+' no commentary',seed+' best moments'].map(x=>x.trim()))];}
