<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Defines props for the week or day time grid. */
export interface TimeGridViewProps {
  /** Today in `timeZone`. */
  readonly today: Temporal.PlainDate;

  /** The zone events project into. */
  readonly timeZone: string;

  /** The events to draw, start ascending. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;

  /** How many day columns to draw. */
  readonly days: number;

  /** The day of the first column. */
  readonly firstDay: Temporal.PlainDate;

  /** The first and last hour of the grid. */
  readonly hourRange: readonly [number, number];
}

/** The fixed pixel height of one hour row. */
const HourPx = 48;

/** The pixel width of the hour gutter. */
const HourGutterPx = 56;

/** The narrowest a day column gets before the week turns into a list. */
const MinimumDayWidthPx = 120;

/** The most rows the all-day strip grows to before folding the rest behind "+N more". */
const MaxAllDayRows = 3;

/** The date format of a day's column header. */
const HeaderFormat: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric' };

/** The date format of a day's heading in the day list. */
const ListHeadingFormat: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'short', day: 'numeric' };
</script>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onScopeDispose,
  ref,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type StyleValue,
} from 'vue';
import { formatZonedTime } from '../../../foundation/datetime/TemporalExtensions';
import { MinutesPerHour } from '../../../foundation/datetime/TimeUnits';
import { formatDay, useLocale } from '../../../foundation/i18n';
import { useResizeObserver } from '../../../foundation/observers';
import { Density } from '../../../foundation/styles';
import { calendarHourRange, intersectsCalendarDay } from '../DayAxis';
import { colorBlockStyle, hourLabel } from '../TimeBlockStyles';
import { useMinuteClock } from '../../../foundation/datetime/hooks/UseMinuteClock';
import EventCalendarEventRow from './EventCalendarEventRow.vue';
import { EventCalendarEventExtensions } from './EventCalendarEventExtensions';
import { layoutCalendarEvents, type CalendarEventLayout } from './EventCalendarViewerLayout';
import { useIsPhone } from './UseIsPhone';
import {
  TimeGridViewClass,
  timeGridAllDayClass,
  timeGridBlockClass,
  timeGridHeaderClass,
  timeGridListHeadingClass,
} from './TimeGridView.variants';

/** Renders the week / day time grid of an `EventCalendarViewer`. Internal — never exported. */
defineOptions({ name: 'TimeGridView' });

const props = defineProps<TimeGridViewProps>();

const emit = defineEmits<{
  /** Fires when an event block is clicked. */
  'event-click': [event: EventCalendarViewerEvent];
  /** Fires when an empty hour cell is clicked. */
  'slot-click': [day: Temporal.PlainDate, hour?: number];
}>();

/** The height of one hour row. */
const HourStyle: StyleValue = { height: `${HourPx}px` };

const locale = useLocale();
const isPhone = useIsPhone();
const now = useMinuteClock();
const frame = useTemplateRef<HTMLElement>('frame');
const gridEl = useTemplateRef<HTMLDivElement>('gridEl');

const frameWidth = ref<number>();

/** The all-day pills each day has room for; a day not measured yet shows them all. */
const allDayVisible = ref<Record<string, number>>({});

/** @internal The elements holding each day's all-day pills. */
const allDayRefs = new Map<string, HTMLElement>();

/** @internal The pending frame that commits a new width. */
let resizeFrame = 0;

/** @internal The grid width the all-day strips were last folded for. */
let foldedWidth = 0;

useResizeObserver(frame, ({ contentRect: { width } }) => {
  cancelAnimationFrame(resizeFrame);
  if (width !== frameWidth.value) {
    resizeFrame = requestAnimationFrame(() => (frameWidth.value = width));
  }
});
onScopeDispose(() => {
  if (resizeFrame) cancelAnimationFrame(resizeFrame);
});

const range = computed(() => calendarHourRange(props.hourRange));
const startHour = computed(() => range.value[0]);
const visibleHours = computed(() => range.value[1] - startHour.value);

const dayDates = computed(() => Array.from({ length: props.days }, (_, i) => props.firstDay.add({ days: i })));

const layouts = computed(
  () =>
    new Map(
      dayDates.value.map((day) => [
        day.toString(),
        layoutCalendarEvents(props.events, day, props.timeZone, range.value),
      ]),
    ),
);

const allDayEvents = computed(
  () =>
    new Map(
      dayDates.value.map((day) => [
        day.toString(),
        props.events.filter((event) => event.isAllDay && intersectsCalendarDay(event, day, props.timeZone)),
      ]),
    ),
);

