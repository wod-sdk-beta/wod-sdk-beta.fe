<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the chrome of a thread panel. */
export interface ThreadViewProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'title'> {
  /** The header title. Default `"Thread"`. Rich content goes through the `title` slot. */
  readonly title?: string | number;

  /** The line under the title, such as "in #engineering". Rich content goes through the `subtitle` slot. */
  readonly subtitle?: string | number;

  /** The reply-count text; counted from the replies when omitted, and `null` hides the whole row. */
  readonly replyCount?: string | number | null;

  /** Shows the close button while `@close` is bound. Default `true`. */
  readonly showCloseButton?: boolean;
}
</script>

<script setup lang="ts">
import { useSlots, useTemplateRef } from 'vue';
import { X as CloseIcon } from 'lucide-vue-next';
import { useHasListener } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { renderableChildren } from '../../../foundation/primitives';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { ThreadViewCloseClasses } from './ThreadView.variants';

/** Renders the chrome of a thread panel: header, parent message, reply count, replies and composer. */
defineOptions({ name: 'ThreadView', inheritAttrs: false });

defineSlots<{
  /** The rich override for the `title` prop. */
  title?(): unknown;
  /** The rich override for the `subtitle` prop. */
  subtitle?(): unknown;
  /** The parent message, such as a `ChatBubbleCard`. */
  parent(): unknown;
  /** The rich override for the `replyCount` prop. */
  replyCount?(): unknown;
  /** The reply messages. */
  default(): unknown;
  /** The composer at the bottom of the panel. */
  composer?(): unknown;
}>();

const componentProps = withDefaults(defineProps<ThreadViewProps>(), {
  subtitle: undefined,
  replyCount: undefined,
  showCloseButton: true,
});
const props = useLocaleDefaults(componentProps, 'ThreadView', { title: 'Thread' });

const emit = defineEmits<{
  /** Fires when the close button is activated; the button renders only while `@close` is bound. */
  close: [];
}>();

const slots = useSlots();
const locale = useLocale();
const hasCloseListener = useHasListener('close');
const { classes, rest } = useRootAttrs(() => 'flex h-full min-h-0 flex-col rounded-md border border-border bg-card');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });

/** Checks for the second line; read during render, since slot presence is not reactive. */
function hasSubtitle(): boolean {
  return props.subtitle != null || Boolean(slots.subtitle);
}

/** Words the number of replies rendered in the default slot; read during render. */
function countedReplies(): string {
  const count = renderableChildren(slots.default?.()).length;
  if (count === 0) return locale.t('ThreadView.noReplies', undefined, 'No replies yet');

  return translateCount(
    locale,
    count,
    { count: writeNumber(count, locale.locale.value) },
    { one: ['ThreadView.reply', '{count} reply'], many: ['ThreadView.replies', '{count} replies'] },
  );
}
</script>

<template>
  <div
    ref="el"
    role="complementary"
    :aria-label="locale.t('ThreadView.thread', undefined, 'Thread')"
    v-bind="rest"
    :class="classes"
  >
    <header class="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
      <div class="min-w-0">
        <div class="text-sm font-semibold text-foreground">
          <slot name="title">{{ props.title }}</slot>
        </div>
        <div v-if="hasSubtitle()" class="text-xs text-muted-foreground">
          <slot name="subtitle">{{ props.subtitle }}</slot>
        </div>
      </div>
      <button
        v-if="props.showCloseButton && hasCloseListener"
        type="button"
        :aria-label="locale.t('ThreadView.closeThread', undefined, 'Close thread')"
        :class="cn(ThreadViewCloseClasses)"
        @click="emit('close')"
      >
        <CloseIcon class="h-4 w-4" />
      </button>
    </header>
    <div class="flex-1 min-h-0 overflow-y-auto px-4 py-3">
      <div><slot name="parent" /></div>
      <div v-if="props.replyCount !== null" class="my-3 flex items-center gap-3">
        <span class="text-xs text-muted-foreground">
          <slot name="replyCount">{{ props.replyCount ?? countedReplies() }}</slot>
        </span>
        <span aria-hidden="true" class="h-px flex-1 bg-border" />
      </div>
      <div class="flex flex-col gap-2"><slot /></div>
    </div>
    <div v-if="$slots.composer" class="border-t border-border px-3 py-2">
      <slot name="composer" />
    </div>
  </div>
</template>
