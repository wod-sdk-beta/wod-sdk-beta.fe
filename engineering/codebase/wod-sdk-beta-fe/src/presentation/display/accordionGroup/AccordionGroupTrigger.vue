<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the header's props. */
export interface AccordionGroupTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { computed, shallowRef, type ComponentPublicInstance } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { dataAttr, openState } from '../../../foundation/dom';
import { useRovingFocusItem } from '../../../foundation/primitives';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import { AccordionTriggerClass } from './AccordionGroup.variants';
import { useAccordionContext, useAccordionItemContext } from './AccordionGroupContext';

/** Renders the clickable header of an `AccordionGroupItem`, which toggles its panel and carries the chevron. */
defineOptions({ name: 'AccordionGroupTrigger', inheritAttrs: false });

defineProps<AccordionGroupTriggerProps>();

defineSlots<{
  /** The header label. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [AccordionTriggerClass, FocusRing.Ring]);
const accordion = useAccordionContext();
const item = useAccordionItemContext();

// Bound member by member, never destructured, so `tabindex` follows the group's Tab stop.
const roving = useRovingFocusItem();

const el = shallowRef<HTMLButtonElement | null>(null);

const chevronClasses = computed(() =>
  cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', item.open && 'rotate-180'),
);

/** Feeds the header element to the roving group and to the exposed handle. */
function setEl(node: Element | ComponentPublicInstance | null): void {
  el.value = (node as HTMLButtonElement | null) ?? null;
  roving.ref(node);
}

/** Toggles the panel, unless the caller's own click handler, which runs first, prevented the default. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || item.disabled) return;
  accordion.toggle(item.value);
}

defineExpose({ el });
</script>

<template>
  <h3 class="flex">
    <button
      :id="item.triggerId"
      :ref="setEl"
      type="button"
      :aria-expanded="item.open"
      :aria-controls="item.contentId"
      :data-state="openState(item.open)"
      :data-disabled="dataAttr(item.disabled)"
      :disabled="item.disabled"
      :tabindex="roving.tabindex"
      data-roving-focus-item
      v-bind="rest"
      :class="classes"
      @focus="roving.onFocus"
      @keydown="roving.onKeydown"
      @click="onClick"
    >
      <span class="flex-1"><slot /></span>
      <ChevronDown :class="chevronClasses" />
    </button>
  </h3>
</template>
