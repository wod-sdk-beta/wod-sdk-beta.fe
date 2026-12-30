<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import { DaysPerWeek } from '../../../foundation/datetime/TimeUnits';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import { EventCalendarViewerView, type EventCalendarViewerEvent } from './EventCalendarViewerTypes';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the calendar viewer. */
export interface EventCalendarViewerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The events to show, as absolute instants. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;

  /** The visible range mode, controlled; the `v-model:view` target. */
  readonly view?: EventCalendarViewerView;

  /** The initial view when uncontrolled. Default `month`. */
  readonly defaultView?: EventCalendarViewerView;

  /** The focused instant, controlled; its day and zone drive the views. The `v-model:date` target. */
  readonly date?: Temporal.ZonedDateTime;

  /** The initial focused instant when uncontrolled. Default now. */
  readonly defaultDate?: Temporal.ZonedDateTime;

  /** The first weekday of a week. Default the locale's: Sunday for `en`, Monday for `ru` and `uz`. */
  readonly weekStartsOn?: Weekday;

  /** The first and last hour of the week and day grids. Default `[0, 24]`. */
  readonly hourRange?: readonly [number, number];

  /** The views the switcher offers, always in canonical order. Default every view. */
  readonly views?: ReadonlyArray<EventCalendarViewerView>;
}

/** @internal How far Previous and Next move the focused date in each view. */
const PeriodStep = {
  [EventCalendarViewerView.Year]: { years: 1 },
  [EventCalendarViewerView.Month]: { months: 1 },
  [EventCalendarViewerView.Week]: { days: DaysPerWeek },
  [EventCalendarViewerView.Day]: { days: 1 },
  [EventCalendarViewerView.Agenda]: { days: 1 },
} satisfies Record<EventCalendarViewerView, Temporal.DurationLike>;

