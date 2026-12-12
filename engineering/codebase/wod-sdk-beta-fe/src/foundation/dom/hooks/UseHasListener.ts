import {
  camelize,
  computed,
  getCurrentInstance,
  onBeforeUpdate,
  shallowRef,
  toHandlerKey,
  type ComputedRef,
} from 'vue';

/**
 * Whether the parent bound a listener for a declared emit — `useHasListener('rowClick')` is true while the parent
 * writes `@row-click` (also `.once`), a `v-on` object or an `onRowClick` key, so a component can offer its clickable
 * affordance only then.
 *
 * Must be called during `setup()`. A declared emit never reaches `useAttrs()`, so the vnode props are the one place the
 * binding shows. `instance.vnode` is replaced on every parent render, which a computed alone would never see; the
 * version bump before each update re-reads it.
 */
export function useHasListener(event: string): ComputedRef<boolean> {
  const instance = getCurrentInstance();
  const camel = camelize(event);
  /* `v-on="{ 'row-click': fn }"` keeps the event as written (`onRow-click`); `@row-click` compiles to `onRowClick`. */
  const names = [camel, camel.replace(/\B([A-Z])/g, '-$1').toLowerCase()];
  const keys = names.flatMap((name) => [toHandlerKey(name), `${toHandlerKey(name)}Once`]);
  const version = shallowRef(0);
  onBeforeUpdate(() => {
    version.value += 1;
  });
  return computed(() => {
    void version.value;
    const props = instance?.vnode.props;
    return props != null && keys.some((key) => Boolean(props[key]));
  });
}
