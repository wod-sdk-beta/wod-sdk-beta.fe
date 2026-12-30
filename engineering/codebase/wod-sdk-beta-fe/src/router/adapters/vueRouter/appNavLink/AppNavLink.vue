<script lang="ts">
import type { RouteLocationRaw } from 'vue-router';

import type { LazyRoute } from '../RouteConfig';
import type { NativeAnchorAttributes } from '../../../../presentation/forms/NativeElementAttributes';

/** Defines the props for {@link AppNavLink}; `aria-current` is left to `NavItem`. */
export interface AppNavLinkProps extends /* @vue-ignore */ NativeAnchorAttributes {
  /** The destination — a path, or a full `RouteLocationRaw` (named route, params, query). */
  readonly to: RouteLocationRaw;

  /** Whether to match the destination exactly (no descendant paths) for the active state. */
  readonly isExact?: boolean;

  /** Whether to replace the current history entry instead of pushing. */
  readonly replace?: boolean;

  /** Whether to animate this navigation with the View Transitions API. */
  readonly viewTransition?: boolean;

  /** The destination's lazy module — warmed on hover / focus (intent prefetch). */
  readonly prefetch?: LazyRoute;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { RouterLink } from 'vue-router';

import { NavItem } from '../../../../presentation/nav';

import { useAppLink } from '../hooks/UseAppLink';

/** Renders a nav row — `NavItem` chrome (`as-child`) forwarding to a `<RouterLink>`, active from the route match. */
defineOptions({ name: 'AppNavLink', inheritAttrs: false });

defineSlots<{
  /** The link label — React's `children`. */
  default(): unknown;

  /** The leading icon. React's `icon` prop. */
  icon?(): unknown;

  /** The trailing slot — typically a count badge or status dot. */
  trailing?(): unknown;
}>();

/* Undeclared means `undefined`, since a `false` cast would pin `replace` off and override fallthrough. */
const props = withDefaults(defineProps<AppNavLinkProps>(), {
  isExact: undefined,
  replace: undefined,
  viewTransition: undefined,
  prefetch: undefined,
});

const attrs = useAttrs();

const { isActive, intent } = useAppLink(props);
</script>

<template>
  <NavItem as-child :is-active="isActive" v-bind="attrs">
    <template v-if="$slots.icon" #icon><slot name="icon" /></template>
    <RouterLink :to="props.to" :replace="props.replace" :view-transition="props.viewTransition" v-bind="intent">
      <slot />
    </RouterLink>
    <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
  </NavItem>
</template>
