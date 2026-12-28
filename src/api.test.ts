import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request,searchVideos,popular,userProfile} from './api';
test('public search requests use key and preserve result ordering',async(t)=>{
 const calls:URL[]=[];
 t.mock.method(globalThis,'fetch',async (input:string|URL)=>{const u=new URL(input);calls.push(u);return Response.json(u.pathname.endsWith('/search')?{items:[{id:{videoId:'b'}},{id:{videoId:'a'}}]}:{items:[{id:'a',snippet:{title:'A'}},{id:'b',snippet:{title:'B'}}]});});
 const r=await searchVideos('gta 6','US','relevance','test-key',true);
 assert.deepEqual(r.data.map(v=>v.id),['b','a']);assert.equal(calls[0].searchParams.get('key'),'test-key');assert.equal(calls[0].searchParams.get('q'),'gta 6');assert.equal(r.cached,false);
});
test('API errors surface their real message',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({error:{message:'Quota exceeded'}},{status:403}));
 await assert.rejects(()=>popular('US','20','test-key',true),/Quota exceeded/);
});
test('private requests use bearer token, not query key',async(t)=>{
 t.mock.method(globalThis,'fetch',async(input:string|URL,init:RequestInit)=>{assert.equal(new URL(input).searchParams.has('key'),false);assert.equal((init.headers as Record<string,string>).Authorization,'Bearer test-token');return Response.json({items:[]})});
 await request('channels',{mine:'true'},'', 'test-token');
});
test('user profile is loaded with the bearer token',async(t)=>{
 t.mock.method(globalThis,'fetch',async(input:string|URL,init:RequestInit)=>{assert.equal(new URL(input).pathname,'/oauth2/v3/userinfo');assert.equal((init.headers as Record<string,string>).Authorization,'Bearer test-token');return Response.json({name:'Test User',picture:'https://example.com/p.png'})});
 assert.deepEqual(await userProfile('test-token'),{name:'Test User',picture:'https://example.com/p.png'});
});
