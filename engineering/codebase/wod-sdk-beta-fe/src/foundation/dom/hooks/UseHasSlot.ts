import { getCurrentInstance, onBeforeUpdate, shallowRef, type Ref } from 'vue';

/**
 * Returns whether the parent fills a slot, kept current when a slot arrives or leaves with a `v-if`.
 *
 * @param name The slot name, such as `description`; call in `setup()`.
 */
export function useHasSlot(name: string): Readonly<Ref<boolean>> {
  const instance = getCurrentInstance();
  const isFilled = (): boolean => Boolean(instance?.slots[name]);
  // `slots` is not reactive: a computed over it keeps its first answer.
  const hasSlot = shallowRef(isFilled());
  onBeforeUpdate(() => {
    hasSlot.value = isFilled();
  });
  return hasSlot;
}
