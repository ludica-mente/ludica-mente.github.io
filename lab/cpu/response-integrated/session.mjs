// A lab-only one-use state machine. Trusted host supplies catalog and calculated scores.
// A session is not authentication or a boundary against malicious same-origin JS.
import {begin,confirm,select} from '../pipeline/scope.mjs';
export function createLabSession(catalog){
 const snapshot=JSON.parse(JSON.stringify(catalog));
 let current=null,seq=0;
 function start(question,intent,theme,{simulateApproved=false,mode='no-ai'}={}){
  current=null;
  // Always explicitly label fixture approval; no production approval path.
  const pending=begin({question,intent,theme,engineApproved:simulateApproved===true,mode,catalogVersion:snapshot.version});
  if(pending.state!=='confirm')return pending;
  current={id:++seq,pending};
  return {state:'confirm',id:current.id,theme:pending.theme,version:snapshot.version};
 }
 function accept(id,theme,version,accepted){
  if(!current||id!==current.id||current.pending.state!=='confirm'){current=null;return {state:'refuse',reason:'session'};}
  const ready=confirm(current.pending,{theme,catalogVersion:version,accepted});
  if(ready.state!=='ready'){current=null;return ready;}
  current.pending=ready;return {state:'ready',id};
 }
 function resolve(id,scores,version){
  const old=current;current=null;
  if(!old||id!==old.id||version!==snapshot.version||old.pending.state!=='ready'||!Array.isArray(scores)||scores.some(x=>!x||typeof x.id!=='string'))return {state:'refuse',reason:'session'};
  return select(old.pending,snapshot,scores);
 }
 return Object.freeze({start,accept,resolve,cancel(){current=null;}});
}
