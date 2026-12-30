<script lang="ts">
import type { EqualityComparer } from '../../../foundation/collections';
import { Placement } from '../../../foundation/primitives';
import type { PickerOption } from '../PickerOption';
import type { MultiSelectPickerPartDefaults } from './MultiSelectPickerContext';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the multi-select picker; `TOption` is the caller's own option type, for the `option` slot. */
export interface MultiSelectPickerProps<T = string, TOption extends PickerOption<T> = PickerOption<T>>
  extends MultiSelectPickerPartDefaults, /* @vue-ignore */ NativeTriggerAttributes {
  /** The choices. With no default slot they are the rows; with one they only label the closed control. */
  readonly options?: ReadonlyArray<TOption & PickerOption<T>>;

  /** The picked values, controlled. The `v-model` binding target. */
  readonly modelValue?: ReadonlyArray<T>;

  /** The initial values when uncontrolled. */
  readonly defaultValue?: ReadonlyArray<T>;

  /** Compares two values other than `null`. Default `Equality.strictEquals`. */
  readonly isEqual?: EqualityComparer<T>;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the values submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The closed control's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The name submitted with the form, once per picked value. */
  readonly name?: string;

  /** Writes a value for the form. Default `String(value)`. */
  readonly serializeValue?: (value: T) => string;

  /** Labels a value no option carries. */
  readonly getOptionLabel?: (value: T) => string | number | null;

  /** The panel's open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** The side of the closed control the panel opens on. Default `bottom`. */
  readonly placement?: Placement;
}

/** The gap between the closed control and its panel, in px. */
const PanelOffsetPx = 6;
</script>

<script setup lang="ts" generic="T = string, TOption extends PickerOption<T> = PickerOption<T>">
import { computed, provide, shallowRef, useTemplateRef, watch } from 'vue';
import { useId } from '../../../foundation/identifiers';
import { useControlled, useOpenState } from '../../../foundation/state';
import { Popover } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useOptionRegistry } from '../UseOptionRegistry';
import MultiSelectPickerContent from './MultiSelectPickerContent.vue';
import { multiSelectContextKey, type MultiSelectPickerContextValue } from './MultiSelectPickerContext';
import MultiSelectPickerTrigger from './MultiSelectPickerTrigger.vue';

/** Renders a control that opens a list to pick any number of values from, and shows the picked ones as tags. */
defineOptions({ name: 'MultiSelectPicker', inheritAttrs: false });

const props = withDefaults(defineProps<MultiSelectPickerProps<T, TOption>>(), {
  defaultOpen: false,
  placement: Placement.Bottom,
  /* Explicit `undefined`: a cast `false` would shadow the field's flag, a part's default and uncontrolled `open`. */
  open: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  isSearchable: undefined,
  hasTriggerWidth: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader adds or removes a value, with the whole set: the `v-model` half. */
  'update:modelValue': [values: ReadonlyArray<T>];
  /** Fires when the reader opens or closes the panel: the `v-model:open` half. */
  'update:open': [open: boolean];
}>();

const slots = defineSlots<{
  /** The parts, in place of the default ones: a `MultiSelectPickerTrigger` and a `MultiSelectPickerContent`. */
  default?(): unknown;
  /** Replaces the content of an option's row while `options` draw the list. */
  option?(props: { option: TOption }): unknown;
}>();

const control = useFieldControl(props, { owned: ['form'], isHost: true });
const listboxId = useId('multi-select-listbox');

const { open, setOpen: requestOpen } = useOpenState(props, emit);
const controlled = useControlled<ReadonlyArray<T>>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? [],
  onChange: (next) => emit('update:modelValue', next),
});
const values = controlled.value;

const isEqual = computed(() => PickerOptionExtensions.comparerOf(props.isEqual));

const query = shallowRef('');
const activeDescendant = shallowRef<string | null>(null);
const triggerEl = shallowRef<HTMLElement | null>(null);

watch(open, (isOpen) => {
  if (isOpen) return;
  query.value = '';
  activeDescendant.value = null;
});

/** Opens or closes the panel; a locked picker only closes. */
function setOpen(next: boolean): void {
  if (!next || !control.isInactive) requestOpen(next);
}

function setValues(next: ReadonlyArray<unknown>): void {
  if (!control.isInactive) controlled.setValue([...new Set(next as ReadonlyArray<T>)]);
}

const registry = useOptionRegistry({ options: () => props.options, isEqual: () => isEqual.value });

const serialize = (value: T): string => props.serializeValue?.(value) ?? String(value);

const labelOf = (value: unknown): string | number =>
  registry.labelOf(value) ?? props.getOptionLabel?.(value as T) ?? serialize(value as T);

const needsOptionCollection = computed(
  () => !props.options?.length || values.value.some((value) => !registry.isListed(value)),
);

const context: MultiSelectPickerContextValue = {
  control,
  partDefaults: props,
  get open() {
    return open.value;
  },
  setOpen,
  get values() {
    return values.value;
  },
  get isEqual() {
    return isEqual.value;
  },
  setValues,
  get items() {
    return registry.items.value;
  },
  registerItem: registry.registerItem,
  unregisterItem: registry.unregisterItem,
  get needsOptionCollection() {
    return needsOptionCollection.value;
  },
  labelOf,
  get query() {
    return query.value;
  },
  setQuery: (next) => {
    query.value = next;
  },
  listboxId,
  get activeDescendant() {
    return activeDescendant.value;
  },
  setActiveDescendant: (id) => {
    activeDescendant.value = id;
  },
  triggerEl,
};
provide(multiSelectContextKey, context);

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  requestOpen(props.defaultOpen);
  controlled.reset();
});

/** The button of the closed control. */
defineExpose({ el: triggerEl });
</script>

<template>
  <Popover
    :key="formResetRevision"
    :open="open"
    :placement="props.placement"
    :offset="PanelOffsetPx"
    @update:open="setOpen"
  >
    <slot v-if="slots.default" />
    <template v-else>
      <MultiSelectPickerTrigger v-bind="control.passthroughAttrs" :class="$attrs.class" />
      <MultiSelectPickerContent>
        <template v-if="slots.option" #option="row">
          <slot name="option" :option="row.option as TOption" />
        </template>
      </MultiSelectPickerContent>
    </template>
    <!-- Outside the panel, which unmounts while closed and would take the values out of the form. -->
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="values.map(serialize)" />
  </Popover>
</template>
