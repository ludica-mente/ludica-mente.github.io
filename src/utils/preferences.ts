import { catalogRouteToHash } from './routes';
export const FAVORITES_KEY = 'ludicamente.favorites';
export const CONTRAST_KEY = 'ludicamente.contrast';
export const MOTION_KEY = 'ludicamente.reduceMotion';
export const READING_KEY = 'ludicamente.readingMode';
export function readPreference(key:string): string|null { try {return localStorage.getItem(key);} catch {return null;} }
export function savePreference(key:string,value:string) { try {localStorage.setItem(key,value);} catch {/* private browsing */} }
export function parseFavorites(raw:string|null):string[] { try {const a:unknown = JSON.parse(raw || '[]'); return Array.isArray(a) ? [...new Set(a.filter((r):r is string => typeof r === 'string' && /^(artigo|estudo|cartilha|pdf):[a-zA-Z0-9-]+$/.test(r) && !!catalogRouteToHash(r)))] : [];} catch {return [];} }
export function toggleFavorite(items:string[],route:string):string[] { if (!parseFavorites(JSON.stringify([route])).length) return items; return items.includes(route)?items.filter(r=>r!==route):[...items,route]; }
export function contrastRatio(a:string,b:string) {const l=(hex:string)=>{const n=hex.replace('#',''); const rgb=[0,2,4].map(i=>parseInt(n.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};const x=l(a),y=l(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}

export const TRANSPARENCY_KEY = 'ludicamente.transparency';
export const DEFAULT_TRANSPARENCY = 50;
export function parseTransparency(raw:string|null):number {
  if(raw===null || raw.trim()==='') return DEFAULT_TRANSPARENCY;
  const value=Number(raw);
  return Number.isFinite(value)?Math.min(100,Math.max(0,Math.round(value))):DEFAULT_TRANSPARENCY;
}

export const VOLUME_KEY='ludicamente.volume';
export const DEFAULT_VOLUME=50;
export function parseVolume(raw:string|null):number {
  if(raw===null || raw.trim()==='')return DEFAULT_VOLUME;
  const value=Number(raw);
  return Number.isFinite(value)?Math.min(100,Math.max(0,Math.round(value))):DEFAULT_VOLUME;
}
