<script lang="ts">
import type { NativeFormAttributes } from '../NativeElementAttributes';

/** Defines which keypress submits a chat composer. */
export const SubmitTrigger = {
  /** Refers to plain Enter (Shift+Enter inserts a newline). */
  Enter: 'enter',
  /** Refers to Cmd/Ctrl+Enter (plain Enter inserts a newline). */
  ModEnter: 'modEnter',
} as const;

export type SubmitTrigger = (typeof SubmitTrigger)[keyof typeof SubmitTrigger];

/** Defines props for the chat composer. */
export interface ChatComposerInputProps extends /* @vue-ignore */ Omit<NativeFormAttributes, 'onSubmit'> {
  /** The text value, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial text when uncontrolled. */
  readonly defaultValue?: string;

  /** The placeholder text. */
  readonly placeholder?: string;

  /** The disabled state of the text area and the send button. Falls back to the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Keeps the text and blocks typing and sending. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Marks the text area as required. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The content on the leading edge of the toolbar, such as an attach button; the `leading` slot is richer. */
  readonly leading?: string | number;

  /** The content between the text area and the send button; the `trailing` slot is richer. */
  readonly trailing?: string | number;

  /** A custom send button in place of the default; the `sendButton` slot is richer. */
  readonly sendButton?: string | number;

  /** Shows a send button. Default `true`. */
  readonly showSendButton?: boolean;

  /** The submit keys: `enter` is Enter alone, `modEnter` is Cmd/Ctrl+Enter. Default `enter`. */
  readonly submitOn?: SubmitTrigger;

  /** The maximum textarea pixel height before scroll kicks in. Default `200`. */
  readonly maxHeight?: number;

  /** Extra textarea attributes and listeners, in Vue spelling (`onKeydown`); `rows` is owned. */
  readonly textareaProps?: Record<string, unknown>;
}

/** @internal The `textareaProps` keys the composer binds itself. */
const OwnedTextAreaKeys: ReadonlySet<string> = new Set(['class', 'onKeydown', 'rows']);
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue';
import type { ClassValue } from 'clsx';
import { Send } from 'lucide-vue-next';
import { AriaAttribute, dataAttr, Key, KeyExtensions, useHasSlot } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import {
  chatComposerSendVariants,
  chatComposerTextAreaVariants,
  chatComposerVariants,
} from './ChatComposerInput.variants';

/** Renders a chat input row: an auto-resizing textarea, a send button and leading / trailing slots. */
/* `inheritAttrs: false`: `class` and attributes land on the `<form>`, a caller's name and description on the field. */
defineOptions({ name: 'ChatComposerInput', inheritAttrs: false });

const inputProps = withDefaults(defineProps<ChatComposerInputProps>(), {
  submitOn: SubmitTrigger.Enter,
  maxHeight: 200,
  showSendButton: true,
  /* Explicit `undefined`: `useControlled` keys on it, and Vue casts an absent boolean prop to `false`. */
  modelValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});
const props = useLocaleDefaults(inputProps, 'ChatComposerInput', { placeholder: 'Write a message…' });

const emit = defineEmits<{
  /** Fires when the writer edits the draft message. */
  'update:modelValue': [value: string];
  /** Fires when the writer sends by key or button, carrying the trimmed text. */
  submit: [value: string];
}>();

defineSlots<{
  /** What sits before the text area, such as an attach button. */
  leading?(): unknown;

  /** What sits between the text area and the send button. */
  trailing?(): unknown;

  /** The send button in place of the default one; a `submit` button sends. */
  sendButton?(): unknown;
}>();

const locale = useLocale();
/* The text area is the field's control; the controls in the slots stay unwired. */
const control = useFieldControl(props, {
  isHost: true,
  owned: [AriaAttribute.Label, AriaAttribute.LabelledBy],
});

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const text = controlled.value;

const textarea = useTemplateRef<HTMLTextAreaElement>('textarea');

const isEmpty = computed(() => text.value.trim().length === 0);
const hasLeadingSlot = useHasSlot('leading');
const hasTrailingSlot = useHasSlot('trailing');
const hasSendButtonSlot = useHasSlot('sendButton');
const hasLeading = computed(() => Boolean(props.leading) || hasLeadingSlot.value);
const hasTrailing = computed(() => Boolean(props.trailing) || hasTrailingSlot.value);
const hasSendButton = computed(() => Boolean(props.sendButton) || hasSendButtonSlot.value);
/* A disabled composer draws the disabled look, never the read-only one. */
const isReadOnlyShown = computed(() => control.isReadOnly && !control.isDisabled);

