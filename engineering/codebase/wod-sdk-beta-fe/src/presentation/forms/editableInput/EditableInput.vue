<script lang="ts">
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the inline-edit root. */
export interface EditableInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The committed value, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial committed value when uncontrolled. */
  readonly defaultValue?: string;

  /** The edit-mode state, controlled. The `v-model:editing` binding target. */
  readonly editing?: boolean;

  /** The initial edit-mode state when uncontrolled. Default `false`. */
  readonly defaultEditing?: boolean;

  /** The preview text shown when the value is empty. */
  readonly placeholder?: string;

  /** Whether blurring the input commits the draft. Default `true`. */
  readonly canSubmitOnBlur?: boolean;

  /** Whether Enter commits the draft. Default `true`. */
  readonly canSubmitOnEnter?: boolean;

  /** Whether Escape discards the draft. Default `true`. */
  readonly canCancelOnEscape?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden input name; the hidden input emits the committed value. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { nextTick, provide, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { EditableInputKey, type EditableInputContextValue } from './EditableInputContext';

/** Renders the inline-edit root, owning the committed value, the draft text and edit mode. */
/* `inheritAttrs: false`: `class` and attributes land on the root, which is the field's element inside a `Field`. */
defineOptions({ name: 'EditableInput', inheritAttrs: false });

defineSlots<{
  /** The preview, input and buttons of the inline edit. */
  default(): unknown;
}>();

const inputProps = withDefaults(defineProps<EditableInputProps>(), {
  defaultEditing: false,
  canSubmitOnBlur: true,
  canSubmitOnEnter: true,
  canCancelOnEscape: true,
  /* Explicit `undefined`: `useControlled` keys on it, and Vue casts an absent boolean prop to `false`. */
  isDisabled: undefined,
  isReadOnly: undefined,
  modelValue: undefined,
  editing: undefined,
});
const props = useLocaleDefaults(inputProps, 'EditableInput', { placeholder: 'Click to edit' });

const emit = defineEmits<{
  /** Fires when the reader commits the draft. */
  'update:modelValue': [value: string];
  /** Fires when the control enters or leaves edit mode. */
  'update:editing': [editing: boolean];
}>();

const control = useFieldControl(props, { isHost: true, owned: ['form'], hasReadOnlyHint: true });
const { classes: rootClass } = useRootAttrs(() => 'inline-flex items-center gap-1.5');

const valueState = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const editingState = useControlled<boolean>({
  controlled: () => props.editing,
  default: () => props.defaultEditing,
  onChange: (next) => emit('update:editing', next),
});
/* Not `modelValue` / `editing`: a setup binding with a prop's name collides with it in the template. */
const committed = valueState.value;
const editMode = editingState.value;

const draft = ref(committed.value);
const root = useTemplateRef<HTMLDivElement>('root');
const inputEl = shallowRef<HTMLInputElement | null>(null);
const previewEl = shallowRef<HTMLElement | null>(null);

/* Resets the draft on entering edit mode and when the committed value changes from outside. */
watch([editMode, committed], ([isEditing, next]) => {
  if (isEditing) draft.value = next;
});

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  valueState.reset();
  editingState.reset();
  draft.value = committed.value;
});

function submit(): void {
  if (control.isInactive) return;
  valueState.setValue(draft.value);
  leave();
}

function cancel(): void {
  draft.value = committed.value;
  leave();
}

/** Leaves edit mode, and hands the focus of the parts that go to the preview that takes their place. */
function leave(): void {
  const hadFocus = root.value?.contains(root.value.ownerDocument.activeElement) ?? false;
  editingState.setValue(false);
  if (hadFocus) void nextTick(() => previewEl.value?.focus({ preventScroll: true }));
}

/* Live getters, not a snapshot: every flag on the root reaches parts that are already mounted. */
provide<EditableInputContextValue>(EditableInputKey, {
  get value() {
    return committed.value;
  },
  get draft() {
    return draft.value;
  },
  setDraft: (next) => {
    if (!control.isInactive) draft.value = next;
  },
  get isEditing() {
    return editMode.value;
  },
  setEditing: (next) => {
    if (!next || !control.isInactive) editingState.setValue(next);
  },
  submit,
  cancel,
  get placeholder() {
    return props.placeholder;
  },
  get ariaLabel() {
    return control.ariaLabel;
  },
  get labelledBy() {
    return control.labelledBy;
  },
  get isDisabled() {
    return control.isDisabled;
  },
  get isReadOnly() {
    return control.isReadOnly;
  },
  get isInvalid() {
    return control.isInvalid;
  },
  get canSubmitOnBlur() {
    return props.canSubmitOnBlur;
  },
  get canSubmitOnEnter() {
    return props.canSubmitOnEnter;
  },
  get canCancelOnEscape() {
    return props.canCancelOnEscape;
  },
  inputEl,
  previewEl,
});

/** The rendered group. */
defineExpose({ el: root });
</script>

<template>
  <div :key="formResetRevision" ref="root" v-bind="control.groupAttrs" :class="rootClass">
    <slot />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="committed" />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  </div>
</template>
