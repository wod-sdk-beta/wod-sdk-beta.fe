<script lang="ts">
import type { FeedbackBus } from '../../../feedback';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the notification center's bell button. */
export interface NotificationCenterButtonProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The bus whose unread count and pop-up pause the bell shows. */
  readonly bus: FeedbackBus;

  /** The open state of the panel the bell controls; an open panel hides the unread badge and, on close, marks read. */
  readonly isExpanded?: boolean;

  /** The accessible name before the unread and pause suffixes. Default `"Notifications"`. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue';
import { Bell, BellOff } from 'lucide-vue-next';

import { animate, type AnimationHandle } from '../../../foundation/animation';
import { useReducedMotion } from '../../../foundation/device';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { cn, Shape, Size } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions/button';
import CountBadge from '../countBadge/CountBadge.vue';
import { InertPillVariant } from '../inertPill/InertPill.variants';
import { CenterCueClasses, CenterUnreadBadgeClasses } from './NotificationCenterGroup.variants';

/** Renders the notification bell with its unread count and pop-up pause cue. Pass `aria-controls` for its panel. */
defineOptions({ name: 'NotificationCenterButton' });

const props = defineProps<NotificationCenterButtonProps>();

const emit = defineEmits<{
  /** Requests opening or closing the notification panel. */
  toggle: [];
}>();

const locale = useLocale();
const reducedMotion = useReducedMotion();
const button = useTemplateRef<InstanceType<typeof Button>>('button');
const cue = useTemplateRef<HTMLSpanElement>('cue');

const state = shallowRef(props.bus.notificationState());
let openBus: FeedbackBus | undefined;

const isPaused = computed(() => state.value.pausedUntil !== null);
const unreadCount = computed(() => (props.isExpanded ? 0 : state.value.unreadCount));
const name = computed(() => {
  let label = props.label ?? locale.t('NotificationCenterButton.label', undefined, 'Notifications');
  const count = unreadCount.value;
  if (count > 0) label = locale.t('NotificationCenterButton.unread', { label, count }, '{label}, {count} unread');
  return isPaused.value ? locale.t('NotificationCenterButton.paused', { label }, '{label}, pop-ups paused') : label;
});

defineExpose({ el: computed(() => button.value?.el ?? null) });

/** Syncs the bus's notification state and pulses the pause cue for each notice the pause suppresses. */
watch(
  () => props.bus,
  (bus, _previous, onCleanup) => {
    state.value = bus.notificationState();
    if (typeof document === 'undefined') return;
    let pulse: AnimationHandle | undefined;
    const stopState = bus.subscribeNotificationState((next) => {
      state.value = next;
      if (next.pausedUntil === null) pulse?.cancel();
    });
    const stopDelivery = bus.subscribe((notice) => {
      if (!bus.suppresses(notice)) return;
      pulse?.cancel();
      pulse = animate(
        cue.value,
        reducedMotion.value
          ? [{ opacity: 1 }, { opacity: 1 }]
          : [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }],
        { durationMs: reducedMotion.value ? 600 : 1200, easing: 'linear' },
      );
    });
    onCleanup(() => {
      pulse?.cancel();
      stopState();
      stopDelivery();
    });
  },
  { immediate: true },
);

/** Marks the open bus read when its panel closes, another bus replaces it or the bell unmounts. */
watch(
  [() => props.bus, () => props.isExpanded],
  ([bus, expanded]) => {
    if (typeof document === 'undefined') return;
    if (openBus && (openBus !== bus || !expanded)) openBus.markNotificationsRead();
    openBus = expanded ? bus : undefined;
  },
  { immediate: true },
);

onUnmounted(() => openBus?.markNotificationsRead());
</script>

<template>
  <Button
    ref="button"
    :variant="props.isExpanded ? ButtonVariant.Soft : ButtonVariant.Ghost"
    :size="Size.Sm"
    :shape="Shape.Circle"
    class="relative shrink-0"
    :class="isPaused && 'text-muted-foreground'"
    :aria-label="name"
    :aria-expanded="props.isExpanded ?? false"
    @click="emit('toggle')"
  >
    <span ref="cue" aria-hidden="true" data-notification-cue :class="cn(CenterCueClasses)" />
    <Icon :icon="isPaused ? BellOff : Bell" :size="16" class="relative" />
    <CountBadge
      :value="unreadCount"
      :variant="InertPillVariant.Primary"
      aria-hidden="true"
      data-notification-unread
      :class="cn(CenterUnreadBadgeClasses)"
    />
  </Button>
</template>
