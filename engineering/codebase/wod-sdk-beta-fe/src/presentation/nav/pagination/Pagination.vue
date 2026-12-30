<script lang="ts">
import { NumberExtensions } from '../../../foundation/numbers';
import { useRootAttrs } from '../../../foundation/styles';
import { ArrowClass, CurrentPageButtonClass, PageButtonClass } from './Pagination.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the page-number row. */
export interface PaginationProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The page count. */
  readonly pageCount: number;

  /** The current page, counted from 1. The `v-model:page` binding target. */
  readonly page: number;

  /** How many page buttons show on each side of the current one, at most 50. Default `1`. */
  readonly siblings?: number;

  /** Whether the first-page and last-page buttons show. Default `true`. */
  readonly showFirstLast?: boolean;
}

/** @internal The most page buttons a side of the current page draws. */
const MaxSiblings = 50;

/** @internal The glyph size of the arrows (px). */
const IconSize = 16;

/** @internal Stands in the row for the pages it skips. */
const Ellipsis = 'ellipsis';

/** @internal Builds the row: the first and last page, the current page's neighbours, and a mark for each gap. */
function buildPages(last: number, page: number, siblings: number): ReadonlyArray<number | typeof Ellipsis> {
  if (last <= 1) return [1];
  const start = Math.max(2, page - siblings);
  const end = Math.min(last - 1, page + siblings);
  const pages: Array<number | typeof Ellipsis> = [1];
  if (start > 2) pages.push(Ellipsis);
  for (let between = start; between <= end; between += 1) pages.push(between);
  if (end < last - 1) pages.push(Ellipsis);
  pages.push(last);
  return pages;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';

/** Renders a page-number row with previous and next arrows; the caller owns the page. */
defineOptions({ name: 'Pagination', inheritAttrs: false });

const props = withDefaults(defineProps<PaginationProps>(), { siblings: 1, showFirstLast: true });

const emit = defineEmits<{
  /** Fires when the reader picks a different page; the `v-model:page` half. */
  'update:page': [page: number];
}>();

const locale = useLocale();
const el = useTemplateRef<HTMLElement>('el');

/* Under a finger a row too long for its container wraps, rather than run past the screen's edge. */
const { classes, rest } = useRootAttrs(
  () =>
    'inline-flex items-center gap-1 [--coarse-hit-gap-x:6px] [--coarse-hit-gap-y:14px] pointer-coarse:flex-wrap pointer-coarse:gap-y-3',
);

const lastPage = computed(() => (Number.isSafeInteger(props.pageCount) && props.pageCount > 0 ? props.pageCount : 1));
const page = computed(() => toWhole(props.page, 1, lastPage.value));
const siblings = computed(() => toWhole(props.siblings, 0, MaxSiblings));
const pages = computed(() => buildPages(lastPage.value, page.value, siblings.value));

/** Returns the number whole and inside its range; one that is not finite reads as `1`. */
function toWhole(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? NumberExtensions.clamp(Math.trunc(value), min, max) : 1;
}

function goTo(target: number): void {
  const next = NumberExtensions.clamp(target, 1, lastPage.value);
  if (next !== page.value) emit('update:page', next);
}

defineExpose({ el });
</script>

<template>
  <nav ref="el" :aria-label="locale.t('Pagination.pagination', undefined, 'Pagination')" v-bind="rest" :class="classes">
    <button
      v-if="props.showFirstLast"
      type="button"
      :aria-label="locale.t('Pagination.firstPage', undefined, 'First page')"
      :disabled="page <= 1"
      :class="PageButtonClass"
      @click="goTo(1)"
    >
      <Icon :icon="ChevronsLeft" :size="IconSize" :class="ArrowClass" />
    </button>
    <button
      type="button"
      :aria-label="locale.t('Pagination.previousPage', undefined, 'Previous page')"
      :disabled="page <= 1"
      :class="PageButtonClass"
      @click="goTo(page - 1)"
    >
      <Icon :icon="ChevronLeft" :size="IconSize" :class="ArrowClass" />
    </button>
    <template v-for="(entry, i) in pages">
      <span v-if="entry === Ellipsis" :key="`gap-${i}`" class="px-1 text-muted-foreground">…</span>
      <button
        v-else
        :key="entry"
        type="button"
        :aria-current="entry === page ? 'page' : undefined"
        :class="entry === page ? CurrentPageButtonClass : PageButtonClass"
        @click="goTo(entry)"
      >
        {{ entry }}
      </button>
    </template>
    <button
      type="button"
      :aria-label="locale.t('Pagination.nextPage', undefined, 'Next page')"
      :disabled="page >= lastPage"
      :class="PageButtonClass"
      @click="goTo(page + 1)"
    >
      <Icon :icon="ChevronRight" :size="IconSize" :class="ArrowClass" />
    </button>
    <button
      v-if="props.showFirstLast"
      type="button"
      :aria-label="locale.t('Pagination.lastPage', undefined, 'Last page')"
      :disabled="page >= lastPage"
      :class="PageButtonClass"
      @click="goTo(lastPage)"
    >
      <Icon :icon="ChevronsRight" :size="IconSize" :class="ArrowClass" />
    </button>
  </nav>
</template>
