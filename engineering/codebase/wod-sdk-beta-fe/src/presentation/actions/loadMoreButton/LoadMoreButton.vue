<script lang="ts">
import type { LoadMore } from '../../../foundation/virtualization';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the end of a collection that loads by pages. */
export interface LoadMoreButtonProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The handle `useLoadMore` returned. */
  readonly loader: LoadMore<unknown, unknown, unknown>;

  /** The button text. Default `Show more`, localized. */
  readonly label?: string;

  /** The status line after each landed page; the locale's `{added} more loaded, {loaded} of {total}` without it. */
  readonly announceLoaded?: (added: number, loaded: number, total?: number) => string;

  /** The status line at the end; the locale's `All {loaded} loaded` without it. */
  readonly announceEnd?: (loaded: number) => string;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { Shape, useRootAttrs } from '../../../foundation/styles';
import { LoadMoreState } from '../../../foundation/virtualization';
import Button from '../button/Button.vue';
import { ButtonVariant } from '../button/Button.variants';

/** Renders the end of a long collection: the `Show more` gate, its hidden automatic twin and one status line. */
defineOptions({ name: 'LoadMoreButton', inheritAttrs: false });

const componentProps = defineProps<LoadMoreButtonProps>();
const props = useLocaleDefaults(componentProps, 'LoadMoreButton', { label: 'Show more' });

const locale = useLocale();

/** The line the status holds; each has a number, so two pages that read the same still replace the node. */
const status = shallowRef({ number: 0, text: '' });
const state = computed(() => componentProps.loader.state.value);
const isGated = computed(() => state.value === LoadMoreState.Gated);
const isAutomatic = computed(() => state.value === LoadMoreState.Automatic);

const { classes, rest } = useRootAttrs(() => [
  'relative flex justify-center',
  isGated.value && 'pointer-events-none -mt-12 pt-12',
  isAutomatic.value && 'focus-within:py-2',
]);

/** Announces one change per landed page and one at the end; `DataRegion` announces the first load. */
watch(
  () => [componentProps.loader.items.value, state.value] as const,
  ([items, current], [previousItems, previous]) => {
    const loaded = items.length;
    if (current === LoadMoreState.FirstLoad || current === LoadMoreState.Unavailable) say('');
    else if (current === LoadMoreState.End) {
      if (previous !== LoadMoreState.End && loaded > 0) say(endText(loaded));
    } else if (previous !== LoadMoreState.FirstLoad && isPageLanded(items, previousItems)) say(pageText(loaded));
  },
);

/** Whether a page joined the end of the list: live items join its start, and a head read redraws a first page. */
function isPageLanded(items: ReadonlyArray<unknown>, previousItems: ReadonlyArray<unknown>): boolean {
  const isLonger = items.length > previousItems.length;
  return isLonger && items.at(-1) !== previousItems.at(-1) && componentProps.loader.lastAdded.value > 0;
}

/** Puts a line into the status. */
function say(text: string): void {
  status.value = { number: status.value.number + 1, text };
}

/** Writes a count in the locale's form. */
function countText(count: number): string {
  return writeNumber(count, locale.locale.value);
}

/** Returns the line of a landed page: the caller's, else the locale's, with its counts in the locale's form. */
function pageText(loaded: number): string {
  const added = componentProps.loader.lastAdded.value;
  const total = componentProps.loader.total.value;
  if (componentProps.announceLoaded) return componentProps.announceLoaded(added, loaded, total);
  const counts = { added: countText(added), loaded: countText(loaded) };
  return total === undefined
    ? locale.t('LoadMoreButton.loaded', counts, '{added} more loaded')
    : locale.t(
        'LoadMoreButton.loadedOfTotal',
        { ...counts, total: countText(total) },
        '{added} more loaded, {loaded} of {total}',
      );
}

/** Returns the line of the end: the caller's, else the locale's. */
function endText(loaded: number): string {
  if (componentProps.announceEnd) return componentProps.announceEnd(loaded);
  return locale.t('LoadMoreButton.allLoaded', { loaded: countText(loaded) }, 'All {loaded} loaded');
}

/** Loads the next page. */
function press(): void {
  void componentProps.loader.showMore();
}
</script>

<template>
  <div data-load-more :class="classes" v-bind="rest">
    <div
      v-if="isGated"
      aria-hidden="true"
      class="from-background pointer-events-none absolute inset-x-0 top-0 h-12 bg-linear-to-t to-transparent"
    />
    <!-- The automatic twin hides on a wrapper: on the button, its padding and `relative` defeat `sr-only`. -->
    <div v-if="isGated || isAutomatic" :class="{ 'sr-only focus-within:not-sr-only': isAutomatic }">
      <Button
        :variant="ButtonVariant.Outline"
        :shape="Shape.Pill"
        class="pointer-events-auto"
        :is-loading="loader.isLoadingNext.value"
        @click="press"
      >
        {{ props.label }}
      </Button>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" class="sr-only">
      <span :key="status.number">{{ status.text }}</span>
    </p>
  </div>
</template>
