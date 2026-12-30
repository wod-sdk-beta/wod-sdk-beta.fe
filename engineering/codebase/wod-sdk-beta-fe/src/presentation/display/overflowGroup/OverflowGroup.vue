<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a row that shows the first items and counts the rest. */
export interface OverflowGroupProps<T> extends /* @vue-ignore */ NativeElementAttributes {
  /** Every item; the first `maxVisible` render and the rest collapse into the overflow marker. */
  readonly items: ReadonlyArray<T>;

  /** The most items shown before the overflow marker. Default 3; rounded, at least 0. */
  readonly maxVisible?: number;

  /** Stable identity per item. Default the index. */
  readonly getKey?: (item: T, index: number) => string | number;

  /** The overflow marker text; `{count}` becomes the hidden count. Default `"+{count}"`, localized. */
  readonly overflowLabel?: string;
}

/** @internal The visible count by default, and when `maxVisible` is not a finite number. */
const DefaultMaxVisible = 3;
</script>

<script setup lang="ts" generic="T">
import { computed } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { OverflowMarkerClass } from './OverflowGroup.variants';

/** Renders the first items of a list in one row, then a marker that counts the rest. */
defineOptions({ name: 'OverflowGroup', inheritAttrs: false });

defineSlots<{
  /** One visible item. */
  default(props: { item: T; index: number }): unknown;

  /** The overflow marker, given the hidden items and their count. */
  overflow?(props: { hidden: ReadonlyArray<T>; count: number }): unknown;
}>();

const props = withDefaults(defineProps<OverflowGroupProps<T>>(), {
  maxVisible: DefaultMaxVisible,
  getKey: undefined,
  overflowLabel: undefined,
});

const { classes, rest } = useRootAttrs(() => 'flex flex-nowrap items-center gap-1.5 overflow-hidden');
const locale = useLocale();

const visibleCount = computed(() =>
  Math.max(0, Math.round(Number.isFinite(props.maxVisible) ? props.maxVisible : DefaultMaxVisible)),
);
const visible = computed(() => props.items.slice(0, visibleCount.value));
const hidden = computed(() => props.items.slice(visibleCount.value));

/** The marker text for the hidden count. */
const markerText = computed(() =>
  props.overflowLabel === undefined
    ? locale.t('OverflowGroup.overflowLabel', { count: hidden.value.length }, '+{count}')
    : props.overflowLabel.replaceAll('{count}', String(hidden.value.length)),
);

/** The marker's accessible name, which says what the number counts. */
const markerName = computed(() =>
  locale.t('OverflowGroup.hiddenItems', { count: hidden.value.length }, '{count} more'),
);

/** Resolves an item's key. */
function keyOf(item: T, index: number): string | number {
  return props.getKey ? props.getKey(item, index) : index;
}
</script>

<template>
  <div v-bind="rest" :class="classes">
    <template v-for="(item, index) in visible" :key="keyOf(item, index)">
      <slot :item="item" :index="index" />
    </template>
    <template v-if="hidden.length > 0">
      <slot name="overflow" :hidden="hidden" :count="hidden.length">
        <!-- A name is prohibited on a generic span; the image role carries it. -->
        <span role="img" :class="OverflowMarkerClass" :aria-label="markerName" data-overflow-marker>
          {{ markerText }}
        </span>
      </slot>
    </template>
  </div>
</template>
