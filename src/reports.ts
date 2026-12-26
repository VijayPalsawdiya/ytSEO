import {videoId} from './v2-utils';
export const reportKinds=['Channel totals','Daily overview','Content type','Top videos','Subscriber gains by video','Audience countries','Retention','Search traffic'] as const;
export type ReportKind=typeof reportKinds[number];
const core='views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost';
export function reportParams(kind:ReportKind,video:string):Record<string,string>{
 switch(kind){
 case 'Channel totals':return {metrics:core+',likes,comments'};
 case 'Daily overview':return {dimensions:'day',metrics:core+',likes,comments',sort:'day'};
 case 'Content type':return {dimensions:'day,creatorContentType',metrics:core,sort:'day'};
 case 'Top videos':return {dimensions:'video',metrics:core,sort:'-views',maxResults:'50'};
 case 'Subscriber gains by video':return {dimensions:'video',metrics:'views,subscribersGained,subscribersLost',sort:'-subscribersGained',maxResults:'50'};
 case 'Audience countries':return {dimensions:'country',metrics:'views,estimatedMinutesWatched,averageViewDuration',sort:'-views'};
 case 'Retention':return {dimensions:'elapsedVideoTimeRatio',metrics:'audienceWatchRatio,relativeRetentionPerformance',filters:'video=='+videoId(video),sort:'elapsedVideoTimeRatio'};
 case 'Search traffic':return {dimensions:'insightTrafficSourceDetail',metrics:'views,estimatedMinutesWatched',filters:'insightTrafficSourceType==YT_SEARCH',sort:'-views',maxResults:'25'};
 }
}
