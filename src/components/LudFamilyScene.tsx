import {useId,useState} from 'react';
import {useText} from './PortalPreferences';
import './lud-family-scene.css';

export default function LudFamilyScene(){
  const t=useText();
  const id=useId().replace(/[^a-z0-9_-]/gi,'');
  const [paused,setPaused]=useState(false);
  const f=(part:string)=>id+part;
  const url=(part:string)=>'url(#'+f(part)+')';
  return <div className="lud-family-scene" data-paused={paused}>
    <button type="button" className="btn ghost sm" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?t(['Retomar','Resume','Reanudar']):t(['Pausar','Pause','Pausar'])}</button>
    <svg viewBox="0 0 540 190" role="img" aria-labelledby={f('title')}>
      <title id={f('title')}>{t(['A família de dinossauros brinca com uma almofada de coração','The dinosaur family plays with a heart-shaped cushion','La familia de dinosaurios juega con un cojín de corazón'])}</title>
      <defs>
        <linearGradient id={f('sky')} x2="0" y2="1"><stop stopColor="#173e39"/><stop offset="1" stopColor="#4d885a"/></linearGradient>
        <radialGradient id={f('fur')} cx=".35" cy=".26" r=".85"><stop stopColor="#e6f5ad"/><stop offset=".47" stopColor="#a4cb59"/><stop offset="1" stopColor="#5b8435"/></radialGradient>
        <radialGradient id={f('muzzle')} cx=".34" cy=".22" r=".80"><stop stopColor="#f4f8c3"/><stop offset="1" stopColor="#9bbd56"/></radialGradient>
        <linearGradient id={f('scarf')} x2=".85" y2="1"><stop stopColor="#ffd1df"/><stop offset="1" stopColor="#cf608f"/></linearGradient>
        <radialGradient id={f('ground')}><stop stopColor="#315541" stopOpacity=".72"/><stop offset="1" stopColor="#315541" stopOpacity="0"/></radialGradient>
        <symbol id={f('dino')} viewBox="0 0 110 103">
          <path d="M26 84C13 78 11 66 6 66c-5 0 4 22 18 26" fill={url('fur')} stroke="#53763d" strokeWidth="2"/>
          <ellipse cx="54" cy="79" rx="23" ry="19" fill={url('fur')}/>
          <ellipse cx="47" cy="84" rx="12" ry="12" fill={url('muzzle')}/>
          <path d="M28 39c-5-1-10-8-8-12s10 2 12 3c-1-9 1-19 6-18 5 0 9 8 10 11 6-10 10-12 14-10 4 1 4 8 2 12" fill="#84aa4b"/>
          <path d="M24 47c0-17 11-29 32-28 17 0 30 11 31 27 2 14-9 26-31 26-20 0-32-10-32-25z" fill={url('fur')} stroke="#6d963e" strokeWidth="1"/>
          <ellipse cx="62" cy="55" rx="24" ry="13" fill={url('muzzle')}/>
          <ellipse cx="50" cy="42" rx="9" ry="10" fill="#fff9e9"/><ellipse cx="70" cy="41" rx="9" ry="10" fill="#fff9e9"/>
          <circle cx="53" cy="43" r="5.8" fill="#433027"/><circle cx="72" cy="42" r="5.8" fill="#433027"/>
          <circle cx="54.8" cy="40.5" r="1.7" fill="white"/><circle cx="73.8" cy="39.5" r="1.7" fill="white"/>
          <path d="M58 58q6 5 12-2" fill="none" stroke="#6c3a45" strokeWidth="1.8" strokeLinecap="round"/>
          <ellipse cx="43" cy="55" rx="4.5" ry="2.9" fill="#e58390" opacity=".53"/>
          <path d="M38 69q16 8 34-1l3 8q-16 7-38 0zm27 6 8-2 9 14-6-1-4 3z" fill={url('scarf')}/>
          <path d="M63 24q1-13 11-12 3 4 2 10 9-6 14-1 1 4-2 8-10 2-15-2l-1 4-6-1z" fill={url('scarf')}/>
          <ellipse cx="38" cy="96" rx="15" ry="6.4" fill={url('fur')}/><ellipse cx="64" cy="96" rx="14" ry="6.4" fill={url('fur')}/>
          <path d="M31 97l2-2m4 3 2-3m18 3 2-3m4 4 2-3" stroke="#f4fac0" strokeWidth="1.7" strokeLinecap="round"/>
        </symbol>
      </defs>
      <rect width="540" height="190" rx="16" fill={url('sky')}/>
      <circle cx="424" cy="45" r="28" fill="#fceab5" opacity=".74"/>
      <path d="M0 119q75-65 154-40t140 32q82-39 246-32v111H0z" fill="#4d7954"/>
      <path d="M0 145q83-32 145-16t104 6q91-24 171-7t120 7v55H0z" fill="#81a65c"/>
      <ellipse cx="270" cy="162" rx="172" ry="14" fill={url('ground')}/>
      <g transform="translate(117 60)"><g className="lud-scene-parent-a"><use href={'#'+f('dino')} xlinkHref={'#'+f('dino')} width="110" height="103"/></g></g>
      <g transform="translate(421 59) scale(-1 1)"><g className="lud-scene-parent-b"><use href={'#'+f('dino')} xlinkHref={'#'+f('dino')} width="109" height="102"/></g></g>
      <g transform="translate(233 93)"><g className="lud-scene-child"><use href={'#'+f('dino')} xlinkHref={'#'+f('dino')} width="74" height="70"/></g></g>
      <g transform="translate(273 112)"><path className="lud-scene-heart" d="M0 8C-3 3-15-2-13-8c2-7 11-6 13-1 4-6 12-5 14 0C17-3 5 6 0 8Z" fill={url('scarf')} stroke="#f7b1ca" strokeWidth="1.3"/></g>
    </svg>
  </div>;
}
