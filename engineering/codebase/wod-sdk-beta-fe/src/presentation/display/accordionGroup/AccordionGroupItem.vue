<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one disclosure panel. */
export interface AccordionGroupItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The identity of this panel within the group's open set. */
  readonly value: string;

  /** Whether this item alone is disabled. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { dataAttr, openState } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import { CollapsibleGroupKey } from '../collapsibleGroup/CollapsibleGroupContext';
import {
  AccordionGroupItemKey,
  useAccordionContext,
  type AccordionGroupItemContextValue,
} from './AccordionGroupContext';

/** Renders one disclosure panel, pairing an `AccordionGroupTrigger` with its `AccordionGroupContent`. */
defineOptions({ name: 'AccordionGroupItem', inheritAttrs: false });

defineSlots<{
  /** The header and the panel. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<AccordionGroupItemProps>(), { isDisabled: false });

const { classes, rest } = useRootAttrs(() => 'border-b border-border');
const el = useTemplateRef<HTMLDivElement>('el');
const accordion = useAccordionContext();

const contentId = useId();
const triggerId = useId();

const open = computed(() => accordion.isOpen(props.value));
const isItemDisabled = computed(() => props.isDisabled || accordion.disabled);

provide<AccordionGroupItemContextValue>(AccordionGroupItemKey, {
  get value() {
    return props.value;
  },
  get open() {
    return open.value;
  },
  contentId,
  triggerId,
  get disabled() {
    return isItemDisabled.value;
  },
});

// The panel is a `CollapsibleGroupContent`, which reads its state from the disclosure context.
provide(CollapsibleGroupKey, {
  get open() {
    return open.value;
  },
  setOpen: (next: boolean) => {
    if (next !== open.value) accordion.toggle(props.value);
  },
  contentId,
  triggerId,
  get disabled() {
    return isItemDisabled.value;
  },
});

defineExpose({ el });
</script>

<template>
  <div ref="el" :data-state="openState(open)" :data-disabled="dataAttr(isItemDisabled)" v-bind="rest" :class="classes">
    <slot />
  </div>
</template>
