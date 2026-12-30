<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the IANA time-zone picker. */
export interface TimezonePickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The IANA zone id, controlled. The `v-model` binding target; `null` selects nothing. */
  readonly modelValue?: string | null;

  /** The initial zone id when uncontrolled. */
  readonly defaultValue?: string | null;

  /** The zone ids to offer. Default every zone the runtime supports, plus `UTC`. */
  readonly timeZones?: ReadonlyArray<string>;

  /** The instant whose UTC offsets label and order the zones. Default the moment the picker mounted. */
  readonly referenceInstant?: Temporal.Instant;

  /** The trigger text with no zone picked. Default `"Pick a time zone"`, localized. */
  readonly placeholder?: string;

  /** The search input placeholder. Default `"Search time zones…"`, localized. */
  readonly searchPlaceholder?: string;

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

  /** Whether a × button over the closed control sets the value back to `null`. Default `false`. */
  readonly isClearable?: boolean;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** The hidden input name submitted with the form. */
  readonly name?: string;
}

const MsPerHour = 3_600_000;

/** Matches the offset of a `longOffset` name, such as `GMT+05:30`; plain `GMT` has none. */
const OffsetRegex = /GMT([+-])(\d{2}):(\d{2})/;

/** Contains the offsets already read, keyed by zone and hour: reading one builds a formatter. */
const OffsetCache = new Map<string, number>();

/** Returns every zone the runtime supports, with `UTC` first. */
function supportedTimeZones(): ReadonlyArray<string> {
  const listed = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  return ['UTC', ...listed.filter((zone) => zone !== 'UTC')];
}

/** Returns the zone's UTC offset in minutes at an instant, or `null` for a zone the runtime rejects. */
function offsetMinutesOf(zone: string, at: number): number | null {
  const cacheKey = `${zone}@${Math.floor(at / MsPerHour)}`;
  const cached = OffsetCache.get(cacheKey);
  if (cached !== undefined) return cached;
  try {
    const text =
      new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
        .formatToParts(at)
        .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT';
    const match = OffsetRegex.exec(text);
    const minutes = match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;
    OffsetCache.set(cacheKey, minutes);
    return minutes;
  } catch {
    return null;
  }
}

/** Formats an offset as `GMT+05:30`. */
function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const absolute = Math.abs(minutes);
  return `GMT${sign}${String(Math.floor(absolute / 60)).padStart(2, '0')}:${String(absolute % 60).padStart(2, '0')}`;
}

/** Returns a zone's text, such as `Asia/Kolkata (GMT+05:30)`. */
const labelWith = (zone: string, offset: number): string => `${zone.replaceAll('_', ' ')} (${formatOffset(offset)})`;
</script>

<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import type { PickerOption } from '../PickerOption';
import SelectPicker from '../selectPicker/SelectPicker.vue';

/** Renders a searchable picker of IANA time zones, labelled with their UTC offset and ordered west to east. */
defineOptions({ name: 'TimezonePicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<TimezonePickerProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  isClearable: false,
});
const props = useLocaleDefaults(componentProps, 'TimezonePicker', {
  placeholder: 'Pick a time zone',
  searchPlaceholder: 'Search time zones…',
});

const emit = defineEmits<{
  /** Fires when the reader picks a zone, or clears it to `null`: the `v-model` half. */
  'update:modelValue': [zone: string | null];
}>();

/** The mount moment, fixed so the labels never shift while the list is open. */
const mountedAt = Date.now();

/** The instant offsets are read at. */
const readAt = computed(() => props.referenceInstant?.epochMilliseconds ?? mountedAt);

/** Whether the zones are wanted. Labelling them all takes tens of milliseconds, so a page load does not pay for it. */
const isWanted = shallowRef(false);

/** Every offered zone, ordered west to east and then by name; none before the control is first focused or opened. */
const options = computed<ReadonlyArray<PickerOption<string>>>(() => {
  if (!isWanted.value) return [];
  return [...new Set(props.timeZones ?? supportedTimeZones())]
    .flatMap((zone) => {
      const offset = offsetMinutesOf(zone, readAt.value);
      return offset === null ? [] : [{ value: zone, label: labelWith(zone, offset), offset }];
    })
    .sort((left, right) => left.offset - right.offset || left.value.localeCompare(right.value));
});

/** Labels the picked zone before the others are wanted, or outside `timeZones`. */
function labelOf(zone: string): string | null {
  const offset = offsetMinutesOf(zone, readAt.value);
  return offset === null ? null : labelWith(zone, offset);
}
</script>

<template>
  <SelectPicker
    v-bind="$attrs"
    :model-value="props.modelValue"
    :default-value="props.defaultValue"
    :options="options"
    :get-option-label="labelOf"
    :placeholder="props.placeholder"
    :size="props.size"
    :name="props.name"
    :is-disabled="props.isDisabled"
    :is-read-only="props.isReadOnly"
    :is-required="props.isRequired"
    :is-invalid="props.isInvalid"
    :is-clearable="props.isClearable"
    :clear-label="props.clearLabel"
    is-searchable
    :search-placeholder="props.searchPlaceholder"
    @focus="isWanted = true"
    @update:open="isWanted = true"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
