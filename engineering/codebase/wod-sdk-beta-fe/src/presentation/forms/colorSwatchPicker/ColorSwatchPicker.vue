<script lang="ts">
import { Axis, Shape, Size } from '../../../foundation/styles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for a `ColorSwatchPicker`. */
export interface ColorSwatchPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The palette rendered as swatches. */
  readonly colors: ReadonlyArray<string>;

  /** The selected hex, controlled. The `v-model` binding target. */
  readonly modelValue?: string | null;

  /** The initial selection when uncontrolled. */
  readonly defaultValue?: string | null;

  /** The size step every swatch renders at. Default `md`. */
  readonly swatchSize?: Exclude<Size, typeof Size.Xl>;

  /** The outline shape every swatch renders with. Default `square`. */
  readonly swatchShape?: Extract<Shape, typeof Shape.Square | typeof Shape.Circle>;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the selection and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The group's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The hidden input's name, which submits the selected hex. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { RovingFocusGroup } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import ColorSwatchItem from './ColorSwatchItem.vue';

/** Renders an inline palette of selectable color swatches, arrow-key navigable in both axes. */
defineOptions({ name: 'ColorSwatchPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ColorSwatchPickerProps>(), {
  swatchSize: Size.Md,
  swatchShape: Shape.Square,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks a swatch from the palette — the `v-model` half. */
  'update:modelValue': [value: string | null];
}>();

/* The `group` is the field's control; a `group` has no `aria-readonly`, so a hint describes the state. */
const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });

const controlled = useControlled<string | null>({
  /* `null` is a committed value ("nothing selected"): only `undefined` means "not controlled". */
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});

const selected = controlled.value;

/** Whether a swatch holds the selected colour, its letter case aside. */
function isSelected(color: string): boolean {
  return selected.value?.toLowerCase() === color.toLowerCase();
}

function onSelect(color: string): void {
  if (!control.isInactive && !isSelected(color)) controlled.setValue(color);
}

const { classes: rootClass } = useRootAttrs(() => 'flex flex-wrap gap-1.5');

const root = useTemplateRef<InstanceType<typeof RovingFocusGroup>>('root');

defineExpose({ el: computed(() => root.value?.el ?? null) });

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);
</script>

<template>
  <RovingFocusGroup
    :key="formResetRevision"
    ref="root"
    :orientation="Axis.Both"
    can-loop
    v-bind="control.groupAttrs"
    :class="rootClass"
  >
    <ColorSwatchItem
      v-for="color in props.colors"
      :key="color"
      :color="color"
      :is-selected="isSelected(color)"
      :is-disabled="control.isDisabled"
      :is-read-only="Boolean(control.readOnlyHintId)"
      :size="props.swatchSize"
      :shape="props.swatchShape"
      @select="onSelect"
    />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="selected" />
  </RovingFocusGroup>
</template>
