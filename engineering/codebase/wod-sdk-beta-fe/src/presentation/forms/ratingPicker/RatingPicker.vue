<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Size, Tone, type ColorTone, type ControlSize } from '../../../foundation/styles';
import { RatingStep } from './RatingStep';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the star-rating picker. */
export interface RatingPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The rating, controlled: the `v-model` target; `null` is no rating. */
  readonly modelValue?: number | null;

  /** The initial rating when uncontrolled. Default `null`. */
  readonly defaultValue?: number | null;

  /** The number of marks, which is the highest rating. Default 5; rounded and kept within 1-20. */
  readonly max?: number;

  /** The value granularity; `0.5` splits every mark in two. Default `1`. */
  readonly step?: RatingStep;

  /** Whether pressing the picked rating again, Backspace or Delete clears it. Default `true`. */
  readonly isClearable?: boolean;

  /** The mark size. Default `md`. */
  readonly size?: ControlSize;

  /** The fill tone. Default `warning`. */
  readonly tone?: ColorTone;

  /** The mark icon. Default a star. */
  readonly icon?: IconAdapter;

  /** The accessible text of one value. Default `"{value} of {max}"`, localized. */
  readonly formatValue?: (value: number, max: number) => string;

  /** The radios' shared `name`, which the form submits under. Default generated. */
  readonly name?: string;

  /** The group's id. Default the surrounding field's. */
  readonly id?: string;

  /** The disabled state. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Whether the value is kept and submitted while changes are refused. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** The required state. Default the surrounding field's. */
  readonly isRequired?: boolean;
}

/** @internal The bounds `max` is kept within. */
const MaxBounds = { min: 1, max: 20 } as const;
</script>

