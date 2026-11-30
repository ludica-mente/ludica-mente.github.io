import React from 'react';
export type PortalIconName = 'search'|'top'|'settings'|'sun'|'moon'|'close'|'language'|'contrast'|'motion'|'book'|'voice'|'reset'|'home'|'play'|'heart'|'compass'|'document'|'clock'|'spark'|'chat'|'people'|'shield'|'puzzle'|'bolt'|'eye'|'printer'|'download'|'notebook'|'star'|'dino'|'personFemale'|'personMale'|'device'|'hand'|'smile'|'check'|'infinity'|'lock'|'pin'|'calendar'|'school'|'video'|'list'|'bulb'|'instagram'|'dashboard'|'folder'|'chart'|'handshake'|'graduation'|'activity'|'award'|'database'|'chevronRight'|'arrowLeft';
const paths: Record<PortalIconName, React.ReactNode> = {
 dashboard:<><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/></>,
 folder:<path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
 chart:<><path d="M3 3v18h18M7 17v-5m5 5V7m5 10v-8"/><path d="m6 8 5-5 6 2 4-3"/></>,
 handshake:<><path d="m3 7 4-3 5 3 3-2 6 4-4 9-4 3-7-5-3-9Z"/><path d="m8 8 3 3 3-2 5 5m-11 2 3 3m0-6 5 5"/></>,
 graduation:<><path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v6c3 3 9 3 12 0v-6m4-2v7"/></>,
 activity:<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M5 12h4l2-5 3 10 2-5h3"/></>,
 award:<><circle cx="12" cy="8" r="5"/><path d="m8 12-2 9 6-3 6 3-2-9m-6-4 1 1 3-3"/></>,
 database:<><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/></>,
 chevronRight:<path d="m9 6 6 6-6 6"/>,
 arrowLeft:<path d="M20 12H4m7-7-7 7 7 7"/>,
 instagram:<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor" stroke="none"/></>,
 bulb:<><path d="M8 16c0-3-4-4-4-8a8 8 0 0 1 16 0c0 4-4 5-4 8M9 19h6m-5 3h4"/><path d="M10 13l2 2 2-2"/></>,
 dino:<><path d="M4 18c-2-1-2-5-1-7l3 3 2-3V8a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2c0 2-2 3-5 3h-2v6h2v2h-5v-3H8l-1 3H3l1-3Z" fill="currentColor" stroke="none"/><circle cx="16" cy="7" r="1.1" fill="var(--dino-eye,#F1F8EA)" stroke="none"/><path d="M15 10h4" stroke="var(--dino-eye,#F1F8EA)" strokeWidth="1.2"/></>,
 personFemale:<><circle cx="12" cy="8" r="3"/><path d="M6 20v-3a6 6 0 0 1 12 0v3M7 8V6a5 5 0 0 1 10 0v5M7 11l-2 2m12-2 2 2"/></>,
 personMale:<><circle cx="12" cy="8" r="4"/><path d="M5 21v-3a7 7 0 0 1 14 0v3M9 5l4-2 3 3"/></>,
 device:<><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4m-4-11h2l3-3v6l-3-3m5-2a3 3 0 0 1 0 4"/></>,
 hand:<path d="M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7a5 5 0 0 1-5 5h-2a5 5 0 0 1-4-2l-4-5a1.5 1.5 0 0 1 2-2l1 1"/>,
 smile:<><circle cx="12" cy="12" r="9"/><path d="M8 14a4.5 4.5 0 0 0 8 0M8 9h.1M16 9h.1"/></>,
 check:<><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/></>,
 infinity:<path d="M12 12c-2-3-4-6-7-6a5 5 0 1 0 0 10c3 0 5-3 7-6s4-4 7-4a5 5 0 1 1 0 10c-3 0-5-1-7-4Z"/>,
 lock:<><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
 pin:<><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
 calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h2"/></>,
 school:<><path d="m3 9 9-6 9 6v12H3zM9 21v-6h6v6M8 10h8"/><circle cx="12" cy="7" r=".5"/></>,
 video:<><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3Z"/></>,
 list:<><path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/></>,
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
 const match: [RegExp,PortalIconName][] = [[/🌱|🌼|🌸/u,'spark'],[/⚠|🛡|⚖/u,'shield'],[/✔|✅|🎉|🌟/u,'check'],[/✖|⏹/u,'close'],[/🔄/u,'reset'],[/🔎|🔍/u,'search'],[/📥/u,'download'],[/📅|🗓/u,'calendar'],[/🎓/u,'graduation'],[/💌|📨|🤖/u,'chat'],[/📱/u,'device'],[/🎧|🔊|🔉/u,'voice'],[/🌙/u,'moon'],[/🌤|☀/u,'sun'],[/🌬/u,'motion'],[/🌡|🧠|🏥/u,'activity'],[/🎯/u,'compass'],[/🖍|🧹|🧰|🪪|🏷/u,'document'],[/📣/u,'chat'],[/🎡|🫧|🐮|🍎|🚗|🖐|🔥|❄|🔴|🔵|🔢|🔤|🎵|🎹|👥/u,'play'],[/🏃|🙌/u,'activity'],[/⚡/u,'bolt'],[/▶|⏸/u,'video'],[/📚|📖|📘|📙|📗|📕/u,'book'],[/🕒|⏱|⏰|⌛|📅|🗓/u,'clock'],[/💬|🗣|❓|💭/u,'chat'],[/💛|❤️|💚|🤍|💗|🫶/u,'heart'],[/🧭|🗺/u,'compass'],[/♾/u,'infinity'],[/🧩/u,'puzzle'],[/🧸|🎲|🎮|🎨/u,'play'],[/👪|👨|👩|👶|🤝/u,'people'],[/⚖|🛡|✅/u,'shield'],[/💡/u,'bulb'],[/✨|⭐|🌱|🌋/u,'spark'],[/📄|📝|📥|📋/u,'document'],[/🎬|🎥/u,'video'],[/📍/u,'pin'],[/🔒/u,'lock'],[/🏫/u,'school']];
 return <PortalIcon name={match.find(([pattern])=>pattern.test(symbol))?.[1]||'book'}/>;
}

/** Converts a legacy decorative prefix into a vector icon. Retains the original
 * localized strings for lookup keys; does not touch educational pictograms. */
export function IconText({text}:{text:string}) {
 const prefix=text.match(/^((?:\p{Extended_Pictographic}|\uFE0F|\u200D|\u{1F3FB}|\u{1F3FC}|\u{1F3FD}|\u{1F3FE}|\u{1F3FF}|[✔✖▶⏸⏹])+)\s*/u);
 if(!prefix)return <>{text}</>;
 return <span className="portal-icon-text"><SectionIcon symbol={prefix[1]}/><span>{text.slice(prefix[0].length)}</span></span>;
}
