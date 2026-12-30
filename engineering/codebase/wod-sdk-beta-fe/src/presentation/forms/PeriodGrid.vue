<script lang="ts">
import { PeriodExtensions, PeriodKind } from './PeriodExtensions';

/** Defines props for one page of months or years, in period-index space. */
export interface PeriodGridProps {
  /** Months, a year per page, or years, a decade per page. */
  readonly kind: PeriodKind;

  /** The picked cell's index, or `null`. */
  readonly selectedIndex?: number | null;

  /** The index focused when the grid mounts; clamped into `min`/`max`. */
  readonly initialIndex: number;

  /** The lowest selectable index. */
  readonly min?: number | null;

  /** The highest selectable index. */
  readonly max?: number | null;

  /** The custom per-cell disable predicate. */
  readonly isIndexDisabled?: (index: number) => boolean;
}

/** @internal Cells per row. */
const Columns = 3;

/** @internal Cells per page. */
const PageCells = 12;

/** @internal The pages a Shift with Page Up or Page Down turns. */
const ShiftedPages = 10;

/** @internal The farthest a keyboard move scans past disabled cells, which covers a ten-page jump. */
const MaxDisabledSkip = 1_200;

/** @internal One cell of the page. */
interface PeriodCell {
  readonly index: number;
  readonly position: number;
  readonly isOutside: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { ButtonType, dataAttr, isRightToLeft, Key, KeyExtensions } from '../../foundation/dom';
import { DateNameStyle, formatMonthYear, monthName, useLocale } from '../../foundation/i18n';
import { useId } from '../../foundation/identifiers';
import { NumberExtensions } from '../../foundation/numbers/NumberExtensions';
import { useRootAttrs } from '../../foundation/styles';
import { GridFrameClass } from './CalendarStyles';
import { PeriodNavButtonClass, periodCellVariants } from './PeriodGrid.variants';
import { useGridEntryFocus } from './UseGridEntryFocus';

/** Renders one page of months or years: period nav and a keyboard-navigable 3 × 4 cell grid. */
defineOptions({ name: 'PeriodGrid', inheritAttrs: false });

const props = withDefaults(defineProps<PeriodGridProps>(), {
  selectedIndex: null,
  min: null,
  max: null,
  isIndexDisabled: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks a cell by click, Enter or Space. */
  activate: [index: number];
}>();

const { classes, rest } = useRootAttrs(() => GridFrameClass);
const locale = useLocale();
const headerId = useId('period-heading');

const root = useTemplateRef<HTMLDivElement>('root');
const grid = useTemplateRef<HTMLDivElement>('grid');

const currentIndex = PeriodExtensions.currentIndex(props.kind);
const focusedIndex = ref(clampIndex(props.initialIndex));

const isMonths = computed(() => props.kind === PeriodKind.Month);
const span = computed(() => PeriodExtensions.pageSpan(props.kind));
const pageStart = computed(() => Math.floor(focusedIndex.value / span.value) * span.value);

/** The page's twelve cells; a year page frames its decade with the neighbouring years. */
const cells = computed<ReadonlyArray<PeriodCell>>(() => {
  const first = isMonths.value ? pageStart.value : pageStart.value - 1;
  return Array.from({ length: PageCells }, (_, position) => ({
    index: first + position,
    position,
    isOutside: !isMonths.value && (position === 0 || position === PageCells - 1),
  }));
});

const rows = computed(() =>
  Array.from({ length: PageCells / Columns }, (_, row) => cells.value.slice(row * Columns, row * Columns + Columns)),
);

/** The roving tab stop: the focused cell, else the page's first enabled one, so the grid stays Tab-reachable. */
const tabStopIndex = computed(() => {
  if (!isDisabled(focusedIndex.value)) return focusedIndex.value;
  return cells.value.find((cell) => !cell.isOutside && !isDisabled(cell.index))?.index ?? focusedIndex.value;
});

const isPreviousDisabled = computed(() => props.min !== null && pageStart.value - 1 < props.min);
const isNextDisabled = computed(() => props.max !== null && pageStart.value + span.value > props.max);

const headerLabel = computed(() =>
  isMonths.value
    ? yearText(pageStart.value / span.value)
    : `${yearText(pageStart.value)} – ${yearText(pageStart.value + span.value - 1)}`,
);

const previousLabel = computed(() =>
  isMonths.value
    ? locale.t('PeriodGrid.previousYear', undefined, 'Previous year')
    : locale.t('PeriodGrid.previousDecade', undefined, 'Previous decade'),
);
const nextLabel = computed(() =>
  isMonths.value
    ? locale.t('PeriodGrid.nextYear', undefined, 'Next year')
    : locale.t('PeriodGrid.nextDecade', undefined, 'Next decade'),
);

/* DOM focus follows the focused index only after a keyboard move, never on mount or a page-button click. */
let isKeyboardMove = false;

watch(
  focusedIndex,
  (next) => {
    if (!isKeyboardMove) return;
    isKeyboardMove = false;
    grid.value?.querySelector<HTMLButtonElement>(`[data-index="${next}"]`)?.focus();
  },
  { flush: 'post' },
);

useGridEntryFocus(root, grid);

/** Returns whether a cell is outside `min`/`max` or rejected by the predicate. */
function isDisabled(index: number): boolean {
  if (props.min !== null && index < props.min) return true;
  if (props.max !== null && index > props.max) return true;
  return props.isIndexDisabled?.(index) ?? false;
}

/** Returns the index within `min`/`max`. */
function clampIndex(index: number): number {
  return NumberExtensions.clamp(index, props.min ?? -Infinity, props.max ?? Infinity);
}

/** Formats a year with the locale's numerals. */
function yearText(year: number): string {
  return PeriodExtensions.startDate(PeriodKind.Year, year).toLocaleString(locale.locale.value, { year: 'numeric' });
}

/** Returns the visible cell text: the short month, or the year. */
function cellText(index: number): string {
  if (!isMonths.value) return yearText(index);
  return monthName(PeriodExtensions.monthAt(index).month, locale.locale.value, DateNameStyle.Short);
}

/** Returns a month cell's full name, since the short month alone omits the year. */
function cellName(index: number): string | undefined {
  return isMonths.value ? formatMonthYear(PeriodExtensions.monthAt(index), locale.locale.value) : undefined;
}

/** Moves focus toward a target, skipping disabled cells and clamping back at the range edges. */
function moveFocus(target: number, direction: 1 | -1): void {
  let next = target;
  for (let steps = 0; isDisabled(next) && steps < MaxDisabledSkip; steps += 1) next += direction;
  if (isDisabled(next)) {
    next = target;
    for (let steps = 0; isDisabled(next) && steps < MaxDisabledSkip; steps += 1) next -= direction;
  }
  if (isDisabled(next) || next === focusedIndex.value) return;
  isKeyboardMove = true;
  focusedIndex.value = next;
}

function onCellKeydown(event: KeyboardEvent, cell: PeriodCell): void {
  if (KeyExtensions.isActivation(event)) {
    event.preventDefault();
    activate(cell.index);
    return;
  }
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(grid.value));
  const rowStart = cell.index - (cell.position % Columns);
  const page = span.value * (event.shiftKey ? ShiftedPages : 1);
  const moves: Readonly<Record<string, readonly [number, 1 | -1]>> = {
    [next]: [cell.index + 1, 1],
    [previous]: [cell.index - 1, -1],
    [Key.ArrowDown]: [cell.index + Columns, 1],
    [Key.ArrowUp]: [cell.index - Columns, -1],
    [Key.Home]: [rowStart, 1],
    [Key.End]: [rowStart + Columns - 1, -1],
    [Key.PageDown]: [cell.index + page, 1],
    [Key.PageUp]: [cell.index - page, -1],
  };
  const move = moves[event.key];
  if (!move) return;
  event.preventDefault();
  moveFocus(move[0], move[1]);
}

/** Picks a cell; an outside cell also turns the page to it. */
function activate(index: number): void {
  if (isDisabled(index)) return;
  focusedIndex.value = index;
  emit('activate', index);
}

/** Turns one page back or forward without moving DOM focus off the page button. */
function turnPage(direction: 1 | -1): void {
  focusedIndex.value += direction * span.value;
}

function cellClass(cell: PeriodCell): string {
  return periodCellVariants({
    isOutside: cell.isOutside,
    isCurrent: cell.index === currentIndex,
    isSelected: cell.index === props.selectedIndex,
    isDisabled: isDisabled(cell.index),
  });
}

/** The root element. */
defineExpose({ el: root });
</script>

<template>
  <div ref="root" v-bind="rest" :class="classes">
    <div class="flex items-center justify-between gap-2 px-1">
      <button
        :type="ButtonType.Button"
        :aria-label="previousLabel"
        :disabled="isPreviousDisabled"
        :class="PeriodNavButtonClass"
        @click="turnPage(-1)"
      >
        <ChevronLeft class="h-4 w-4 rtl:-scale-x-100" />
      </button>
      <div :id="headerId" class="text-sm font-medium" aria-live="polite">{{ headerLabel }}</div>
      <button
        :type="ButtonType.Button"
        :aria-label="nextLabel"
        :disabled="isNextDisabled"
        :class="PeriodNavButtonClass"
        @click="turnPage(1)"
      >
        <ChevronRight class="h-4 w-4 rtl:-scale-x-100" />
      </button>
    </div>
    <div ref="grid" role="grid" :aria-labelledby="headerId" class="flex flex-col gap-1">
      <div v-for="row in rows" :key="row[0]!.index" role="row" class="grid grid-cols-3 gap-1">
        <button
          v-for="cell in row"
          :key="cell.index"
          :type="ButtonType.Button"
          role="gridcell"
          :data-index="cell.index"
          :aria-label="cellName(cell.index)"
          :aria-selected="cell.index === props.selectedIndex"
          :aria-disabled="isDisabled(cell.index) || undefined"
          :data-selected="dataAttr(cell.index === props.selectedIndex)"
          :data-current="dataAttr(cell.index === currentIndex)"
          :data-outside="dataAttr(cell.isOutside)"
          :data-disabled="dataAttr(isDisabled(cell.index))"
          :tabindex="cell.index === tabStopIndex ? 0 : -1"
          :class="cellClass(cell)"
          @click="activate(cell.index)"
          @keydown="onCellKeydown($event, cell)"
        >
          {{ cellText(cell.index) }}
        </button>
      </div>
    </div>
  </div>
</template>
