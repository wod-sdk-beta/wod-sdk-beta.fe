<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Defines props for the sheet of one day's events. */
export interface MonthDaySheetProps {
  /** The day the sheet lists. */
  readonly day: Temporal.PlainDate;

  /** The calendar's events; the sheet keeps those that touch the day. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;

  /** The zone events project into. */
  readonly timeZone: string;

  /** Whether the sheet shows. */
  readonly open: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { formatDay, useLocale } from '../../../foundation/i18n';
import { Density } from '../../../foundation/styles';
import {
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalHeader,
  ModalPhoneLayout,
  ModalTitle,
} from '../../overlays/modal';
import { intersectsCalendarDay } from '../DayAxis';
import EventCalendarEventRow from './EventCalendarEventRow.vue';
import { EventCalendarEventExtensions } from './EventCalendarEventExtensions';

/** Renders the events of one day of a month grid in a dialog, a bottom sheet on a phone. */
defineOptions({ name: 'MonthDaySheet' });

const props = defineProps<MonthDaySheetProps>();

const emit = defineEmits<{
  /** Fires when the reader closes the sheet. */
  'update:open': [open: boolean];
  /** Fires when an event row is pressed. */
  'event-click': [event: EventCalendarViewerEvent];
}>();

/** The date format of the sheet's title. */
const TitleFormat: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };

const locale = useLocale();

/** Every event touching the day, start ascending, as the agenda lists them. */
const dayEvents = computed(() =>
  props.events
    .filter((event) => intersectsCalendarDay(event, props.day, props.timeZone))
    .sort((a, b) => Temporal.ZonedDateTime.compare(a.start, b.start)),
);

const title = computed(() => formatDay(props.day, locale.locale.value, TitleFormat));

function onSelect(press: MouseEvent, event: EventCalendarViewerEvent): void {
  press.stopPropagation();
  emit('event-click', event);
}
</script>

<template>
  <Modal :open="open" @update:open="emit('update:open', $event)">
    <ModalContent :phone-layout="ModalPhoneLayout.Sheet" can-drag-to-dismiss data-month-day-panel="">
      <ModalClose class="h-11 w-11" />
      <ModalHeader class="pe-11">
        <ModalTitle>{{ title }}</ModalTitle>
        <ModalDescription>{{ EventCalendarEventExtensions.countLabel(dayEvents.length, locale) }}</ModalDescription>
      </ModalHeader>
      <ModalBody>
        <p v-if="dayEvents.length === 0" class="py-3 text-muted-foreground">
          {{ locale.t('MonthView.noEvents', undefined, 'No events on this day.') }}
        </p>
        <ul v-else class="divide-y divide-border">
          <li v-for="event in dayEvents" :key="event.id">
            <EventCalendarEventRow
              :event="event"
              :time-zone="timeZone"
              :density="Density.Spacious"
              @select="onSelect($event, event)"
            />
          </li>
        </ul>
      </ModalBody>
    </ModalContent>
  </Modal>
</template>