/* The week becomes a list when the hour gutter and every day column cannot fit in the available space. */
const showDayList = computed(() => {
  if (props.days <= 1) return false;
  return frameWidth.value === undefined
    ? isPhone.value
    : frameWidth.value < HourGutterPx + props.days * MinimumDayWidthPx;
});

const gridColumns = computed<StyleValue>(() => ({
  gridTemplateColumns: `repeat(${props.days}, minmax(${MinimumDayWidthPx}px, 1fr))`,
}));

const columnStyle = computed<StyleValue>(() => ({
  height: `${visibleHours.value * HourPx}px`,
}));

/** Where the now line sits in today's column; none outside the hours drawn. */
const nowLineStyle = computed<StyleValue | undefined>(() => {
  const current = Temporal.Instant.fromEpochMilliseconds(now.value).toZonedDateTimeISO(props.timeZone);
  const minutes = (current.hour - startHour.value) * MinutesPerHour + current.minute;
  if (minutes < 0 || minutes > visibleHours.value * MinutesPerHour) return undefined;
  return { top: `${(minutes / MinutesPerHour) * HourPx}px` };
});

useResizeObserver(
  gridEl,
  ({ contentRect: { width } }) => {
    if (width === foldedWidth) return;
    foldedWidth = width;
    foldAllDay();
  },
  () => !showDayList.value,
);
watch([allDayEvents, dayDates, gridEl], foldAllDay, { flush: 'post', immediate: true });

function isToday(day: Temporal.PlainDate): boolean {
  return day.equals(props.today);
}

/** Every event touching `d`, start ascending: the day list's rows, all-day and timed together. */
function dayListEvents(d: Temporal.PlainDate): ReadonlyArray<EventCalendarViewerEvent> {
  return props.events
    .filter((event) => intersectsCalendarDay(event, d, props.timeZone))
    .sort((a, b) => Temporal.ZonedDateTime.compare(a.start, b.start));
}

function setAllDayRef(day: string, el: Element | ComponentPublicInstance | null): void {
  if (el instanceof HTMLElement) allDayRefs.set(day, el);
  else allDayRefs.delete(day);
}

/** Shows every all-day pill, then folds away what the strip has no room for. */
function foldAllDay(): void {
  allDayVisible.value = {};
  void nextTick(measureAllDay);
}

/* The rows come from the wrapped layout itself; the "+N more" badge is left out so it never folds into its own row. */
function measureAllDay(): void {
  const next: Record<string, number> = {};
  for (const [day, el] of allDayRefs) {
    const pills = Array.from(el.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-allday-more'),
    );
    let visible = pills.length;
    let rows = 0;
    let lastTop = Number.NaN;
    for (const [index, pill] of pills.entries()) {
      if (pill.offsetTop !== lastTop) {
        rows += 1;
        lastTop = pill.offsetTop;
      }
      if (rows > MaxAllDayRows) {
        visible = index;
        break;
      }
    }
    next[day] = visible;
  }
  allDayVisible.value = next;
}

function allDayVisibleEvents(day: string): ReadonlyArray<EventCalendarViewerEvent> {
  const all = allDayEvents.value.get(day) ?? [];
  const visible = allDayVisible.value[day];
  return visible === undefined ? all : all.slice(0, visible);
}

function allDayMoreCount(day: string): number {
  const all = allDayEvents.value.get(day) ?? [];
  const visible = allDayVisible.value[day];
  return visible === undefined ? 0 : Math.max(0, all.length - visible);
}

function dayHeaderLabel(d: Temporal.PlainDate): string {
  return formatDay(d, locale.locale.value, HeaderFormat);
}

function blockStyle(item: CalendarEventLayout): StyleValue {
  return {
    top: `${((item.start - startHour.value * MinutesPerHour) / MinutesPerHour) * HourPx}px`,
    height: `${((item.end - item.start) / MinutesPerHour) * HourPx}px`,
    insetInlineStart: `calc(${(item.column / item.columns) * 100}% + 2px)`,
    width: `calc(${100 / item.columns}% - 4px)`,
    ...colorBlockStyle(item.event.color),
  };
}

function eventStartLabel(e: EventCalendarViewerEvent): string {
  return formatZonedTime(e.start.withTimeZone(props.timeZone), locale.locale.value);
}

function onEvent(press: MouseEvent, event: EventCalendarViewerEvent): void {
  press.stopPropagation();
  emit('event-click', event);
}
</script>

