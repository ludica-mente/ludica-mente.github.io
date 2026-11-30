import React,{useRef,useState} from 'react';
import {ADMIN_MODULES} from '../../../shared/admin-modules.mjs';
import {ModuleScreen} from './ModuleScreen';
import {AccessScreen} from './AccessScreen';
import {PortalIcon,type PortalIconName} from '../PortalIcon';
import {revealAdminView} from './navigation';
const folderIcons:Record<string,PortalIconName>={materials:'book',activities:'puzzle',team:'people',service:'pin',events:'calendar',projects:'compass',partners:'handshake',courses:'graduation',enrollments:'notebook',assessments:'check',certificates:'award',backups:'database',maintenance:'settings'};
export function ModuleDirectory({section}:{section:number}){
 const modules=ADMIN_MODULES.filter(m=>m.section===section);
 const [selected,setSelected]=useState('');const heading=useRef<HTMLHeadingElement>(null);const folderHeading=useRef<HTMLHeadingElement>(null);const folders=useRef<HTMLDivElement>(null);
 const current=modules.find(m=>m.id===selected)||modules[0];
 const open=(id:string)=>{setSelected(id);requestAnimationFrame(()=>revealAdminView(heading.current));};
 const back=()=>{setSelected('');requestAnimationFrame(()=>{const button=Array.from(folders.current?.querySelectorAll<HTMLButtonElement>('[data-folder]')??[]).find(b=>b.dataset.folder===current?.id);revealAdminView(button||folderHeading.current);});};
 if(section===5)return <AccessScreen/>;
 if(!current)return null;
 return <div className="admin-module-directory" data-folder-open={!!selected}><div className="admin-folder-list"><h3 ref={folderHeading} tabIndex={-1}>Pastas administrativas</h3><p>Selecione um cadastro para abrir.</p><div ref={folders} className="admin-module-folders" aria-label="Pastas do módulo">{modules.map(m=><button key={m.id} data-folder={m.id} type="button" className="btn ghost" aria-pressed={m.id===current.id} onClick={()=>open(m.id)}><span className="admin-icon-tile"><PortalIcon name={folderIcons[m.id]||'folder'}/></span><span>{m.title}</span><PortalIcon name="chevronRight"/></button>)}</div></div><div className="admin-folder-detail"><button className="btn ghost admin-back-folders" type="button" onClick={back}><PortalIcon name="arrowLeft"/> Voltar às pastas</button><ModuleScreen key={current.id} module={current} headingRef={heading}/></div></div>;
}
