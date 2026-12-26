import type {Channel} from './api';
export function apiSubscriberCount(channel:Channel|null):string|null{
 const s=channel?.statistics;if(!s||s.hiddenSubscriberCount===true||typeof s.subscriberCount!=='string'||!/^\d+$/.test(s.subscriberCount))return null;
 return s.subscriberCount;
}
export function subscriberValue(api:string|null,manual:string,source:'api'|'manual'){
 return source==='api'?api??'':manual;
}
