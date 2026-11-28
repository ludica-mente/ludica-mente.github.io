export type BoardVoice = 'feminina' | 'masculina' | 'device' | `device:${string}`;
export const BOARD_VOICE_KEY = 'ludicamente.prancha.voz';
export function parseBoardVoice(value: string | null): BoardVoice {
  return value === 'masculina' || value === 'feminina' || value === 'device' || (value?.startsWith('device:') && value.length > 7) ? value as BoardVoice : 'feminina';
}

/** Choose a Portuguese device voice; never select an unrelated language. */
export function resolveBoardDeviceVoice<T extends {voiceURI:string;lang:string;default?:boolean}>(preference:BoardVoice,voices:T[]):T|undefined {
  const portuguese=voices.filter(v=>/^pt(?:[-_]|$)/i.test(v.lang));
  if(preference==='device')return portuguese.find(v=>v.default&&/^pt[-_]br$/i.test(v.lang))||portuguese.find(v=>/^pt[-_]br$/i.test(v.lang))||portuguese.find(v=>v.default)||portuguese[0];
  if(preference.startsWith('device:'))return portuguese.find(v=>`device:${v.voiceURI}`===preference);
  return undefined;
}
