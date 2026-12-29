import React from 'react';
import type { MediaIconProps, MediaIconName } from './MediaIcon';
const paths: Record<MediaIconName, React.ReactNode> = {
  home:<><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-7h6v7"/></>,
  tv:<><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m8 2 4 3 4-3M8 22h8"/><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none"/></>,
  film:<><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 3v18M16.5 3v18M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/></>,
  radio:<><rect x="2.5" y="8" width="19" height="12" rx="3"/><path d="m6 8 13-5M6 12h5M6 15h5M6 17.8h5"/><circle cx="16.7" cy="14" r="2.8"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.4" ry="9"/><path d="M3.7 8h16.6M3.7 16h16.6"/></>,
  library:<><rect x="4" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><path d="m17 5 4 14"/></>,
  captions:<><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9H8a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2m8-6h-2a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2"/></>,
  news:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M6.5 7.5h5v5h-5zM15 8h3M15 12h3M7 16h11"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m10 3-.7 2.3-2.1 1.2-2.3-.5-2 3.4 1.6 1.8v2.4L3 15.4l2 3.4 2.3-.5 2.1 1.2.6 2.5h4l.7-2.5 2.1-1.2 2.3.5 2-3.4-1.6-1.8v-2.4L21 9.4l-2-3.4-2.3.5-2.1-1.2L14 3Z"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  arrow:<><path d="M5 19 19 5M8 5h11v11"/></>,
  play:<path d="M8 4.5 20 12 8 19.5Z" fill="currentColor" stroke="none"/>,
  pause:<><path d="M9 5v14M15 5v14" strokeWidth="3"/></>,
  close:<path d="m6 6 12 12M18 6 6 18"/>,
  back:<path d="m14 5-7 7 7 7M7 12h14"/>,
  bookmark:<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4.5L6 21Z"/>,
  bookmarkFilled:<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4.5L6 21Z" fill="currentColor"/>,
};
export function MediaIcon({name,color,size=22}:MediaIconProps){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{color,display:'block',flexShrink:0}}>{paths[name]}</svg>;
}
