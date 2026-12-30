import {
  camelize,
  computed,
  getCurrentInstance,
  onBeforeUpdate,
  onScopeDispose,
  onUpdated,
  shallowRef,
  toHandlerKey,
  type ComponentInternalInstance,
  type ComputedRef,
} from 'vue';

/** @internal What to read again after a parent updates, one set per parent instance. */
const rereadsByParent = new WeakMap<ComponentInternalInstance, Set<() => void>>();

/** Gives `parent` its one `updated` hook and returns the set that hook runs. */
function hookParent(parent: ComponentInternalInstance): Set<() => void> {
  const rereads = new Set<() => void>();
  rereadsByParent.set(parent, rereads);
  onUpdated(() => rereads.forEach((reread) => reread()), parent);
  return rereads;
}

/**
 * Returns whether the parent listens to a declared emit, so an affordance can show only then.
 *
 * @param event The emit name, such as `rowClick`; call in `setup()`.
 */
export function useHasListener(event: string): ComputedRef<boolean> {
  const instance = getCurrentInstance();
  const camel = camelize(event);
  // `v-on="{ 'row-click': fn }"` keeps `onRow-click`; `@row-click` compiles to `onRowClick`.
  const names = [camel, camel.replace(/\B([A-Z])/g, '-$1').toLowerCase()];
  const keys = names.flatMap((name) => [toHandlerKey(name), `${toHandlerKey(name)}Once`]);
  // The vnode is replaced on every parent render, which a computed alone would not see.
  const version = shallowRef(0);
  const reread = (): void => {
    version.value += 1;
  };
  onBeforeUpdate(reread);
  // A change of the listener alone updates no child, so the parent's update asks again too.
  const parent = instance?.parent;
  if (parent) {
    // Vue never removes an injected hook: the parent keeps one, and each child leaves its set on unmount.
    const rereads = rereadsByParent.get(parent) ?? hookParent(parent);
    rereads.add(reread);
    onScopeDispose(() => rereads.delete(reread));
  }
  return computed(() => {
    void version.value;
    const props = instance?.vnode.props;
    return props != null && keys.some((key) => Boolean(props[key]));
  });
}
