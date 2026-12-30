<script lang="ts">
import type { LoadMore } from '../../../foundation/virtualization';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the pill of waiting live items. */
export interface NewItemsButtonProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The handle `useLoadMore` returned. */
  readonly loader: LoadMore<unknown, unknown, unknown>;

  /** The pill text; the locale's `{count} new` without it. */
  readonly label?: (count: number) => string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { Shape, Size, useRootAttrs } from '../../../foundation/styles';
import Button from '../button/Button.vue';

/** Renders the `N new` pill over a long collection while live items wait for the reader; activating shows them. */
defineOptions({ name: 'NewItemsButton', inheritAttrs: false });

const props = defineProps<NewItemsButtonProps>();

const locale = useLocale();

const { classes, rest } = useRootAttrs(
  () => 'pointer-events-none sticky top-2 z-10 flex h-0 justify-center overflow-visible',
);

const count = computed(() => props.loader.pendingCount.value);

/** The pill's words: the caller's, else the locale's, with the count in the locale's form. */
const text = computed(
  () =>
    props.label?.(count.value) ??
    locale.t('NewItemsButton.label', { count: writeNumber(count.value, locale.locale.value) }, '{count} new'),
);
</script>

<template>
  <div v-if="count > 0" :class="classes" v-bind="rest">
    <Button
      :size="Size.Sm"
      :shape="Shape.Pill"
      class="pointer-events-auto shadow-md"
      data-new-items
      @click="loader.showPending()"
    >
      {{ text }}
    </Button>
  </div>
</template>
