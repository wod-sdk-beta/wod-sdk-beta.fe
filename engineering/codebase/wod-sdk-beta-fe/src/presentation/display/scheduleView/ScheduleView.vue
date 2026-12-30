<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import { MinutesPerDay, MinutesPerHour } from '../../../foundation/datetime/TimeUnits';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one row of the schedule. */
export interface ScheduleResource {
  /** The resource's identity, which bookings name. */
  readonly id: string;

  /** The row label; the `resource` slot takes rich content. */
  readonly label: string | number;

  /** The CSS color its bookings take unless they set their own. */
  readonly color?: string;
}

/** Defines one booking of a resource. */
export interface ScheduleBooking {
  /** The booking's identity. */
  readonly id: string;

  /** The id of the resource it books. */
  readonly resourceId: string;

  /** The instant it starts. */
  readonly start: Temporal.ZonedDateTime;

  /** The instant it ends. */
  readonly end: Temporal.ZonedDateTime;

  /** The booking label; the `booking` slot takes rich content. */
  readonly label?: string | number;

  /** The CSS color of the block; else the resource's, else the theme's soft primary. */
  readonly color?: string;
}

/** Defines props for the one-day schedule. */
export interface ScheduleViewProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The rows of the schedule. */
  readonly resources: ReadonlyArray<ScheduleResource>;

  /** The bookings to place in the rows. */
  readonly bookings: ReadonlyArray<ScheduleBooking>;

  /** The day to draw, in its own calendar and zone. Default now. */
  readonly date?: Temporal.ZonedDateTime;

  /** The first and last hour drawn, the last up to 24 past the first. Default `[8, 20]`. */
  readonly hourRange?: readonly [number, number];

  /** The length of one empty slot (minutes). Default 30. */
  readonly slotMinutes?: number;
}

/** @internal One drawn booking of a row. */
interface BookingBlock {
  readonly booking: ScheduleBooking;
  readonly times: string;
  readonly label: string;
  readonly hasColor: boolean;
  readonly style: CSSProperties;
}

/** The height of one resource row. */
const RowStyle = { height: '56px' } as const;

/** The shortest block a booking draws (minutes). */
const MinimumBookingMinutes = 15;

/** The date format of the header's day. */
const DayFormat: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type CSSProperties, type StyleValue } from 'vue';
import { formatZonedTime, nowZoned } from '../../../foundation/datetime/TemporalExtensions';
import { useHasListener } from '../../../foundation/dom';
import { formatDay, useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { calendarHourRange, placeOnDay } from '../DayAxis';
import { colorBlockStyle, hourLabel } from '../TimeBlockStyles';
import { ScheduleViewRootClass, scheduleBookingClass } from './ScheduleView.variants';

/** Renders one day of a multi-resource schedule, one row per resource across an hour grid. */
defineOptions({ name: 'ScheduleView', inheritAttrs: false });

const props = withDefaults(defineProps<ScheduleViewProps>(), {
  // A default keeps an absent or not yet loaded value out of the reads below.
  resources: () => [],
  bookings: () => [],
  date: undefined,
  hourRange: () => [8, 20],
  slotMinutes: 30,
});

const emit = defineEmits<{
  /** Fires when an empty slot is clicked; a bound `@slot-click` renders the slot overlay. */
  'slot-click': [resourceId: string, time: Temporal.ZonedDateTime];

  /** Fires when a booking is clicked. */
  'booking-click': [booking: ScheduleBooking];
}>();

defineSlots<{
  /** Overrides a resource row's label. Falls back to `resource.label`. */
  resource?(props: { resource: ScheduleResource }): unknown;
  /** Overrides a booking's body. Falls back to the label and time range. */
  booking?(props: { booking: ScheduleBooking }): unknown;
}>();

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => ScheduleViewRootClass);
const root = useTemplateRef<HTMLDivElement>('root');

/** Whether `@slot-click` is bound: the slot overlay renders only then. */
const hasSlotClick = useHasListener('slotClick');

const day = computed(() => props.date ?? nowZoned());

const timeZone = computed(() => day.value.timeZoneId);
const hours = computed(() => calendarHourRange(props.hourRange, true));
const startHour = computed(() => hours.value[0]);
const hourCount = computed(() => hours.value[1] - startHour.value);
const totalMinutes = computed(() => hourCount.value * MinutesPerHour);
const slotCount = computed(() => Math.ceil(totalMinutes.value / props.slotMinutes));

/** The bookings with a part inside the hours drawn, by the id of their resource. */
const blocksByResource = computed(() => {
  const plainDay = day.value.toPlainDate();
  const resources = new Map(props.resources.map((resource) => [resource.id, resource]));
  const map = new Map<string, Array<BookingBlock>>();
  for (const booking of props.bookings) {
    const resource = resources.get(booking.resourceId);
    const place = placeOnDay(booking, plainDay, timeZone.value, hours.value, MinimumBookingMinutes);
    if (!resource || !place) continue;
    const color = booking.color ?? resource.color;
    const times = `${timeLabel(booking.start)} – ${timeLabel(booking.end)}`;
    const block: BookingBlock = {
      booking,
      times,
      label: `${resource.label} ${times}: ${booking.label ?? booking.id}`,
      hasColor: Boolean(color),
      style: {
        insetInlineStart: percentOfDay(place.start - startHour.value * MinutesPerHour),
        width: percentOfDay(place.end - place.start),
        ...colorBlockStyle(color),
      },
    };
    const list = map.get(resource.id);
    if (list) list.push(block);
    else map.set(resource.id, [block]);
  }
  return map;
});

