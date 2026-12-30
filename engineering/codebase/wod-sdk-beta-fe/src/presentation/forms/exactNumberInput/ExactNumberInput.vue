<script lang="ts">
import { ExactNumber, type NumberFailure } from '../../../foundation/numbers';
import type { InputSize, InputBorder, InputRing } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the exact decimal field. */
export interface ExactNumberInputProps extends /* @vue-ignore */ NativeInputAttributes<'onInvalid'> {
  /** The committed value, controlled. The `v-model` binding target. */
  readonly modelValue?: ExactNumber | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: ExactNumber | null;

  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The control's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The browser validity text for an incomplete or invalid decimal draft. */
  readonly invalidMessage?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { Key, KeyExtensions } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { ResultExtensions, type Result } from '../../../foundation/results';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants, InputState } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';

/** Renders a text field that edits an exact decimal without converting it to a native number. */
defineOptions({ name: 'ExactNumberInput', inheritAttrs: false });

const rawProps = withDefaults(defineProps<ExactNumberInputProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(rawProps, 'ExactNumberInput', {
  invalidMessage: 'Enter a complete decimal number using a dot as the decimal separator.',
});

const emit = defineEmits<{
  /** Fires when a complete value commits. */
  'update:modelValue': [value: ExactNumber | null];
  /** Fires on each edit with the text, which may not be a number yet. */
  'draft-change': [draft: string];
  /** Fires when a commit rejects the text. */
  invalid: [draft: string, failure: NumberFailure];
}>();

const control = useFieldControl(props, { owned: ['value', 'type', 'aria-invalid'] });

const controlled = useControlled<ExactNumber | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (value) => emit('update:modelValue', value),
});

const root = useTemplateRef<HTMLInputElement>('root');
const draft = ref(controlled.value.value?.toString() ?? '');
const dirty = ref(false);
const composing = ref(false);
const failure = shallowRef<NumberFailure | null>(null);

const isShownInvalid = computed(() => failure.value !== null || control.isInvalid);

const { classes: rootClass } = useRootAttrs(() =>
  inputBaseVariants({
    size: props.size,
    state: isShownInvalid.value ? InputState.Invalid : InputState.Default,
    border: props.border,
    ring: props.ring,
  }),
);

watch(controlled.value, restore, { flush: 'sync' });
watch(
  () => props.invalidMessage,
  (message) => {
    if (failure.value) root.value?.setCustomValidity(message);
  },
);
useNativeFormReset(root, controlled.reset, restore);

/** Shows the committed value again and drops the draft and its failure. */
function restore(): void {
  draft.value = controlled.value.value?.toString() ?? '';
  failure.value = null;
  dirty.value = false;
  if (root.value) {
    root.value.value = draft.value;
    root.value.setCustomValidity('');
  }
}

function onInput(event: Event): void {
  if (control.isInactive) {
    restore();
    return;
  }
  draft.value = (event.target as HTMLInputElement).value;
  dirty.value = true;
  failure.value = null;
  root.value?.setCustomValidity('');
  emit('draft-change', draft.value);
}

/** Commits one complete JSON decimal token, or null; malformed drafts remain editable. */
function commit(): Result<ExactNumber | null, NumberFailure> {
  if (control.isInactive || composing.value || !dirty.value) return ResultExtensions.ok(controlled.value.value);
  const parsed = draft.value === '' ? ResultExtensions.ok(null) : ExactNumber.parse(draft.value);
  if (!parsed.ok) {
    failure.value = parsed.failure;
    root.value?.setCustomValidity(props.invalidMessage);
    emit('invalid', draft.value, parsed.failure);
    return parsed;
  }
  dirty.value = false;
  failure.value = null;
  root.value?.setCustomValidity('');
  const current = controlled.value.value;
  /* An equal spelling keeps the value's identity and emits no change. */
  if (current?.toString() !== parsed.value?.toString()) controlled.setValue(parsed.value);
  void nextTick(() => {
    if (!dirty.value) restore();
  });
  return parsed;
}

function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || composing.value) return;
  if (event.key === Key.Enter && !commit().ok) event.preventDefault();
  /* Without a draft Escape has nothing to undo here, so it goes on to the overlay around the field. */
  if (event.key === Key.Escape && dirty.value) {
    event.preventDefault();
    restore();
  }
}

function onCompositionEnd(event: Event): void {
  composing.value = false;
  onInput(event);
}

/** The rendered `<input>`, a commit of the draft and a restore of the committed value. */
defineExpose({ el: root, commit, restore });
</script>

<template>
  <input
    ref="root"
    v-bind="control.inputAttrs"
    type="text"
    inputmode="decimal"
    :value="draft"
    :aria-invalid="isShownInvalid || undefined"
    :class="rootClass"
    @input="onInput"
    @blur="commit"
    @keydown="onKeydown"
    @compositionstart="composing = true"
    @compositionend="onCompositionEnd"
  />
</template>
