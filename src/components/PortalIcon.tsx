import React from 'react';
export type PortalIconName = 'search'|'top'|'settings'|'sun'|'moon'|'close'|'language'|'contrast'|'motion'|'book'|'voice'|'reset'|'home'|'play'|'heart'|'compass';
const paths: Record<PortalIconName, React.ReactNode> = {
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
export function PortalIcon({name}:{name:PortalIconName}) {return <svg className="portal-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;}
