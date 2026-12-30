<script lang="ts">
/** Defines one view an editor can show. */
export interface EditorViewOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

/** Defines props for the switch between the views of an editor. */
export interface EditorViewToggleGroupProps<T extends string> {
  /** The view on show. */
  readonly modelValue: T;

  /** The views, in display order. */
  readonly options: ReadonlyArray<EditorViewOption<T>>;

  /** The accessible name of the switch. */
  readonly label: string;
}
</script>

<script setup lang="ts" generic="T extends string">
import { Size } from '../../foundation/styles';
import ToggleGroup from './toggleGroup/ToggleGroup.vue';
import { ToggleGroupVariant } from './toggleGroup/ToggleGroup.variants';
import { isolateFieldWiring } from './UseFieldWiring';

/** Renders the segmented switch between an editor's views, usable while the editor itself is locked. */
defineOptions({ name: 'EditorViewToggleGroup' });

const props = defineProps<EditorViewToggleGroupProps<T>>();

const emit = defineEmits<{
  /** Fires when the reader picks another view. */
  'update:modelValue': [view: T];
}>();

/* Another view changes no value, so the field's locks stop here. */
isolateFieldWiring({ isDisabled: false, isReadOnly: false });

/** Reports the picked view; a second press on the current one empties the group, which means nothing here. */
function pick(view: string | null): void {
  if (view !== null) emit('update:modelValue', view as T);
}
</script>

<template>
  <ToggleGroup
    class="shrink-0 flex-nowrap p-0.5"
    :variant="ToggleGroupVariant.Segmented"
    :size="Size.Xs"
    :options="props.options"
    :model-value="props.modelValue"
    :aria-label="props.label"
    @update:model-value="pick"
  />
</template>
