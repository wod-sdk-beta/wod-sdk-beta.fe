import { toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';
import { AriaAttribute } from '../../foundation/dom';

/**
 * Points an element at its highlighted row through `aria-activedescendant`.
 * @remarks Not a template binding: the render that draws the element draws its rows too, all of them on every move.
 */
export function useActiveDescendant(
  element: MaybeRefOrGetter<HTMLElement | null | undefined>,
  activeId: MaybeRefOrGetter<string | null>,
): void {
  watchPostEffect(() => {
    const node = toValue(element);
    const id = toValue(activeId);
    if (id === null) node?.removeAttribute(AriaAttribute.ActiveDescendant);
    else node?.setAttribute(AriaAttribute.ActiveDescendant, id);
  });
}
