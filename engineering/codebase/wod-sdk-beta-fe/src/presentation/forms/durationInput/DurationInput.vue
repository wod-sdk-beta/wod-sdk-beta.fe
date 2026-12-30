<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines a unit a duration field can edit. */
export const DurationUnit = {
  /** Refers to whole days of 24 hours. */
  Days: 'days',
  /** Refers to hours. */
  Hours: 'hours',
  /** Refers to minutes. */
  Minutes: 'minutes',
  /** Refers to seconds. */
  Seconds: 'seconds',
} as const;

export type DurationUnit = (typeof DurationUnit)[keyof typeof DurationUnit];

/** Defines props for the segmented duration field. */
export interface DurationInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The duration, controlled. The `v-model` binding target; `null` is empty. */
  readonly modelValue?: Temporal.Duration | null;

  /** The initial duration when uncontrolled. */
  readonly defaultValue?: Temporal.Duration | null;

  /** The units to edit, one segment each, ordered largest first. Default hours and minutes. */
  readonly units?: ReadonlyArray<DurationUnit>;

  /** The control size. */
  readonly size?: InputSize;

  /** The first segment's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Marks the first segment required. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The hidden input name; the duration ships as ISO 8601 (`PT1H30M`). */
  readonly name?: string;
}

/** @internal Every unit, largest first. */
const UnitOrder: ReadonlyArray<DurationUnit> = [
  DurationUnit.Days,
  DurationUnit.Hours,
  DurationUnit.Minutes,
  DurationUnit.Seconds,
];

/** @internal Seconds per unit. */
const UnitSeconds: Readonly<Record<DurationUnit, number>> = {
  [DurationUnit.Days]: 86_400,
  [DurationUnit.Hours]: 3_600,
  [DurationUnit.Minutes]: 60,
  [DurationUnit.Seconds]: 1,
};

/** @internal The singular `Intl` unit id per unit. */
const IntlUnit: Readonly<Record<DurationUnit, string>> = {
  [DurationUnit.Days]: 'day',
  [DurationUnit.Hours]: 'hour',
  [DurationUnit.Minutes]: 'minute',
  [DurationUnit.Seconds]: 'second',
};

/** @internal The most digits a segment accepts. */
const MaxDigits = 6;

/** @internal The duration's length in seconds, counting days as 24 hours and ignoring calendar units. */
function totalSeconds(duration: Temporal.Duration): number {
  return UnitOrder.reduce((sum, unit) => sum + duration[unit] * UnitSeconds[unit], 0);
}

