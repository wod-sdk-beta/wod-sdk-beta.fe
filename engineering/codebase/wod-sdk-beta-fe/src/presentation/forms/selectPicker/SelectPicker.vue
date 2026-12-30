<script lang="ts">
import type { EqualityComparer } from '../../../foundation/collections';
import { Placement } from '../../../foundation/primitives';
import type { PickedValue, PickerOption } from '../PickerOption';
import type { SelectPickerPartDefaults } from './SelectPickerContext';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the select picker; `TOption` is the caller's own option type, which the `option` slot gets. */
export interface SelectPickerProps<
  T,
  TOption extends PickerOption<T> = PickerOption<T>,
  TClearable extends boolean = boolean,
>
  extends SelectPickerPartDefaults, /* @vue-ignore */ NativeTriggerAttributes {
  /** The choices. With no default slot they are the rows; with one they only label the closed control. */
  readonly options?: ReadonlyArray<TOption & PickerOption<T>>;

  /** The picked value, controlled. The `v-model` binding target; `null` is none, or the option whose value it is. */
  readonly modelValue?: T | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: T | null;

  /** Compares two values other than `null`. Default `Equality.strictEquals`. */
  readonly isEqual?: EqualityComparer<T>;

  /** Whether a × button over the closed control sets the value back to `null`. Default `false`. */
  readonly isClearable?: boolean & TClearable;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** Whether the options are still on their way: a spinner replaces the chevron and nothing can be picked. */
  readonly isLoading?: boolean;

  /** The text announced and shown in the panel while loading. Default `"Loading options…"`, localized. */
  readonly loadingLabel?: string;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The closed control's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The hidden input name submitted with the form. */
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
const PanelOffsetPx = 4;
</script>

<script
  setup
  lang="ts"
  generic="T, TOption extends PickerOption<T> = PickerOption<T>, TClearable extends boolean = false"
>
import { computed, provide, shallowRef, useTemplateRef, watch } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useControlled, useOpenState } from '../../../foundation/state';
import { Popover } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useOptionRegistry } from '../UseOptionRegistry';
import { selectContextKey, type SelectPickerContextValue } from './SelectPickerContext';
import SelectPickerContent from './SelectPickerContent.vue';
import SelectPickerTrigger from './SelectPickerTrigger.vue';

/** Renders a control that opens a list to pick one value from: from its `options`, or from the parts in its slot. */
defineOptions({ name: 'SelectPicker', inheritAttrs: false });

const props = withDefaults(defineProps<SelectPickerProps<T, TOption, TClearable>>(), {
  isLoading: false,
  defaultOpen: false,
  placement: Placement.Bottom,
  /* Explicit `undefined`: a cast `false` would shadow the field's flag, a part's default and uncontrolled `open`. */
  open: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  isFullWidth: undefined,
  isSearchable: undefined,
  hasTriggerWidth: undefined,
});
const texts = useLocaleDefaults(
  props as Pick<SelectPickerProps<unknown>, 'loadingLabel' | 'clearLabel'>,
  'SelectPicker',
  { loadingLabel: 'Loading options…', clearLabel: 'Clear selection' },
);

const emit = defineEmits<{
  /** Fires when the reader picks an option, or clears the value to `null` — the `v-model` half. */
  'update:modelValue': [value: PickedValue<T, TClearable>];
  /** Fires when the reader opens or closes the panel — the `v-model:open` half. */
  'update:open': [open: boolean];
}>();

const slots = defineSlots<{
  /** The parts, in place of the default ones: a `SelectPickerTrigger` and a `SelectPickerContent`. */
  default?(): unknown;
  /** Replaces the content of an option's row while `options` draw the list. */
  option?(props: { option: TOption }): unknown;
}>();

const control = useFieldControl(props, { owned: ['form'], isHost: true });
const listboxId = useId('select-listbox');

const { open, setOpen: requestOpen } = useOpenState(props, emit);
const controlled = useControlled<T | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next as PickedValue<T, TClearable>),
});
const value = controlled.value;

const isEditable = computed(() => !control.isInactive && !props.isLoading);
const hasSelection = computed(() => value.value !== null && value.value !== undefined);
const isEqual = computed(() => PickerOptionExtensions.comparerOf(props.isEqual));

const query = shallowRef('');
const activeDescendant = shallowRef<string | null>(null);
const triggerEl = shallowRef<HTMLElement | null>(null);

watch(open, (isOpen) => {
  if (isOpen) return;
  query.value = '';
  activeDescendant.value = null;
});

/** Opens or closes the panel; a locked or loading picker only closes. */
function setOpen(next: boolean): void {
  if (!next || isEditable.value) requestOpen(next);
}

const registry = useOptionRegistry({ options: () => props.options, isEqual: () => isEqual.value });

const serializedValue = computed(() =>
  hasSelection.value ? (props.serializeValue?.(value.value as T) ?? String(value.value)) : null,
);

const selectedLabel = computed<string | number | null>(() => {
  const known = registry.labelOf(value.value);
  if (known !== undefined || !hasSelection.value) return known ?? null;
  return props.getOptionLabel?.(value.value as T) ?? (props.isLoading ? null : serializedValue.value || null);
});

const needsOptionCollection = computed(
  () => !props.options?.length || (hasSelection.value && !registry.isListed(value.value)),
);

function select(next: unknown): void {
  if (!isEditable.value) return;
  controlled.setValue(next as T);
  setOpen(false);
}

function clear(): void {
  if (isEditable.value) controlled.setValue(null);
}

const context: SelectPickerContextValue = {
  control,
  partDefaults: props,
  get open() {
    return open.value;
  },
  setOpen,
  get value() {
    return value.value;
  },
  get hasSelection() {
    return hasSelection.value;
  },
  get isEqual() {
    return isEqual.value;
  },
  get isEditable() {
    return isEditable.value;
  },
  select,
  clear,
  get items() {
    return registry.items.value;
  },
  registerItem: registry.registerItem,
  unregisterItem: registry.unregisterItem,
  get needsOptionCollection() {
    return needsOptionCollection.value;
  },
  get selectedLabel() {
    return selectedLabel.value;
  },
  get query() {
    return query.value;
  },
  setQuery: (next) => {
    query.value = next;
  },
  get isLoading() {
    return props.isLoading;
  },
  get loadingLabel() {
    return texts.loadingLabel;
  },
  get isClearable() {
    return Boolean(props.isClearable);
  },
  get clearLabel() {
    return texts.clearLabel;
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
provide(selectContextKey, context);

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
      <SelectPickerTrigger v-bind="control.passthroughAttrs" :class="$attrs.class" />
      <SelectPickerContent>
        <template v-if="slots.option" #option="row">
          <slot name="option" :option="row.option as TOption" />
        </template>
      </SelectPickerContent>
    </template>
    <!-- Outside the panel, which unmounts while closed and would take the value out of the form. -->
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="serializedValue" />
  </Popover>
</template>
