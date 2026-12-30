<script lang="ts">
import type { FeedbackBus, NoticeProgress, ToastPauseUntil } from '../../../feedback';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the notification center panel. */
export interface NotificationCenterGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Explicit bus to browse; omitted keeps the slot-only presentation contract. */
  readonly bus?: FeedbackBus;

  /** The header title. Default `"Notifications"`. Rich content goes through the `title` slot. */
  readonly title?: string;

  /** The count beside the title; a number is capped at `99+`. Rich content goes through the `count` slot. */
  readonly count?: string | number;

  /** Shows pause and resume controls for the supplied bus. */
  readonly canPause?: boolean;

  /** Shows the "Clear all" header action for the supplied bus. Default `true`. */
  readonly canClear?: boolean;
}

/** @internal The progress a history row's bar renders: `max` repaired, `value` clamped. */
interface NoticeBarProgress {
  readonly value?: number;
  readonly max: number;
  readonly label?: string;
}

/** @internal The choices of the pop-up pause select. */
const PauseChoice = {
  /** Refers to pop-ups on. */
  On: 'on',
  /** Refers to a timed pause already running, shown with its resume time. */
  Timed: 'timed',
  /** Refers to a pause of fifteen minutes. */
  Quarter: '15m',
  /** Refers to a pause of one hour. */
  Hour: '1h',
  /** Refers to pop-ups off until resumed. */
  Manual: 'manual',
} as const;

/** @internal The length of each timed pause in milliseconds. */
const PauseMs = { Quarter: 15 * 60_000, Hour: 60 * 60_000 } as const;

/** @internal The longest delay a timer takes. */
const MaxTimerDelayMs = 2_147_483_647;

/** @internal Matches a row the bus history draws. */
const HistoryRowSelector = '[data-notification-history-row]';
</script>

<script setup lang="ts">
import { computed, nextTick, shallowRef, useId, useSlots, useTemplateRef, watch } from 'vue';
import { Bell, CheckCheck, ListX, X } from 'lucide-vue-next';

import type { PublishedNotice } from '../../../feedback';
import { useHasListener } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { NumberExtensions } from '../../../foundation/numbers';
import { NodeContent, renderableChildren } from '../../../foundation/primitives';
import { cn, Radius, Size, surfaceVariants, SurfaceVariant, useRootAttrs } from '../../../foundation/styles';
import CountBadge from '../countBadge/CountBadge.vue';
import InertPill from '../inertPill/InertPill.vue';
import { InertPillVariant } from '../inertPill/InertPill.variants';
import ProgressBar from '../../feedback/progressBar/ProgressBar.vue';
import ReportButton from '../../actions/reportButton/ReportButton.vue';
import RelativeTime from '../relativeTime/RelativeTime.vue';
import { useKeptFocus } from '../UseKeptFocus';
import {
  CenterHeaderActionClasses,
  CenterPauseSelectClasses,
  CenterTitleCountClass,
} from './NotificationCenterGroup.variants';
import NotificationCenterGroupItem from './NotificationCenterGroupItem.vue';

/** Renders a notification panel — title and count header, a scrolling item list, optional footer. */
defineOptions({ name: 'NotificationCenterGroup', inheritAttrs: false });

const componentProps = withDefaults(defineProps<NotificationCenterGroupProps>(), { canClear: true });
const props = useLocaleDefaults(componentProps, 'NotificationCenterGroup', { title: 'Notifications' });

defineSlots<{
  /** The `NotificationCenterGroupItem` children filling the scrolling list. */
  default?(): unknown;
  /** The header title. Falls back to the `title` prop. */
  title?(): unknown;
  /** The header badge. Falls back to the `count` prop. */
  count?(): unknown;
  /** The controls at the right of the header. */
  actions?(): unknown;
  /** Replaces the built-in "all caught up" placeholder shown with no items. */
  emptyContent?(): unknown;
  /** The footer band under the list. Omitting it drops the band. */
  footer?(): unknown;
}>();

const emit = defineEmits<{
  /** Fires when the close button is activated; the button renders only while `@close` is bound. Never clears. */
  close: [];
}>();

const hasClose = useHasListener('close');
const slots = useSlots();
const locale = useLocale();
const { classes, rest } = useRootAttrs(() => [
  'flex w-80 flex-col',
  surfaceVariants({ variant: SurfaceVariant.Surface, radius: Radius.Md }),
]);
const el = useTemplateRef<HTMLDivElement>('el');
const list = useTemplateRef<HTMLDivElement>('list');
const pauseLabelId = useId();
const rowId = useId();

const pausedUntil = shallowRef<ToastPauseUntil>(null);
const unreadIds = shallowRef<ReadonlySet<string>>(new Set());
/** The retained notices of the bus, newest first. */
const notices = shallowRef<ReadonlyArray<PublishedNotice>>([]);
const now = shallowRef(Date.now());

const resolvedCount = computed(() => props.count ?? (props.bus ? notices.value.length : undefined));
const canMarkRead = computed(() => Boolean(props.bus) && unreadIds.value.size > 0);
const canClearAll = computed(() => Boolean(props.bus) && props.canClear && notices.value.length > 0);

