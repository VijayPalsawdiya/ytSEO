import {request,myChannels,type Video,type Channel} from './api';
import {countRequest,videoId} from './v2-utils';
import {splitTags} from './seo';
export type EditableVideo=Video & {etag?:string;snippet:Video['snippet'] & {categoryId:string;defaultLanguage?:string;defaultAudioLanguage?:string};status?:{privacyStatus:string}};
export type VideoEdit={title:string;description:string;tags:string};
export type PageList<T>={items:T[];nextPageToken?:string};
export type Comment={id:string;snippet:{authorDisplayName:string;textOriginal?:string;textDisplay:string;likeCount?:number;publishedAt?:string}};
export type Thread={id:string;snippet:{topLevelComment:Comment;totalReplyCount:number}};
export async function listOwnVideos(token:string,channel:Channel,pageToken=''){
 const upload=channel.contentDetails?.relatedPlaylists.uploads;
 if(!upload)throw new Error('Uploads playlist unavailable for this channel.');
 const r=await request<PageList<{contentDetails:{videoId:string}}>>('playlistItems',{part:'contentDetails',playlistId:upload,maxResults:'25',...(pageToken?{pageToken}:{})},'',token);
 const ids=r.data.items.map(x=>x.contentDetails.videoId);
 if(!ids.length)return {items:[] as EditableVideo[],nextPageToken:r.data.nextPageToken};
 const v=await request<PageList<EditableVideo>>('videos',{part:'snippet,status',id:ids.join(',')},'',token);
 return {items:ids.map(id=>v.data.items.find(x=>x.id===id)).filter((v):v is EditableVideo=>!!v&&v.snippet.channelId===channel.id),nextPageToken:r.data.nextPageToken}
}
export async function ownVideo(token:string,channelId:string,id:string){const r=await request<PageList<EditableVideo>>('videos',{part:'snippet,status',id:videoId(id)},'',token);const v=r.data.items[0];if(!v||v.snippet.channelId!==channelId)throw new Error('Video not found in your connected channel.');return v}
export async function verifyChannel(readToken:string,writeToken:string,channelId:string){
 const [read,write]=await Promise.all([myChannels(readToken),myChannels(writeToken)]);
 if(!read.some(c=>c.id===channelId)||write.length!==1||write[0].id!==channelId)throw new Error('Write permission must be granted for the same YouTube channel selected in the read-only account.');
}
export function snippetBody(video:EditableVideo,edit:VideoEdit){
 const title=edit.title.trim(),description=edit.description,tags=splitTags(edit.tags);
 if(!title||title.length>100||/[<>]/.test(title))throw new Error('Title must be 1–100 characters, without angle brackets.');
 if(new TextEncoder().encode(description).length>5000||/[<>]/.test(description))throw new Error('Description must be at most 5,000 UTF-8 bytes, without angle brackets.');
 const tagSize=tags.reduce((n,t)=>n+t.length+(t.includes(' ')?2:0),Math.max(tags.length-1,0));
 if(tagSize>500)throw new Error('Tags exceed the 500-character limit including separators and quotes.');
 if(!video.snippet.categoryId)throw new Error('Category is unavailable; editing would risk clearing metadata.');
 const s=video.snippet;
 return {id:video.id,snippet:{title,description,tags,categoryId:s.categoryId,...(s.defaultLanguage?{defaultLanguage:s.defaultLanguage}:{}),...(s.defaultAudioLanguage?{defaultAudioLanguage:s.defaultAudioLanguage}:{})}};
}
async function jsonResponse<T>(r:Response):Promise<T>{let data:any;try{data=await r.json()}catch{throw new Error('YouTube returned HTTP '+r.status)}if(!r.ok)throw new Error(data.error?.message||'YouTube request failed ('+r.status+')');return data as T}
async function write<T>(resource:string,part:string,body:unknown,token:string,method='POST',etag?:string){
 if(!token)throw new Error('Enable write access first.');
 countRequest('mutation',50);
 return jsonResponse<T>(await fetch('https://www.googleapis.com/youtube/v3/'+resource+'?'+new URLSearchParams({part}),{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(etag?{'If-Match':etag}:{})},body:JSON.stringify(body),cache:'no-store'}));
}
export async function updateMetadata(token:string,channel:string,expected:EditableVideo,edit:VideoEdit){
 const current=await ownVideo(token,channel,expected.id);
 if(expected.etag&&current.etag!==expected.etag)throw new Error('Video changed since it was loaded. Reload before saving.');
 return write<EditableVideo>('videos','snippet',snippetBody(current,edit),token,'PUT',current.etag);
}
export async function listComments(token:string,channel:string,video:EditableVideo,pageToken=''){
 if(video.snippet.channelId!==channel)throw new Error('Choose a video owned by this channel.');
 const r=await request<PageList<Thread>>('commentThreads',{part:'snippet',videoId:video.id,maxResults:'25',textFormat:'plainText',order:'time',...(pageToken?{pageToken}:{})},'',token);
 return r.data;
}
export async function postReply(token:string,parentId:string,text:string){if(!parentId||!text.trim()||text.length>10000)throw new Error('Enter a reply under 10,000 characters.');return write<Comment>('comments','snippet',{snippet:{parentId,textOriginal:text.trim()}},token)}
