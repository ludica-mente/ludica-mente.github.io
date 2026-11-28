import React from 'react';
import {usePortal,useText} from './PortalPreferences';
export function VolumeControl(){
  const {volume,setVolume,locale}=usePortal();const t=useText();
  return <div className="volume-control" lang={locale} role="group" aria-label={t(['Volume do áudio','Audio volume','Volumen del audio'])}>
    <span aria-hidden="true">{t(['Volume','Volume','Volumen'])}</span>
    <button type="button" className="btn ghost sm" disabled={volume<=0} aria-label={t(['Diminuir volume','Decrease volume','Bajar volumen'])} onClick={()=>setVolume(Math.max(0,volume-10))}>−</button>
    <output aria-live="polite" aria-label={t(['Volume atual','Current volume','Volumen actual'])}>{volume}%</output>
    <button type="button" className="btn ghost sm" disabled={volume>=100} aria-label={t(['Aumentar volume','Increase volume','Subir volumen'])} onClick={()=>setVolume(Math.min(100,volume+10))}>+</button>
  </div>;
}
