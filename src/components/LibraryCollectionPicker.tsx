import {PortalIcon} from './PortalIcon';
import {useText} from './PortalPreferences';

type Collection='materials'|'videos';
/** The same two choices are available on the learning landing page and in the catalogue. */
export function LibraryCollectionPicker({view,onSelect}:{view?:Collection;onSelect:(view:Collection)=>void}){
 const t=useText();
 return <section className="library-view-picker" aria-label={t(['Escolha o acervo','Choose a collection','Elige la colección'])}>
  <p className="library-view-label">{t(['Escolha o acervo','Choose a collection','Elige la colección'])}</p>
  <div className="library-view-nav" role="group" aria-label={t(['Seções da biblioteca','Library sections','Secciones de la biblioteca'])}>
   <button type="button" className="btn library-view-option" aria-pressed={view===undefined?undefined:view==='materials'} onClick={()=>onSelect('materials')}><PortalIcon name="book"/><span>{t(['Materiais e PDFs','Materials and PDFs','Materiales y PDF'])}</span><span className="library-view-indicator" aria-hidden="true">{view==='materials'?<PortalIcon name="check"/>:<PortalIcon name="chevronRight"/>}</span></button>
   <button type="button" className="btn library-view-option" aria-pressed={view===undefined?undefined:view==='videos'} onClick={()=>onSelect('videos')}><PortalIcon name="video"/><span>{t(['Vídeos e playlists','Videos and playlists','Vídeos y listas'])}</span><span className="library-view-indicator" aria-hidden="true">{view==='videos'?<PortalIcon name="check"/>:<PortalIcon name="chevronRight"/>}</span></button>
  </div>
 </section>;
}
