<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import type { Severity } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one notification row of the notification center. */
export interface NotificationCenterGroupItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity; supplies a leading glyph when no icon is provided. */
  readonly severity?: Severity;

  /** The leading icon. Rich content, such as an avatar, goes through the `icon` slot. */
  readonly icon?: IconAdapter;

  /** The primary title. Supply this or the `title` slot. */
  readonly title?: string;

  /** The body text. Rich content goes through the `description` slot. */
  readonly description?: string;

  /** The time or relative-time label. Rich content goes through the `timestamp` slot. */
  readonly timestamp?: string;

  /** The unread flag: bold title, a leading dot and visually hidden "Unread" text. */
  readonly isUnread?: boolean;
}

/** @internal Matches a control inside a row, which keeps its own clicks. */
const NestedControlSelector = 'a[href], button, input, select, textarea, label, summary, [role="button"]';
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Trash2, X } from 'lucide-vue-next';

import { dataAttr, useHasListener } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { Icon, SeverityIcons, SeverityIconClasses } from '../../../foundation/icons';
import { cn, useRootAttrs } from '../../../foundation/styles';
import {
  CenterRowCloseClasses,
  CenterRowDeleteClasses,
  CenterRowInteractiveClasses,
  CenterRowSelectClasses,
} from './NotificationCenterGroup.variants';

/** Renders one notification row — icon, title, description, timestamp, and an unread dot; `@select` adds its button. */
defineOptions({ name: 'NotificationCenterGroupItem', inheritAttrs: false });

const props = defineProps<NotificationCenterGroupItemProps>();

const emit = defineEmits<{
  /** Fires when the row is activated by click, Enter or Space; a bound `@select` makes the row interactive. */
  select: [];
  /** Fires when the close button is pressed; the button renders on hover only while `@close` is bound. */
  close: [];
  /** Fires when the delete button is pressed; the button renders only while `@delete` is bound. */
  delete: [];
}>();

const slots = defineSlots<{
  /** The leading icon. Falls back to the `icon` prop. */
  icon?(): unknown;
  /** The title line. Falls back to the `title` prop. */
  title?(): unknown;
  /** The right-aligned timestamp. Falls back to the `timestamp` prop. */
  timestamp?(): unknown;
  /** The body text under the title. Falls back to the `description` prop. */
  description?(): unknown;
  /** The running-progress indicator under the description. Omitting it drops the band. */
  progress?(): unknown;
  /** The action row under the description. */
  actions?(): unknown;
}>();

const locale = useLocale();

/** Whether the row is interactive — it has a select handler, so it holds a select button. */
const isInteractive = useHasListener('select');
const hasClose = useHasListener('close');
const hasDelete = useHasListener('delete');
const severityIcon = computed(() => (props.severity ? SeverityIcons[props.severity] : null));

const { classes, rest } = useRootAttrs(() => [
  'group/notif relative flex gap-3 rounded-md px-3 py-2.5 text-sm',
  isInteractive.value && CenterRowInteractiveClasses,
  props.isUnread && 'bg-primary-soft/30',
]);
const el = useTemplateRef<HTMLDivElement>('el');
const selectButton = useTemplateRef<HTMLButtonElement>('selectButton');

const titleId = useId();
const unreadId = useId();
const timestampId = useId();
const descriptionId = useId();

const titleClasses = computed(() => cn('truncate text-foreground', props.isUnread ? 'font-semibold' : 'font-medium'));

/* In the template the select button lies behind the content, a sibling of every control: none nests in another. */
defineExpose({ el });

/** Reports whether the row has a leading column; read during render, since slot presence is not reactive. */
function hasIcon(): boolean {
  return Boolean(props.icon) || Boolean(slots.icon) || Boolean(severityIcon.value);
}

/** Reports whether the row has a time label; read during render, as `hasIcon` is. */
function hasTimestamp(): boolean {
  return Boolean(props.timestamp) || Boolean(slots.timestamp);
}

/** Reports whether the row has body text; read during render, as `hasIcon` is. */
function hasDescription(): boolean {
  return Boolean(props.description) || Boolean(slots.description);
}

/** Lists the parts that describe the select button, which the title names. */
function describedBy(): string | undefined {
  const ids = [props.isUnread && unreadId, hasTimestamp() && timestampId, hasDescription() && descriptionId];
  return ids.filter(Boolean).join(' ') || undefined;
}

/** Selects an interactive row on a click of its button, text or space; a control inside it keeps its own click. */
function onClick(event: MouseEvent): void {
  if (!isInteractive.value || event.defaultPrevented) return;
  const row = event.currentTarget as Element;
  const control = (event.target as Element).closest(NestedControlSelector);
  if (control === null || control === selectButton.value || !row.contains(control)) emit('select');
}

/** Closes the row without also selecting it. */
function onCloseClick(event: MouseEvent): void {
  event.stopPropagation();
  emit('close');
}
</script>

<template>
  <div ref="el" :data-unread="dataAttr(props.isUnread)" v-bind="rest" :class="classes" @click="onClick">
    <button
      v-if="isInteractive"
      ref="selectButton"
      type="button"
      :aria-labelledby="titleId"
      :aria-describedby="describedBy()"
      :class="cn(CenterRowSelectClasses)"
    />
    <span
      v-if="props.isUnread"
      aria-hidden="true"
      class="absolute start-1 top-3 inline-block h-2 w-2 rounded-full bg-primary forced-colors:bg-[Highlight]"
    />
    <span v-if="props.isUnread" :id="unreadId" class="sr-only">{{
      locale.t('NotificationCenterGroupItem.unread', undefined, 'Unread')
    }}</span>
    <div v-if="hasIcon()" class="shrink-0 self-start ps-3">
      <slot name="icon">
        <Icon v-if="props.icon" :icon="props.icon" :size="16" />
        <Icon v-else-if="severityIcon" :icon="severityIcon" :size="16" :class="SeverityIconClasses[props.severity!]" />
      </slot>
    </div>
    <div :class="cn('min-w-0 flex-1', !hasIcon() && 'ps-3')">
      <div class="flex items-baseline gap-2">
        <span :id="titleId" :class="titleClasses">
          <slot name="title">{{ props.title }}</slot>
        </span>
        <span v-if="hasTimestamp()" :id="timestampId" class="ms-auto whitespace-nowrap text-xs text-muted-foreground">
          <slot name="timestamp">{{ props.timestamp }}</slot>
        </span>
      </div>
      <div v-if="hasDescription()" :id="descriptionId" class="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
        <slot name="description">{{ props.description }}</slot>
      </div>
      <div v-if="$slots.progress" class="mt-1.5">
        <slot name="progress" />
      </div>
      <div v-if="$slots.actions" class="mt-1.5 flex items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
    <button
      v-if="hasDelete"
      type="button"
      :aria-label="locale.t('NotificationCenterGroupItem.deleteNotification', undefined, 'Delete notification')"
      :class="cn(CenterRowDeleteClasses)"
      @click.stop="emit('delete')"
    >
      <Icon :icon="Trash2" :size="14" />
    </button>
    <button
      v-if="hasClose"
      type="button"
      :aria-label="locale.t('NotificationCenterGroupItem.dismissNotification', undefined, 'Dismiss notification')"
      :class="cn(CenterRowCloseClasses)"
      @click="onCloseClick"
    >
      <X class="h-3.5 w-3.5" />
    </button>
  </div>
</template>
