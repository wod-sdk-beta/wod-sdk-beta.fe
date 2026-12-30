<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import { AvatarSize } from '../avatar/Avatar.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the overlapping stack of avatars. */
export interface AvatarGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The most avatars to draw, the rest counted in a "+N" tile; rounded, at least 0. Default every one. */
  readonly maxVisible?: number;

  /** The size of every avatar. Default `md`. */
  readonly size?: AvatarSize;

  /** How far each avatar covers the one before it: pixels or a CSS length. Default `0.5rem`. */
  readonly overlap?: SizeValue;
}
</script>

<script setup lang="ts">
import { cloneVNode, useSlots, useTemplateRef, type CSSProperties, type VNode } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { renderableChildren } from '../../../foundation/primitives';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import Avatar from '../avatar/Avatar.vue';

/** Renders a stack of overlapping `Avatar` children, with a "+N" tile once they exceed `maxVisible`. */
defineOptions({ name: 'AvatarGroup', inheritAttrs: false });

defineSlots<{
  /** The `Avatar` children. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<AvatarGroupProps>(), {
  maxVisible: undefined,
  size: AvatarSize.Md,
  overlap: '0.5rem',
});

const slots = useSlots();
const locale = useLocale();
const { classes, rest } = useRootAttrs(() => 'inline-flex items-center');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });

/** Splits the children into the ones drawn, each at the group's size, and the count of the rest. */
function stack(): { visible: Array<VNode>; overflow: number } {
  const all = renderableChildren(slots.default?.());
  const limit = props.maxVisible;
  const visible = limit !== undefined && Number.isFinite(limit) ? all.slice(0, Math.max(0, Math.round(limit))) : all;
  return {
    visible: visible.map((child) => cloneVNode(child, { size: props.size })),
    overflow: all.length - visible.length,
  };
}

/** Pulls a tile back over the one before it, on the inline start. */
function overlapStyle(): CSSProperties {
  return { marginInlineStart: `calc(-1 * ${CssExtensions.toCss(props.overlap)})` };
}
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <template v-for="(group, hoist) in [stack()]" :key="hoist">
      <div
        v-for="(child, index) in group.visible"
        :key="child.key ?? index"
        class="rounded-full ring-2 ring-background"
        :style="index > 0 ? overlapStyle() : undefined"
      >
        <component :is="child" />
      </div>
      <!-- "+3" is the tile's look; its name says what it counts. -->
      <Avatar
        v-if="group.overflow > 0"
        :size="props.size"
        :fallback="`+${group.overflow}`"
        :alt="locale.t('AvatarGroup.more', { count: group.overflow }, '{count} more')"
        class="ring-2 ring-background"
        :style="group.visible.length > 0 ? overlapStyle() : undefined"
      />
    </template>
  </div>
</template>
