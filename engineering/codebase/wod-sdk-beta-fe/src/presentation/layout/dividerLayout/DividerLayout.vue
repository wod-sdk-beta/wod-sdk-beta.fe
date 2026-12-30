<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a plain rule, whose axis is always stated. */
export interface PlainDividerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The axis of the line itself: `vertical` stands between side-by-side content. */
  readonly orientation: Orientation;

  readonly label?: never;

  /** Whether the rule is unannounced (`role="none"`) instead of a `separator`. Default `false`. */
  readonly isDecorative?: boolean;
}

/** Defines props for a labelled rule, which is always horizontal. */
export interface LabelledDividerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The text centered on the rule; the `label` slot replaces it. */
  readonly label: string | number;

  readonly orientation?: never;

  /** Whether the rule is unannounced (`role="none"`) instead of a `separator`. Default `false`. */
  readonly isDecorative?: boolean;
}

/** Defines props for a `DividerLayout`: a plain rule on an axis, or a labelled horizontal one. */
export type DividerLayoutProps = PlainDividerProps | LabelledDividerProps;

/** @internal The ARIA role of a rule, announced or not. */
const DividerRole = { Separator: 'separator', Decorative: 'none' } as const;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { dividerVariants } from './DividerLayout.variants';

/** Renders a thin rule between content: plain on a stated axis, or horizontal with a centered label. */
defineOptions({ name: 'DividerLayout', inheritAttrs: false });

defineSlots<{
  /** Richer content in place of the `label` text; the `label` prop still picks the labelled rule. */
  label?(): unknown;
}>();

const props = defineProps<DividerLayoutProps>();

const isLabelled = computed(() => props.label != null);
const role = computed(() => (props.isDecorative ? DividerRole.Decorative : DividerRole.Separator));
const orientation = computed(() => {
  if (props.isDecorative) return undefined;
  return isLabelled.value ? Orientation.Horizontal : props.orientation;
});

/* A separator hides its content from the accessibility tree, so the label is also its name. */
const name = computed(() => (props.isDecorative ? undefined : String(props.label)));

const { classes, rest } = useRootAttrs(() =>
  isLabelled.value ? 'flex w-full items-center gap-3' : dividerVariants({ orientation: props.orientation }),
);
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div
    v-if="isLabelled"
    ref="el"
    :role="role"
    :aria-orientation="orientation"
    :aria-label="name"
    v-bind="rest"
    :class="classes"
  >
    <span class="h-px flex-1 bg-border" />
    <span class="text-sm text-muted-foreground"
      ><slot name="label">{{ props.label }}</slot></span
    >
    <span class="h-px flex-1 bg-border" />
  </div>

  <div v-else ref="el" :role="role" :aria-orientation="orientation" v-bind="rest" :class="classes" />
</template>
