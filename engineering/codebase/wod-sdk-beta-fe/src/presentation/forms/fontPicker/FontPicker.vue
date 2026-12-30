<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines one font to pick. */
export interface FontOption {
  /** The name of the row and of the closed control. */
  readonly name: string;

  /** The CSS `font-family` value the model carries. */
  readonly family: string;

  /** The sample of the row, in place of the picker's `previewText`. */
  readonly sample?: string;
}

/** Contains the fonts an operating system brings along. */
export const BuiltInFonts: ReadonlyArray<FontOption> = [
  { name: 'System Sans', family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { name: 'System Serif', family: 'ui-serif, Cambria, Georgia, "Times New Roman", serif' },
  { name: 'System Mono', family: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
  { name: 'Helvetica', family: 'Helvetica, Arial, sans-serif' },
  { name: 'Times', family: '"Times New Roman", Times, serif' },
  { name: 'Courier', family: '"Courier New", Courier, monospace' },
  { name: 'Georgia', family: 'Georgia, "Times New Roman", serif' },
  { name: 'Verdana', family: 'Verdana, Geneva, Tahoma, sans-serif' },
  { name: 'Tahoma', family: 'Tahoma, Geneva, Verdana, sans-serif' },
  { name: 'Trebuchet', family: '"Trebuchet MS", Helvetica, sans-serif' },
  { name: 'Garamond', family: 'Garamond, "Times New Roman", serif' },
  { name: 'Comic Sans', family: '"Comic Sans MS", "Comic Sans", cursive' },
  { name: 'Impact', family: 'Impact, "Arial Narrow", sans-serif' },
];

/** Defines props for the font picker. */
export interface FontPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The picked font family, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial font family when uncontrolled. Default the first of `fonts`. */
  readonly defaultValue?: string;

  /** The fonts to offer. Default {@link BuiltInFonts}. */
  readonly fonts?: ReadonlyArray<FontOption>;

  /** The text of the closed control while no font has the value. Default `"Select font…"`, localized. */
  readonly placeholder?: string;

  /** The sample each row shows in its own face, unless the font carries one. Localized. */
  readonly previewText?: string;

  /** The size of the closed control. Default `md`. */
  readonly size?: InputSize;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The hidden input name submitted with the form; the input carries the family. */
  readonly name?: string;

  /** The closed control's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import type { ClassValue } from 'clsx';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { cn } from '../../../foundation/styles';
import SelectPicker from '../selectPicker/SelectPicker.vue';

/** Renders a searchable picker of font families whose rows and closed control show each one in its own face. */
defineOptions({ name: 'FontPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<FontPickerProps>(), {
  fonts: () => BuiltInFonts,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'FontPicker', {
  placeholder: 'Select font…',
  previewText: 'The quick brown fox',
});

const emit = defineEmits<{
  /** Fires when the reader picks a font, with its family: the `v-model` half. */
  'update:modelValue': [family: string];
}>();

const locale = useLocale();

const defaultFamily = computed(() => props.defaultValue ?? props.fonts[0]?.family ?? '');
const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => defaultFamily.value,
  onChange: (family) => emit('update:modelValue', family),
});

const options = computed(() =>
  props.fonts.map((font) => ({ value: font.family, label: font.name, sample: font.sample ?? props.previewText })),
);
</script>

<template>
  <SelectPicker
    v-bind="$attrs"
    :id="props.id"
    :model-value="controlled.value.value"
    :default-value="props.defaultValue"
    :options="options"
    :get-option-label="() => props.placeholder"
    :size="props.size"
    :is-full-width="false"
    :name="props.name"
    :is-disabled="props.isDisabled"
    :is-read-only="props.isReadOnly"
    :is-required="props.isRequired"
    :is-invalid="props.isInvalid"
    is-searchable
    :search-placeholder="locale.t('FontPicker.searchFonts', undefined, 'Search fonts…')"
    :no-results-label="locale.t('FontPicker.noFontsMatch', undefined, 'No fonts match.')"
    :class="cn('min-w-56', $attrs.class as ClassValue)"
    :style="{ fontFamily: controlled.value.value }"
    @update:model-value="controlled.setValue"
  >
    <template #option="{ option }">
      <span class="flex w-full min-w-72 items-center justify-between gap-3">
        <span class="font-medium">{{ option.label }}</span>
        <span :style="{ fontFamily: option.value }" class="truncate text-xs text-muted-foreground">
          {{ option.sample }}
        </span>
      </span>
    </template>
  </SelectPicker>
</template>
