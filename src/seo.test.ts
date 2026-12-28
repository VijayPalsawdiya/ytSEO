import {test} from 'node:test';
import assert from 'node:assert/strict';
import {audit,emptyDraft,keywordIdeas,splitHashtags} from './seo';
import {channelQuery} from './api';
test('empty draft earns no points',()=>assert.equal(audit(emptyDraft).score,0));
test('complete draft earns all checklist points',()=>assert.equal(audit({keyword:'GTA 6',title:'GTA 6 – Lucia tries a funny kick',description:'GTA 6 gameplay. '+ 'Review this funny gaming moment with Lucia and Jason. Watch the clip and let me know your favorite part.'.repeat(2),tags:'gta 6, gaming, funny moments',hashtags:'#gta6 #gaming',format:'short'}).score,100));
test('keyword variants are non-duplicate',()=>{const k=keywordIdeas('gta 6');assert.equal(k.length,new Set(k).size);assert.ok(k.includes('gta 6 shorts'))});
test('hashtags normalize and reject invalid tokens',()=>assert.deepEqual(splitHashtags('#GTA6 #gta6 #gaming invalid'),['#gta6','#gaming']));
test('channel handles and URLs',()=>{assert.deepEqual(channelQuery('@VI-StreetGamer'),{forHandle:'@VI-StreetGamer'});assert.deepEqual(channelQuery('https://www.youtube.com/@VI-StreetGamer/videos'),{forHandle:'@VI-StreetGamer'});assert.throws(()=>channelQuery('https://example.com/@name'))});
