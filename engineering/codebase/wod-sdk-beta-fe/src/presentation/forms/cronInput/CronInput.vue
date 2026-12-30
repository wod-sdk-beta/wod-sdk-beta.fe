<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the cron expression input. */
export interface CronInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The cron expression, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial expression when uncontrolled. Default every 5 minutes. */
  readonly defaultValue?: string;

  /** The text of an empty input. Default `* * * * *`. */
  readonly placeholder?: string;

  /** The control size. Default `md`. */
  readonly size?: InputSize;

  /** Whether the reading of the expression renders under the input. Default `true`. */
  readonly showPreview?: boolean;

  /** The invalid state, beside a malformed expression. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The name the form submits the expression under. */
  readonly name?: string;

  /** The input's id. Default the surrounding field's. */
  readonly id?: string;
}

/** The expression an uncontrolled input starts with. */
const DefaultExpression = '*/5 * * * *';
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { inputBaseVariants, InputState } from '../InputStyles';
import { joinIds, useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { CronExtensions } from './CronExtensions';

/** Renders an input for a five-field cron expression with a live reading, in words, of when it fires. */
defineOptions({ name: 'CronInput', inheritAttrs: false });

const props = withDefaults(defineProps<CronInputProps>(), {
  placeholder: '* * * * *',
  showPreview: true,
  modelValue: undefined,
  isInvalid: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the expression. The `v-model` half. */
  'update:modelValue': [value: string];
}>();

const locale = useLocale();
const previewId = useId('cron-preview');
const input = useTemplateRef<HTMLInputElement>('input');
const formInput = useTemplateRef<FormElementHandle>('formInput');

const control = useFieldControl(props, { owned: ['value'] });
const { classes } = useRootAttrs(() => 'flex flex-col gap-1');

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? DefaultExpression,
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
const expression = controlled.value;
useNativeFormReset(formInput, controlled.reset, () => {
  if (input.value) input.value.value = expression.value;
});

const description = computed(() => CronExtensions.describe(expression.value, locale));
const isMarkedInvalid = computed(() => control.isInvalid || !description.value.isValid);

function onInput(event: Event): void {
  if (control.isInactive || (event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLInputElement).value);
}

/** The rendered `<input>`. */
defineExpose({ el: input });
</script>

<template>
  <div :class="classes">
    <!-- An expression reads left to right on every page. -->
    <input
      ref="input"
      type="text"
      dir="ltr"
      :value="expression"
      :placeholder="props.placeholder"
      :spellcheck="false"
      v-bind="control.inputAttrs"
      :aria-invalid="isMarkedInvalid || undefined"
      :aria-describedby="joinIds(control.describedBy, props.showPreview ? previewId : undefined)"
      :class="
        cn(
          inputBaseVariants({ size: props.size, state: isMarkedInvalid ? InputState.Invalid : InputState.Default }),
          'font-mono',
        )
      "
      @input="onInput"
      @compositionend="onInput"
    />
    <div
      v-if="props.showPreview"
      :id="previewId"
      aria-live="polite"
      :class="cn('px-1 text-xs', isMarkedInvalid ? 'text-destructive-soft-foreground' : 'text-muted-foreground')"
    >
      {{ description.text }}
    </div>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="expression" />
  </div>
</template>
