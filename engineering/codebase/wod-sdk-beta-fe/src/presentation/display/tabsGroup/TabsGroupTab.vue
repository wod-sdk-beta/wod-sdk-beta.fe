<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one tab. */
export interface TabsGroupTabProps extends /* @vue-ignore */ Omit<NativeButtonAttributes, 'disabled'> {
  /** The value this tab selects, which pairs it with the panel of the same value. */
  readonly value: string;

  /** Whether the tab is disabled. Default `false`. */
  readonly isDisabled?: boolean;

  /** Whether the slot child, such as a router link, renders as the tab in place of a `<button>`. */
  readonly asChild?: boolean;
}

/** @internal The `target` of a link that opens a new tab. */
const BlankTarget = '_blank';

/** Checks whether the tab is a link, which activates on its own and never on focus. */
function isLink(node: Element): boolean {
  return node.matches('a[href]');
}

/** Checks whether a click on the link opens it elsewhere, which leaves this page's selection alone. */
function opensElsewhere(node: Element, event: MouseEvent): boolean {
  const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  return event.button !== 0 || hasModifier || node.getAttribute('target') === BlankTarget;
}
</script>

<script setup lang="ts">
import { computed, mergeProps, shallowRef, useAttrs } from 'vue';
import type { ClassValue } from 'clsx';
import { ButtonType, dataAttr, HtmlElement, Key, resolveElement } from '../../../foundation/dom';
import { Primitive, useRovingFocusItem } from '../../../foundation/primitives';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { tabVariants } from './TabsGroup.variants';
import { panelIdOf, TabsGroupActivationMode, tabIdOf, useTabsContext } from './TabsGroupContext';

/** Renders one tab, a button or a link; the selected tab is the list's Tab stop, per APG. */
defineOptions({ name: 'TabsGroupTab', inheritAttrs: false });

defineSlots<{
  /** The tab label; under `asChild`, the one element that becomes the tab. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TabsGroupTabProps>(), { isDisabled: false, asChild: false });

const attrs = useAttrs();
const { rest } = useRootAttrs();
const tabs = useTabsContext();
// Follows the nearest `TabsGroup` or `DataRegion`: the tab keeps its box and hides its active underline.
const skeleton = useSkeletonState();

const selected = computed(() => tabs.value === props.value);
// Bound through `bindings`, never destructured, so `tabindex` follows the list's Tab stop.
const item = useRovingFocusItem({ isActive: () => selected.value });

const el = shallowRef<HTMLElement | null>(null);

const tabId = computed(() => tabIdOf(tabs.baseId, props.value));
const panelId = computed(() => panelIdOf(tabs.baseId, props.value));

// The caller's `class` wins over the look, and the skeleton wins over the caller's `class`.
const classes = computed(() =>
  cn(
    tabVariants({ orientation: tabs.orientation }),
    attrs.class as ClassValue,
    skeleton.isSkeleton.value && 'border-transparent data-[state=active]:border-transparent',
    // A link owns its label, so its whole box is the placeholder.
    props.asChild && skeleton.boxClass.value,
  ),
);

// `mergeProps`, not a spread: both sides may carry `onFocus`, and each must run.
const bindings = computed(() => mergeProps(rest.value, { ...item }));

// Whether focus already asked for this tab since the last press began; a plain `let`, since nothing renders from it.
let hasFocusAsked = false;

/** Feeds the tab element to the roving group and to the exposed handle. */
function setRef(node: unknown): void {
  el.value = resolveElement(node);
  item.ref(node);
}

/** Starts a press, which focuses the tab before it clicks it. */
function onMousedown(): void {
  hasFocusAsked = false;
}

/** Selects the tab; a link may prevent its own default to navigate in place, so only a plain click counts. */
function onClick(event: MouseEvent): void {
  if (props.isDisabled) return;
  const node = event.currentTarget as Element;
  if (isLink(node) ? opensElsewhere(node, event) : event.defaultPrevented) return;
  // The focus of the same press asked already; asking again would repeat an answer the owner declined.
  const isPointerPress = event.detail > 0;
  if (!(isPointerPress && hasFocusAsked)) tabs.setValue(props.value);
}

/** Selects a focused button tab under automatic activation. */
function onFocus(event: FocusEvent): void {
  if (tabs.activationMode !== TabsGroupActivationMode.Automatic || props.isDisabled) return;
  if (isLink(event.currentTarget as Element)) return;
  hasFocusAsked = true;
  tabs.setValue(props.value);
}

/** Clicks a link tab on Space, which a link alone does not answer. */
function onKeydown(event: KeyboardEvent): void {
  const node = event.currentTarget as HTMLElement;
  if (event.defaultPrevented || event.key !== Key.Space || !isLink(node)) return;
  event.preventDefault();
  node.click();
}

/* In the template `bindings` follows the own attributes, and the own handlers run after the caller's. */
defineExpose({ el });
</script>

<template>
  <Primitive
    :id="tabId"
    :as="HtmlElement.Button"
    :as-child="asChild"
    role="tab"
    :type="asChild ? undefined : ButtonType.Button"
    :aria-selected="selected"
    :aria-controls="panelId"
    :aria-disabled="asChild && isDisabled ? true : undefined"
    :data-state="selected ? 'active' : 'inactive'"
    :data-disabled="dataAttr(isDisabled)"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :inert="skeleton.isSkeleton.value || undefined"
    :disabled="asChild ? undefined : isDisabled"
    v-bind="bindings"
    :ref="setRef"
    :class="classes"
    @mousedown="onMousedown"
    @click="onClick"
    @focus="onFocus"
    @keydown="onKeydown"
  >
    <slot v-if="asChild" />
    <SkeletonStateLine v-else :is-skeleton="skeleton.isSkeleton.value"><slot /></SkeletonStateLine>
  </Primitive>
</template>
