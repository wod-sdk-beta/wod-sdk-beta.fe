<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a region that owns keyboard focus. */
export interface FocusScopeProps extends /* @vue-ignore */ Omit<HTMLAttributes, 'class' | 'style'> {
  /** Wrap Tab and Shift+Tab at the scope edges. Default false. */
  readonly canLoop?: boolean;

  /** Recover focus when it leaves this scope and its logical portal descendants. Default false. */
  readonly isTrapped?: boolean;

  /** Make background content inert while this modal scope is mounted. Default false. */
  readonly isModal?: boolean;

  /** Cancel the initial focus move with preventDefault(). */
  readonly onMountAutoFocus?: (event: CustomEvent) => void;

  /** Cancel restoration to the opening control with preventDefault(). */
  readonly onUnmountAutoFocus?: (event: CustomEvent) => void;

  /** Merge into the single slot child instead of rendering a wrapper div. */
  readonly asChild?: boolean;

  /** Resolve a pre-gesture return target at teardown; scope ownership still governs restoration. */
  readonly returnFocus?: () => HTMLElement | null;
}

/** @internal Selects every element that can take focus before its state is checked. */
const FocusableSelector =
  'a[href],button,input,select,textarea,summary,iframe,[tabindex],[contenteditable],audio[controls],video[controls]';

/** @internal Selects the elements Tab reaches although their `tabIndex` can read -1. */
const ImplicitTabStop = '[contenteditable]:not([contenteditable="false"]),audio[controls],video[controls]';

/** Checks whether Tab stops at an element, going by its `tabindex` and its kind. */
function isTabStop(element: HTMLElement): boolean {
  if (element.hasAttribute('tabindex')) return element.tabIndex >= 0;
  return element.tabIndex >= 0 || element.matches(ImplicitTabStop);
}

/** Checks for a radio that Tab passes over, since another one of its group is checked. */
function isPassedRadio(element: HTMLElement): boolean {
  if (!element.matches('input[type="radio"]:not(:checked)')) return false;
  const { name, form, ownerDocument } = element as HTMLInputElement;
  const checked = (form ?? ownerDocument).querySelectorAll<HTMLInputElement>('input[type="radio"]:checked');
  return name !== '' && Array.from(checked).some((radio) => radio.name === name && radio.form === form);
}

function isFocusable(element: HTMLElement): boolean {
  if (!isTabStop(element) || element.matches(':disabled,input[type="hidden"]') || isPassedRadio(element)) return false;
  if (element.closest('[inert],[hidden],[aria-hidden="true"]')) return false;
  return (
    element.checkVisibility?.({ visibilityProperty: true, contentVisibilityAuto: true }) ??
    element.getClientRects().length > 0
  );
}
</script>

<script setup lang="ts">
import { inject, onBeforeMount, onMounted, onScopeDispose, provide, useTemplateRef, watch } from 'vue';
import { Key } from '../../dom/enums/Key';
import { Primitive } from '../slot';
import type { ComponentElement } from '../slot/ComponentElement';
import { FocusScopeKey, type FocusScopeEntry } from './FocusScopeContext';
import {
  canHoldFocus,
  isFocusScopeRegistered,
  registerFocusScope,
  registerScopePortal,
  refreshFocusScope,
  scopeContains,
  scopeContainers,
  topFocusScope,
} from './FocusScopeRegistry';

/** Renders a focus scope with logical portal ancestry, modal background isolation and focus restoration. */
defineOptions({ name: 'FocusScope' });

const props = defineProps<FocusScopeProps>();

defineSlots<{ default(): unknown }>();

const scope = useTemplateRef<ComponentElement>('scope');
const parent = inject(FocusScopeKey, null)?.entry ?? null;
let previouslyFocused: HTMLElement | null = null;
let lastFocused: HTMLElement | null = null;
let unregister: (() => void) | null = null;

function containerEl(): HTMLElement | null {
  const candidate = scope.value?.$el;
  return candidate?.nodeType === 1 ? candidate : null;
}

