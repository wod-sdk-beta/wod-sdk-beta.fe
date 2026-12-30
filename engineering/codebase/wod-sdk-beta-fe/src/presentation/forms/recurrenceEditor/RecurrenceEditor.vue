<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import { RecurrenceEndMode, RecurrenceFreq, RecurrenceWeekday, type RecurrenceRule } from './RecurrenceRule';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the recurrence editor. */
export interface RecurrenceEditorProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The rule, controlled. The `v-model` binding target. */
  readonly modelValue?: RecurrenceRule;

  /** The initial rule when uncontrolled. Default every Monday. */
  readonly defaultValue?: RecurrenceRule;

  /** The anchor date the rule is counted from. Default today. */
  readonly from?: Temporal.PlainDate;

  /** How many occurrences the preview lists. Default `5`. */
  readonly previewCount?: number;

  /** The first weekday of the day buttons and the calendar. Default the locale's: Sunday for `en`, Monday for `ru`. */
  readonly weekStartsOn?: Weekday;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the rule but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The name the form submits the `RRULE:` line under. */
  readonly name?: string;

  /** The editor's id. Default the surrounding field's. */
  readonly id?: string;
}

/** The highest interval the editor takes. */
const MaxInterval = 999;

/** The last day a month can have. */
const MaxMonthDay = 31;

/** The occurrences a rule starts with once it ends by count. */
const DefaultCount = 10;

/** The months between the anchor and the end date a rule starts with once it ends by date. */
const DefaultUntilMonths = 6;

/** The rule an uncontrolled editor starts with. */
const DefaultRule: RecurrenceRule = {
  freq: RecurrenceFreq.Weekly,
  interval: 1,
  byDay: [RecurrenceWeekday.Monday],
};

/** Defines a counted word: the message key, and the English text, of one thing and of several. */
interface CountedWord {
  readonly one: string;
  readonly many: string;
}

/** Contains the frequencies in display order, with the word of their period. */
const FreqUnits: ReadonlyArray<CountedWord & { readonly freq: RecurrenceFreq }> = [
  { freq: RecurrenceFreq.Daily, one: 'day', many: 'days' },
  { freq: RecurrenceFreq.Weekly, one: 'week', many: 'weeks' },
  { freq: RecurrenceFreq.Monthly, one: 'month', many: 'months' },
  { freq: RecurrenceFreq.Yearly, one: 'year', many: 'years' },
];

/** The parts of a rule typed as a number. */
type NumberPart = keyof Pick<RecurrenceRule, 'interval' | 'byMonthDay' | 'count'>;

/** The word after the number of occurrences. */
const OccurrenceWord: CountedWord = { one: 'occurrence', many: 'occurrences' };
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { addMonths, today } from '../../../foundation/datetime/TemporalExtensions';
import { weekColumnOf, weekStartOf } from '../../../foundation/datetime/WeekStart';
import { ButtonType } from '../../../foundation/dom';
import { DateNameStyle, formatDay, useLocale, weekdayName } from '../../../foundation/i18n';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { useId } from '../../../foundation/identifiers';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { cn, Size, useRootAttrs } from '../../../foundation/styles';
import DatePicker from '../datePicker/DatePicker.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import { inputBaseVariants } from '../InputStyles';
import RadioInput from '../radioInput/RadioInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { TriggerDateFormat } from '../TriggerDateFormat';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { recurrenceEditorVariants, recurrenceWeekdayVariants } from './RecurrenceEditor.variants';
import { RecurrenceExtensions } from './RecurrenceExtensions';

/** Renders the form of a repeating schedule: frequency, interval, days and end, with the next dates it lands on. */
defineOptions({ name: 'RecurrenceEditor', inheritAttrs: false });

const props = withDefaults(defineProps<RecurrenceEditorProps>(), {
  from: () => today(),
  previewCount: 5,
  modelValue: undefined,
  defaultValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader changes the frequency, interval, days or end. The `v-model` half. */
  'update:modelValue': [rule: RecurrenceRule];
}>();

const uid = useId('recurrence');
const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');
const formInput = useTemplateRef<FormElementHandle>('formInput');

const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });
const { classes } = useRootAttrs(() => recurrenceEditorVariants({ isDisabled: control.isDisabled }));

const controlled = useControlled<RecurrenceRule>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? DefaultRule,
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

/** The rule on screen: a monthly rule that names no day repeats on the anchor's. */
const rule = computed<RecurrenceRule>(() => {
  const value = controlled.value.value;
  const isDayMissing = value.freq === RecurrenceFreq.Monthly && !value.byMonthDay;
  return isDayMissing ? { ...value, byMonthDay: props.from.day } : value;
});

const occurrences = computed(() => RecurrenceExtensions.occurrences(rule.value, props.from, props.previewCount));

const endMode = computed<RecurrenceEndMode>(() => {
  if (rule.value.count) return RecurrenceEndMode.Count;
  return rule.value.until ? RecurrenceEndMode.Until : RecurrenceEndMode.Never;
});

