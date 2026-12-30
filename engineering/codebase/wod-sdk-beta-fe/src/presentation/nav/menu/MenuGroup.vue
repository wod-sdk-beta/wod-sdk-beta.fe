<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a labelled band of menu rows. */
export interface MenuGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The group heading. The `#label` slot is the rich override. */
  readonly label?: string | number;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { menuLabelVariants } from './Menu.variants';

/** Renders a labelled `role="group"` band of menu items. */
defineOptions({ name: 'MenuGroup', inheritAttrs: false });

defineSlots<{
  /** The grouped rows. */
  default(): unknown;

  /** The rich override for the `label` prop. */
  label?(): unknown;
}>();

const props = defineProps<MenuGroupProps>();

const attrs = useAttrs();
const el = useTemplateRef<HTMLDivElement>('el');
const labelId = useId();

const hasLabelSlot = useHasSlot('label');
const hasLabel = computed(() => (props.label !== undefined && props.label !== '') || hasLabelSlot.value);

defineExpose({ el });
</script>

<template>
  <div ref="el" role="group" :aria-labelledby="hasLabel ? labelId : undefined" v-bind="attrs">
    <div v-if="hasLabel" :id="labelId" :class="menuLabelVariants()">
      <slot name="label">{{ props.label }}</slot>
    </div>
    <slot />
  </div>
</template>
