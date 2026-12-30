import {
  computed,
  inject,
  onScopeDispose,
  reactive,
  shallowRef,
  toValue,
  useId,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';
import { AriaAttribute } from '../../dom/enums/AriaAttribute';
import { AttributeValue } from '../../dom/enums/AttributeValue';
import { resolveElement } from '../../dom/ResolveElement';

/** Defines an item registered with a roving focus group. */
export interface ItemEntry {
  readonly id: string;
  node: HTMLElement | null;
}

/** Disabled state is read from the DOM node, so a change needs no re-registration. */
export function isNodeDisabled(node: HTMLElement | null): boolean {
  if (!node) return false;
  return (
    node.matches(':disabled') ||
    node.getAttribute(AriaAttribute.Disabled) === AttributeValue.True ||
    node.hasAttribute('data-disabled')
  );
}

/** Reports whether a registered item's node is disabled. */
export const isEntryDisabled = (entry: ItemEntry): boolean => isNodeDisabled(entry.node);

/** Returns the first enabled entry from `start` in direction `dir`, wrapping when `loop`. */
export function findEnabled(
  list: ReadonlyArray<ItemEntry>,
  start: number,
  dir: 1 | -1,
  loop: boolean,
): ItemEntry | undefined {
  const len = list.length;
  if (len === 0) return undefined;
  for (let step = 0; step < len; step++) {
    let index = start + dir * step;
    if (loop) index = ((index % len) + len) % len;
    else if (index < 0 || index >= len) return undefined;
    const entry = list[index];
    if (entry && !isEntryDisabled(entry)) return entry;
  }
  return undefined;
}

/** Nearest enabled entry around `idx` (excluding it), preferring the next one on ties. */
export function findNearestEnabled(list: ReadonlyArray<ItemEntry>, idx: number): ItemEntry | undefined {
  for (let distance = 1; distance < list.length; distance++) {
    const forward = list[idx + distance];
    if (forward && !isEntryDisabled(forward)) return forward;
    const backward = list[idx - distance];
    if (backward && !isEntryDisabled(backward)) return backward;
  }
  return undefined;
}

/** Defines what a roving focus group shares with its items. */
export interface RovingFocusContextValue {
  readonly register: (id: string, node: HTMLElement | null) => void;
  readonly unregister: (id: string) => void;
  readonly focusedId: Readonly<ShallowRef<string | null>>;
  readonly setFocusedId: (id: string) => void;
  readonly onItemKeydown: (event: KeyboardEvent, id: string) => void;
  /** Re-validates that the tab stop sits on an enabled item (see useRovingFocusItem). */
  readonly ensureEnabledStop: (id: string) => void;

  /** True once the user has interacted with the group; reset when focus leaves. */
  readonly interacted: ShallowRef<boolean>;
  readonly groupEl: Readonly<ShallowRef<HTMLElement | null>>;
}

/** Identifies the roving focus context. */
export const RovingFocusKey: InjectionKey<RovingFocusContextValue> = Symbol('wod.rovingFocus');

/** Defines the options of `useRovingFocusItem`. */
export interface UseRovingFocusItemOptions {
  /** Preferred tab stop while focus is outside the group (e.g. the selected tab) — APG composite-widget pattern. */
  readonly isActive?: MaybeRefOrGetter<boolean>;
}

/** Defines the bindings an item spreads onto its element. */
export interface UseRovingFocusItemReturn {
  /** Function ref for the item's element — spread with `v-bind`, or bind explicitly with `:ref`. */
  readonly ref: (node: unknown) => void;
  readonly tabindex: 0 | -1;
  readonly onKeydown: (event: KeyboardEvent) => void;
  readonly onFocus: () => void;
  readonly 'data-roving-focus-item': boolean;
}

/** A function ref may receive a component's public instance; the group needs the DOM node. */
function toElement(value: unknown): HTMLElement | null {
  return resolveElement(value);
}

/**
 * Returns the props a focusable item binds; outside a group they are inert.
 * @remarks Bind the reactive object, never destructure it.
 */
export function useRovingFocusItem(options: UseRovingFocusItemOptions = {}): UseRovingFocusItemReturn {
  const context = inject(RovingFocusKey, null);
  const id = useId();
  const node = shallowRef<HTMLElement | null>(null);

  // A compound child can replace its root without remounting its component.
  watch(
    node,
    (el, _previous, onCleanup) => {
      if (!context) return;
      if (!el) {
        context.unregister(id);
        return;
      }
      context.register(id, el);
      context.ensureEnabledStop(id);
      const observer = new MutationObserver(() => context.ensureEnabledStop(id));
      observer.observe(el, {
        attributes: true,
        attributeFilter: ['disabled', AriaAttribute.Disabled, 'data-disabled'],
      });
      onCleanup(() => observer.disconnect());
    },
    { immediate: true, flush: 'post' },
  );

  onScopeDispose(() => context?.unregister(id));

  // Move DOM focus only after user interaction — never on initial mount.
  watch(
    () => context?.focusedId.value,
    (focusedId) => {
      if (focusedId === id && context?.interacted.value && node.value && document.activeElement !== node.value) {
        node.value.focus();
      }
    },
    { flush: 'post' },
  );

  // Keeps the active item the tab stop while focus is outside; the group is watched as it is null until mount.
  watch(
    [() => toValue(options.isActive ?? false), () => context?.groupEl.value ?? null],
    ([isActive, groupNode], _previous, onCleanup) => {
      if (!isActive || !context || !groupNode || typeof document === 'undefined') return;
      const selectActive = (): void => {
        if (node.value && !isNodeDisabled(node.value)) context.setFocusedId(id);
      };
      if (!groupNode.contains(groupNode.ownerDocument.activeElement)) selectActive();
      const onFocusOut = (event: FocusEvent) => {
        const next = event.relatedTarget as Node | null;
        if (!next || !groupNode.contains(next)) selectActive();
      };
      groupNode.addEventListener('focusout', onFocusOut);
      onCleanup(() => groupNode.removeEventListener('focusout', onFocusOut));
    },
    { immediate: true, flush: 'post' },
  );

  return reactive({
    ref: (value: unknown) => {
      node.value = toElement(value);
    },
    tabindex: computed<0 | -1>(() => (!context || context.focusedId.value === id ? 0 : -1)),
    onKeydown: (event: KeyboardEvent) => context?.onItemKeydown(event, id),
    onFocus: () => {
      if (!context) return;
      context.interacted.value = true;
      context.setFocusedId(id);
    },
    'data-roving-focus-item': true,
  }) as UseRovingFocusItemReturn;
}
