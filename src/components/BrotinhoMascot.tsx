import React from 'react';
import { LUD_PORTRAIT } from '../data/ludArt';
interface BrotinhoMascotProps {width?:number; talking?:boolean; className?:string;}
/** Compatibility wrapper: the current mascot is Ludi. */
export const BrotinhoMascot: React.FC<BrotinhoMascotProps> = ({width=160,talking=false,className=''}) => (
  <img className={`lud-portrait ${talking?'falando':''} ${className}`} src={LUD_PORTRAIT} width={width} alt="" decoding="async" />
);