const dayLabel = computed(() => formatDay(day.value.toPlainDate(), locale.locale.value, DayFormat));

const hourColumns = computed<StyleValue>(() => ({
  gridTemplateColumns: `repeat(${hourCount.value}, 1fr)`,
}));

/** The slot tracks, by their minutes; the last one takes what the hours leave. */
const slotColumns = computed<StyleValue>(() => {
  const whole = Math.floor(totalMinutes.value / props.slotMinutes);
  const rest = totalMinutes.value - whole * props.slotMinutes;
  const tracks = [whole > 0 && `repeat(${whole}, ${props.slotMinutes}fr)`, rest > 0 && `${rest}fr`];
  return { gridTemplateColumns: tracks.filter(Boolean).join(' ') };
});

/** Writes a stretch of the drawn hours as a share of them. */
function percentOfDay(minutes: number): string {
  return `${(minutes / totalMinutes.value) * 100}%`;
}

/** Returns when a slot starts by the zone's clocks, so it stays under its hour on a day with a clock change. */
function slotTime(index: number): Temporal.ZonedDateTime {
  const minutes = startHour.value * MinutesPerHour + index * props.slotMinutes;
  const clock = minutes % MinutesPerDay;
  const plainTime = new Temporal.PlainTime(Math.floor(clock / MinutesPerHour), clock % MinutesPerHour);
  const date = day.value.toPlainDate().add({ days: Math.floor(minutes / MinutesPerDay) });
  return date.toZonedDateTime({ timeZone: timeZone.value, plainTime });
}

/** Writes a time of day by the clocks of the schedule's zone. */
function timeLabel(instant: Temporal.ZonedDateTime): string {
  return formatZonedTime(instant.withTimeZone(timeZone.value), locale.locale.value);
}

function slotLabel(index: number): string {
  return locale.t('ScheduleView.emptySlot', { time: timeLabel(slotTime(index)) }, 'Empty slot at {time}');
}

function onSlot(resourceId: string, index: number): void {
  emit('slot-click', resourceId, slotTime(index));
}

function onBooking(press: MouseEvent, booking: ScheduleBooking): void {
  press.stopPropagation();
  emit('booking-click', booking);
}

defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    role="group"
    :aria-label="locale.t('ScheduleView.schedule', undefined, 'Schedule')"
    :class="classes"
    v-bind="rest"
  >
    <!-- The root is a named group, not a grid: there is no two-dimensional keyboard navigation. -->
    <!-- Hour header -->
    <div class="sticky top-0 z-raised flex border-b border-border bg-muted/40">
      <div class="w-32 shrink-0 border-e border-border px-3 py-2 text-xs font-medium text-muted-foreground">
        {{ dayLabel }}
      </div>
      <div class="flex-1 grid" :style="hourColumns">
        <div
          v-for="i in hourCount"
          :key="i"
          class="border-s border-border px-2 py-1 text-xs text-muted-foreground tabular-nums"
        >
          {{ hourLabel(startHour, i - 1) }}
        </div>
      </div>
    </div>
    <!-- Rows -->
    <div v-for="resource in resources" :key="resource.id" class="flex border-b border-border last:border-b-0">
      <div class="w-32 shrink-0 border-e border-border bg-muted/20 px-3 py-2 text-xs font-medium">
        <slot name="resource" :resource="resource">{{ resource.label }}</slot>
      </div>
      <div class="relative flex-1" :style="RowStyle">
        <!-- Vertical hour gridlines -->
        <div aria-hidden="true" class="absolute inset-0 grid pointer-events-none" :style="hourColumns">
          <div v-for="i in hourCount" :key="i" class="border-s border-border" />
        </div>
        <!-- Slot click overlay -->
        <div v-if="hasSlotClick" class="absolute inset-0 grid" :style="slotColumns">
          <button
            v-for="i in slotCount"
            :key="i"
            type="button"
            :aria-label="slotLabel(i - 1)"
            class="hover:bg-primary-soft/30 active:bg-primary-soft/30"
            @click="onSlot(resource.id, i - 1)"
          />
        </div>
        <!-- Bookings -->
        <button
          v-for="{ booking, times, label, hasColor, style } in blocksByResource.get(resource.id)"
          :key="booking.id"
          type="button"
          :aria-label="label"
          :style="style"
          :class="scheduleBookingClass(hasColor)"
          @click="onBooking($event, booking)"
        >
          <slot name="booking" :booking="booking">
            <div class="truncate">{{ booking.label ?? booking.id }}</div>
            <div class="text-[10px] opacity-70 tabular-nums">{{ times }}</div>
          </slot>
        </button>
      </div>
    </div>
  </div>
</template>