<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue';
import { Star } from 'lucide-vue-next';
import { AriaAttribute, dataAttr, Key, KeyExtensions, PointerKind } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { joinIds, useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { RatingIconSize, RatingMarkClass, RatingToneClass } from './RatingPicker.variants';

/** Renders a row of marks that picks one rating from 1 to `max`, in whole or half steps. */
defineOptions({ name: 'RatingPicker', inheritAttrs: false });

const props = withDefaults(defineProps<RatingPickerProps>(), {
  /* Explicit `undefined` keeps the model uncontrolled and each flag falling back to the field. */
  modelValue: undefined,
  defaultValue: null,
  max: 5,
  step: RatingStep.Whole,
  isClearable: true,
  size: Size.Md,
  tone: Tone.Warning,
  icon: undefined,
  formatValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks or clears a rating. */
  'update:modelValue': [value: number | null];
}>();

const control = useFieldControl(props, { owned: [AriaAttribute.Label, AriaAttribute.LabelledBy, 'form'] });
const locale = useLocale();
const generatedName = useId();
const generatedId = useId();

const controlled = useControlled<number | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

const current = controlled.value;

/** The rating the pointer is previewing, or `null` when it is not over a mark. */
const preview = shallowRef<number | null>(null);

const markCount = computed(() =>
  NumberExtensions.clamp(
    Math.round(Number.isFinite(props.max) ? props.max : MaxBounds.min),
    MaxBounds.min,
    MaxBounds.max,
  ),
);
const groupName = computed(() => props.name ?? generatedName);

/** The rating the marks draw: the preview while the pointer is over them, else the committed one. */
const shownValue = computed(() => preview.value ?? current.value ?? 0);

/** The accessible text of the committed rating. */
const summary = computed(() =>
  current.value === null ? locale.t('RatingPicker.noRating', undefined, 'No rating') : valueText(current.value),
);

const rootId = computed(() => control.id ?? generatedId);

/* A read-only rating is one image, whose name has to carry the value after what it rates. */
const ariaLabel = computed(() =>
  control.isReadOnly ? [control.ariaLabel, summary.value].filter(Boolean).join(' ') : control.ariaLabel,
);
const labelledBy = computed(() =>
  control.isReadOnly && control.labelledBy ? joinIds(control.labelledBy, rootId.value) : control.labelledBy,
);

const { classes: rootClass } = useRootAttrs(() => [
  'inline-flex items-center gap-0.5',
  control.isDisabled && 'cursor-not-allowed opacity-50',
]);

function valueText(value: number): string {
  if (props.formatValue) return props.formatValue(value, markCount.value);
  return locale.t('RatingPicker.valueText', { value, max: markCount.value }, '{value} of {max}');
}

/** The filled share of one mark, 0 to 1, for the shown value. */
function fillOf(mark: number): number {
  return NumberExtensions.clampFraction(shownValue.value - (mark - 1));
}

/** The values a mark's hit areas pick: one, or two in half steps. */
function valuesOf(mark: number): Array<number> {
  return props.step === RatingStep.Half ? [mark - 0.5, mark] : [mark];
}

/** Puts the radios back on the rating, which the browser moves before the owner answers. */
function settle(): void {
  for (const radio of root.value?.querySelectorAll<HTMLInputElement>('input[type=radio]') ?? []) {
    radio.checked = Number(radio.value) === current.value;
  }
}

function handleChange(value: number): void {
  if (!control.isInactive) controlled.setValue(value);
  void nextTick(settle);
}

function clear(): void {
  preview.value = null;
  controlled.setValue(null);
  void nextTick(settle);
}

/** Clears the rating on a press of the picked mark; a keyboard click lands on the radio and never does. */
function handlePress(event: MouseEvent, value: number): void {
  const label = event.currentTarget as HTMLLabelElement;
  if (event.target === label.control || control.isInactive || !props.isClearable || current.value !== value) return;
  /* Kept from the radio: a browser re-checks a radio whose own click is cancelled. */
  event.preventDefault();
  label.control?.focus({ preventScroll: true });
  clear();
}

function handleKeydown(event: KeyboardEvent): void {
  if (control.isInactive || !props.isClearable || KeyExtensions.isComposing(event)) return;
  if (event.key !== Key.Backspace && event.key !== Key.Delete) return;
  event.preventDefault();
  clear();
}

/** Previews the value under a mouse pointer. */
function handlePointerMove(event: PointerEvent, value: number): void {
  if (event.pointerType !== PointerKind.Mouse || control.isInactive) return;
  preview.value = value;
}

function handlePointerLeave(): void {
  preview.value = null;
}

const root = useTemplateRef<HTMLDivElement>('root');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

/** The rendered group. */
defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    :key="formResetRevision"
    :id="rootId"
    :role="control.isReadOnly ? 'img' : 'radiogroup'"
    :aria-label="ariaLabel"
    :aria-labelledby="labelledBy"
    :aria-describedby="control.describedBy"
    :aria-invalid="(!control.isReadOnly && control.isInvalid) || undefined"
    :aria-required="(!control.isReadOnly && control.isRequired) || undefined"
    :aria-disabled="control.isDisabled || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    @pointerleave="handlePointerLeave"
  >
    <span
      v-for="mark in markCount"
      :key="mark"
      :class="RatingMarkClass"
      :data-fill="fillOf(mark) === 1 ? 'full' : fillOf(mark) > 0 ? 'partial' : 'empty'"
    >
      <Icon :icon="props.icon ?? Star" :size="RatingIconSize[props.size]" class="text-muted-foreground/40" />
      <span
        class="pointer-events-none absolute inset-y-0 start-0 overflow-hidden"
        :style="{ width: `${fillOf(mark) * 100}%` }"
      >
        <Icon
          :icon="props.icon ?? Star"
          :size="RatingIconSize[props.size]"
          :class="cn('fill-current', RatingToneClass[props.tone])"
        />
      </span>
      <template v-if="!control.isReadOnly">
        <label
          v-for="(value, part) in valuesOf(mark)"
          :key="value"
          :class="
            cn(
              'absolute inset-y-0',
              valuesOf(mark).length === 1 ? 'inset-x-0' : part === 0 ? 'start-0 w-1/2' : 'end-0 w-1/2',
              control.isDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
            )
          "
          @pointermove="handlePointerMove($event, value)"
          @click="handlePress($event, value)"
        >
          <input
            type="radio"
            class="sr-only"
            :name="groupName"
            :value="value"
            :checked="current === value"
            :disabled="control.isDisabled"
            :required="control.isRequired"
            :aria-label="valueText(value)"
            :form="control.formId"
            @change="handleChange(value)"
            @keydown="handleKeydown"
          />
        </label>
      </template>
    </span>
    <!-- A read-only rating has no radios to submit, so its value goes through a hidden input. -->
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="control.isReadOnly && current !== null ? props.name : undefined"
      :value="String(current)"
    />
  </div>
</template>
