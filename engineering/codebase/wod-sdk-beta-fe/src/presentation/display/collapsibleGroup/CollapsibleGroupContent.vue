<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the disclosure pane. */
export interface CollapsibleGroupContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the closed pane stays mounted. */
  readonly isForceMounted?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { openState, resolveElement } from '../../../foundation/dom';
import { Presence } from '../../../foundation/primitives';
import { useCollapsibleContext } from './CollapsibleGroupContext';
import CollapsibleGroupContentInner from './CollapsibleGroupContentInner.vue';

/** Renders the disclosure pane, which stays mounted until its close animation ends. */
defineOptions({ name: 'CollapsibleGroupContent', inheritAttrs: false });

defineSlots<{
  /** The pane content. */
  default(): unknown;
}>();

withDefaults(defineProps<CollapsibleGroupContentProps>(), {
  isForceMounted: undefined,
});

const context = useCollapsibleContext();
const inner = useTemplateRef<InstanceType<typeof CollapsibleGroupContentInner>>('inner');

/** The rendered pane. */
const el = computed(() => resolveElement(inner.value));

/* In the template a force-mounted pane states its own `data-state`; `Presence` supplies it otherwise. */
defineExpose({ el });
</script>

<template>
  <CollapsibleGroupContentInner v-if="isForceMounted" ref="inner" :data-state="openState(context.open)" v-bind="$attrs">
    <slot />
  </CollapsibleGroupContentInner>
  <Presence v-else :is-present="context.open">
    <CollapsibleGroupContentInner ref="inner" v-bind="$attrs">
      <slot />
    </CollapsibleGroupContentInner>
  </Presence>
</template>
