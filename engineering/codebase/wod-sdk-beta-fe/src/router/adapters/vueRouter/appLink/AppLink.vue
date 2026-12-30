<script lang="ts">
import type { AnchorHTMLAttributes } from 'vue';
import type { RouteLocationRaw } from 'vue-router';

import type { LazyRoute } from '../RouteConfig';

/** @internal The native anchor attributes `AppLinkProps` accepts — everything but the resolved `href`. */
type AppLinkAttributes = Omit<AnchorHTMLAttributes, 'href'>;

/** Defines the props for {@link AppLink}. */
export interface AppLinkProps extends /* @vue-ignore */ AppLinkAttributes {
  /** The destination — a path, or a full `RouteLocationRaw` (named route, params, query). */
  readonly to: RouteLocationRaw;

  /** Whether only the exact destination, not its descendant paths, marks the link active. */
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
import { RouterLink } from 'vue-router';

import { dataAttr } from '../../../../foundation/dom';
import { useAppLink } from '../hooks/UseAppLink';

/** A plain in-app link, marked `data-active` and warming its page on intent. */
defineOptions({ name: 'AppLink' });

const props = withDefaults(defineProps<AppLinkProps>(), {
  isExact: undefined,
  replace: undefined,
  viewTransition: undefined,
  prefetch: undefined,
});

defineSlots<{
  /** The link's content. */
  default(): unknown;
}>();

const { isActive, intent } = useAppLink(props);
</script>

<template>
  <RouterLink
    :to="props.to"
    :replace="props.replace"
    :view-transition="props.viewTransition"
    :data-active="dataAttr(isActive)"
    v-bind="intent"
  >
    <slot />
  </RouterLink>
</template>