<template>
  <div ref="frame" class="min-w-0">
    <div v-if="showDayList" data-time-grid-daylist="" class="divide-y divide-border overflow-x-hidden text-xs">
      <div v-for="d in dayDates" :key="`dl-${d.toString()}`" class="p-2">
        <div :class="timeGridListHeadingClass(isToday(d))" :aria-current="isToday(d) ? 'date' : undefined">
          {{ formatDay(d, locale.locale.value, ListHeadingFormat) }}
        </div>
        <ul v-if="dayListEvents(d).length > 0" class="space-y-1">
          <li v-for="e in dayListEvents(d)" :key="e.id">
            <EventCalendarEventRow
              :event="e"
              :time-zone="timeZone"
              :density="Density.Compact"
              @select="onEvent($event, e)"
            />
          </li>
        </ul>
        <div v-else class="px-2 py-1 text-muted-foreground">
          {{ locale.t('AgendaView.noUpcomingEvents', undefined, 'No upcoming events.') }}
        </div>
      </div>
    </div>
    <div v-else data-time-grid="" class="flex">
      <!-- Hour gutter; its all-day part takes the height of the strip, so each hour stays level with its row -->
      <div class="flex shrink-0 flex-col border-e border-border" :style="{ width: `${HourGutterPx}px` }">
        <div class="h-6 border-b border-border bg-muted/40" />
        <div class="min-h-7 flex-1 border-b border-border bg-muted/20" />
        <div v-for="i in visibleHours" :key="i" :class="TimeGridViewClass.Hour" :style="HourStyle">
          {{ hourLabel(startHour, i - 1) }}
        </div>
      </div>
      <div class="flex-1 overflow-x-auto">
        <div ref="gridEl" class="grid" :style="gridColumns">
          <!-- Day headers -->
          <div
            v-for="d in dayDates"
            :key="`h-${d.toString()}`"
            :class="timeGridHeaderClass(isToday(d))"
            :aria-current="isToday(d) ? 'date' : undefined"
          >
            {{ dayHeaderLabel(d) }}
          </div>
          <!-- All-day row: up to `MaxAllDayRows` rows of pills, the rest behind "+N more" -->
          <div
            v-for="d in dayDates"
            :key="`ad-${d.toString()}`"
            data-all-day-cell=""
            :class="TimeGridViewClass.AllDayCell"
          >
            <div class="flex flex-wrap gap-0.5" :ref="(el) => setAllDayRef(d.toString(), el)">
              <button
                v-for="e in allDayVisibleEvents(d.toString())"
                :key="e.id"
                type="button"
                :style="colorBlockStyle(e.color)"
                :class="timeGridAllDayClass(!!e.color)"
                @click="onEvent($event, e)"
              >
                {{ EventCalendarEventExtensions.label(e, locale) }}
              </button>
              <span v-if="allDayMoreCount(d.toString()) > 0" data-allday-more="" :class="TimeGridViewClass.AllDayMore">
                {{ locale.t('TimeGridView.moreAllDay', { count: allDayMoreCount(d.toString()) }, '+{count} more') }}
              </span>
            </div>
          </div>
          <!-- Time grid columns -->
          <div
            v-for="d in dayDates"
            :key="`g-${d.toString()}`"
            class="relative border-e border-border"
            :style="columnStyle"
          >
            <!-- Hour grid lines -->
            <button
              v-for="i in visibleHours"
              type="button"
              :aria-label="
                locale.t(
                  'EventCalendarViewer.slotAt',
                  { date: dayHeaderLabel(d), time: hourLabel(startHour, i - 1) },
                  '{date} at {time}',
                )
              "
              :key="i"
              :class="TimeGridViewClass.Slot"
              :style="HourStyle"
              @click="emit('slot-click', d, startHour + i - 1)"
            />
            <!-- The now line, inside its column so it never crosses the all-day strip -->
            <div
              v-if="nowLineStyle && isToday(d)"
              aria-hidden="true"
              data-now-line=""
              class="absolute inset-x-0 z-raised border-t border-primary"
              :style="nowLineStyle"
            />
            <!-- Events -->
            <button
              v-for="item in layouts.get(d.toString())"
              :key="item.event.id"
              type="button"
              :style="blockStyle(item)"
              :class="timeGridBlockClass(!!item.event.color)"
              @click="onEvent($event, item.event)"
            >
              <div class="flex min-w-0 items-baseline gap-1">
                <span class="shrink-0 text-[10px] tabular-nums opacity-80">{{ eventStartLabel(item.event) }}</span>
                <span class="min-w-0 flex-1 truncate">{{
                  EventCalendarEventExtensions.label(item.event, locale)
                }}</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
