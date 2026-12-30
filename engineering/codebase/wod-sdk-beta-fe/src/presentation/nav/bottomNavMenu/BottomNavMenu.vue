<script lang="ts">
import { AriaAttribute } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { BottomNavSurfaceClass, NavbarVariant } from '../../layout/navbar/Navbar.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the mobile bottom navigation bar. */
export interface BottomNavMenuProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the bar pins to the bottom of the viewport. Default `true`; `false` keeps it in flow. */
  readonly isFixed?: boolean;

  /** The surface; `glass` puts the theme's edge on the top border and casts its shadow up. Default `solid`. */
  readonly variant?: NavbarVariant;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { useLocale } from '../../../foundation/i18n';

/** Renders a phone's bottom bar: three to five places as equal-width tabs, clear of the home indicator. */
defineOptions({ name: 'BottomNavMenu', inheritAttrs: false });

defineSlots<{
  /** The `BottomNavMenuItem` destinations. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<BottomNavMenuProps>(), { isFixed: true, variant: NavbarVariant.Solid });

const attrs = useAttrs();
const locale = useLocale();

/** The landmark's name: the caller's `aria-label`, else the localized default. */
const landmarkName = computed(
  () => (attrs[AriaAttribute.Label] as string | undefined) ?? locale.t('BottomNavMenu.label', undefined, 'Primary'),
);

const { classes, rest } = useRootAttrs(
  () => [
    'border-t',
    BottomNavSurfaceClass[props.variant],
    'pb-[env(safe-area-inset-bottom)]',
    props.isFixed && 'fixed inset-x-0 bottom-0 z-sticky',
  ],
  [AriaAttribute.Label],
);
</script>

<template>
  <nav v-bind="rest" :aria-label="landmarkName" :class="classes">
    <ul role="list" class="mx-auto grid max-w-lg auto-cols-fr grid-flow-col">
      <slot />
    </ul>
  </nav>
</template>
