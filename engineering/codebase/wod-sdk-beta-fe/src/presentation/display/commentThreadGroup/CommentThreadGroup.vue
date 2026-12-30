<script lang="ts">
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- exported name; attributes fall through. */
export interface CommentThreadGroupProps {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the root list of a comment thread; replies nest as lists through each item's `replies` slot. */
defineOptions({ name: 'CommentThreadGroup', inheritAttrs: false });

defineSlots<{
  /** The `CommentThreadGroupItem` rows. */
  default(): unknown;
}>();

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => 'flex flex-col gap-3');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    role="list"
    :aria-label="locale.t('CommentThreadGroup.comments', undefined, 'Comments')"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </div>
</template>
