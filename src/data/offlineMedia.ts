// Only approved, explicitly authorized, same-origin media; no streaming-service URLs.
export type OfflineMediaRecord={id:string;title:string;description:string;author:string;kind:'audio'|'video'|'music';asset:string;status:'approved'|'review'|'draft';rights:'authorized'|'pending'};
export const OFFLINE_MEDIA:readonly OfflineMediaRecord[]=[];
export function approvedOfflineMedia(records:readonly OfflineMediaRecord[]){
 const ids=new Set<string>();
 return records.filter(r=>{
  if(r.status!=='approved'||r.rights!=='authorized'||!r.title.trim()||!r.description.trim()||!r.author.trim()||! /^[a-z0-9-]+$/.test(r.id)||! /^midia\/[a-z0-9][a-z0-9-]*\.(mp3|ogg|wav|mp4|webm)$/.test(r.asset)||ids.has(r.id))return false;
  if(r.kind==='video'?!/\.(mp4|webm)$/.test(r.asset):!['audio','music'].includes(r.kind)||!/\.(mp3|ogg|wav)$/.test(r.asset))return false;
  ids.add(r.id);return true;
 });
}
