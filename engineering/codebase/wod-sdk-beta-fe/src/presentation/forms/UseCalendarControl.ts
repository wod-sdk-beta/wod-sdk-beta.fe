import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { Temporal } from 'temporal-polyfill';
import { isDateDisabled, startOfMonth, today } from '../../foundation/datetime/TemporalExtensions';
import { AriaAttribute } from '../../foundation/dom';
import { useFieldControl, type FieldControl } from './UseFieldControl';

/** Defines the props a calendar resolves; each flag needs an `undefined` default. */
export interface CalendarControlProps {
  readonly defaultMonth?: Temporal.PlainDate;
  readonly min?: Temporal.PlainDate | null;
  readonly max?: Temporal.PlainDate | null;
  readonly isDateDisabled?: (date: Temporal.PlainDate) => boolean;
  readonly isDisabled?: boolean;
  readonly isReadOnly?: boolean;
}

/** Defines what the month calendars share: their place in a `Field`, the month on view and the focused day. */
export interface CalendarControl {
  readonly control: FieldControl;

  /** Everything the calendar's root binds beside `class`: the field wiring and the caller's attributes. */
  readonly groupAttrs: ComputedRef<Record<string, unknown>>;

  readonly viewMonth: Ref<Temporal.PlainDate>;

  readonly focusedDate: Ref<Temporal.PlainDate>;

  /** Whether a day cannot be picked: the calendar is locked, or the day is out of bounds or refused. */
  readonly isDayDisabled: (date: Temporal.PlainDate) => boolean;
}

/** Wires a month calendar to its `Field` and opens it on `defaultMonth`, else the picked day, else today. */
export function useCalendarControl(
  props: CalendarControlProps,
  initialDate: Temporal.PlainDate | null,
): CalendarControl {
  const control = useFieldControl(props, {
    owned: ['form', AriaAttribute.Label],
    isHost: true,
    hasReadOnlyHint: true,
  });

  const groupAttrs = computed(() => ({
    /* A group only where something names or describes it. */
    role: control.field || control.readOnlyHintId ? 'group' : undefined,
    id: control.id,
    [AriaAttribute.LabelledBy]: control.field?.labelledBy,
    [AriaAttribute.DescribedBy]: control.describedBy,
    'data-invalid': control.isInvalid || undefined,
    ...control.passthroughAttrs,
  }));

  const viewMonth = ref(startOfMonth(props.defaultMonth ?? initialDate ?? today()));
  const focusedDate = ref(initialDate ?? today());

  function isDayDisabled(date: Temporal.PlainDate): boolean {
    const bounds = { min: props.min, max: props.max, isDisabled: props.isDateDisabled };
    return control.isInactive || isDateDisabled(date, bounds);
  }

  return { control, groupAttrs, viewMonth, focusedDate, isDayDisabled };
}