const freqOptions = computed(() =>
  FreqUnits.map((unit) => ({ freq: unit.freq, label: counted(unit, rule.value.interval) })),
);

/** The weekdays in the order of a week here, with the ISO number that names each. */
const weekdayOrder = computed(() => {
  const start = props.weekStartsOn ?? weekStartOf(locale.locale.value);
  return RecurrenceExtensions.IsoWeekdays.map((weekday, index) => ({ weekday, isoDay: index + 1 })).sort(
    (a, b) => weekColumnOf(a.isoDay, start) - weekColumnOf(b.isoDay, start),
  );
});

const weekdays = computed(() => {
  const language = locale.locale.value;
  const words = weekdayOrder.value.map(({ isoDay }) => weekdayName(isoDay, language, DateNameStyle.Short));
  const letters = words.map((word) => word.slice(0, 2));
  // Two letters tell the days apart in most languages; where they do not, the short name stays whole.
  const labels = new Set(letters).size === letters.length ? letters : words;
  return weekdayOrder.value.map(({ weekday, isoDay }, index) => ({
    weekday,
    label: labels[index]!,
    name: weekdayName(isoDay, language),
    isChecked: rule.value.byDay?.includes(weekday) ?? false,
  }));
});

/** Writes a word in the form a number gives it. */
function counted({ one, many }: CountedWord, count: number): string {
  return translateCount(locale, count, undefined, {
    one: [`RecurrenceEditor.${one}`, one],
    many: [`RecurrenceEditor.${many}`, many],
  });
}

/** Requests the rule with some of its parts replaced, unless the editor is locked or nothing in them is new. */
function update(patch: Partial<RecurrenceRule>): void {
  const isSame = Object.entries(patch).every(([part, next]) =>
    Object.is(rule.value[part as keyof RecurrenceRule], next),
  );
  if (!control.isInactive && !isSame) controlled.setValue({ ...rule.value, ...patch });
}

/** Takes the whole number typed in a box, inside the bounds; an emptied box waits for the number that follows. */
function onNumberInput(event: Event, part: NumberPart, max = Infinity): void {
  const { value } = event.target as HTMLInputElement;
  if (value !== '') update({ [part]: NumberExtensions.clamp(Math.trunc(Number(value)) || 1, 1, max) });
}

/** Shows the rule's own number in a box the reader leaves empty or half typed. */
function onNumberBlur(event: Event, value: number | undefined): void {
  (event.target as HTMLInputElement).value = String(value ?? '');
}

/** Switches the frequency, dropping the days that belong to another one. */
function setFreq(freq: RecurrenceFreq): void {
  if (freq === rule.value.freq) return;
  update({
    freq,
    byDay: undefined,
    byMonthDay: freq === RecurrenceFreq.Monthly ? props.from.day : undefined,
  });
}

function toggleWeekday(weekday: RecurrenceWeekday): void {
  const byDay = rule.value.byDay ?? [];
  update({ byDay: byDay.includes(weekday) ? byDay.filter((day) => day !== weekday) : [...byDay, weekday] });
}