const pauseChoice = computed(() =>
  typeof pausedUntil.value === 'number' ? PauseChoice.Timed : (pausedUntil.value ?? PauseChoice.On),
);
const resumeTime = computed(() => {
  if (typeof pausedUntil.value !== 'number') return '';
  return new Intl.DateTimeFormat(locale.locale.value, { hour: 'numeric', minute: '2-digit' }).format(pausedUntil.value);
});

const rows = computed(() =>
  notices.value.map((notice) => ({
    notice,
    isUnread: unreadIds.value.has(notice.id),
    progress: notice.progress ? barProgress(notice.progress) : undefined,
    action:
      notice.expiresAtMs === undefined || !Number.isFinite(notice.expiresAtMs) || notice.expiresAtMs > now.value
        ? (notice.historyAction ?? notice.action)
        : undefined,
  })),
);

const markAllReadLabel = computed(() => locale.t('NotificationCenterGroup.markAllRead', undefined, 'Mark all read'));
const clearAllLabel = computed(() => locale.t('NotificationCenterGroup.clearAll', undefined, 'Clear all'));

defineExpose({ el });

/** Syncs the bus's retained notices, pause and unread ids into the panel. */
watch(
  () => props.bus,
  (bus, _previous, onCleanup) => {
    notices.value = bus?.retained() ?? [];
    const initial = bus?.notificationState();
    pausedUntil.value = initial?.pausedUntil ?? null;
    unreadIds.value = new Set(initial?.unreadIds);
    if (!bus || typeof document === 'undefined') return;
    const stopHistory = bus.subscribeRetained((snapshot) => {
      notices.value = snapshot;
    });
    const stopState = bus.subscribeNotificationState((state) => {
      pausedUntil.value = state.pausedUntil;
      unreadIds.value = new Set(state.unreadIds);
    });
    onCleanup(() => {
      stopHistory();
      stopState();
    });
  },
  { immediate: true },
);

/** Syncs the clock to the next retained deadline, so an expired action leaves its row on time. */
watch(
  notices,
  (entries, _previous, onCleanup) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function updateDeadlines(): void {
      now.value = Date.now();
      if (typeof window === 'undefined') return;
      let next = Infinity;
      for (const entry of entries) {
        const deadline = entry.expiresAtMs;
        if (deadline !== undefined && deadline > now.value) next = Math.min(next, deadline);
      }
      if (Number.isFinite(next)) timer = setTimeout(updateDeadlines, Math.min(next - now.value, MaxTimerDelayMs));
    }
    updateDeadlines();
    onCleanup(() => clearTimeout(timer));
  },
  { immediate: true },
);

/* A deleted row or an expired action takes the focus it holds along: its row takes it over, else the panel. */
useKeptFocus({
  rows,
  root: () => list.value,
  fallbacks: (focused) => [focused.closest<HTMLElement>(HistoryRowSelector), el.value],
});

/** Names a running row's progress bar after its title. */
function titleId(index: number): string {
  return `${rowId}-title-${index}`;
}

/** Reports whether the panel has nothing to show — no renderable default slot, else no retained notices. */
function isEmpty(): boolean {
  return slots.default ? renderableChildren(slots.default()).length === 0 : notices.value.length === 0;
}

/** Applies the pop-up pause the select chose, then restores the select to the state in effect. */
function changePause(event: Event): void {
  const select = event.currentTarget as HTMLSelectElement;
  const choice = select.value;
  let until: ToastPauseUntil | undefined;
  if (choice === PauseChoice.Quarter) until = Date.now() + PauseMs.Quarter;
  else if (choice === PauseChoice.Hour) until = Date.now() + PauseMs.Hour;
  else if (choice === PauseChoice.Manual) until = PauseChoice.Manual;
  else if (choice === PauseChoice.On) until = null;
  if (until !== undefined) props.bus?.setToastPause(until);
  // A timed selection inserts a new option that shows the actual resume time.
  void nextTick(() => {
    select.value = pauseChoice.value;
  });
}

/** Normalizes a running notice's progress for the bar: `max` defaults to 1, a bad `max` or `value` is repaired. */
function barProgress(progress: NoticeProgress): NoticeBarProgress {
  const max = progress.max !== undefined && Number.isFinite(progress.max) && progress.max > 0 ? progress.max : 1;
  const value =
    typeof progress.value === 'number' && Number.isFinite(progress.value)
      ? NumberExtensions.clamp(progress.value, 0, max)
      : undefined;
  return { value, max, label: progress.label };
}

/** Runs a header action whose button leaves the header afterwards, keeping keyboard focus inside the panel. */
function runHeaderAction(event: Event, action: () => void): void {
  const hadFocus = document.activeElement === event.currentTarget;
  action();
  if (!hadFocus) return;
  void nextTick(() => {
    if (!el.value?.contains(document.activeElement)) el.value?.focus({ preventScroll: true });
  });
}
</script>