function focusableItems(): Array<HTMLElement> {
  const nodes = scopeContainers(entry).flatMap((container) =>
    Array.from(container.querySelectorAll<HTMLElement>(FocusableSelector)),
  );
  return [...new Set(nodes)].filter(isFocusable);
}

function focusFirst(): void {
  const container = containerEl();
  if (!container) return;
  const previous = lastFocused;
  const target =
    previous?.isConnected && scopeContains(entry, previous) && isFocusable(previous)
      ? previous
      : (focusableItems()[0] ?? container);
  target.focus({ preventScroll: true });
}

const entry: FocusScopeEntry = {
  parent,
  node: containerEl,
  isTrapped: () => props.isTrapped,
  isModal: () => props.isModal,
  recover: focusFirst,
  onKeydown,
  captureReturnFocus: (document) => {
    if (previouslyFocused?.ownerDocument === document) return;
    const active = document.activeElement;
    previouslyFocused = active && 'focus' in active ? (active as HTMLElement) : null;
  },
};
provide(FocusScopeKey, { entry, registerPortal: (node) => registerScopePortal(entry, node) });

onBeforeMount(() => {
  const active = typeof document === 'undefined' ? null : document.activeElement;
  previouslyFocused = active && 'focus' in active ? (active as HTMLElement) : null;
});

onMounted(() => {
  const container = containerEl();
  if (!container) return;
  // Descendants mount first; seed unmounted ancestors before a portal moves focus.
  for (let current: FocusScopeEntry | null = entry; current; current = current.parent) {
    current.captureReturnFocus(container.ownerDocument);
  }
  unregister = registerFocusScope(entry);
  if (scopeContains(entry, container.ownerDocument.activeElement)) return;
  const event = new CustomEvent('focusScope.autoFocusOnMount', { cancelable: true });
  props.onMountAutoFocus?.(event);
  container.dispatchEvent(event);
  if (!event.defaultPrevented) focusFirst();
});

onScopeDispose(() => {
  const container = containerEl();
  const document = container?.ownerDocument;
  const active = document?.activeElement ?? null;
  const ownedFocus = isFocusScopeRegistered(entry) && (active === document?.body || scopeContains(entry, active));
  unregister?.();
  unregister = null;
  const event = new CustomEvent('focusScope.autoFocusOnUnmount', { cancelable: true });
  props.onUnmountAutoFocus?.(event);
  if (!event.defaultPrevented && ownedFocus && document) {
    const top = topFocusScope(document);
    const target = props.returnFocus?.() ?? previouslyFocused;
    if (target?.isConnected && !target.closest('[inert]') && (!top || canHoldFocus(top, target))) {
      target.focus({ preventScroll: true });
    } else top?.recover();
  }
  previouslyFocused = null;
  lastFocused = null;
});

watch(
  () => [props.isTrapped, props.isModal],
  () => refreshFocusScope(entry),
  { flush: 'post' },
);

function onFocusin(event: FocusEvent): void {
  if (event.target && 'focus' in event.target) lastFocused = event.target as HTMLElement;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== Key.Tab || event.defaultPrevented || (!props.canLoop && !props.isTrapped)) return;
  const container = containerEl();
  if (!container) return;
  const top = topFocusScope(container.ownerDocument);
  if (top && top !== entry) return;
  const items = focusableItems();
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) {
    if (props.isTrapped) event.preventDefault();
    return;
  }
  const active = container.ownerDocument.activeElement;
  const atEdge = event.shiftKey ? active === first || active === container : active === last || active === container;
  if (!atEdge) return;
  event.preventDefault();
  if (props.canLoop) (event.shiftKey ? last : first).focus({ preventScroll: true });
}
</script>

<template>
  <Primitive ref="scope" :as-child="props.asChild" tabindex="-1" @focusin="onFocusin" @keydown="onKeydown">
    <slot />
  </Primitive>
</template>
