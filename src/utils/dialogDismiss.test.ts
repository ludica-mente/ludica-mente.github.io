import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackdropDismiss} from './dialogDismiss';
const panel = {getBoundingClientRect:()=>({left:30,right:230,top:20,bottom:300})} as HTMLElement;
const overlay = {} as HTMLElement;
function event(x:number,y:number,target:HTMLElement=panel,currentTarget:HTMLElement=panel,button=0){return {clientX:x,clientY:y,target,currentTarget,button,isPrimary:true};}
test('native backdrop: closes only on an exterior primary click',()=>{
  let closed=0;const h=createBackdropDismiss(()=>closed++);
  for(const e of [event(35,25),event(30,20),event(0,0,panel,panel,2)]){h.onPointerDown(e);h.onClick(e);}
  assert.equal(closed,0);
  const e=event(10,50);h.onPointerDown(e);h.onClick(e);assert.equal(closed,1);
  h.onClick(e);assert.equal(closed,1);
});
test('overlay backdrop: do not close on child clicks, drags or canceled pointers',()=>{
  let closed=0;const h=createBackdropDismiss(()=>closed++,()=>panel);
  const inside=event(100,100,panel,overlay),outside=event(0,0,overlay,overlay);
  h.onPointerDown(inside);h.onClick(outside);
  h.onPointerDown(outside);h.onClick(event(100,100,overlay,overlay));
  h.onPointerDown(outside);h.onPointerCancel();h.onClick(outside);
  assert.equal(closed,0);
  h.onPointerDown(outside);h.onClick(outside);assert.equal(closed,1);
});
