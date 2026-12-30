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
import { afterGesture } from '../UseDraftValue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { useUnreadableText } from '../UseUnreadableText';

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
  /** Fires when a complete value commits, and with `null` for empty text. */
  'update:modelValue': [value: ExactNumber | null];
  /** Fires on each edit with the text, which may not be a number yet. */
  'draft-change': [draft: string];
  /** Fires once for text a commit refuses, which stays in the field over the held value. */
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
/** Why the text on screen was refused, until it reads as a number or is empty. */
const failure = shallowRef<NumberFailure | null>(null);
/** The text last reported as refused. */
let refused: string | null = null;
/** The number last asked for, as text, whose owner may answer late. */
let asked: string | null = null;
/** Whether the owner is known to answer at once: what it leaves unanswered, it has declined. */
let isPrompt = false;

const isShownInvalid = computed(() => failure.value !== null || control.isInvalid);

const { classes: rootClass } = useRootAttrs(() =>
  inputBaseVariants({
    size: props.size,
    state: isShownInvalid.value ? InputState.Invalid : InputState.Default,
    border: props.border,
    ring: props.ring,
  }),
);

/* The text, not the value: an owner that passes an equal number again changes nothing here. */
watch(
  () => textOf(controlled.value.value),
  (next) => {
    const isAnswer = asked === next;
    asked = null;
    /* An answer never writes over what the reader types next. */
    if (!isAnswer || !dirty.value) restore();
  },
  { flush: 'sync' },
);
/* A locked field takes no correction, so it goes back to what it holds. */
watch(
  () => control.isInactive,
  (isLocked) => {
    if (isLocked && failure.value) restore();
  },
);
useNativeFormReset(root, controlled.reset, restore);
useUnreadableText({
  control,
  input: root,
  draft: {
    get isInvalid() {
      return failure.value !== null;
    },
    get heldText() {
      return textOf(controlled.value.value);
    },
    restore,
  },
  message: () => props.invalidMessage,
});

function textOf(value: ExactNumber | null): string {
  return value?.toString() ?? '';
}

/** Reads the draft: a complete number, `null` for empty text, or why it is neither. */
function read(): Result<ExactNumber | null, NumberFailure> {
  return draft.value === '' ? ResultExtensions.ok(null) : ExactNumber.parse(draft.value);
}

/** Shows the committed value again and drops the draft and its failure. */
function restore(): void {
  draft.value = textOf(controlled.value.value);
  failure.value = null;
  refused = null;
  dirty.value = false;
  if (root.value) root.value.value = draft.value;
}

function onInput(event: Event): void {
  if (control.isInactive) {
    restore();
    return;
  }
  draft.value = (event.target as HTMLInputElement).value;
  dirty.value = true;
  if (failure.value && read().ok) {
    failure.value = null;
    refused = null;
  }
  emit('draft-change', draft.value);
}

/** Commits one complete JSON decimal token, or null; a malformed draft remains editable over the held value. */
function commit(): Result<ExactNumber | null, NumberFailure> {
  if (control.isInactive || composing.value || !dirty.value) return ResultExtensions.ok(controlled.value.value);
  const parsed = read();
  if (!parsed.ok) {
    failure.value = parsed.failure;
    if (refused !== draft.value) emit('invalid', draft.value, parsed.failure);
    refused = draft.value;
    return parsed;
  }
  dirty.value = false;
  failure.value = null;
  refused = null;
  /* An equal spelling keeps the value's identity and emits no change. */
  if (textOf(controlled.value.value) !== textOf(parsed.value)) {
    asked = textOf(parsed.value);
    controlled.setValue(parsed.value);
    void nextTick(() => {
      if (asked === null) isPrompt = true;
    });
  }
  const answer = (): void => {
    if (!dirty.value) restore();
  };
  if (isPrompt) void nextTick(answer);
  else afterGesture(answer);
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
    @blur.capture="commit"
    @keydown="onKeydown"
    @compositionstart="composing = true"
    @compositionend="onCompositionEnd"
  />
</template>