<template>
  <div
    ref="el"
    role="region"
    tabindex="-1"
    :aria-label="locale.t('NotificationCenterGroup.notifications', undefined, 'Notifications')"
    v-bind="rest"
    :class="classes"
  >
    <header class="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
      <div class="flex min-w-0 items-center gap-2">
        <span class="truncate text-sm font-semibold">
          <slot name="title">{{ props.title }}</slot>
        </span>
        <CountBadge
          v-if="typeof resolvedCount === 'number' && !$slots.count"
          :value="resolvedCount"
          show-zero
          :variant="InertPillVariant.Primary"
          :class="CenterTitleCountClass"
        />
        <InertPill
          v-else-if="resolvedCount != null || $slots.count"
          :variant="InertPillVariant.Primary"
          :size="Size.Sm"
          :class="CenterTitleCountClass"
        >
          <slot name="count">{{ resolvedCount }}</slot>
        </InertPill>
      </div>
      <div v-if="$slots.actions || canMarkRead || canClearAll || hasClose" class="flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <button
          v-if="canMarkRead"
          type="button"
          :aria-label="markAllReadLabel"
          :title="markAllReadLabel"
          :class="cn(CenterHeaderActionClasses)"
          @click="runHeaderAction($event, () => props.bus?.markNotificationsRead())"
        >
          <Icon :icon="CheckCheck" :size="14" />
        </button>
        <button
          v-if="canClearAll"
          type="button"
          :aria-label="clearAllLabel"
          :title="clearAllLabel"
          :class="cn(CenterHeaderActionClasses)"
          @click="runHeaderAction($event, () => props.bus?.clearRetained())"
        >
          <Icon :icon="ListX" :size="14" />
        </button>
        <button
          v-if="hasClose"
          type="button"
          :aria-label="locale.t('NotificationCenterGroup.closeNotifications', undefined, 'Close notifications')"
          :class="cn(CenterHeaderActionClasses)"
          @click="emit('close')"
        >
          <Icon :icon="X" :size="14" />
        </button>
      </div>
    </header>
    <div
      v-if="props.canPause && props.bus"
      class="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 text-sm"
    >
      <label :for="pauseLabelId">{{ locale.t('NotificationCenterGroup.popups', undefined, 'Toast pop-ups') }}</label>
      <select :id="pauseLabelId" :value="pauseChoice" :class="cn(CenterPauseSelectClasses)" @change="changePause">
        <option :value="PauseChoice.On">{{ locale.t('NotificationCenterGroup.popupsOn', undefined, 'On') }}</option>
        <option v-if="pauseChoice === PauseChoice.Timed" :value="PauseChoice.Timed" disabled>
          {{ locale.t('NotificationCenterGroup.pausedUntil', { time: resumeTime }, 'Paused until {time}') }}
        </option>
        <option :value="PauseChoice.Quarter">
          {{ locale.t('NotificationCenterGroup.pause15', undefined, 'Pause for 15 minutes') }}
        </option>
        <option :value="PauseChoice.Hour">
          {{ locale.t('NotificationCenterGroup.pause60', undefined, 'Pause for 1 hour') }}
        </option>
        <option :value="PauseChoice.Manual">
          {{ locale.t('NotificationCenterGroup.pauseManual', undefined, 'Off until resumed') }}
        </option>
      </select>
    </div>
    <div ref="list" class="max-h-96 overflow-y-auto py-1">
      <template v-if="isEmpty()">
        <slot name="emptyContent">
          <div class="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted-foreground">
            <Bell class="h-6 w-6" />
            <p class="text-sm">
              {{ locale.t('NotificationCenterGroup.youreAllCaughtUp', undefined, "You're all caught up.") }}
            </p>
          </div>
        </slot>
      </template>
      <div v-else class="flex flex-col">
        <slot>
          <NotificationCenterGroupItem
            v-for="({ notice, action, isUnread, progress }, index) in rows"
            :key="notice.id"
            :severity="notice.tone"
            :is-unread="isUnread"
            data-notification-history-row
            tabindex="-1"
            @delete="props.bus?.remove(notice.id)"
          >
            <template #title>
              <span :id="progress ? titleId(index) : undefined"><NodeContent :node="notice.title" /></span>
            </template>
            <template #timestamp><RelativeTime is-live :value="notice.publishedAtMs" /></template>
            <template v-if="notice.description" #description><NodeContent :node="notice.description" /></template>
            <template v-if="progress" #progress>
              <ProgressBar
                :size="Size.Sm"
                :value="progress.value"
                :max="progress.max"
                :aria-labelledby="titleId(index)"
              />
              <p v-if="progress.label" class="mt-1 text-xs text-muted-foreground">{{ progress.label }}</p>
            </template>
            <template v-if="action || notice.report" #actions>
              <NodeContent v-if="action" :node="action" />
              <ReportButton v-if="notice.report" :send="notice.report" />
            </template>
          </NotificationCenterGroupItem>
        </slot>
      </div>
    </div>
    <div v-if="$slots.footer" class="border-t border-border px-3 py-2 text-center text-xs">
      <slot name="footer" />
    </div>
  </div>
</template>
