<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the tags of the multi-select picker's closed control. */
export interface MultiSelectPickerTagsProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The text shown with nothing picked. Default the root's `placeholder`. */
  readonly placeholder?: string | number;

  /** The number of tags shown before the rest collapse into `+N`. Default the root's, else every one, wrapping. */
  readonly maxVisible?: number;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { X } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import { useMultiSelectContext } from './MultiSelectPickerContext';

/** Renders the picked values as removable tags, the ones past `maxVisible` as a `+N`. */
defineOptions({ name: 'MultiSelectPickerTags' });

const props = defineProps<MultiSelectPickerTagsProps>();

defineSlots<{
  /** The content shown with nothing picked, richer than the `placeholder` prop. */
  placeholder?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useMultiSelectContext();
const locale = useLocale();

const budget = computed(() => props.maxVisible ?? ctx.partDefaults.maxVisible ?? Infinity);
const tags = computed(() =>
  ctx.values.slice(0, budget.value).map((value, index) => {
    const label = ctx.labelOf(value);
    return {
      value,
      label,
      key: PickerOptionExtensions.keyOf({ value, label }, index),
      removeLabel: locale.t('MultiSelectPicker.removeTag', { label }, 'Remove {label}'),
    };
  }),
);
const hiddenCount = computed(() => ctx.values.length - tags.value.length);

/** Drops a picked value, and keeps the focus on the control once the tag is gone. */
function remove(value: unknown): void {
  ctx.setValues(ctx.values.filter((picked) => !ctx.isEqual(picked, value)));
  ctx.triggerEl.value?.focus();
}
</script>

<template>
  <span v-if="ctx.values.length === 0" class="text-muted-foreground">
    <!-- Not `subtle-foreground`, which reads at only 4.2:1 on a muted trigger. Inside the element, since a comment
         ahead of the root makes it a fragment in development and drops the caller's attributes. -->
    <slot name="placeholder">{{ props.placeholder ?? ctx.partDefaults.placeholder }}</slot>
  </span>
  <!-- One clipped line keeps the `+N` in sight; with nothing hidden the tags wrap and grow the trigger. -->
  <span
    v-else
    :class="['flex min-w-0 flex-1 items-center gap-1', hiddenCount > 0 ? 'flex-nowrap overflow-hidden' : 'flex-wrap']"
  >
    <!-- The border keeps a tag apart from the trigger in the themes where `muted` and `field` are one color. -->
    <span
      v-for="tag in tags"
      :key="tag.key"
      class="inline-flex max-w-full shrink-0 items-center gap-1 truncate rounded-sm border border-border bg-muted px-1.5 py-0.5 text-xs"
    >
      {{ tag.label }}
      <!-- A span: a button cannot hold another one. The keyboard drops tags with Backspace on the trigger. -->
      <span
        v-if="!ctx.control.isInactive"
        role="button"
        :tabindex="-1"
        :aria-label="tag.removeLabel"
        class="cursor-pointer rounded-sm p-0.5 hover:bg-border active:bg-border"
        @click.stop="remove(tag.value)"
        @pointerdown.stop
      >
        <X class="size-3" />
      </span>
    </span>

    <!-- A rule and a bare count: with a tag's surface it would read as one more value to remove. -->
    <span v-if="hiddenCount > 0" class="ms-0.5 flex shrink-0 items-center gap-1.5">
      <span aria-hidden="true" class="h-4 w-px shrink-0 bg-border" />
      <span class="text-xs font-medium tabular-nums text-muted-foreground">+{{ hiddenCount }}</span>
    </span>
  </span>
</template>
