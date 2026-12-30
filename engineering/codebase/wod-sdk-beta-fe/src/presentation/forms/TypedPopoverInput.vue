<script lang="ts">
import type { IconAdapter } from '../../foundation/icons';
import type { InputBorder, InputRing, InputSize } from './InputStyles';
import type { DraftValue } from './UseDraftValue';
import type { FieldControl } from './UseFieldControl';

/** Defines the native input types a typed field can hand over to. */
export const NativePickerType = {
  /** Refers to the browser's date picker. */
  Date: 'date',
  /** Refers to the browser's time picker. */
  Time: 'time',
  /** Refers to the browser's date and time picker. */
  DateTime: 'datetime-local',
} as const;

export type NativePickerType = (typeof NativePickerType)[keyof typeof NativePickerType];

/** Defines props for a text field with a popover panel on its trailing button. */
export interface TypedPopoverInputProps {
  /** The control the field belongs to, made as a host that owns `value`. */
  readonly control: FieldControl;

  /** The typed text and its commit. */
  readonly draft: DraftValue;

  /** The browser's own picker to render in place of the text field and its panel. Default none. */
  readonly nativeType?: NativePickerType;

  /** The lower bound a native input takes, as its ISO text. */
  readonly min?: string;

  /** The upper bound a native input takes, as its ISO text. */
  readonly max?: string;

  /** The step a native input takes, in its own unit. */
  readonly step?: number;

  /** The empty-state text of the text field. */
  readonly placeholder?: string;

  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The icon of the button that opens the panel. */
  readonly icon: IconAdapter;

  /** The accessible name of the button that opens the panel. */
  readonly openLabel: string;

  /** The error of text that is no value. */
  readonly invalidMessage: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { AriaAttribute } from '../../foundation/dom';
import { Placement } from '../../foundation/primitives';
import { cn, Size, useRootAttrs } from '../../foundation/styles';
import { Popover, PopoverContent, PopoverTrigger } from '../overlays';
import { InputState, inputBaseVariants } from './InputStyles';
import { panelButtonVariants } from './TypedPopoverInput.variants';
import { useNativeFormReset } from './UseNativeFormReset';
import { useUnreadableText } from './UseUnreadableText';

/** Renders a text field that commits typed text, with a popover panel to pick the value from instead. */
defineOptions({ name: 'TypedPopoverInput', inheritAttrs: false });

const props = defineProps<TypedPopoverInputProps>();

defineSlots<{
  /** The popover's panel; `close` shuts it, for a pick that completes the value. */
  panel(props: { close: () => void }): unknown;

  /** What else the field's box holds, such as the hidden form input. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'relative');
const input = useTemplateRef<HTMLInputElement>('input');

/* Not `:value`, which writes the attribute on each render: Firefox then empties a half-typed native date. */
const firstText = props.draft.text;

const isOpen = ref(false);

/** The attributes of either input; text that is no value is invalid, whatever the field says. */
const inputAttrs = computed(() => ({
  ...rest.value,
  ...props.control.inputAttrs,
  ...(props.draft.isInvalid && { [AriaAttribute.Invalid]: true }),
}));

/** Whether the button takes a 44px hit area under a coarse pointer; the dense `xs` field keeps its own height. */
const hasHitArea = computed(() => props.size !== Size.Xs);

const inputClass = computed(() =>
  cn(
    inputBaseVariants({
      size: props.size,
      state: props.draft.isInvalid ? InputState.Invalid : props.control.state,
      border: props.border,
      ring: props.ring,
    }),
    /* Chrome puts the native icon at the end of a grid, not of a flex box; Safari centres the text in either. */
    props.nativeType && 'grid items-center',
    !props.nativeType && 'pe-10',
    !props.nativeType && hasHitArea.value && 'pointer-coarse:pe-11',
  ),
);

/* Closes the panel once the value locks: its button is disabled then, and a pick would be refused. */
watch(
  () => props.control.isInactive,
  (isInactive) => {
    if (isInactive) close();
  },
);

/* The other kind of input starts from the value held. */
watch(
  () => props.nativeType,
  () => props.draft.restore(),
);

/** Writes the draft's text into a native input, whose rendered attribute stays as it was. */
watch(
  [input, () => props.draft.text],
  ([el, text]) => {
    if (props.nativeType && el && el.value !== text) el.value = text;
  },
  { flush: 'post' },
);

function close(): void {
  isOpen.value = false;
}

useNativeFormReset(
  input,
  () => props.draft.reset(),
  () => {
    props.draft.restore();
    /* The browser has reset the input by itself, and unchanged text renders no patch. */
    if (input.value) input.value.value = props.draft.text;
  },
);

useUnreadableText({ control: props.control, input, draft: props.draft, message: () => props.invalidMessage });

/** The rendered `<input>`. */
defineExpose({ el: input });
</script>

<template>
  <div :class="classes">
    <input
      v-if="props.nativeType"
      ref="input"
      :type="props.nativeType"
      :value.attr="firstText"
      :min="props.min"
      :max="props.max"
      :step="props.step"
      v-bind="inputAttrs"
      :class="inputClass"
      @input="props.draft.onNativeInput"
      @blur.capture="props.draft.onNativeBlur"
      @keydown="props.draft.onNativeKeydown"
      @keyup="props.draft.onNativeKeyup"
    />
    <Popover v-else v-model:open="isOpen" :placement="Placement.BottomStart" :offset="6">
      <input
        ref="input"
        type="text"
        autocomplete="off"
        :spellcheck="false"
        :value="props.draft.text"
        :placeholder="props.placeholder"
        v-bind="inputAttrs"
        :class="inputClass"
        @input="props.draft.onInput"
        @blur.capture="props.draft.onBlur"
        @keydown="props.draft.onKeydown"
      />
      <PopoverTrigger
        :aria-label="props.openLabel"
        :disabled="props.control.isInactive"
        :class="panelButtonVariants({ hasHitArea })"
      >
        <component :is="props.icon" class="size-4" />
      </PopoverTrigger>
      <PopoverContent is-bare :aria-label="props.openLabel">
        <slot name="panel" :close="close" />
      </PopoverContent>
    </Popover>
    <slot />
  </div>
</template>