/** The date formats of the period title. */
const TitleFormat = {
  Year: { year: 'numeric' },
  Day: { day: 'numeric' },
  MonthDay: { month: 'short', day: 'numeric' },
  MonthDayYear: { month: 'short', day: 'numeric', year: 'numeric' },
  ShortWeekday: { weekday: 'short', month: 'short', day: 'numeric' },
  LongDay: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { addDays, nowZoned } from '../../../foundation/datetime/TemporalExtensions';
import { weekStartOf } from '../../../foundation/datetime/WeekStart';
import { useHasSlot } from '../../../foundation/dom';
import { formatDay, formatMonthYear, useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { Size, Tone, useRootAttrs } from '../../../foundation/styles';
import { ToggleGroup, ToggleGroupVariant } from '../../forms/toggleGroup';
import { ToggleInput } from '../../forms/toggleInput';
import { useToday } from '../../../foundation/datetime/hooks/UseMinuteClock';
import AgendaView from './AgendaView.vue';
import MonthView from './MonthView.vue';
import TimeGridView from './TimeGridView.vue';
import YearView from './YearView.vue';
import { EventCalendarViewerViews, offeredViews, startOfWeek } from './EventCalendarViewerTypes';
import { useIsPhone } from './UseIsPhone';
import { EventCalendarViewerClass, calendarHeaderClass, calendarSwitcherClass } from './EventCalendarViewer.variants';

/** Renders a calendar in day, week, month, year or agenda view under a header of period controls. */
defineOptions({ name: 'EventCalendarViewer', inheritAttrs: false });

const props = withDefaults(defineProps<EventCalendarViewerProps>(), {
  // A default keeps an absent or not yet loaded value out of the spread below, which would throw.
  events: () => [],
  view: undefined,
  defaultView: EventCalendarViewerView.Month,
  date: undefined,
  defaultDate: undefined,
  weekStartsOn: undefined,
  hourRange: () => [0, 24],
  views: () => [...EventCalendarViewerViews],
});

const emit = defineEmits<{
  /** Fires when the reader switches view. */
  'update:view': [view: EventCalendarViewerView];
  /** Fires when the focused date moves. */
  'update:date': [date: Temporal.ZonedDateTime];
  /** Fires when the reader clicks an event, with that event. */
  'event-click': [event: EventCalendarViewerEvent];
  /** Fires when the reader clicks an empty slot, with the day and, in the time grid, the hour. */
  'slot-click': [day: Temporal.PlainDate, hour?: number];
}>();

defineSlots<{
  /** Extra header controls between the title and the view switcher; renders only when filled. */
  toolbarExtra?(): unknown;
}>();

const locale = useLocale();
const isPhone = useIsPhone();
const { classes, rest } = useRootAttrs(() => EventCalendarViewerClass.Root);
const root = useTemplateRef<HTMLDivElement>('root');

const { value: currentView, setValue: setCurrentView } = useControlled<EventCalendarViewerView>({
  controlled: () => props.view,
  default: () => props.defaultView,
  onChange: (next) => emit('update:view', next),
});

const { value: currentDate, setValue: setCurrentDate } = useControlled<Temporal.ZonedDateTime>({
  controlled: () => props.date,
  default: () => props.defaultDate ?? nowZoned(),
  onChange: (next) => emit('update:date', next),
});

const hasToolbarExtra = useHasSlot('toolbarExtra');

const switcherViews = computed(() => offeredViews(props.views));

/** The view shown: an unoffered current view gives way to the first offered one, without reporting a change. */
const activeView = computed(() =>
  switcherViews.value.includes(currentView.value) ? currentView.value : switcherViews.value[0]!,
);

/** The day the view is anchored on, in the focused instant's zone. */
const focusDay = computed(() => currentDate.value.toPlainDate());

const timeZone = computed(() => currentDate.value.timeZoneId);
const firstWeekday = computed(() => props.weekStartsOn ?? weekStartOf(locale.locale.value));
const weekFirstDay = computed(() => startOfWeek(focusDay.value, firstWeekday.value));

/** Today in the calendar's zone. */
const today = useToday(() => timeZone.value);

/** `today` in the focused day's calendar, which every view compares its days against. */
const todayDay = computed(() => today.value.withCalendar(focusDay.value.calendarId));

const isShowingCurrentPeriod = computed(() => {
  const day = focusDay.value;
  const current = todayDay.value;
  switch (activeView.value) {
    case EventCalendarViewerView.Year:
      return day.year === current.year;
    case EventCalendarViewerView.Month:
      return day.year === current.year && day.monthCode === current.monthCode;
    case EventCalendarViewerView.Week:
      return weekFirstDay.value.equals(startOfWeek(current, firstWeekday.value));
    default:
      return day.equals(current);
  }
});

const sortedEvents = computed(() => [...props.events].sort((a, b) => Temporal.ZonedDateTime.compare(a.start, b.start)));

/** The period title; below `sm` it shortens so it fits the two-line phone toolbar. */
const title = computed(() => {
  const day = focusDay.value;
  const name = locale.locale.value;
  switch (activeView.value) {
    case EventCalendarViewerView.Year:
      return day.toLocaleString(name, TitleFormat.Year);
    case EventCalendarViewerView.Month:
      return formatMonthYear(day, name);
    case EventCalendarViewerView.Week:
      return weekTitle(name);
    case EventCalendarViewerView.Day:
      return formatDay(day, name, isPhone.value ? TitleFormat.ShortWeekday : TitleFormat.LongDay);
    case EventCalendarViewerView.Agenda: {
      const date = formatDay(day, name, TitleFormat.MonthDay);
      return isPhone.value
        ? locale.t('EventCalendarViewer.fromDate', { date }, 'From {date}')
        : locale.t('EventCalendarViewer.upcomingFrom', { date }, 'Upcoming from {date}');
    }
  }
  return '';
});

/** Writes the week's first and last day, with the year from `sm` up. */
function weekTitle(name: string): string {
  const first = weekFirstDay.value;
  const last = addDays(first, DaysPerWeek - 1);
  if (!isPhone.value) {
    return `${formatDay(first, name, TitleFormat.MonthDay)} – ${formatDay(last, name, TitleFormat.MonthDayYear)}`;
  }
  const isOneMonth = first.month === last.month && first.year === last.year;
  const end = formatDay(last, name, isOneMonth ? TitleFormat.Day : TitleFormat.MonthDay);
  return `${formatDay(first, name, TitleFormat.MonthDay)} – ${end}`;
}

/** Moves the focused date one period of the shown view, back or forward. */
function shift(sign: 1 | -1): void {
  const step = PeriodStep[activeView.value];
  setCurrentDate(sign > 0 ? currentDate.value.add(step) : currentDate.value.subtract(step));
}

function goToday(): void {
  setCurrentDate(nowZoned().withTimeZone(timeZone.value).withCalendar(focusDay.value.calendarId));
}

function setView(next: EventCalendarViewerView | ReadonlyArray<string> | null): void {
  if (typeof next === 'string') setCurrentView(next);
}

/* A year-view month or day opens that view and keeps the time and zone; an unoffered view is not entered. */
function openMonth(month: Temporal.PlainDate): void {
  setCurrentDate(currentDate.value.with({ year: month.year, month: month.month, day: 1 }));
  if (switcherViews.value.includes(EventCalendarViewerView.Month)) setView(EventCalendarViewerView.Month);
}

function openDay(day: Temporal.PlainDate): void {
  setCurrentDate(currentDate.value.with({ year: day.year, month: day.month, day: day.day }));
  if (switcherViews.value.includes(EventCalendarViewerView.Day)) setView(EventCalendarViewerView.Day);
  emit('slot-click', day);
}

defineExpose({ el: root });
</script>

<template>
  <div ref="root" v-bind="rest" :class="classes">
    <!-- Header: below `sm`, or `lg` with a filled `toolbarExtra`, the switcher wraps to its own row. -->
    <div :class="calendarHeaderClass(hasToolbarExtra)">
      <button type="button" :disabled="isShowingCurrentPeriod" :class="EventCalendarViewerClass.Today" @click="goToday">
        {{ locale.t('EventCalendarViewer.today', undefined, 'Today') }}
      </button>
      <div
        data-calendar-period=""
        class="flex min-w-0 flex-1 items-center min-[360px]:gap-1 max-sm:rounded-md max-sm:bg-card sm:flex-[0_1_auto]"
      >
        <button
          type="button"
          :aria-label="locale.t('EventCalendarViewer.previous', undefined, 'Previous')"
          :class="EventCalendarViewerClass.Step"
          @click="shift(-1)"
        >
          <Icon :icon="ChevronLeft" :size="16" class="rtl:-scale-x-100" />
        </button>
        <h3 class="min-w-0 flex-1 truncate text-center text-sm font-semibold sm:text-base" :title="title">
          {{ title }}
        </h3>
        <button
          type="button"
          :aria-label="locale.t('EventCalendarViewer.next', undefined, 'Next')"
          :class="EventCalendarViewerClass.Step"
          @click="shift(1)"
        >
          <Icon :icon="ChevronRight" :size="16" class="rtl:-scale-x-100" />
        </button>
      </div>
      <!-- `lg:contents` drops the wrapper's box, so from `lg` the controls share the header row. -->
      <div v-if="hasToolbarExtra" class="flex w-full items-center gap-2 lg:contents">
        <slot name="toolbarExtra" />
      </div>
      <ToggleGroup
        v-if="switcherViews.length > 1"
        :variant="ToggleGroupVariant.Segmented"
        :model-value="activeView"
        :aria-label="locale.t('EventCalendarViewer.view', undefined, 'View')"
        :class="calendarSwitcherClass(hasToolbarExtra)"
        @update:model-value="setView"
      >
        <ToggleInput
          v-for="v in switcherViews"
          :key="v"
          :value="v"
          :size="Size.Sm"
          :tone="Tone.Neutral"
          :class="EventCalendarViewerClass.View"
        >
          <span class="truncate">{{ locale.t('EventCalendarViewer.' + v, undefined, v) }}</span>
        </ToggleInput>
      </ToggleGroup>
    </div>
    <!-- Body -->
    <div class="flex-1 overflow-auto" style="min-height: 0">
      <MonthView
        v-if="activeView === EventCalendarViewerView.Month"
        :focus-day="focusDay"
        :today="todayDay"
        :time-zone="timeZone"
        :events="sortedEvents"
        :week-starts-on="firstWeekday"
        @event-click="emit('event-click', $event)"
        @slot-click="(day, hour) => emit('slot-click', day, hour)"
      />
      <TimeGridView
        v-else-if="activeView === EventCalendarViewerView.Week"
        :today="todayDay"
        :time-zone="timeZone"
        :events="sortedEvents"
        :days="DaysPerWeek"
        :first-day="weekFirstDay"
        :hour-range="hourRange"
        @event-click="emit('event-click', $event)"
        @slot-click="(day, hour) => emit('slot-click', day, hour)"
      />
      <TimeGridView
        v-else-if="activeView === EventCalendarViewerView.Day"
        :today="todayDay"
        :time-zone="timeZone"
        :events="sortedEvents"
        :days="1"
        :first-day="focusDay"
        :hour-range="hourRange"
        @event-click="emit('event-click', $event)"
        @slot-click="(day, hour) => emit('slot-click', day, hour)"
      />
      <YearView
        v-else-if="activeView === EventCalendarViewerView.Year"
        :focus-day="focusDay"
        :today="todayDay"
        :time-zone="timeZone"
        :events="sortedEvents"
        :week-starts-on="firstWeekday"
        @month-click="openMonth"
        @day-click="openDay"
      />
      <AgendaView
        v-else
        :focus-day="focusDay"
        :today="todayDay"
        :time-zone="timeZone"
        :events="sortedEvents"
        @event-click="emit('event-click', $event)"
      />
    </div>
  </div>
</template>
