import { getCurrentScope, onScopeDispose, shallowRef, type ShallowRef } from 'vue';

import { DocumentVisibility } from '../enums/DocumentVisibility';
import { DomEvent } from '../enums/DomEvent';
import { onClientReady } from '../OnClientReady';

/** @internal The readers of the page's visibility, which one listener on the document feeds. */
const listeners = new Set<() => void>();

/** @internal Tells every reader that the page was hidden or shown. */
function notify(): void {
  for (const listener of listeners) listener();
}

/** @internal Calls `listener` whenever the page is hidden or shown, until the returned function runs. */
export function onDocumentVisibilityChange(listener: () => void): () => void {
  if (listeners.size === 0) document.addEventListener(DomEvent.VisibilityChange, notify);
  listeners.add(listener);
  return () => {
    if (listeners.delete(listener) && listeners.size === 0)
      document.removeEventListener(DomEvent.VisibilityChange, notify);
  };
}

/** Returns whether the page is on screen; `true` on a server and until the client has read it. */
export function useIsDocumentVisible(): Readonly<ShallowRef<boolean>> {
  const isVisible = shallowRef(true);
  let stop: (() => void) | undefined;
  const read = (): void => {
    isVisible.value = document.visibilityState !== DocumentVisibility.Hidden;
  };

  onClientReady(() => {
    stop = onDocumentVisibilityChange(read);
    read();
  });
  if (getCurrentScope()) onScopeDispose(() => stop?.());

  return isVisible;
}
