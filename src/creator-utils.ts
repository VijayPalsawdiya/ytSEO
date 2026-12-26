import type {Draft} from './seo';
export const creativeTasks=['Shorts hooks','Thumbnail text','Comment replies','Video script outline','Content ideas','Rewrite title'] as const;
export type CreativeTask=typeof creativeTasks[number];
export function creativeTemplate(task:CreativeTask,topic:string,tone:string){
 const t=topic.trim();
 switch(task){
 case 'Shorts hooks':return ['Watch this '+t+' moment.','What happens in '+t+'?','Here’s the highlight: '+t+'.'].join('\n');
 case 'Thumbnail text':return ['WATCH THIS','WHAT A MOMENT','THE HIGHLIGHT'].join('\n');
 case 'Comment replies':return tone==='Playful'?'Haha, thanks for watching! 😂 What was your favorite part?':'Thanks for watching and sharing your thoughts. I appreciate the support!';
 case 'Video script outline':return 'Opening: Introduce '+t+'.\nMiddle: Show the key details and explain what happens using the footage you have.\nEnding: Ask viewers what they thought and invite them to explore your channel.';
 case 'Content ideas':return [t+' highlights',t+' walkthrough',t+' tips and observations',t+' behind the scenes'].join('\n');
 case 'Rewrite title':return [t,t+' | Highlights',t+' | Gameplay'].map(s=>s.slice(0,100)).join('\n');
 }
}
export type SavedDraft={id:string;at:string;draft:Draft};
export function validDraft(v:unknown):v is Draft{
 if(!v||typeof v!=='object')return false;const d=v as Draft;
 return ['title','description','keyword','tags','hashtags'].every(k=>typeof d[k as keyof Draft]==='string')&&['short','long'].includes(d.format)&&d.title.length<=100&&d.description.length<=5000&&d.tags.length<=500&&d.hashtags.length<=10000&&d.keyword.length<=500;
}
export type Plan={id:string;title:string;date:string;time:string;format:string;status:string;notes:string};
const pad=(n:number)=>String(n).padStart(2,'0');
export function localDate(d:Date){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
export function monthDays(year:number,month:number){const start=new Date(year,month,1),offset=(start.getDay()+6)%7;return Array.from({length:42},(_,i)=>{const d=new Date(year,month,1-offset+i);return {key:localDate(d),day:d.getDate(),inMonth:d.getMonth()===month}})}
const esc=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
export function calendarIcs(plans:Plan[],now=new Date()){
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 // Floating local times intentionally match the local planner, not automatic publishing.
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ytSEO//Local Planner//EN',...plans.filter(p=>/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&/^\d{2}:\d{2}$/.test(p.time)).flatMap(p=>['BEGIN:VEVENT','UID:'+esc(p.id)+'@ytseo.local','DTSTAMP:'+stamp,'DTSTART:'+p.date.replace(/-/g,'')+'T'+p.time.replace(':','')+'00','SUMMARY:'+esc(p.title),'DESCRIPTION:'+esc(p.notes),'END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
}
