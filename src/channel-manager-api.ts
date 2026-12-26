import {request,myChannels,type Video,type Channel} from './api';
import {countRequest,videoId} from './v2-utils';
import {splitTags} from './seo';
export type EditableVideo=Video & {etag?:string;snippet:Video['snippet'] & {categoryId:string;defaultLanguage?:string;defaultAudioLanguage?:string};status?:{privacyStatus:string;publishAt?:string;license?:string;embeddable?:boolean;publicStatsViewable?:boolean;selfDeclaredMadeForKids?:boolean;containsSyntheticMedia?:boolean}};
export type VideoEdit={title:string;description:string;tags:string};
export type PageList<T>={items:T[];nextPageToken?:string};
export type Comment={id:string;snippet:{authorDisplayName:string;textOriginal?:string;textDisplay:string;likeCount?:number;publishedAt?:string}};
export type Thread={id:string;snippet:{topLevelComment:Comment;totalReplyCount:number}};
export type Playlist={id:string;snippet:{title:string;description?:string};status?:{privacyStatus:string}};
export const scope='https://www.googleapis.com/auth/youtube.force-ssl';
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
export function scheduleBody(video:EditableVideo,iso:string,now=Date.now()){
 if(video.status?.privacyStatus!=='private')throw new Error('Only a never-published private video can be scheduled.');
 if(!Number.isFinite(Date.parse(iso))||Date.parse(iso)<=now+60000)throw new Error('Choose a future time at least one minute away.');
 const s=video.status;
 if(typeof s.embeddable!=='boolean'||typeof s.publicStatsViewable!=='boolean'||!s.license)throw new Error('Required existing status data is missing; use YouTube Studio instead.');
 return {id:video.id,status:{privacyStatus:'private',publishAt:new Date(iso).toISOString(),embeddable:s.embeddable,publicStatsViewable:s.publicStatsViewable,license:s.license,...(typeof s.selfDeclaredMadeForKids==='boolean'?{selfDeclaredMadeForKids:s.selfDeclaredMadeForKids}:{}),...(typeof s.containsSyntheticMedia==='boolean'?{containsSyntheticMedia:s.containsSyntheticMedia}:{})}};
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
export async function scheduleVideo(token:string,channel:string,expected:EditableVideo,iso:string,confirmedNeverPublished:boolean){
 if(!confirmedNeverPublished)throw new Error('Confirm this private video has never been published.');
 const current=await ownVideo(token,channel,expected.id);
 if(expected.etag&&current.etag!==expected.etag)throw new Error('Video changed since it was loaded. Reload before scheduling.');
 return write<EditableVideo>('videos','status',scheduleBody(current,iso),token,'PUT',current.etag);
}
export async function listComments(token:string,channel:string,video:EditableVideo,pageToken=''){
 if(video.snippet.channelId!==channel)throw new Error('Choose a video owned by this channel.');
 const r=await request<PageList<Thread>>('commentThreads',{part:'snippet',videoId:video.id,maxResults:'25',textFormat:'plainText',order:'time',...(pageToken?{pageToken}:{})},'',token);
 return r.data;
}
export async function postReply(token:string,parentId:string,text:string){if(!parentId||!text.trim()||text.length>10000)throw new Error('Enter a reply under 10,000 characters.');return write<Comment>('comments','snippet',{snippet:{parentId,textOriginal:text.trim()}},token)}
export async function listPlaylists(token:string,pageToken=''){return (await request<PageList<Playlist>>('playlists',{part:'snippet,status',mine:'true',maxResults:'50',...(pageToken?{pageToken}:{})},'',token)).data}
export async function createPlaylist(token:string,title:string,description:string,privacy:'private'|'unlisted'|'public'){
 if(!title.trim()||title.length>150||description.length>5000)throw new Error('Playlist title or description is invalid.');
 return write<Playlist>('playlists','snippet,status',{snippet:{title:title.trim(),description},status:{privacyStatus:privacy}},token)
}
export async function addToPlaylist(token:string,channelId:string,playlistId:string,id:string){
 const video=await ownVideo(token,channelId,id);
 let page='';let matched=false;do{const list=await listPlaylists(token,page);matched=list.items.some(x=>x.id===playlistId);page=list.nextPageToken||''}while(!matched&&page);
 if(!matched)throw new Error('Playlist ownership could not be confirmed; reload your playlists.');
 return write('playlistItems','snippet',{snippet:{playlistId,resourceId:{kind:'youtube#video',videoId:video.id}}},token)
}
export async function setThumbnail(token:string,channelId:string,id:string,file:File){
 if(!['image/jpeg','image/png'].includes(file.type)||file.size<4||file.size>2*1024*1024)throw new Error('Select a JPEG/PNG up to 2 MB (conservative compatibility limit).');
 const v=await ownVideo(token,channelId,id);
 countRequest('mutation',50);
 return jsonResponse(await fetch('https://www.googleapis.com/upload/youtube/v3/thumbnails/set?'+new URLSearchParams({videoId:v.id,uploadType:'media'}),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':file.type},body:file,cache:'no-store'}));
}
export function validatedUploadLocation(location:string|null){if(!location)throw new Error('YouTube did not expose the upload session URL. Use YouTube Studio.');const u=new URL(location);if(u.protocol!=='https:'||!['www.googleapis.com','youtube.googleapis.com'].includes(u.hostname)||u.username||u.password||!u.pathname.startsWith('/upload/youtube/v3/videos'))throw new Error('Unexpected upload destination. Stopped for safety.');return u.href}
export async function uploadPrivate(token:string,file:File,title:string,description:string,categoryId:string,children:'yes'|'no',synthetic:'yes'|'no',onStatus:(s:string)=>void){
 if(!file.type.startsWith('video/')||!file.size)throw new Error('Select a video file.');
 if(!title.trim()||title.length>100||/[<>]/.test(title)||new TextEncoder().encode(description).length>5000||/[<>]/.test(description)||!/^\d+$/.test(categoryId))throw new Error('Invalid upload metadata.');
 if(!token||!['yes','no'].includes(children)||!['yes','no'].includes(synthetic))throw new Error('Write authorization and audience/disclosure selection required.');
 countRequest('upload');onStatus('Opening upload session…');
 const start=await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Upload-Content-Type':file.type,'X-Upload-Content-Length':String(file.size)},body:JSON.stringify({snippet:{title:title.trim(),description,categoryId},status:{privacyStatus:'private',selfDeclaredMadeForKids:children==='yes',containsSyntheticMedia:synthetic==='yes'}}),cache:'no-store'});
 if(!start.ok)await jsonResponse(start);
 const location=validatedUploadLocation(start.headers.get('Location'));onStatus('Uploading private video. Keep this tab open…');
 const r=await fetch(location,{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':file.type},body:file,cache:'no-store'});
 return jsonResponse<EditableVideo>(r);
}