/** @internal Splits a length across the shown units; the largest takes any size, smaller ones roll over. */
function splitSeconds(total: number, units: ReadonlyArray<DurationUnit>): Record<DurationUnit, number> {
  const parts: Record<DurationUnit, number> = { days: 0, hours: 0, minutes: 0, seconds: 0 };
  let remaining = Math.max(0, Math.floor(total));
  for (const unit of units) {
    parts[unit] = Math.floor(remaining / UnitSeconds[unit]);
    remaining -= parts[unit] * UnitSeconds[unit];
  }
  return parts;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { AriaAttribute, dataAttr, Key } from '../../../foundation/dom';
import { DateNameStyle, useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { frameRingVariants } from '../FrameRingStyles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { inputBaseVariants } from '../InputStyles';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { DurationInputSegmentClass } from './DurationInput.variants';

/** Renders a duration as one numeric segment per unit, balanced on blur and stepped with the arrow keys. */
defineOptions({ name: 'DurationInput', inheritAttrs: false });

const props = withDefaults(defineProps<DurationInputProps>(), {
  modelValue: undefined,
  defaultValue: null,
  units: () => [DurationUnit.Hours, DurationUnit.Minutes],
  size: undefined,
  id: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  name: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader types or steps a segment, always balanced. */
  'update:modelValue': [duration: Temporal.Duration | null];
}>();

const locale = useLocale();
const control = useFieldControl(props, {
  owned: ['form', AriaAttribute.Label, AriaAttribute.LabelledBy],
  hasReadOnlyHint: true,
});

const controlled = useControlled<Temporal.Duration | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

/** The shown units: known ones only, deduplicated, largest first. */
const shownUnits = computed<ReadonlyArray<DurationUnit>>(() => {
  const picked = UnitOrder.filter((unit) => props.units.includes(unit));
  return picked.length > 0 ? picked : [DurationUnit.Hours, DurationUnit.Minutes];
});

/** The reader's in-progress segment texts; they resync from the value on blur and on outside changes. */
const drafts = ref(draftsOf(value.value));

const { classes: groupClass } = useRootAttrs(() => [
  inputBaseVariants({ size: props.size, state: control.state }),
  frameRingVariants({ isInvalid: control.isInvalid, isReadOnly: control.isReadOnly }),
  'items-center gap-1',
  control.isDisabled && 'cursor-not-allowed opacity-60',
]);

/* An outside change resyncs the segments unless they already spell that length, so a typed `90` stays until blur. */
watch([value, shownUnits], () => {
  const next = value.value;
  if ((next === null ? null : totalSeconds(next)) !== draftSeconds()) resync();
});

const root = useTemplateRef<HTMLDivElement>('root');
const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, () => {
  controlled.reset();
  resync();
});

/** Builds a balanced duration over the shown units from a length in seconds. */
function durationOf(total: number): Temporal.Duration {
  const parts = splitSeconds(total, shownUnits.value);
  return Temporal.Duration.from(Object.fromEntries(shownUnits.value.map((unit) => [unit, parts[unit]])));
}

/** The segment texts for a duration, empty for `null`. */
function draftsOf(duration: Temporal.Duration | null): Record<DurationUnit, string> {
  const parts = splitSeconds(duration ? totalSeconds(duration) : 0, shownUnits.value);
  return Object.fromEntries(UnitOrder.map((unit) => [unit, duration ? String(parts[unit]) : ''])) as Record<
    DurationUnit,
    string
  >;
}

/** The length the drafts spell, or `null` when every shown segment is empty. */
function draftSeconds(): number | null {
  const texts = shownUnits.value.map((unit) => drafts.value[unit]);
  if (texts.every((text) => text === '')) return null;
  return shownUnits.value.reduce((sum, unit) => sum + Number(drafts.value[unit] || 0) * UnitSeconds[unit], 0);
}

function resync(): void {
  drafts.value = draftsOf(value.value);
}

function commit(total: number | null): void {
  controlled.setValue(total === null ? null : durationOf(total));
}

function onInput(unit: DurationUnit, event: Event): void {
  if (control.isInactive) return resync();
  const input = event.target as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(0, MaxDigits);
  if (input.value !== digits) input.value = digits;
  drafts.value = { ...drafts.value, [unit]: digits };
  const total = draftSeconds();
  const current = value.value === null ? null : totalSeconds(value.value);
  if (total !== current) commit(total);
}

function onKeydown(unit: DurationUnit, event: KeyboardEvent): void {
  if (event.key !== Key.ArrowUp && event.key !== Key.ArrowDown) return;
  event.preventDefault();
  if (control.isInactive) return;
  const step = (event.key === Key.ArrowUp ? 1 : -1) * (event.shiftKey ? 10 : 1) * UnitSeconds[unit];
  const current = value.value === null ? 0 : totalSeconds(value.value);
  const next = Math.max(0, current + step);
  if (value.value === null || next !== current) commit(next);
  resync();
}

/** The narrow unit suffix (`h`) or the long unit name (`hours`), localized. */
function unitText(unit: DurationUnit, style: DateNameStyle): string {
  const parts = new Intl.NumberFormat(locale.locale.value, {
    style: 'unit',
    unit: IntlUnit[unit],
    unitDisplay: style,
  }).formatToParts(style === DateNameStyle.Long ? 2 : 0);
  return parts.find((part) => part.type === 'unit')?.value ?? unit;
}

/** The rendered group. */
defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    role="group"
    :aria-label="control.ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-disabled="control.isDisabled || undefined"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-invalid="dataAttr(control.isInvalid)"
    :class="groupClass"
    v-bind="control.passthroughAttrs"
  >
    <template v-for="(unit, position) in shownUnits" :key="unit">
      <input
        :id="position === 0 ? control.id : undefined"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :spellcheck="false"
        :aria-label="unitText(unit, DateNameStyle.Long)"
        :aria-invalid="control.isInvalid || undefined"
        :aria-required="(position === 0 && control.isRequired) || undefined"
        :data-unit="unit"
        :value="drafts[unit]"
        placeholder="0"
        :disabled="control.isDisabled"
        :readonly="control.isReadOnly"
        :class="DurationInputSegmentClass"
        :style="{ width: `${Math.max(2, drafts[unit].length)}ch` }"
        @input="onInput(unit, $event)"
        @keydown="onKeydown(unit, $event)"
        @blur="resync"
      />
      <span class="me-1 text-muted-foreground last:me-0" aria-hidden="true">
        {{ unitText(unit, DateNameStyle.Narrow) }}
      </span>
    </template>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="value?.toString() ?? null" />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  </div>
</template>
