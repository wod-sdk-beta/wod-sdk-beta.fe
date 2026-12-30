<script lang="ts">
import { Gap, type Align } from '../../../foundation/styles';
import { InlineLayoutAlign } from './InlineLayout.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `InlineLayout`. */
export interface InlineLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The gap between children. Default `Gap.Step2`. */
  readonly gap?: Gap;

  /** The vertical alignment. Default `center`. */
  readonly align?: InlineLayoutAlign;

  /** The distribution of each line; omitted, the items pack at its start. */
  readonly justify?: Align;

  /** Whether the row wraps; `false` keeps one line that can truncate. Default `true`. */
  readonly canWrap?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { inlineLayoutVariants } from './InlineLayout.variants';

/** Renders a wrapping horizontal row with one gap, for tag rows, button groups and trails. */
defineOptions({ name: 'InlineLayout', inheritAttrs: false });

const props = withDefaults(defineProps<InlineLayoutProps>(), {
  gap: Gap.Step2,
  align: InlineLayoutAlign.Center,
  justify: undefined,
  canWrap: true,
});

defineSlots<{
  /** The items laid out in the wrapping row. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() =>
  inlineLayoutVariants({ canWrap: props.canWrap, gap: props.gap, align: props.align, justify: props.justify }),
);
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
