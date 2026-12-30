import { getCurrentInstance, shallowRef, type ShallowRef } from 'vue';

/* One outlet per app: a page and the layout's header are siblings, and server renders must stay apart. */
const Outlets = new WeakMap<object, ShallowRef<HTMLElement | null>>();

/** Returns the current app's outlet: the element `PageHeaderActions` teleports into. */
export function usePageHeaderOutlet(): ShallowRef<HTMLElement | null> {
  const app = getCurrentInstance()?.appContext.app;
  if (!app) return shallowRef(null);
  let outlet = Outlets.get(app);
  if (!outlet) {
    outlet = shallowRef<HTMLElement | null>(null);
    Outlets.set(app, outlet);
  }
  return outlet;
}
