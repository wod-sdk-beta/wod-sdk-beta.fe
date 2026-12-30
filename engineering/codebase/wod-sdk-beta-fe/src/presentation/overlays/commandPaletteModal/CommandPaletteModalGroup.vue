<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a group of items in a `CommandPaletteModal`. */
export interface CommandPaletteModalGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The heading, which names the group. The `label` slot is the rich override. */
  readonly label?: string | number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { listboxGroupLabelVariants } from '../../forms/listboxPicker/ListboxPicker.variants';

/** Renders a group of palette items under a heading. */
defineOptions({ name: 'CommandPaletteModalGroup', inheritAttrs: false });

defineSlots<{
  /** The items of the group. */
  default(): unknown;

  /** The rich override for the `label` prop. */
  label?(): unknown;
}>();

const props = defineProps<CommandPaletteModalGroupProps>();

const labelId = useId();
const el = useTemplateRef<HTMLDivElement>('el');

const hasLabelSlot = useHasSlot('label');
const hasLabel = computed(() => Boolean(props.label) || hasLabelSlot.value);

defineExpose({ el });
</script>

<template>
  <div ref="el" role="group" :aria-labelledby="hasLabel ? labelId : undefined" v-bind="$attrs">
    <div v-if="hasLabel" :id="labelId" :class="listboxGroupLabelVariants()">
      <slot name="label">{{ props.label }}</slot>
    </div>
    <slot />
  </div>
</template>
