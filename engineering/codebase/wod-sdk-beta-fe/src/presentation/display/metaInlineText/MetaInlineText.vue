<script lang="ts">
import { Gap } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `MetaInlineText`. */
export interface MetaInlineTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The gap between the meta items. Default `Gap.Step2`. */
  readonly gap?: Gap;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import InlineLayout from '../../layout/inlineLayout/InlineLayout.vue';

/** Renders an inline row of meta items with an optional trailing actions slot. */
defineOptions({ name: 'MetaInlineText', inheritAttrs: false });

defineSlots<{
  /** The meta items at the start. */
  default(): unknown;

  /** The actions at the end, typically small buttons. */
  actions?(): unknown;
}>();

const props = withDefaults(defineProps<MetaInlineTextProps>(), { gap: Gap.Step2 });

const { classes, rest } = useRootAttrs(() => 'w-full');
const inner = useTemplateRef<InstanceType<typeof InlineLayout>>('inner');

/** The inner `InlineLayout`'s root element. */
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <InlineLayout ref="inner" :gap="props.gap" v-bind="rest" :class="classes">
    <slot />
    <div v-if="$slots.actions" class="ms-auto flex items-center gap-1">
      <slot name="actions" />
    </div>
  </InlineLayout>
</template>
