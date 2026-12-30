<script lang="ts">
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one item of the navigation strip. */
export interface NavigationMenuItemProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The stable id the open panel is tracked by. */
  readonly value: string;
}
</script>

<script setup lang="ts">
import { computed, provide, shallowRef, useTemplateRef } from 'vue';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import { navigationMenuItemContextKey, useNavigationMenuContext } from './NavigationMenuContext';

/** Renders one `<li>` of the strip, pairing a trigger or link with its content panel. */
defineOptions({ name: 'NavigationMenuItem', inheritAttrs: false });

/** The trigger or link, and the optional content. */
defineSlots<{ default(): unknown }>();

const props = defineProps<NavigationMenuItemProps>();

const nav = useNavigationMenuContext();
const el = useTemplateRef<HTMLLIElement>('el');

provide(navigationMenuItemContextKey, {
  get value() {
    return props.value;
  },
  open: computed(() => nav.activeId.value === props.value),
  triggerEl: shallowRef<HTMLElement | null>(null),
  contentId: useId(),
  triggerId: useId(),
});

// The list is a `<div role="list">`, so no reset removes this item's disc marker.
const { classes, rest } = useRootAttrs(() => 'relative list-none');

defineExpose({ el });
</script>

<template>
  <!-- An `<li>` maps to `listitem` only under a `ul` or `ol`, so the role is stated. -->
  <li ref="el" role="listitem" v-bind="rest" :class="classes"><slot /></li>
</template>
