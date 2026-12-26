import {getCache,setCache} from './cache';
export type Result<T>={data:T;at:number;cached:boolean};
export type Video={id:string;snippet:{title:string;description:string;channelTitle:string;channelId:string;publishedAt:string;tags?:string[];thumbnails?:Record<string,{url:string}>};statistics?:{viewCount?:string;likeCount?:string;commentCount?:string};contentDetails?:{duration:string}};
export type Channel={id:string;snippet:{title:string;description:string;customUrl?:string;thumbnails?:Record<string,{url:string}>};statistics?:{subscriberCount?:string;hiddenSubscriberCount?:boolean;viewCount?:string;videoCount?:string};contentDetails?:{relatedPlaylists:{uploads:string}}};
type List<T>={items:T[]};
type SearchItem={id:{videoId:string}};
type PlaylistItem={contentDetails:{videoId:string}};
export type Analytics={columnHeaders:{name:string}[];rows?:(string|number)[][]};
const ROOT='https://www.googleapis.com/youtube/v3/';
export async function request<T>(resource:string,params:Record<string,string>,apiKey:string,token?:string,force=false):Promise<Result<T>>{
  if(!apiKey&&!token)throw new Error('Add your YouTube API key in Settings first.');
  const query=new URLSearchParams(params);
  const key=resource+'?'+query.toString();
  if(!token&&!force){const hit=await getCache<T>(key);if(hit)return hit;}
  if(!token)query.set('key',apiKey);
  const res=await fetch(ROOT+resource+'?'+query,{headers:token?{Authorization:'Bearer '+token}:undefined,cache:'no-store'});
  const data=await res.json();
  if(!res.ok)throw new Error(data.error?.message||'YouTube request failed ('+res.status+')');
  const at=Date.now();if(!token)await setCache(key,data,at);
  return {data,at,cached:false};
}
const videoParts='snippet,statistics,contentDetails';
export async function searchVideos(q:string,region:string,order:string,key:string,force=false){
  const result=await request<List<SearchItem>>('search',{part:'snippet',q,type:'video',maxResults:'20',regionCode:region,order},key,undefined,force);
  const ids=result.data.items.map(v=>v.id.videoId).filter(Boolean);
  if(!ids.length)return {...result,data:[] as Video[]};
  const details=await request<List<Video>>('videos',{part:videoParts,id:ids.join(',')},key,undefined,force);
  return {data:ids.map(id=>details.data.items.find(v=>v.id===id)).filter((v):v is Video=>!!v),at:Math.min(result.at,details.at),cached:result.cached||details.cached};
}
export async function popular(region:string,category:string,key:string,force=false){const r=await request<List<Video>>('videos',{part:videoParts,chart:'mostPopular',regionCode:region,maxResults:'25',...(category?{videoCategoryId:category}:{})},key,undefined,force);return {...r,data:r.data.items};}
export function channelQuery(input:string):Record<string,string>{
  let text=input.trim();
  if(/^https?:\/\//i.test(text)){const u=new URL(text);if(!['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))throw new Error('Enter a YouTube channel URL, @handle, or channel ID.');const parts=u.pathname.split('/').filter(Boolean);text=parts[0]==='channel'?parts[1]||'':parts[0]==='user'?'user:'+parts[1]:parts[0]||'';}
  if(text.startsWith('@')&&text.length>1)return {forHandle:text};
  if(/^UC[\w-]{22}$/.test(text))return {id:text};
  if(text.startsWith('user:')&&text.length>5)return {forUsername:text.slice(5)};
  throw new Error('Use an @handle, channel ID (UC…), or channel URL.');
}
export async function channelLookup(input:string,key:string,force=false){const r=await request<List<Channel>>('channels',{part:'snippet,statistics,contentDetails',...channelQuery(input)},key,undefined,force);const channel=r.data.items[0];if(!channel)throw new Error('No channel found. Check the handle or ID.');const uploads=channel.contentDetails?.relatedPlaylists.uploads;if(!uploads)return {...r,data:{channel,videos:[] as Video[]}};const p=await request<List<PlaylistItem>>('playlistItems',{part:'contentDetails',playlistId:uploads,maxResults:'15'},key,undefined,force);const ids=p.data.items.map(x=>x.contentDetails.videoId);const v=ids.length?await request<List<Video>>('videos',{part:videoParts,id:ids.join(',')},key,undefined,force):null;return {data:{channel,videos:ids.map(id=>v?.data.items.find(x=>x.id===id)).filter((x):x is Video=>!!x)},at:Math.min(r.at,p.at,v?.at??Date.now()),cached:r.cached||p.cached||!!v?.cached};}
export async function myChannels(token:string){const r=await request<List<Channel>>('channels',{part:'snippet,statistics,contentDetails',mine:'true'},'',token);return r.data.items;}
export async function analytics(token:string,start:string,end:string){const q=new URLSearchParams({ids:'channel==MINE',startDate:start,endDate:end,metrics:'views,estimatedMinutesWatched,subscribersGained,subscribersLost,averageViewDuration',dimensions:'day',sort:'day'});const r=await fetch('https://youtubeanalytics.googleapis.com/v2/reports?'+q,{headers:{Authorization:'Bearer '+token},cache:'no-store'});const data=await r.json();if(!r.ok)throw new Error(data.error?.message||'Analytics request failed');return data as Analytics;}
export type Profile={name:string;picture?:string};
export async function userProfile(token:string):Promise<Profile>{const r=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!r.ok)throw new Error('Could not load your Google profile ('+r.status+')');const p=await r.json();return {name:p.name||p.given_name||'Google user',picture:p.picture};}
type TokenResponse={access_token?:string;expires_in?:number;error?:string;error_description?:string};
type TokenClient={requestAccessToken:(opts?:{prompt:string})=>void};
type GoogleOAuth={initTokenClient:(config:{client_id:string;scope:string;callback:(r:TokenResponse)=>void;error_callback:(e:{type:string;message?:string})=>void})=>TokenClient;revoke:(token:string,callback:()=>void)=>void};
declare global{interface Window{google?:{accounts:{oauth2:GoogleOAuth}}}}
let loadPromise:Promise<void>|undefined;
function loadGoogle(){if(window.google)return Promise.resolve();return loadPromise??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>resolve();script.onerror=()=>{loadPromise=undefined;script.remove();reject(new Error('Could not load Google sign-in. Check your connection.'));};document.head.append(script);});}
export async function authorize(clientId:string){if(!clientId.trim())throw new Error('Enter your Google OAuth client ID in Settings.');await loadGoogle();return new Promise<{token:string;expiresAt:number}>((resolve,reject)=>{const oauth=window.google?.accounts.oauth2;if(!oauth)return reject(new Error('Google Identity Services unavailable.'));const client=oauth.initTokenClient({client_id:clientId,scope:'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly',callback:r=>r.access_token?resolve({token:r.access_token,expiresAt:Date.now()+(Number(r.expires_in)||3600)*1000}):reject(new Error(r.error_description||r.error||'Authorization declined')),error_callback:e=>reject(new Error(e.message||e.type))});client.requestAccessToken({prompt:''});});}
export async function revoke(token:string){await loadGoogle();window.google?.accounts.oauth2.revoke(token,()=>{});}
