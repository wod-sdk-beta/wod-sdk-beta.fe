<script lang="ts">
import { Shape, Size } from '../../../foundation/styles';
import type { NativeInputAttributes } from '../NativeControlAttributes';
import type { InputSize, InputBorder, InputRing } from '../InputStyles';
import type { SearchInputShape } from './SearchInput.variants';

/** Defines props for the search field. */
export interface SearchInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The silhouette: `default`, or `pill` for fully rounded ends. */
  readonly shape?: SearchInputShape;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** Shows a clear button while an editable field holds text. Default `true`. */
  readonly isClearable?: boolean;

  /** The value, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: string;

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
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Search, X } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { searchInputClearVariants } from './SearchInput.variants';

/** Renders a search field with a leading magnifier and an optional clear button inside the border. */
/* `inheritAttrs: false`: `class` lands on the wrapper, every other attribute on the inner `<input>`. */
defineOptions({ name: 'SearchInput', inheritAttrs: false });

const props = withDefaults(defineProps<SearchInputProps>(), {
  isClearable: true,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the query. */
  'update:modelValue': [value: string];
  /** Fires when the reader empties the field with the clear button, after the value is reset. */
  clear: [];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['value'] });
const { classes: wrapperClass } = useRootAttrs(() => 'relative');

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const root = useTemplateRef<HTMLInputElement>('root');

const showClear = computed(() => props.isClearable && !control.isReadOnly && Boolean(value.value));

const clearClass = computed(() => searchInputClearVariants({ shape: props.shape, hasHitArea: props.size !== Size.Xs }));

/* Under a coarse pointer the text stops short of the clear button's hit area (`pe-11`), except in the `xs` field. */
const inputClass = computed(() =>
  cn(
    inputBaseVariants({ size: props.size, state: control.state, border: props.border, ring: props.ring }),
    'ps-9',
    props.shape === Shape.Pill && 'rounded-full',
    showClear.value && 'pe-9',
    showClear.value && props.size !== Size.Xs && 'pointer-coarse:pe-11',
    '[&::-webkit-search-cancel-button]:appearance-none',
  ),
);

useNativeFormReset(root, controlled.reset, () => {
  if (root.value) root.value.value = value.value;
});

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLInputElement).value);
}

function handleClear(): void {
  if (control.isInactive) return;
  const element = root.value;
  if (element) {
    /* A bubbling `input` drives this component's handler and any `input` listener of the caller. */
    element.value = '';
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.focus();
  } else {
    controlled.setValue('');
  }
  emit('clear');
}

/** The rendered `<input>`. */
defineExpose({ el: root });
</script>

<template>
  <div :class="wrapperClass">
    <Icon :icon="Search" :size="16" class="absolute start-3 top-1/2 -translate-y-1/2 text-subtle-foreground" />
    <input
      ref="root"
      type="search"
      :value="value"
      v-bind="control.inputAttrs"
      :class="inputClass"
      @input="onInput"
      @compositionend="onInput"
    />
    <button
      v-if="showClear"
      type="button"
      :disabled="control.isDisabled"
      :aria-label="locale.t('SearchInput.clearSearch', undefined, 'Clear search')"
      :class="clearClass"
      @click="handleClear"
    >
      <Icon :icon="X" :size="14" />
    </button>
  </div>
</template>
