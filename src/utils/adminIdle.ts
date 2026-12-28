// Memory-only administrative UI idle policy. Never use this client timer for server authorization.
export const ADMIN_IDLE_MS=30*60*1000;
export function createAdminIdle(clock=()=>Date.now()){
 let authorized=false,lastActivity:number|null=null;
 function enter(inAdmin:boolean){if(authorized&&inAdmin&&lastActivity===null)lastActivity=clock();}
 function expired(){if(lastActivity===null)return false;const now=clock();return now<lastActivity||now-lastActivity>=ADMIN_IDLE_MS;}
 return {
  authorize(privileged:boolean,inAdmin:boolean){authorized=privileged;if(!authorized)lastActivity=null;else enter(inAdmin);},
  enter,
  touch(inAdmin:boolean){if(!authorized||!inAdmin||expired())return;enter(inAdmin);lastActivity=clock();},
  expired,
  reset(){authorized=false;lastActivity=null;},
 };
}
