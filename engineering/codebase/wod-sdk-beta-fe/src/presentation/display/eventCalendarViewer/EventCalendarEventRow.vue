<script lang="ts">
import { Density } from '../../../foundation/styles';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Defines props for one event of a list view. */
export interface EventCalendarEventRowProps {
  /** The event the row writes. */
  readonly event: EventCalendarViewerEvent;

  /** The zone its days and times are written in. */
  readonly timeZone: string;

  /** How much room the row takes. Default `comfortable`. */
  readonly density?: Density;

  /** Marks an event that started before the listed days and still runs. */
  readonly isOngoing?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { EventCalendarEventExtensions } from './EventCalendarEventExtensions';
import { EventCalendarEventRowClass, EventCalendarOngoingClass } from './EventCalendarEventRow.variants';

/** Renders one event of a list view as a button: its color dot, label and time. */
defineOptions({ name: 'EventCalendarEventRow', inheritAttrs: false });

const props = withDefaults(defineProps<EventCalendarEventRowProps>(), {
  density: Density.Comfortable,
  isOngoing: false,
});

const emit = defineEmits<{
  /** Fires when the row is pressed. */
  select: [event: MouseEvent];
}>();

const locale = useLocale();
const parts = computed(() => EventCalendarEventRowClass[props.density]);
const { classes, rest } = useRootAttrs(() => parts.value.root);
</script>

<template>
  <button v-bind="rest" type="button" :class="classes" @click="emit('select', $event)">
    <span aria-hidden="true" :class="parts.dot" :style="{ background: EventCalendarEventExtensions.dotColor(event) }" />
    <span class="min-w-0 flex-1">
      <span :class="parts.title">{{ EventCalendarEventExtensions.label(event, locale) }}</span>
      <span :class="parts.time">
        <span v-if="isOngoing" data-agenda-ongoing="" :class="EventCalendarOngoingClass">{{
          locale.t('AgendaView.ongoing', undefined, 'Ongoing')
        }}</span
        >{{ ' ' + EventCalendarEventExtensions.timeLabel(event, timeZone, locale) }}
      </span>
    </span>
  </button>
</template>
