import { safePublicVideos } from '../../shared/video-library.mjs';

/** Same approval and URL checks as the published Videoteca, including for the editorial list. */
export function mergeApprovedVideos(remote: unknown, editorial: unknown) {
  const seen = new Set<string>();
  return [...safePublicVideos(remote).map(row=>({...row,editorial:false})),...safePublicVideos(editorial).map(row=>({...row,editorial:true}))]
    .filter(row=>{
      const key=`${row.kind}:${row.youtube_id}`;
      if(seen.has(key))return false;
      seen.add(key);
      return true;
    });
}