/** Switches how the rule ends, seeding the end it did not have. */
function setEndMode(mode: RecurrenceEndMode): void {
  update({
    count: mode === RecurrenceEndMode.Count ? (rule.value.count ?? DefaultCount) : undefined,
    until: mode === RecurrenceEndMode.Until ? addMonths(props.from, DefaultUntilMonths) : null,
  });
}

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div :key="formResetRevision" ref="el" v-bind="control.groupAttrs" :class="classes">
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <label :for="`${uid}-interval`" class="text-muted-foreground">
        {{ locale.t('RecurrenceEditor.every', undefined, 'Every') }}
      </label>
      <input
        :id="`${uid}-interval`"
        type="number"
        :min="1"
        :max="MaxInterval"
        :value="rule.interval"
        :disabled="control.isDisabled"
        :readonly="control.isReadOnly"
        :class="cn(inputBaseVariants({ size: Size.Sm }), 'w-16')"
        @input="onNumberInput($event, 'interval', MaxInterval)"
        @blur="onNumberBlur($event, rule.interval)"
      />
      <select
        :aria-label="locale.t('RecurrenceEditor.frequency', undefined, 'Frequency')"
        :value="rule.freq"
        :disabled="control.isInactive"
        :class="cn(inputBaseVariants({ size: Size.Sm }), 'w-32')"
        @change="setFreq(($event.target as HTMLSelectElement).value as RecurrenceFreq)"
      >
        <option v-for="option in freqOptions" :key="option.freq" :value="option.freq">{{ option.label }}</option>
      </select>
    </div>

    <div v-if="rule.freq === RecurrenceFreq.Weekly" class="flex items-center gap-2 text-sm">
      <span class="text-muted-foreground">{{ locale.t('RecurrenceEditor.on', undefined, 'On') }}</span>
      <div
        role="group"
        :aria-label="locale.t('RecurrenceEditor.daysOfWeek', undefined, 'Days of week')"
        class="flex flex-wrap gap-1"
      >
        <button
          v-for="day in weekdays"
          :key="day.weekday"
          :type="ButtonType.Button"
          role="checkbox"
          :aria-checked="day.isChecked"
          :aria-label="day.name"
          :disabled="control.isInactive"
          :class="recurrenceWeekdayVariants({ isChecked: day.isChecked })"
          @click="toggleWeekday(day.weekday)"
        >
          {{ day.label }}
        </button>
      </div>
    </div>

    <div v-if="rule.freq === RecurrenceFreq.Monthly" class="flex items-center gap-2 text-sm">
      <label :for="`${uid}-month-day`" class="text-muted-foreground">
        {{ locale.t('RecurrenceEditor.onDay', undefined, 'On day') }}
      </label>
      <input
        :id="`${uid}-month-day`"
        type="number"
        :min="1"
        :max="MaxMonthDay"
        :value="rule.byMonthDay"
        :disabled="control.isDisabled"
        :readonly="control.isReadOnly"
        :class="cn(inputBaseVariants({ size: Size.Sm }), 'w-20')"
        @input="onNumberInput($event, 'byMonthDay', MaxMonthDay)"
        @blur="onNumberBlur($event, rule.byMonthDay)"
      />
      <span class="text-muted-foreground">
        {{ locale.t('RecurrenceEditor.ofTheMonth', undefined, 'of the month') }}
      </span>
    </div>

    <!-- `form=""` keeps the radios out of the caller's form: the rule submits as one text. -->
    <div
      role="radiogroup"
      :aria-label="locale.t('RecurrenceEditor.endMode', undefined, 'End mode')"
      class="flex flex-col gap-2 text-sm"
    >
      <label :for="`${uid}-end-never`" class="flex items-center gap-2">
        <RadioInput
          :id="`${uid}-end-never`"
          :size="Size.Sm"
          :name="`${uid}-end`"
          form=""
          :model-value="endMode === RecurrenceEndMode.Never"
          :is-disabled="control.isInactive"
          @update:model-value="setEndMode(RecurrenceEndMode.Never)"
        />
        {{ locale.t('RecurrenceEditor.never', undefined, 'Never') }}
      </label>
      <label :for="`${uid}-end-count`" class="flex items-center gap-2">
        <RadioInput
          :id="`${uid}-end-count`"
          :size="Size.Sm"
          :name="`${uid}-end`"
          form=""
          :model-value="endMode === RecurrenceEndMode.Count"
          :is-disabled="control.isInactive"
          @update:model-value="setEndMode(RecurrenceEndMode.Count)"
        />
        {{ locale.t('RecurrenceEditor.after', undefined, 'After') }}
        <input
          type="number"
          :aria-label="locale.t('RecurrenceEditor.occurrenceCount', undefined, 'Occurrence count')"
          :min="1"
          :value="rule.count ?? ''"
          :disabled="control.isInactive || endMode !== RecurrenceEndMode.Count"
          :class="cn(inputBaseVariants({ size: Size.Sm }), 'w-20')"
          @input="onNumberInput($event, 'count')"
          @blur="onNumberBlur($event, rule.count)"
        />
        {{ counted(OccurrenceWord, rule.count ?? DefaultCount) }}
      </label>
      <!-- The end date sits beside the label: a button inside a label hands its click to the radio. -->
      <div class="flex items-center gap-2">
        <label :for="`${uid}-end-until`" class="flex items-center gap-2">
          <RadioInput
            :id="`${uid}-end-until`"
            :size="Size.Sm"
            :name="`${uid}-end`"
            form=""
            :model-value="endMode === RecurrenceEndMode.Until"
            :is-disabled="control.isInactive"
            @update:model-value="setEndMode(RecurrenceEndMode.Until)"
          />
          {{ locale.t('RecurrenceEditor.onDate', undefined, 'On') }}
        </label>
        <DatePicker
          :id="`${uid}-end-date`"
          :size="Size.Sm"
          :aria-label="locale.t('RecurrenceEditor.endDate', undefined, 'End date')"
          class="w-44"
          :placeholder="locale.t('RecurrenceEditor.pickADate', undefined, 'Pick a date')"
          :model-value="rule.until ?? null"
          :week-starts-on="props.weekStartsOn"
          :is-disabled="control.isInactive || endMode !== RecurrenceEndMode.Until"
          @update:model-value="update({ until: $event, count: undefined })"
        />
      </div>
    </div>

    <div class="rounded-md bg-muted/40 p-3 text-xs">
      <div class="mb-1 font-medium text-muted-foreground">
        {{ locale.t('RecurrenceEditor.nextOccurrences', undefined, 'Next occurrences') }}
      </div>
      <ul aria-live="polite" class="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3">
        <li v-for="date in occurrences" :key="date.toString()" class="text-foreground tabular-nums">
          {{ formatDay(date, locale.locale.value, TriggerDateFormat) }}
        </li>
      </ul>
    </div>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name"
      :value="RecurrenceExtensions.toRrule(rule)"
    />
  </div>
</template>
