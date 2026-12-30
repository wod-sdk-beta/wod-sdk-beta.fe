<script lang="ts">
import { Density } from '../../../foundation/styles';
import { DescriptionGroupLayout, DescriptionLayoutClass, DescriptionRowGapClass } from './DescriptionGroup.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one label and value pair. */
export interface DescriptionGroupItem {
  /** The term; the `label` slot replaces it. */
  readonly label: string | number;

  /** The value; the `value` slot replaces it. */
  readonly value: string | number;
}

/** Defines props for a list of label and value pairs. */
export interface DescriptionGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The rows, in order. */
  readonly items: ReadonlyArray<DescriptionGroupItem>;

  /** Whether the value sits beside its label or under it. Default `inline`. */
  readonly layout?: DescriptionGroupLayout;

  /** The space between rows. Default `comfortable`. */
  readonly density?: Density;

  /** Keeps every row and draws its term and value as bars; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';

/** Renders label and value pairs as a `<dl>`, for settings and property lists. */
defineOptions({ name: 'DescriptionGroup', inheritAttrs: false });

defineSlots<{
  /** A row's term, in place of `item.label`. */
  label?(props: { item: DescriptionGroupItem; index: number }): unknown;

  /** A row's value, in place of `item.value`. */
  value?(props: { item: DescriptionGroupItem; index: number }): unknown;
}>();

const props = withDefaults(defineProps<DescriptionGroupProps>(), {
  layout: DescriptionGroupLayout.Inline,
  density: Density.Comfortable,
  isSkeleton: undefined,
});

// Terms and plain values turn into bars in place; a value slot holding components draws its own shapes.
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

const { classes, rest } = useRootAttrs(() => [
  'text-sm',
  DescriptionLayoutClass[props.layout],
  DescriptionRowGapClass[props.density],
]);
const el = useTemplateRef<HTMLDListElement>('el');

const rowClasses = computed(() =>
  cn('contents', props.layout === DescriptionGroupLayout.Stacked && 'flex flex-col gap-0.5'),
);

/** The rows with their keys: the label and which of its repeats this is, so two equal labels stay apart. */
const rows = computed(() => {
  const seen = new Map<string, number>();
  return props.items.map((item) => {
    const label = String(item.label);
    const repeat = (seen.get(label) ?? 0) + 1;
    seen.set(label, repeat);
    return { item, key: `${label}:${repeat}` };
  });
});

defineExpose({ el });
</script>

<template>
  <dl ref="el" :data-skeleton="skeleton.isSkeleton.value || undefined" v-bind="rest" :class="classes">
    <div v-for="({ item, key }, i) in rows" :key="key" :class="rowClasses">
      <dt class="text-muted-foreground">
        <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value"
          ><slot name="label" :item="item" :index="i">{{ item.label }}</slot></SkeletonStateLine
        >
      </dt>
      <dd class="text-foreground">
        <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value" :is-text="false"
          ><slot name="value" :item="item" :index="i">{{ item.value }}</slot></SkeletonStateLine
        >
      </dd>
    </div>
  </dl>
</template>
