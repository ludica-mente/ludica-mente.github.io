/** Shared browser policy for a user-opened, allowlisted YouTube embed. */
export function PublicVideoFrame({url,title}:{url:string;title:string}) {
  return <iframe className="video-player" title={title} src={url} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>;
}
