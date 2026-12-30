<script lang="ts">
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the button that records a keyboard shortcut. */
export interface KeyboardShortcutPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The shortcut's key names, controlled: `['Meta', 'Shift', 'K']`. The `v-model` binding target. */
  readonly modelValue?: ReadonlyArray<string>;

  /** The initial shortcut when uncontrolled. Default none. */
  readonly defaultValue?: ReadonlyArray<string>;

  /** The text with no shortcut recorded. Default `"Click to record"`, localized. */
  readonly placeholder?: string | number;

  /** The text while the button listens. Default `"Press keys…"`, localized. */
  readonly recordLabel?: string | number;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The name the form submits the shortcut under, its keys joined by `+`. */
  readonly name?: string;

  /** The button's id. Default the surrounding field's. */
  readonly id?: string;
}

/** The character between two keys of a submitted shortcut. */
const KeySeparator = '+';
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { isApplePlatform } from '../../../foundation/device';
import {
  ButtonType,
  dataAttr,
  DomEvent,
  Key,
  KeyExtensions,
  onClientReady,
  useEventListener,
} from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import KeyboardShortcutText from '../../display/keyboardShortcutText/KeyboardShortcutText.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { nameWithContent, useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { KeyboardShortcutExtensions } from './KeyboardShortcutExtensions';
import { keyboardShortcutPickerVariants } from './KeyboardShortcutPicker.variants';

/** Renders a button that records the next shortcut pressed: Escape cancels, Backspace clears. */
defineOptions({ name: 'KeyboardShortcutPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<KeyboardShortcutPickerProps>(), {
  modelValue: undefined,
  isInvalid: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});
const props = useLocaleDefaults(componentProps, 'KeyboardShortcutPicker', {
  placeholder: 'Click to record',
  recordLabel: 'Press keys…',
});

const emit = defineEmits<{
  /** Fires when the reader records or clears a shortcut. The `v-model` half. */
  'update:modelValue': [keys: ReadonlyArray<string>];
}>();

defineSlots<{
  /** Replaces the text with no shortcut recorded. */
  placeholder?(): unknown;
  /** Replaces the text while the button listens. */
  recordLabel?(): unknown;
}>();

const button = useTemplateRef<HTMLButtonElement>('button');
const formInput = useTemplateRef<FormElementHandle>('formInput');

const control = useFieldControl(props, { hasReadOnlyHint: true });

const controlled = useControlled<ReadonlyArray<string>>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? [],
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
const keys = controlled.value;
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

const contentId = useId('shortcut');
/** The label's id with the content's: a label alone would hide the shortcut and the wait for one. */
const labelledBy = computed(() => nameWithContent(control, contentId));

const isRecording = ref(false);
const { classes } = useRootAttrs(() => keyboardShortcutPickerVariants({ isRecording: isRecording.value }));

/** Whether the keyboard is Apple's, read in the browser: a server cannot tell, and both must render the same. */
const isApple = ref(false);
onClientReady(() => {
  isApple.value = isApplePlatform();
});
const caps = computed(() => KeyboardShortcutExtensions.toCaps(keys.value, isApple.value));

/** The document to listen on, only while recording. */
const listenerTarget = computed(() => (isRecording.value ? (button.value?.ownerDocument ?? null) : null));

/* Stops recording once the control is locked. */
watch(
  () => control.isInactive,
  (isInactive) => {
    if (isInactive) isRecording.value = false;
  },
);

/** Ends the recording with a new shortcut, or with the old one when none is given or it is the same. */
function finish(shortcut: ReadonlyArray<string> = keys.value): void {
  isRecording.value = false;
  if (shortcut.join(KeySeparator) !== keys.value.join(KeySeparator)) controlled.setValue(shortcut);
}

/* Captured on the document, so the page's own shortcuts stay silent while the reader picks one. */
useEventListener(
  DomEvent.KeyDown,
  (raw) => {
    const event = raw as KeyboardEvent;
    if (event.defaultPrevented || KeyExtensions.isComposing(event) || control.isInactive) return;
    event.preventDefault();
    event.stopPropagation();
    // A repeat belongs to the press that started the recording.
    if (event.repeat || KeyExtensions.isModifier(event)) return;

    if (event.key === Key.Escape) finish();
    else if (event.key === Key.Backspace) finish([]);
    else finish(KeyboardShortcutExtensions.fromEvent(event));
  },
  listenerTarget,
  true,
);

useEventListener(
  DomEvent.PointerDown,
  (event) => {
    if (!button.value?.contains(event.target as Node | null)) finish();
  },
  listenerTarget,
);

/* A keyboard press on the button arrives as a click too. */
function onClick(event: MouseEvent): void {
  if (!event.defaultPrevented && !control.isInactive) isRecording.value = true;
}

/** The rendered `<button>`. */
defineExpose({ el: button });
</script>

<template>
  <button
    :key="formResetRevision"
    ref="button"
    :type="ButtonType.Button"
    :id="control.id"
    :aria-pressed="isRecording"
    :aria-invalid="control.isInvalid || undefined"
    :aria-labelledby="labelledBy"
    :aria-describedby="control.describedBy"
    :disabled="control.isDisabled"
    :data-readonly="dataAttr(Boolean(control.readOnlyHintId))"
    v-bind="control.passthroughAttrs"
    :class="classes"
    @click="onClick"
  >
    <span v-if="isRecording" :id="contentId" class="text-xs text-muted-foreground">
      <slot name="recordLabel">{{ props.recordLabel }}</slot>
    </span>
    <span v-else-if="keys.length === 0" :id="contentId" class="text-xs text-muted-foreground">
      <slot name="placeholder">{{ props.placeholder }}</slot>
    </span>
    <KeyboardShortcutText v-else :id="contentId" :keys="caps" />
  </button>
  <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="keys.join(KeySeparator)" />
</template>