const textareaPassthrough = computed(() =>
  Object.fromEntries(Object.entries(props.textareaProps ?? {}).filter(([key]) => !OwnedTextAreaKeys.has(key))),
);
const { classes: formClass } = useRootAttrs(() =>
  chatComposerVariants({ isDisabled: control.isDisabled, isReadOnly: isReadOnlyShown.value }),
);
const textareaClass = computed(() =>
  cn(chatComposerTextAreaVariants({ isReadOnly: isReadOnlyShown.value }), props.textareaProps?.class as ClassValue),
);
const sendClass = computed(() => chatComposerSendVariants({ isMuted: isEmpty.value || isReadOnlyShown.value }));

/* Reads and writes layout, so it runs on the client only: from `onMounted` and a non-immediate watcher. */
onMounted(resize);
watch([text, () => props.maxHeight], () => void nextTick(resize));

useNativeFormReset(textarea, controlled.reset, () => {
  if (textarea.value) textarea.value.value = text.value;
});

function resize(): void {
  const area = textarea.value;
  if (!area) return;
  area.style.height = 'auto';
  /* A hidden composer measures nothing, and keeps the height of its rows until it shows. */
  if (area.scrollHeight === 0) return;
  area.style.height = `${Math.min(area.scrollHeight, props.maxHeight)}px`;
  area.style.overflowY = area.scrollHeight > props.maxHeight ? 'auto' : 'hidden';
}

function submit(event?: Event): void {
  event?.preventDefault();
  const trimmed = text.value.trim();
  if (!trimmed || control.isInactive) return;
  emit('submit', trimmed);
  if (!controlled.isControlled) controlled.setValue('');
}

function onInput(event: Event): void {
  const area = event.target as HTMLTextAreaElement;
  if (control.isInactive) {
    area.value = text.value;
    return;
  }
  if ((event as InputEvent).isComposing) return;
  controlled.setValue(area.value);
}

function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event)) return;
  /* The caller's `textareaProps.onKeydown` runs first and may cancel the submit. */
  (props.textareaProps?.onKeydown as ((event: KeyboardEvent) => void) | undefined)?.(event);
  if (event.defaultPrevented) return;
  if (event.key !== Key.Enter || event.shiftKey) return;
  const hasModifier = event.metaKey || event.ctrlKey;
  if (hasModifier !== (props.submitOn === SubmitTrigger.ModEnter)) return;
  event.preventDefault();
  submit();
}

/** The rendered `<textarea>`. */
defineExpose({ el: textarea });
</script>

<template>
  <form
    :class="formClass"
    :data-readonly="dataAttr(control.isReadOnly)"
    v-bind="control.passthroughAttrs"
    @submit="submit"
  >
    <div v-if="hasLeading" class="flex shrink-0 items-center gap-1 self-end pb-1">
      <slot name="leading">{{ props.leading }}</slot>
    </div>
    <textarea
      ref="textarea"
      :id="control.id"
      :aria-label="control.ariaLabel"
      :aria-labelledby="control.labelledBy"
      :aria-describedby="control.describedBy"
      :aria-invalid="control.isInvalid || undefined"
      :required="control.isRequired || undefined"
      v-bind="textareaPassthrough"
      :value="text"
      :rows="1"
      :placeholder="props.placeholder"
      :disabled="control.isDisabled"
      :readonly="control.isReadOnly"
      :class="textareaClass"
      @input="onInput"
      @compositionend="onInput"
      @keydown="onKeydown"
    />
    <div v-if="hasTrailing" class="flex shrink-0 items-center gap-1 self-end pb-1">
      <slot name="trailing">{{ props.trailing }}</slot>
    </div>
    <template v-if="props.showSendButton">
      <slot v-if="hasSendButton" name="sendButton">{{ props.sendButton }}</slot>
      <button
        v-else
        type="submit"
        :disabled="control.isInactive || isEmpty"
        :aria-label="locale.t('ChatComposerInput.sendMessage', undefined, 'Send message')"
        :class="sendClass"
      >
        <Send class="h-4 w-4" />
      </button>
    </template>
  </form>
</template>
