<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for a label above a control, without a `Field`'s messages or wiring. */
export interface LabeledFieldProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The label text. Fill the `label` slot instead for richer content. */
  readonly label?: string | number;

  /** The note at the end of the label row, such as "Optional". Fill the `trailing` slot for richer content. */
  readonly trailing?: string | number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import LabelText from '../../display/labelText/LabelText.vue';

/** @deprecated Renders a label above its control with no messages and no wiring; prefer `Field`. */
defineOptions({ name: 'LabeledField', inheritAttrs: false });

const props = defineProps<LabeledFieldProps>();

defineSlots<{
  /** The control, which takes the `id` the label points at. */
  default(props: { id: string }): unknown;

  /** The label's content, in place of the `label` prop. */
  label?(): unknown;

  /** The note at the end of the label row, in place of the `trailing` prop. */
  trailing?(): unknown;
}>();

/* Margin, not a flex `gap`, as in `Field`: an element a password manager inserts beside the input opens no gap. */
const { classes, rest } = useRootAttrs(() => 'flex flex-col');

const generatedId = useId();

const hasTrailingSlot = useHasSlot('trailing');
const hasTrailing = computed(() => Boolean(props.trailing) || hasTrailingSlot.value);

const root = useTemplateRef<HTMLDivElement>('root');

/** The root element. */
defineExpose({ el: root });
</script>

<template>
  <div ref="root" :class="classes" v-bind="rest">
    <div class="mb-1.5 flex items-center justify-between">
      <LabelText :for="generatedId">
        <slot name="label">{{ props.label }}</slot>
      </LabelText>
      <span v-if="hasTrailing" class="text-xs text-muted-foreground">
        <slot name="trailing">{{ props.trailing }}</slot>
      </span>
    </div>
    <slot :id="generatedId" />
  </div>
</template>
