<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the edit-mode input. */
export interface EditableInputInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { AriaAttribute, Key, KeyExtensions } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants, InputState } from '../InputStyles';
import { useEditableContext } from './EditableInputContext';

/** Renders the edit-mode input, shown only while editing, focused with the caret at the end on entry. */
defineOptions({ name: 'EditableInputInput', inheritAttrs: false });

const props = withDefaults(defineProps<EditableInputInputProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isInvalid: undefined,
});

/* A live-getter object: read fields off it, never destructure. */
const context = useEditableContext();

const isShownInvalid = computed(() => props.isInvalid ?? context.isInvalid);
const { classes: inputClass, rest } = useRootAttrs(() =>
  inputBaseVariants({ size: props.size, state: isShownInvalid.value ? InputState.Invalid : InputState.Default }),
);

/** The attributes of the input: the caller's, and the name of the root unless the caller gave the input its own. */
const inputAttrs = computed(() => {
  const isNamed = Boolean(rest.value[AriaAttribute.Label] ?? rest.value[AriaAttribute.LabelledBy]);
  const name = { [AriaAttribute.Label]: context.ariaLabel, [AriaAttribute.LabelledBy]: context.labelledBy };
  return isNamed ? rest.value : { ...name, ...rest.value };
});

/* Client-only: reached from `onMounted`, which covers `defaultEditing`, and from a later post-flush watcher. */
onMounted(focusEnd);
watch(() => context.isEditing, focusEnd, { flush: 'post' });

function focusEnd(): void {
  const input = context.inputEl.value;
  if (!context.isEditing || !input) return;
  input.focus();
  const end = input.value.length;
  input.setSelectionRange(end, end);
}

function setRef(node: unknown): void {
  context.inputEl.value = (node ?? null) as HTMLInputElement | null;
}

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  context.setDraft((event.target as HTMLInputElement).value);
}

/* Runs after any `@keydown` of the caller, which is bound first. */
function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  if (context.canSubmitOnEnter && event.key === Key.Enter) {
    event.preventDefault();
    context.submit();
  } else if (context.canCancelOnEscape && event.key === Key.Escape) {
    event.preventDefault();
    context.cancel();
  }
}

/* An input that edit mode has just left blurs as it goes; its draft is settled by then. */
function onBlur(event: FocusEvent): void {
  if (event.defaultPrevented || !context.isEditing) return;
  if (context.canSubmitOnBlur) context.submit();
}

/** The rendered `<input>`. */
defineExpose({ el: context.inputEl });
</script>

<template>
  <input
    v-if="context.isEditing"
    :ref="setRef"
    type="text"
    :value="context.draft"
    :disabled="context.isDisabled"
    :readonly="context.isReadOnly"
    :aria-invalid="isShownInvalid || undefined"
    :class="inputClass"
    v-bind="inputAttrs"
    @input="onInput"
    @compositionend="onInput"
    @keydown="onKeydown"
    @blur="onBlur"
  />
</template>
