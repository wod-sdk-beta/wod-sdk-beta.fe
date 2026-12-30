<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import { AriaAttribute } from '../../../foundation/dom';
import type { IconAdapter } from '../../../foundation/icons';
import type { ControlSize } from '../../../foundation/styles';
import type { FabButtonVariant } from '../fabButton/FabButton.variants';

/** Defines props for the speed dial's trigger. */
export interface SpeedDialGroupTriggerProps extends /* @vue-ignore */ Omit<ButtonHTMLAttributes, 'children'> {
  /** The glyph shown while closed, as an icon component; the `closedIcon` slot wins. Default `Plus`. */
  readonly closedIcon?: IconAdapter;

  /** The glyph shown while open, as an icon component; the `openIcon` slot wins. Default `X`. */
  readonly openIcon?: IconAdapter;

  /** The FabButton surface style. */
  readonly variant?: FabButtonVariant;

  /** The FabButton diameter. */
  readonly size?: ControlSize;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, watchPostEffect } from 'vue';
import { Plus, X } from 'lucide-vue-next';
import { resolveElement } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { Icon } from '../../../foundation/icons';
import { useRootAttrs } from '../../../foundation/styles';
import FabButton from '../fabButton/FabButton.vue';
import { SpeedDialTriggerClass } from './SpeedDialGroup.variants';
import { useSpeedDialContext } from './SpeedDialGroupContext';

/** Renders the speed dial's pinned FAB, swapping its glyph as the dial opens and closes. */
defineOptions({ name: 'SpeedDialGroupTrigger', inheritAttrs: false });

defineProps<SpeedDialGroupTriggerProps>();

defineSlots<{
  /** The glyph shown while the dial is open. Falls back to the `openIcon` prop, then to an `X` icon. */
  openIcon?(): unknown;

  /** The glyph shown while the dial is closed. Falls back to the `closedIcon` prop, then to a `Plus` icon. */
  closedIcon?(): unknown;
}>();

const attrs = useAttrs();
const locale = useLocale();
const context = useSpeedDialContext();
const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => SpeedDialTriggerClass, [AriaAttribute.Label]);

/* The dial names its menu by the trigger's id; a caller's own `id` wins. */
const defaultId = useId('trigger');

const fab = useTemplateRef('fab');

/** The caller's `aria-label`, else the locale's. */
const ariaLabel = computed(
  () =>
    (attrs[AriaAttribute.Label] as string | undefined) ??
    locale.t('SpeedDialGroupTrigger.label', undefined, 'Toggle actions'),
);

/** Publishes the trigger's element, where a close returns focus. */
watchPostEffect(() => {
  context.triggerEl.value = resolveElement(fab.value);
});

/** Toggles the dial, unless the caller's own click cancelled it. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  context.setOpen(!context.open);
}
</script>

<template>
  <FabButton
    ref="fab"
    :id="defaultId"
    v-bind="passthroughAttrs"
    :aria-label="ariaLabel"
    aria-haspopup="menu"
    :aria-expanded="context.open"
    :variant="variant"
    :size="size"
    :position="context.position"
    :class="rootClass"
    @click="handleClick"
  >
    <template v-if="context.open">
      <slot name="openIcon"><Icon :icon="openIcon ?? X" :size="20" /></slot>
    </template>
    <template v-else>
      <slot name="closedIcon"><Icon :icon="closedIcon ?? Plus" :size="20" /></slot>
    </template>
  </FabButton>
</template>
