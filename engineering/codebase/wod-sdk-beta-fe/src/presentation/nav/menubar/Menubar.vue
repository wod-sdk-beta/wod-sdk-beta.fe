<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the application menu bar. */
export interface MenubarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The id of the currently-open menu, or `null` if none. Controlled. */
  readonly modelValue?: string | null;

  /** The initially-open menu id when uncontrolled. Default `null`. */
  readonly defaultValue?: string | null;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { isRightToLeft, KeyExtensions, resolveElement } from '../../../foundation/dom';
import { RovingFocusGroup, type ComponentElement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Axis, useRootAttrs } from '../../../foundation/styles';
import { createMenuItemRegistry } from '../menu/MenuItemRegistry';
import { menubarVariants } from './Menubar.variants';
import { menubarContextKey } from './MenubarContext';

/** Renders the application menu bar — one composite tab stop holding a single menu open at a time. */
defineOptions({ name: 'Menubar', inheritAttrs: false });

/** The `MenubarMenu` entries. */
defineSlots<{ default(): unknown }>();

/* An absent `modelValue` stays `undefined`, which selects uncontrolled mode; `null` is a real value. */
const props = withDefaults(defineProps<MenubarProps>(), { modelValue: undefined, defaultValue: null });

const emit = defineEmits<{
  /** Fires when the reader opens a different menu — carries its id, or `null` once all close. */
  'update:modelValue': [value: string | null];
}>();

const root = useTemplateRef<ComponentElement>('root');
const el = computed(() => resolveElement(root.value));

const { value: activeId, setValue: setActiveId } = useControlled<string | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

const triggers = createMenuItemRegistry();

function navigate(fromId: string, event: KeyboardEvent): boolean {
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(el.value));
  if (event.key !== next && event.key !== previous) return false;
  event.preventDefault();
  const trigger = triggers.find(event.key === next ? 1 : -1, fromId);
  trigger?.el()?.focus();
  if (trigger && activeId.value !== null) setActiveId(trigger.id);
  return true;
}

provide(menubarContextKey, { activeId, setActiveId, registerTrigger: triggers.register, navigate });

const { classes, rest } = useRootAttrs(() => menubarVariants());

defineExpose({ el });
</script>

<template>
  <!-- The bar is one tab stop: a single trigger holds tabindex 0. The role replaces the primitive's `group`. -->
  <RovingFocusGroup ref="root" :orientation="Axis.Horizontal" can-loop role="menubar" v-bind="rest" :class="classes">
    <slot />
  </RovingFocusGroup>
</template>
