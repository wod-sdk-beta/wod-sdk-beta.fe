<script lang="ts">
import { Align, type InlineSide } from '../../../foundation/styles';
import { ChatStatus, ChatStatusIcon, ChatStatusIconClass, ChatTone, ChatToneClass } from './ChatBubbleCard.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one chat message bubble. */
export interface ChatBubbleCardProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The side of the conversation: `start` is them, `end` is me. */
  readonly side?: InlineSide;

  /** The bubble color tone; `system` is a centered muted row, such as "Alex joined". */
  readonly tone?: ChatTone;

  /** The author above the bubble. Rich content goes through the `author` slot. */
  readonly author?: string | number;

  /** The time beside the status. Rich content goes through the `timestamp` slot. */
  readonly timestamp?: string | number;

  /** The delivery state, hidden on the `start` side unless `canShowStatusOnStart`. */
  readonly status?: ChatStatus;

  /** Shows the status on the `start` side too. */
  readonly canShowStatusOnStart?: boolean;

  /** Draws the bubble without its tail, for grouped messages. */
  readonly isTailless?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { cn, useRootAttrs } from '../../../foundation/styles';

/** Renders one chat message bubble with author, time, delivery status and a footer, inside a `MessageGroup`. */
defineOptions({ name: 'ChatBubbleCard', inheritAttrs: false });

const slots = defineSlots<{
  /** The avatar beside the bubble, on the same side. */
  avatar?(): unknown;
  /** The rich override for the `author` prop. */
  author?(): unknown;
  /** The bubble body. */
  default(): unknown;
  /** The rich override for the `timestamp` prop. */
  timestamp?(): unknown;
  /** The footer under the bubble, such as a `ReactionBar`. */
  footer?(): unknown;
}>();

const props = withDefaults(defineProps<ChatBubbleCardProps>(), {
  side: Align.Start,
  tone: undefined,
  author: undefined,
  timestamp: undefined,
  status: undefined,
  canShowStatusOnStart: undefined,
  isTailless: undefined,
});

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');

const isEnd = computed(() => props.side === Align.End);

const effectiveTone = computed<ChatTone>(() => props.tone ?? (isEnd.value ? ChatTone.Primary : ChatTone.Default));

const isSystem = computed(() => effectiveTone.value === ChatTone.System);

const { classes, rest } = useRootAttrs(() =>
  isSystem.value ? 'flex w-full justify-center' : ['flex w-full gap-2', isEnd.value ? 'flex-row-reverse' : 'flex-row'],
);

const showStatus = computed(() => Boolean(props.status) && (isEnd.value || Boolean(props.canShowStatusOnStart)));

const bubbleClasses = computed(() =>
  cn(
    'relative inline-block px-3 py-2 text-sm break-words',
    ChatToneClass[effectiveTone.value],
    props.isTailless ? 'rounded-2xl' : isEnd.value ? 'rounded-2xl rounded-ee-sm' : 'rounded-2xl rounded-es-sm',
  ),
);

defineExpose({ el });

/* The slot checks are functions, read during render, since slot presence is not reactive. */

function hasAuthor(): boolean {
  return props.author != null || Boolean(slots.author);
}

function hasTimestamp(): boolean {
  return props.timestamp != null || Boolean(slots.timestamp);
}

/** Names the delivery state for assistive technology. */
function statusLabel(status: ChatStatus): string {
  const values = { status: locale.t(`ChatBubbleCard.${status}`, undefined, status) };
  return locale.t('ChatBubbleCard.status', values, 'Status: {status}');
}
</script>

<template>
  <div v-if="isSystem" ref="el" :data-side="props.side" v-bind="rest" :class="classes">
    <div :class="cn('text-center text-xs', ChatToneClass[ChatTone.System])"><slot /></div>
  </div>
  <div v-else ref="el" :data-side="props.side" v-bind="rest" :class="classes">
    <div v-if="$slots.avatar" class="shrink-0 self-end"><slot name="avatar" /></div>
    <div :class="cn('flex max-w-[75%] flex-col gap-1', isEnd ? 'items-end' : 'items-start')">
      <div v-if="hasAuthor()" class="text-xs font-medium text-muted-foreground">
        <slot name="author">{{ props.author }}</slot>
      </div>
      <div :class="bubbleClasses"><slot /></div>
      <div
        v-if="hasTimestamp() || showStatus"
        :class="cn('flex items-center gap-1 text-xs text-muted-foreground', isEnd ? 'flex-row-reverse' : 'flex-row')"
      >
        <span v-if="hasTimestamp()"
          ><slot name="timestamp">{{ props.timestamp }}</slot></span
        >
        <!-- aria-label is prohibited on a generic span — img role carries it. -->
        <span v-if="showStatus && props.status" role="img" :aria-label="statusLabel(props.status)">
          <component :is="ChatStatusIcon[props.status]" :class="ChatStatusIconClass[props.status]" />
        </span>
      </div>
      <div v-if="$slots.footer" :class="cn(isEnd && 'self-end')"><slot name="footer" /></div>
    </div>
  </div>
</template>
