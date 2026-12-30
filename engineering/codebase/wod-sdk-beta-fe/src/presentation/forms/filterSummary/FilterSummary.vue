<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Contains the visible words of a `FilterSummary`; each one left out falls back to the locale, then to English. */
export interface FilterSummaryLabels {
  /** The clear button's accessible name and tooltip. Default `Clear filters`. */
  readonly clear?: string;
  /** The filters button's accessible name and tooltip. Default `Filters`. */
  readonly filters?: string;
  /** The count in a wide container: `{matched}` and `{total}` mark the numbers. Default `{matched} out of {total}`. */
  readonly match?: string;
  /** The count in a narrow container, with the same marks. Default `{matched} / {total}`. */
  readonly compactMatch?: string;
}

export interface FilterSummaryProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The items matching the filters in effect. */
  readonly matched: number;
  /** The items with no filter applied. */
  readonly total: number;
  /** The filtered state: anything narrows the collection. The clear button is disabled without it. */
  readonly isFiltered: boolean;
  /** The counting state: the count keeps its box and shows a quiet placeholder until the numbers arrive. */
  readonly isCounting?: boolean;
  /** The advanced filters in effect; above 0 the filters button carries a badge with the number. Default 0. */
  readonly activeFilterCount?: number;
  /** Whether there are advanced filters; `false` drops the filters button and its slot. Default `true`. */
  readonly hasFilters?: boolean;
  /** The words of the summary; see `FilterSummaryLabels`. */
  readonly labels?: FilterSummaryLabels;
}
</script>

<script setup lang="ts">
import { computed, provide, useAttrs, useTemplateRef, watch } from 'vue';
import type { ClassValue } from 'clsx';
import { X } from 'lucide-vue-next';
import { AriaAttribute } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { interpolate, useLocale } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { Shape, Size, Tone, cn, useRootAttrs } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions';
import { Tooltip } from '../../overlays';
import { FilterSummaryContextKey } from './FilterSummaryContext';
import FilterSummaryFiltersButton from './FilterSummaryFiltersButton.vue';

const ClearIcon = X;

/** Renders the result pill of a filtered collection: filters button, count, any `actions` and clear button. */
defineOptions({ name: 'FilterSummary', inheritAttrs: false });

const props = withDefaults(defineProps<FilterSummaryProps>(), {
  isCounting: false,
  activeFilterCount: 0,
  hasFilters: true,
  labels: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader presses the default filters button; a `filtersTrigger` slot owns its own press. */
  'open-filters': [];
  /** Fires when the reader presses the enabled clear button. */
  clear: [];
}>();

defineSlots<{
  /** Replaces the filters button, e.g. a trigger wrapping `FilterSummaryFiltersButton` with `as-child`. */
  filtersTrigger?(): unknown;
  /** Controls that act on the shown results, between the count and the clear button. */
  actions?(): unknown;
}>();

const attrs = useAttrs();
const locale = useLocale();

const clearLabel = computed(() => props.labels?.clear ?? locale.t('FilterSummary.clear', undefined, 'Clear filters'));
const filtersLabel = computed(() => props.labels?.filters ?? locale.t('FilterSummary.filters', undefined, 'Filters'));
const groupLabel = computed(
  () => (attrs['aria-label'] as string | undefined) ?? locale.t('FilterSummary.group', undefined, 'Filter results'),
);

const numbers = computed(() => ({
  matched: writeNumber(props.matched, locale.locale.value),
  total: writeNumber(props.total, locale.locale.value),
}));
const matchText = computed(() =>
  interpolate(
    props.labels?.match ?? locale.t('FilterSummary.match', undefined, '{matched} out of {total}'),
    numbers.value,
  ),
);
const compactMatchText = computed(() =>
  interpolate(
    props.labels?.compactMatch ?? locale.t('FilterSummary.compactMatch', undefined, '{matched} / {total}'),
    numbers.value,
  ),
);

provide(FilterSummaryContextKey, {
  activeFilterCount: () => props.activeFilterCount,
  filtersLabel: () => filtersLabel.value,
});

const { rest: passthroughAttrs } = useRootAttrs(undefined, [AriaAttribute.Label]);

/* The `--coarse-hit-gap` caps keep hit areas apart; read per render, as a slot's presence is not reactive. */
function rootClass(hasActions: boolean): string {
  return cn(
    'relative inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-input bg-field px-1.5',
    'pointer-coarse:h-11 [--coarse-hit-gap:14px]',
    hasActions && '[--coarse-hit-gap-x:6px]',
    attrs.class as ClassValue,
  );
}

const root = useTemplateRef<HTMLDivElement>('root');

/* The clear button disables itself once nothing is filtered, which would drop the focus to the page. */
watch(
  () => props.isFiltered,
  (isFiltered) => {
    const clearButton = root.value?.querySelector('[data-filter-summary-clear]');
    if (isFiltered || !clearButton || clearButton !== clearButton.ownerDocument.activeElement) return;
    root.value?.querySelector<HTMLElement>('button:not(:disabled, [data-filter-summary-clear])')?.focus();
  },
);

function onClear(event: MouseEvent): void {
  if (event.defaultPrevented || !props.isFiltered) return;
  emit('clear');
}
</script>

<template>
  <div
    ref="root"
    role="group"
    :aria-label="groupLabel"
    data-filter-summary=""
    v-bind="passthroughAttrs"
    :class="rootClass(Boolean($slots.actions))"
  >
    <Tooltip v-if="props.hasFilters" :content="filtersLabel">
      <slot name="filtersTrigger">
        <FilterSummaryFiltersButton @click="emit('open-filters')" />
      </slot>
    </Tooltip>
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      :aria-busy="props.isCounting || undefined"
      data-filter-summary-count=""
      class="relative min-w-20 text-center text-sm whitespace-nowrap tabular-nums text-muted-foreground @max-[300px]:min-w-12"
    >
      <span :class="props.isCounting && 'invisible'">
        <span class="@max-[300px]:hidden">{{ matchText }}</span>
        <span class="hidden @max-[300px]:inline">{{ compactMatchText }}</span>
      </span>
      <span
        v-if="props.isCounting"
        aria-hidden="true"
        data-filter-summary-placeholder=""
        class="absolute inset-x-1 top-1/2 h-2 -translate-y-1/2 rounded-full bg-muted motion-safe:animate-pulse"
      />
    </span>
    <slot name="actions" />
    <Tooltip :content="clearLabel">
      <Button
        :variant="ButtonVariant.Ghost"
        :tone="Tone.Neutral"
        :size="Size.Sm"
        :shape="Shape.Circle"
        :aria-label="clearLabel"
        :is-disabled="!props.isFiltered"
        data-filter-summary-clear=""
        @click="onClear"
      >
        <Icon :icon="ClearIcon" :size="16" aria-hidden="true" />
      </Button>
    </Tooltip>
  </div>
</template>
