<script lang="ts">
import { cn } from '../../../foundation/styles';
import type { AppSwitcherItem, AppSwitcherMenuProps } from '../../nav/appSwitcherMenu/AppSwitcherMenu.vue';
import type { AppFrameSwitcher } from './AppFrame.vue';
import {
  BrandCellClass,
  BrandLinkClass,
  OpenBrandCellClass,
  RailBrandCellClass,
  VersionMotionClass,
} from './AppFrame.variants';

/** @internal Defines props for the brand of an `AppFrame`, with the version beside it. */
export interface AppFrameBrandProps {
  /** Whether the brand has its own cell above the sidebar, as wide as it; else it opens the bar's row. */
  readonly isAboveSidebar?: boolean;

  /** Whether only the mark fits: over the icon rail and in a phone's bar. */
  readonly isRail: boolean;

  /** Whether the frame's transitions are armed. */
  readonly isReady: boolean;

  /** The colour of the cell's hairline. */
  readonly edgeClass: string;

  /** The suite's apps and sites; given, the brand is the app switcher. */
  readonly apps?: ReadonlyArray<AppSwitcherItem>;

  /** The key of this app among `apps`. */
  readonly currentApp?: string;

  /** The app name on the switcher. */
  readonly appLabel?: string;

  /** The switcher's second line. */
  readonly appSubtitle?: string;

  /** The switcher's own strings, breakpoint and surface. */
  readonly switcher?: AppFrameSwitcher & Pick<AppSwitcherMenuProps, 'variant'>;

  /** The version this tab loaded. */
  readonly version?: string;

  /** The version the host serves now. */
  readonly runningVersion?: string | null;

  /** The version badge's tooltip. */
  readonly versionLabel?: string;

  /** The stale version badge's name. */
  readonly versionUpdateLabel?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import VersionPill from '../../display/versionPill/VersionPill.vue';
import AppSwitcherMenu from '../../nav/appSwitcherMenu/AppSwitcherMenu.vue';

/** Renders the frame's brand, the app switcher or the app's own, with the version beside it. */
defineOptions({ name: 'AppFrameBrand', inheritAttrs: false });

defineSlots<{
  /** The app's brand, or the switcher's mark where `apps` is given. */
  default?(props: { isRail: boolean }): unknown;
}>();

const props = withDefaults(defineProps<AppFrameBrandProps>(), {
  isAboveSidebar: false,
  apps: undefined,
  currentApp: undefined,
  appLabel: undefined,
  appSubtitle: undefined,
  switcher: undefined,
  version: undefined,
  runningVersion: undefined,
  versionLabel: undefined,
  versionUpdateLabel: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader asks for the newer release. */
  reload: [];
}>();

const classes = computed(() =>
  props.isAboveSidebar
    ? cn(BrandCellClass, props.isRail ? RailBrandCellClass : OpenBrandCellClass, BrandLinkClass, props.edgeClass)
    : cn('flex shrink-0 items-center gap-2', BrandLinkClass),
);

const versionProps = computed(() => ({
  version: props.version ?? '',
  runningVersion: props.runningVersion,
  label: props.versionLabel,
  updateLabel: props.versionUpdateLabel,
  onReload: () => emit('reload'),
}));
</script>

<template>
  <div :class="classes" data-app-frame-brand>
    <AppSwitcherMenu
      v-if="props.apps"
      :items="props.apps"
      :current="props.currentApp ?? ''"
      :label="props.appLabel"
      :subtitle="props.appSubtitle"
      :is-compact="props.isRail"
      v-bind="props.switcher"
      :class="props.isAboveSidebar ? 'shrink' : undefined"
    >
      <template v-if="$slots.default" #mark><slot :is-rail="true" /></template>
    </AppSwitcherMenu>
    <slot v-else :is-rail="props.isRail" />
    <template v-if="props.version">
      <!-- Over the rail the version takes no width at once, so the centred brand does not drift while it folds. -->
      <div
        v-if="props.isAboveSidebar"
        :inert="props.isRail"
        :class="[
          'grid min-w-0',
          props.isRail ? 'max-w-0 grid-cols-[0fr] opacity-0' : 'grid-cols-[1fr]',
          props.isReady && VersionMotionClass,
        ]"
      >
        <div class="min-w-0 overflow-hidden">
          <VersionPill v-bind="versionProps" class="ms-2 w-max max-w-[calc(100%-0.5rem)]" />
        </div>
      </div>
      <VersionPill v-else-if="!props.isRail" v-bind="versionProps" />
    </template>
  </div>
</template>
