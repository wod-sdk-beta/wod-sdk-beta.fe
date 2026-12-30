<script lang="ts">
import type { NativeButtonAttributes } from '../forms/NativeElementAttributes';

/** Defines props for the close button of a dialog panel. */
export interface OverlayCloseButtonProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** Merges onto the single slot child instead of rendering a `<button>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { X } from 'lucide-vue-next';
import { ButtonType, resolveElement } from '../../foundation/dom';
import { useLocale } from '../../foundation/i18n';
import { Primitive } from '../../foundation/primitives';
import { FocusRing, useRootAttrs } from '../../foundation/styles';
import { useOverlayChromeContext } from './OverlayChrome';

/** Renders the button that closes the enclosing dialog and returns focus to its trigger. */
defineOptions({ name: 'OverlayCloseButton', inheritAttrs: false });

/** The button content. Default an `X` glyph. */
defineSlots<{ default?(): unknown }>();

const props = withDefaults(defineProps<OverlayCloseButtonProps>(), { asChild: false });

const locale = useLocale();
const context = useOverlayChromeContext();
const { classes, rest } = useRootAttrs(() => {
  if (props.asChild) return undefined;
  return [
    'absolute end-4 top-[calc(1rem+var(--ui-overlay-inset-top,0px))] grid h-7 w-7 place-items-center rounded-sm',
    'text-muted-foreground transition-colors hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
    FocusRing.Ring,
  ];
});
const inner = useTemplateRef<ComponentPublicInstance>('inner');
const el = computed(() => resolveElement(inner.value));

/** Closes the dialog unless the caller's own handler prevented the click. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  context.close();
}

defineExpose({ el });
</script>

<template>
  <Primitive
    ref="inner"
    as="button"
    :as-child="props.asChild"
    :type="ButtonType.Button"
    :aria-label="$slots.default ? undefined : locale.t('OverlayCloseButton.close', undefined, 'Close')"
    v-bind="rest"
    :class="classes"
    @click="handleClick"
  >
    <slot><X class="h-4 w-4" /></slot>
  </Primitive>
</template>
