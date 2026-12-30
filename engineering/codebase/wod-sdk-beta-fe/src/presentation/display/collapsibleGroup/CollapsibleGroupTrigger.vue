<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the disclosure toggle. */
export interface CollapsibleGroupTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** Whether the slot child renders as the trigger in place of a `<button>`, with its attributes merged in. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { shallowRef } from 'vue';
import { ButtonType, dataAttr, HtmlElement, openState, resolveElement } from '../../../foundation/dom';
import { Primitive } from '../../../foundation/primitives';
import { useCollapsibleContext } from './CollapsibleGroupContext';

/** Renders the disclosure toggle, owning `aria-expanded` and `aria-controls` for its pane. */
defineOptions({ name: 'CollapsibleGroupTrigger', inheritAttrs: false });

defineSlots<{
  /** The trigger content. */
  default(): unknown;
}>();

withDefaults(defineProps<CollapsibleGroupTriggerProps>(), { asChild: false });

const context = useCollapsibleContext();

/** The rendered element. */
const el = shallowRef<HTMLElement | null>(null);
const setEl = (value: unknown): void => {
  el.value = resolveElement(value);
};

/** Toggles the pane, unless the caller's own click handler, which runs first, prevented the default. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented || context.disabled) return;
  context.setOpen(!context.open);
}

/* In the template `$attrs` follows the own attributes, so a caller's wins; the own click runs after theirs. */
defineExpose({ el });
</script>

<template>
  <Primitive
    :ref="setEl"
    :as="HtmlElement.Button"
    :as-child="asChild"
    :id="context.triggerId"
    :type="ButtonType.Button"
    :aria-expanded="context.open"
    :aria-controls="context.contentId"
    :data-state="openState(context.open)"
    :data-disabled="dataAttr(context.disabled)"
    :disabled="context.disabled"
    v-bind="$attrs"
    @click="handleClick"
  >
    <slot />
  </Primitive>
</template>
