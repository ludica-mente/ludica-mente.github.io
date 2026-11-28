/** Close only on a primary click starting and ending outside the panel.
 * Native dialog backdrops retarget events to the dialog itself. */
type BackdropEvent = { target: EventTarget | null; currentTarget: HTMLElement; clientX: number; clientY: number; button: number };
export function createBackdropDismiss(close: () => void, getPanel?: () => HTMLElement | null) {
  let startedOutside = false;
  const outside = (event: BackdropEvent) => {
    if (event.target !== event.currentTarget || event.button !== 0) return false;
    const panel = getPanel ? getPanel() : event.currentTarget;
    if (!panel) return false;
    const {left, right, top, bottom} = panel.getBoundingClientRect();
    return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
  };
  return {
    onPointerDown: (event: BackdropEvent & {isPrimary: boolean}) => { startedOutside = event.isPrimary && outside(event); },
    onPointerCancel: () => { startedOutside = false; },
    onClick: (event: BackdropEvent) => {
      const dismiss = startedOutside && outside(event);
      startedOutside = false;
      if (dismiss) close();
    },
  };
}
