<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one comment of a `CommentThreadGroup`. */
export interface CommentThreadGroupItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The author name. Rich content goes through the `author` slot. */
  readonly author: string | number;

  /** The time or other metadata. Rich content goes through the `timestamp` slot. */
  readonly timestamp?: string | number;

  /** Starts with the replies folded. */
  readonly defaultCollapsed?: boolean;

  /** Marks the comment as highlighted, such as the original post. */
  readonly isHighlighted?: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref, useId, useSlots, useTemplateRef } from 'vue';
import { ChevronDown, ChevronRight } from 'lucide-vue-next';
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { NodeContent, renderableChildren } from '../../../foundation/primitives';
import { cn, useRootAttrs } from '../../../foundation/styles';
import {
  CommentCollapseClasses,
  CommentHighlightClass,
  CommentRailButtonClasses,
  CommentRailTrackClass,
  CommentShowRepliesClasses,
} from './CommentThreadGroupItem.variants';

/** Renders one comment: avatar and collapse rail, header line, body, actions and nested replies. */
defineOptions({ name: 'CommentThreadGroupItem', inheritAttrs: false });

defineSlots<{
  /** The avatar or author photo. */
  avatar?(): unknown;
  /** The rich override for the `author` prop. */
  author?(): unknown;
  /** The pill after the author, such as "OP". */
  badge?(): unknown;
  /** The rich override for the `timestamp` prop. */
  timestamp?(): unknown;
  /** The comment body. */
  default(): unknown;
  /** The actions under the body, such as Reply or Report. */
  actions?(): unknown;
  /** The nested `CommentThreadGroupItem` replies. */
  replies?(): unknown;
}>();

const props = withDefaults(defineProps<CommentThreadGroupItemProps>(), {
  timestamp: undefined,
  defaultCollapsed: false,
  isHighlighted: undefined,
});

const slots = useSlots();
const locale = useLocale();
const { classes, rest } = useRootAttrs(() => ['flex gap-2 rounded-md', props.isHighlighted && CommentHighlightClass]);
const el = useTemplateRef<HTMLDivElement>('el');
const repliesId = useId();

const isCollapsed = ref(props.defaultCollapsed);

const railTrackClasses = computed(() => cn(CommentRailTrackClass, isCollapsed.value && 'opacity-40'));

defineExpose({ el });

/** Returns the rendered replies; the template reads it once per render and reuses the result. */
function replyNodes() {
  return renderableChildren(slots.replies?.());
}

/** Checks for the time; read during render, since slot presence is not reactive. */
function hasTimestamp(): boolean {
  return props.timestamp != null || Boolean(slots.timestamp);
}

/** Names the rail button after what it does next. */
function railLabel(): string {
  return isCollapsed.value
    ? locale.t('CommentThreadGroupItem.expandReplies', undefined, 'Expand replies')
    : locale.t('CommentThreadGroupItem.collapseReplies', undefined, 'Collapse replies');
}

/** Labels the button that opens the folded replies. */
function showRepliesLabel(count: number): string {
  return translateCount(
    locale,
    count,
    { count: writeNumber(count, locale.locale.value) },
    {
      one: ['CommentThreadGroupItem.showReply', 'Show {count} reply'],
      many: ['CommentThreadGroupItem.showReplies', 'Show {count} replies'],
    },
  );
}
</script>

<template>
  <div ref="el" role="listitem" :data-highlighted="dataAttr(props.isHighlighted)" v-bind="rest" :class="classes">
    <!-- The one-item `v-for` calls the replies slot once per render for every part that reads it. -->
    <template v-for="(replies, hoist) in [replyNodes()]" :key="hoist">
      <div class="flex flex-col items-center gap-1">
        <div class="shrink-0"><slot name="avatar" /></div>
        <button
          v-if="replies.length > 0"
          type="button"
          :aria-label="railLabel()"
          :aria-expanded="!isCollapsed"
          :aria-controls="repliesId"
          :class="cn(CommentRailButtonClasses)"
          @click="isCollapsed = !isCollapsed"
        >
          <span aria-hidden="true" :class="railTrackClasses" />
        </button>
      </div>

      <div class="flex-1 min-w-0">
        <div class="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span class="font-medium text-foreground">
            <slot name="author">{{ props.author }}</slot>
          </span>
          <slot name="badge" />
          <span v-if="hasTimestamp()" class="text-xs text-muted-foreground">
            <slot name="timestamp">{{ props.timestamp }}</slot>
          </span>
        </div>
        <div class="mt-1 text-sm text-foreground"><slot /></div>
        <div v-if="$slots.actions" class="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <slot name="actions" />
        </div>

        <template v-if="replies.length > 0">
          <div :class="cn('mt-2', isCollapsed && 'hidden')">
            <div :id="repliesId" role="list" class="flex flex-col gap-3 border-s border-border ps-3">
              <NodeContent :node="replies" />
            </div>
          </div>
          <button
            type="button"
            :aria-expanded="!isCollapsed"
            :aria-controls="repliesId"
            :class="cn(isCollapsed ? CommentShowRepliesClasses : CommentCollapseClasses)"
            @click="isCollapsed = !isCollapsed"
          >
            <template v-if="isCollapsed">
              <ChevronRight class="h-3 w-3 rtl:-scale-x-100" />
              {{ showRepliesLabel(replies.length) }}
            </template>
            <template v-else>
              <ChevronDown class="h-3 w-3" />
              {{ locale.t('CommentThreadGroupItem.collapse', undefined, 'Collapse') }}
            </template>
          </button>
        </template>
      </div>
    </template>
  </div>
</template>
