import React from 'react';
export type PortalIconName = 'search'|'top'|'settings'|'sun'|'moon'|'close'|'language'|'contrast'|'motion'|'book'|'voice'|'reset'|'home'|'play'|'heart'|'compass'|'document'|'clock'|'spark'|'chat'|'people'|'shield'|'puzzle'|'bolt'|'eye'|'printer'|'download'|'notebook'|'star';
const paths: Record<PortalIconName, React.ReactNode> = {
 eye:<><path d="M2 12s3.7-6 10-6 10 6 10 6-3.7 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/></>,
 printer:<><path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7zM16 11h1"/></>,
 download:<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>,
 notebook:<><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4m5-6 2 2 4-4M10 17h6"/></>,
 star:<path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-3-5.6 3 1-6.2L3 9.6l6.2-.9Z"/>,
 bolt:<path fill="currentColor" stroke="none" d="M13 2 4 14h7l-1 8 10-13h-7l2-7z"/>,
 document:<><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/></>,
 clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
 spark:<path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z"/>,
 chat:<path d="M21 11a8 8 0 0 1-8 8H7l-4 3 1-6a8 8 0 1 1 17-5Z"/>,
 people:<><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 4a3 3 0 0 1 0 6m0 4a5 5 0 0 1 4 5v2"/></>,
 shield:<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6Zm-4 9 3 3 5-6"/>,
 puzzle:<path d="M3 3h7v4a2 2 0 1 0 4 0V3h7v7h-4a2 2 0 1 0 0 4h4v7h-7v-4a2 2 0 1 0-4 0v4H3v-7h4a2 2 0 1 0 0-4H3z"/>,
 home:<><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/></>,
 play:<><rect x="3" y="5" width="18" height="14" rx="5"/><path d="M7 12h6m-3-3v6m6-4h.1m2 3h.1"/></>,
 heart:<path d="M20.8 5.5a5.4 5.4 0 0 0-7.6 0L12 6.7l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l8.8 8 8.8-8a5.4 5.4 0 0 0 0-7.6z"/>,
 compass:<><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></>,
 search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
 top:<><path d="M5 4h14M12 20V8m-6 6 6-6 6 6"/></>,
 settings:<><circle cx="12" cy="12" r="3"/><path d="m10 2-.7 3.1-2 .9-2.7-1.6-2.2 3.8 2.4 2.1v2.4l-2.4 2.1 2.2 3.8 2.7-1.6 2 .9.7 3.1h4l.7-3.1 2-.9 2.7 1.6 2.2-3.8-2.4-2.1v-2.4l2.4-2.1-2.2-3.8-2.7 1.6-2-.9L14 2z"/></>,
 sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
 moon:<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>,
 close:<path d="m6 6 12 12M18 6 6 18"/>,
 language:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18Z"/></>,
 contrast:<><circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 1 0 18Z"/></>,
 motion:<path d="M3 8h18M3 16h12m-4-4 4 4-4 4"/>,
 book:<><path d="M12 5C8 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-5-1-9 1Zm0 0v15"/></>,
 voice:<><path d="M3 9v6h4l5 4V5L7 9H3m13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></>,
 reset:<path d="M3 11a9 9 0 1 1 3 7m-3-13v6h6"/>,
};
export function PortalIcon({name}:{name:PortalIconName}) {return <svg className="portal-icon" data-icon={name} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;}

/** Decorative navigation illustrations only. Learning pictograms retain their original meaning. */
export function SectionIcon({symbol}:{symbol:string}) {
 const match: [RegExp,PortalIconName][] = [[/📚|📖|📘|📙|📗|📕/u,'book'],[/🕒|⏱|⏰|⌛|📅|🗓/u,'clock'],[/💬|🗣|❓|💭/u,'chat'],[/💛|❤️|💚|🤍|💗|🫶/u,'heart'],[/🧭|🗺/u,'compass'],[/🧩/u,'puzzle'],[/🧸|🎲|🎮|🎨/u,'play'],[/👪|👨|👩|👶|🤝/u,'people'],[/⚖|🛡|✅/u,'shield'],[/💡|✨|⭐|🌱|🌋/u,'spark'],[/📄|📝|📥|📋/u,'document'],[/🎬|🎥/u,'play']];
 return <PortalIcon name={match.find(([pattern])=>pattern.test(symbol))?.[1]||'book'}/>;
}
