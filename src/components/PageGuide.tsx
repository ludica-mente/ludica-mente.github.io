import { PortalIcon, type PortalIconName } from './PortalIcon';
import { useText } from './PortalPreferences';
import './page-guide.css';

type Label = readonly [string, string, string];
type Step = { id: string; label: Label; icon?: PortalIconName; detail?: Label };
const DEFAULT: Label = ['Nesta página', 'On this page', 'En esta página'];

export function PageGuide({ steps, title = DEFAULT }: { steps: readonly Step[]; title?: Label }) {
  const tx = useText();
  return <div className="page-guide" role="group" aria-label={tx(title)}>
    <p aria-hidden="true">{tx(title)}</p>
    <ul>
      {steps.map(({ id, label, icon, detail }) => <li key={id}>
        <button type="button" className="btn ghost page-guide-choice" onClick={() => {
          const target = document.getElementById(id);
          if (!target) return;
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'start', behavior: 'instant' });
        }}>
          {icon && <PortalIcon name={icon}/>}
          <span><strong>{tx(label)}</strong>{detail && <small>{tx(detail)}</small>}</span>
          <span className="page-guide-chevron" aria-hidden="true"><PortalIcon name="chevronRight"/></span>
        </button>
      </li>)}
    </ul>
  </div>;
}
