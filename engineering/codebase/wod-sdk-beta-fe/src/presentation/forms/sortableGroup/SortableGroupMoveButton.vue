<script lang="ts">
import type { StepDirection } from './SortableGroupContext';
import type { NativeButtonAttributes } from '../NativeElementAttributes';

/** Defines props for the button that moves a sortable item one place. */
export interface SortableGroupMoveButtonProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The direction the item moves in. */
  readonly direction: StepDirection;

  /** The button's text and accessible name. Default `"Move item up"` or `"Move item down"`, localized. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { StepDirection as Direction, useSortableItem, useSortableRoot } from './SortableGroupContext';

/** Renders a button that moves its item one place, for readers who do not drag. */
defineOptions({ name: 'SortableGroupMoveButton' });

const props = defineProps<SortableGroupMoveButtonProps>();

defineSlots<{
  /** Replaces the text; the accessible name stays. */
  default?(): unknown;
}>();

const locale = useLocale();
const root = useSortableRoot();
const item = useSortableItem();

const isUp = computed(() => props.direction === Direction.Previous);
const target = computed(() => item.index + (isUp.value ? -1 : 1));
const isDisabled = computed(() => root.isLocked || target.value < 0 || target.value >= root.count);
const label = computed(
  () =>
    props.label ??
    (isUp.value
      ? locale.t('SortableGroupMoveButton.up', undefined, 'Move item up')
      : locale.t('SortableGroupMoveButton.down', undefined, 'Move item down')),
);
</script>

<template>
  <button :type="ButtonType.Button" :aria-label="label" :disabled="isDisabled" @click="root.move(item.index, target)">
    <slot>{{ label }}</slot>
  </button>
</template>
