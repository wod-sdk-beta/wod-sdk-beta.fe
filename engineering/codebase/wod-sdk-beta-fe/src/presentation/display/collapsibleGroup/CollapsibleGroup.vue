<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the disclosure root. */
export interface CollapsibleGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The open state, controlled; the `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** Whether the trigger stops toggling. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { provide, useTemplateRef } from 'vue';
import { dataAttr, openState } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useOpenState } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { CollapsibleGroupKey } from './CollapsibleGroupContext';

/** Renders the disclosure root that owns the open state and the trigger and content id pair. */
defineOptions({ name: 'CollapsibleGroup', inheritAttrs: false });

defineSlots<{
  /** The `CollapsibleGroupTrigger` and the `CollapsibleGroupContent`. */
  default(): unknown;
}>();

/* `open: undefined` keeps an absent prop apart from `false`, which would select the controlled mode. */
const props = withDefaults(defineProps<CollapsibleGroupProps>(), {
  open: undefined,
  defaultOpen: false,
  isDisabled: false,
});

const emit = defineEmits<{
  /** Fires when the pane opens or closes. */
  'update:open': [open: boolean];
}>();

const { open, setOpen } = useOpenState(props, emit);
const { classes, rest } = useRootAttrs();
const el = useTemplateRef<HTMLDivElement>('el');

const contentId = useId();
const triggerId = useId();

provide(CollapsibleGroupKey, {
  get open() {
    return open.value;
  },
  setOpen,
  contentId,
  triggerId,
  get disabled() {
    return props.isDisabled;
  },
});

/* In the template `rest` follows the component's own attributes, so a caller's `data-state` wins. */
defineExpose({ el });
</script>

<template>
  <div ref="el" :data-state="openState(open)" :data-disabled="dataAttr(isDisabled)" v-bind="rest" :class="classes">
    <slot />
  </div>
</template>
