import React,{useState} from 'react';
import {ADMIN_MODULES} from '../../../shared/admin-modules.mjs';
import {ModuleScreen} from './ModuleScreen';
import {AccessScreen} from './AccessScreen';
export function ModuleDirectory({section}:{section:number}){
 const modules=ADMIN_MODULES.filter(m=>m.section===section);
 const [selected,setSelected]=useState('');
 const current=modules.find(m=>m.id===selected)||modules[0];
 if(section===5)return <AccessScreen/>;
 if(!current)return null;
 return <div className="admin-module-directory"><h3>Pastas administrativas</h3><div className="admin-module-folders" aria-label="Pastas do módulo">{modules.map(m=><button key={m.id} type="button" className="btn ghost" aria-pressed={m.id===current.id} onClick={()=>setSelected(m.id)}>{m.title}</button>)}</div><ModuleScreen key={current.id} module={current}/></div>;
}
