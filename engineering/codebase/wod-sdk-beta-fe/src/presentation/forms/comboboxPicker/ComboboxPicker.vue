<script lang="ts">
import type { PickerOption } from '../PickerOption';
import type { ComboboxPickerPartDefaults } from './ComboboxPickerContext';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the combobox picker; `TOption` is the caller's own option type, which the `option` slot gets. */
export interface ComboboxPickerProps<
  T extends string | number = string,
  TOption extends PickerOption<T> = PickerOption<T>,
>
  extends ComboboxPickerPartDefaults, /* @vue-ignore */ NativeInputAttributes<'placeholder'> {
  /** The choices the box searches. Without them the caller filters its own rows, and the text stays free. */
  readonly options?: ReadonlyArray<TOption & PickerOption<T>>;

  /** The picked value, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: T | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: T | null;

  /** The text of the box, controlled. The `v-model:input-value` binding target. */
  readonly inputValue?: string;

  /** The initial text when uncontrolled. Default the picked option's label. */
  readonly defaultInputValue?: string;

  /** Whether a pick fills the box with the option's label. Default `true`. */
  readonly canFillInputOnSelect?: boolean;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The box's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The hidden input name submitted with the form; the input carries the value, not the text. */
  readonly name?: string;

  /** The panel's open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;
}
</script>

<script setup lang="ts" generic="T extends string | number = string, TOption extends PickerOption<T> = PickerOption<T>">
import { computed, provide, shallowRef, triggerRef, useTemplateRef, watch } from 'vue';
import { DomOrderExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useControlled, useOpenState } from '../../../foundation/state';
import HiddenFormInput from '../HiddenFormInput.vue';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useOptionRegistry } from '../UseOptionRegistry';
import ComboboxPickerContent from './ComboboxPickerContent.vue';
import {
  comboboxContextKey,
  type ComboboxPickerContextValue,
  type ComboboxPickerItemEntry,
} from './ComboboxPickerContext';
import ComboboxPickerInput from './ComboboxPickerInput.vue';

/** Renders a text box that opens a list to pick one value from, narrowed by what is typed. */
defineOptions({ name: 'ComboboxPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxPickerProps<T, TOption>>(), {
  canFillInputOnSelect: true,
  defaultOpen: false,
  /* Explicit `undefined`: an absent boolean casts to `false`, shadowing the field's flag and an uncontrolled `open`. */
  open: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks an option, or empties the box to `null`: the `v-model` half. */
  'update:modelValue': [value: T | null];
  /** Fires when the text of the box changes, by typing or by a pick: the `v-model:input-value` half. */
  'update:inputValue': [text: string];
  /** Fires when the reader opens or closes the panel: the `v-model:open` half. */
  'update:open': [open: boolean];
}>();

const slots = defineSlots<{
  /** The parts, in place of the default ones: a `ComboboxPickerInput` and a `ComboboxPickerContent`. */
  default?(): unknown;
  /** Replaces the content of an option's row while `options` draw the list. */
  option?(props: { option: TOption }): unknown;
}>();

const control = useFieldControl(props, { owned: ['form'], isHost: true });
const locale = useLocale();
const listboxId = useId('combobox-listbox');

const { open, setOpen: requestOpen } = useOpenState(props, emit);
const controlled = useControlled<T | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const registry = useOptionRegistry({ options: () => props.options });

/** The text the box shows with no search going on: the picked option's label, as last seen. */
const restText = computed(() => {
  if (value.value === null || !props.canFillInputOnSelect) return '';
  return String(registry.labelOf(value.value) ?? value.value);
});

const text = useControlled<string>({
  controlled: () => props.inputValue,
  default: () => props.defaultInputValue ?? (props.options ? restText.value : ''),
  onChange: (next) => emit('update:inputValue', next),
});

const isAtRest = computed(() => props.options !== undefined && text.value.value === restText.value);

const matches = computed(() =>
  OptionSearchExtensions.filter(props.options ?? [], isAtRest.value ? '' : text.value.value, locale.locale.value),
);

/** Opens or closes the panel; a locked picker only closes. */
function setOpen(next: boolean): void {
  if (!next || !control.isInactive) requestOpen(next);
}

/* With `options`, a search left without a pick returns to the label, and an emptied box picks nothing. */
watch([open, restText], ([isOpen, next], [wasOpen, previous]) => {
  if (!props.options || (isOpen && text.value.value !== previous)) return;
  const isEmptied = wasOpen && !isOpen && text.value.value === '' && props.canFillInputOnSelect;
  if (isEmptied && value.value !== null && !control.isInactive) controlled.setValue(null);
  else text.setValue(next);
});

const activeId = shallowRef<string | null>(null);
const inputEl = shallowRef<HTMLInputElement | null>(null);
const contentEl = shallowRef<HTMLElement | null>(null);

const entries = shallowRef(new Map<string, ComboboxPickerItemEntry>());
const items = computed(() => [...entries.value.values()]);

function registerItem(entry: ComboboxPickerItemEntry): void {
  entries.value.set(entry.id, entry);
  triggerRef(entries);
}

function unregisterItem(id: string): void {
  if (entries.value.delete(id)) triggerRef(entries);
}

const rowOf = (entry: ComboboxPickerItemEntry): HTMLElement | null =>
  inputEl.value?.ownerDocument.getElementById(entry.id) ?? null;

const enabledItems = (): ReadonlyArray<ComboboxPickerItemEntry> =>
  DomOrderExtensions.inDocumentOrder(
    items.value.filter((item) => !item.isDisabled),
    rowOf,
  );

function select(entry: ComboboxPickerItemEntry): void {
  if (control.isInactive || entry.isDisabled) return;
  controlled.setValue(entry.value as T);
  if (props.canFillInputOnSelect) text.setValue(String(entry.label));
  setOpen(false);
}

function clear(): void {
  if (control.isInactive) return;
  text.setValue('');
  controlled.setValue(null);
}

const context: ComboboxPickerContextValue = {
  control,
  partDefaults: props,
  get open() {
    return open.value;
  },
  setOpen,
  get value() {
    return value.value;
  },
  get inputValue() {
    return text.value.value;
  },
  setInputValue: (next) => {
    if (!control.isInactive) text.setValue(next);
  },
  get isAtRest() {
    return isAtRest.value;
  },
  get matches() {
    return matches.value;
  },
  select,
  clear,
  get items() {
    return items.value;
  },
  registerItem,
  unregisterItem,
  rowOf,
  enabledItems,
  get activeId() {
    return activeId.value;
  },
  setActiveId: (id) => {
    activeId.value = id;
  },
  inputEl,
  contentEl,
  listboxId,
};
provide(comboboxContextKey, context);

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  requestOpen(props.defaultOpen);
  controlled.reset();
  /* The seed of an unnamed default text is the label at setup, which the options may have changed since. */
  if (props.options && props.defaultInputValue === undefined) text.setValue(restText.value);
  else text.reset();
});

/** The text box. */
defineExpose({ el: inputEl });
</script>

<template>
  <slot v-if="slots.default" :key="formResetRevision" />
  <template v-else>
    <ComboboxPickerInput :key="formResetRevision" v-bind="control.passthroughAttrs" :class="$attrs.class" />
    <ComboboxPickerContent>
      <template v-if="slots.option" #option="row">
        <slot name="option" :option="row.option as TOption" />
      </template>
    </ComboboxPickerContent>
  </template>
  <HiddenFormInput
    ref="formInput"
    :control="control"
    :name="props.name"
    :value="value === null ? null : String(value)"
  />
</template>
