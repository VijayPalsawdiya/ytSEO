import {test} from 'node:test';
import assert from 'node:assert/strict';
import {audit,emptyDraft,splitHashtags,splitTags,type Draft} from './seo';
import {optimizeDraft,optimizeMetadata,metadataScores} from './seo-optimize';
import {templateMetadata,toDraft,type MetadataInput} from './metadata';
import {generateMetadataDraft} from './ai-recovery';
const screenshot:Draft={keyword:'GTA 6 Funny Moments',title:'GTA 6: The Wild Ride with Tiger! 🐯',description:'Witness the hilarious and unexpected moments in GTA 6 where a tiger unexpectedly joins the game, turning the peaceful city into an action-packed adventure.',tags:'GTA 6, Funny Moments, Tiger, Adventure, Gamer',hashtags:'#gtav #gta6funnymoments #tigerattack #gameradventure #gta6tigers',format:'short'};
test('exact screenshot draft improves from 45 to 100 without changing the audit or keyword',()=>{
 assert.equal(audit(screenshot).score,45);const improved=optimizeDraft(screenshot);
 assert.equal(audit(improved).score,100);assert.equal(improved.keyword,screenshot.keyword);
 assert.match(improved.title,/The Wild Ride with Tiger/);assert.equal((improved.title.match(/GTA 6/g)||[]).length,1);
 assert.ok(improved.description.includes(screenshot.description));assert.ok(improved.tags.includes(screenshot.tags));
 assert.equal(audit(screenshot).score,45);assert.deepEqual(optimizeDraft(improved),improved);
});
test('every generated title option and transferred metadata use the same audit',()=>{
 const m=optimizeMetadata({...screenshot,titles:[screenshot.title,'Lucia Meets a Tiger','GTA 6 Funny Moments: The Tiger Attack']});
 assert.deepEqual(metadataScores(m),[100,100,100]);
 for(let i=0;i<m.titles.length;i++)assert.equal(audit(toDraft(m,i)).score,100);
 assert.equal(m.titles[2],'GTA 6 Funny Moments: The Tiger Attack');
});
test('trim overlong content without losing focus phrase or splitting emoji, keep focused hashtag when list exceeds cap',()=>{
 const input={...screenshot,title:'Tiger attack '+('scene detail '.repeat(15))+' GTA 6 Funny Moments',description:'a'.repeat(5100),tags:Array.from({length:50},(_,i)=>'tag '+i+' tiger attack').join(', '),hashtags:Array.from({length:12},(_,i)=>'#tag'+i).join(' ')+' #gta6funnymoments'};
 const improved=optimizeDraft(input);assert.equal(audit(improved).score,100);assert.ok(improved.title.length<=100);assert.ok(improved.description.length<=5000);assert.ok(improved.tags.length<=500);assert.ok(splitHashtags(improved.hashtags).length<=10);assert.ok(splitTags(improved.tags).length>=3);
});
test('blank or excessively long focus is not silently rewritten or awarded false points',()=>{
 const empty={...emptyDraft,keyword:'Gaming'};assert.deepEqual(optimizeDraft(empty),empty);assert.equal(audit(optimizeDraft(empty)).score,0);
 const impossible={...screenshot,keyword:'very long phrase '.repeat(10)};assert.deepEqual(optimizeDraft(impossible),impossible);assert.ok(audit(impossible).score<100);
});
test('offline fallback for tiger scene is also optimized',()=>{
 const i:MetadataInput={topic:'Lucia Was NOT Ready for This Tiger Attack! 🐯 | GTA 6 Funny Moments #Shorts',keyword:screenshot.keyword,format:'short',channel:'VI STREET GAMER',instructions:''};
 const m=optimizeMetadata(templateMetadata(i));assert.deepEqual(metadataScores(m),[100,100,100]);assert.match(m.description,/Tiger Attack/i);
});
test('mock local AI output flows through optimizer to actual SEO checker score',async()=>{
 const i:MetadataInput={topic:'Lucia was not ready for a tiger attack in GTA 6',keyword:screenshot.keyword,format:'short',channel:'VI STREET GAMER',instructions:''};
 const r=await generateMetadataDraft(i,'mock',async()=>({raw:JSON.stringify({titles:[screenshot.title,'Lucia Was Not Ready for the Tiger','GTA 6 Tiger Attack'],description:screenshot.description,tags:splitTags(screenshot.tags),hashtags:splitHashtags(screenshot.hashtags)}),finishReason:'stop'}),()=>{});
 const opt=optimizeMetadata(r.metadata);assert.deepEqual(metadataScores(opt),[100,100,100]);assert.equal(audit(toDraft(opt,0)).score,100);
});
