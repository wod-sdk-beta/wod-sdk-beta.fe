<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the panel's props. */
export interface AccordionGroupContentProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import CollapsibleGroupContent from '../collapsibleGroup/CollapsibleGroupContent.vue';
import { useAccordionItemContext } from './AccordionGroupContext';

/** Renders the panel of an `AccordionGroupItem`, mounted while its header is open. */
defineOptions({ name: 'AccordionGroupContent', inheritAttrs: false });

defineProps<AccordionGroupContentProps>();

defineSlots<{
  /** The panel body; its padding is the caller's, so it collapses to nothing. */
  default(): unknown;
}>();

// The read throws outside an `AccordionGroupItem`, whose disclosure the pane below follows.
useAccordionItemContext();

const { classes, rest } = useRootAttrs(() => 'text-sm text-foreground');
const content = useTemplateRef<InstanceType<typeof CollapsibleGroupContent>>('content');

defineExpose({ el: computed(() => content.value?.el ?? null) });
</script>

<template>
  <CollapsibleGroupContent ref="content" v-bind="rest" :class="classes">
    <slot />
  </CollapsibleGroupContent>
</template>
