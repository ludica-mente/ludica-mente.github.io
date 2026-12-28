/** Shared browser policy for a user-opened, allowlisted YouTube embed. */
export function PublicVideoFrame({url,title,autoplay=false}:{url:string;title:string;autoplay?:boolean}) {
  return <iframe className="video-player" title={title} src={url} allow={autoplay?"autoplay; encrypted-media; picture-in-picture; fullscreen":"encrypted-media; picture-in-picture; fullscreen"} allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>;
}
