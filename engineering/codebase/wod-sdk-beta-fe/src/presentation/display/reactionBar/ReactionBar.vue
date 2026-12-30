<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one reaction of a `ReactionBar`. */
export interface Reaction {
  /** The stable id, typically the emoji or its shortcode. */
  readonly key: string;

  /** The emoji in the pill. Rich content goes through the `emoji` slot. */
  readonly emoji: string | number;

  /** The number of people who reacted. */
  readonly count: number;

  /** Marks the viewer's own reaction. */
  readonly isReactedByMe?: boolean;

  /** The names of the people, shown in the pill's `title`. */
  readonly users?: ReadonlyArray<string>;
}

/** Defines props for the row of reaction pills. */
export interface ReactionBarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The reactions, one pill each. */
  readonly reactions: ReadonlyArray<Reaction>;

  /** Shows the add-reaction button while `@add` is bound. Default `true`. */
  readonly showAddButton?: boolean;

  /** Draws the emoji without the counts. Default `false`. */
  readonly isCompact?: boolean;

  /** Shows the pills nobody has used, at a zero count. Default `false`. */
  readonly showEmpty?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { SmilePlus } from 'lucide-vue-next';
import { dataAttr, useHasListener } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { ReactionAddClasses, reactionPillVariants } from './ReactionBar.variants';

/** Renders a row of reaction pills with an optional trailing add-reaction button. */
defineOptions({ name: 'ReactionBar', inheritAttrs: false });

defineSlots<{
  /** The pill glyph, per reaction. */
  emoji?(props: { reaction: Reaction; index: number }): unknown;
}>();

/* A default keeps a missing or not yet loaded `reactions` from taking the page down; Vue still warns. */
const props = withDefaults(defineProps<ReactionBarProps>(), {
  reactions: () => [],
  showAddButton: true,
  isCompact: false,
  showEmpty: false,
});

const emit = defineEmits<{
  /** Fires when a reaction pill is activated, with its key. */
  react: [key: string];
  /** Fires when the add button is activated; the button renders only while `@add` is bound. */
  add: [];
}>();

const locale = useLocale();
const hasAddListener = useHasListener('add');
const { classes, rest } = useRootAttrs(() => 'inline-flex flex-wrap items-center gap-1');
const el = useTemplateRef<HTMLDivElement>('el');

const visible = computed(() => (props.showEmpty ? props.reactions : props.reactions.filter((r) => r.count > 0)));

defineExpose({ el });

/** Lists the people who reacted, when they are known. */
function pillTitle(reaction: Reaction): string | undefined {
  return reaction.users?.length ? reaction.users.join(', ') : undefined;
}
</script>

<template>
  <div
    ref="el"
    role="group"
    :aria-label="locale.t('ReactionBar.reactions', undefined, 'Reactions')"
    v-bind="rest"
    :class="classes"
  >
    <button
      v-for="(reaction, index) in visible"
      :key="reaction.key"
      type="button"
      :aria-pressed="reaction.isReactedByMe === true"
      :data-active="dataAttr(reaction.isReactedByMe)"
      :title="pillTitle(reaction)"
      :class="reactionPillVariants({ isReacted: reaction.isReactedByMe === true })"
      @click="emit('react', reaction.key)"
    >
      <span class="text-sm leading-none">
        <slot name="emoji" :reaction="reaction" :index="index">{{ reaction.emoji }}</slot>
      </span>
      <span v-if="!props.isCompact" class="font-medium tabular-nums">{{ reaction.count }}</span>
    </button>
    <button
      v-if="props.showAddButton && hasAddListener"
      type="button"
      :aria-label="locale.t('ReactionBar.addReaction', undefined, 'Add reaction')"
      :class="cn(ReactionAddClasses)"
      @click="emit('add')"
    >
      <SmilePlus class="h-3.5 w-3.5" />
    </button>
  </div>
</template>
