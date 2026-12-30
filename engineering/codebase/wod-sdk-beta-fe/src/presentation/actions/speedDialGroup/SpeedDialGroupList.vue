<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { SpeedDialListClass } from './SpeedDialGroup.variants';

/** Renders the `<ul>` an open speed dial fans its actions into; the `group` its items animate off. */
defineOptions({ name: 'SpeedDialGroupList', inheritAttrs: false });

defineSlots<{
  /** The `SpeedDialGroupAction` items the list fans out, each its own `<li>`. */
  default(): unknown;
}>();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => SpeedDialListClass);
</script>

<template>
  <ul role="menu" :class="rootClass" v-bind="passthroughAttrs">
    <slot />
  </ul>
</template>
