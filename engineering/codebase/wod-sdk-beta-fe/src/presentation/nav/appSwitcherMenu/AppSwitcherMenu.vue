<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Breakpoint, DeviceClass } from '../../../foundation/device';
import type { IconAdapter } from '../../../foundation/icons';
import { cn, Padding, Radius, useRootAttrs, type SurfaceVariant } from '../../../foundation/styles';
import { HiddenBelowClass } from '../../layout/BreakpointStyles';
import { ChevronClass, HeadingClass, TriggerClass, TriggerTextClass } from './AppSwitcherMenu.variants';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines which group of an `AppSwitcherMenu` a destination joins. */
export const AppSwitcherKind = {
  /** Refers to a workspace app, a tile that opens in the same tab. */
  App: 'app',
  /** Refers to a public site, a link under the divider that opens in a new tab. */
  Site: 'site',
} as const;

export type AppSwitcherKind = (typeof AppSwitcherKind)[keyof typeof AppSwitcherKind];

/** Defines one destination in an `AppSwitcherMenu`. */
export interface AppSwitcherItem {
  /** The stable identity; `current` names the open app by it. */
  readonly key: string;

  /** The app or site name, already translated. */
  readonly label: string;

  /** One line under an app's label naming what it is for. */
  readonly description?: string;

  /** The address: an absolute HTTPS URL without credentials, query or fragment, else the menu drops the item. */
  readonly href: string;

  /** An app tile's glyph. Default the label's first character. */
  readonly icon?: IconAdapter;

  /** The group the destination joins. */
  readonly kind: AppSwitcherKind;
}

/** Defines props for the control that names the current app and opens the others. */
export interface AppSwitcherMenuProps<
  T extends AppSwitcherItem = AppSwitcherItem,
> extends /* @vue-ignore */ NativeButtonAttributes {
  /** Every destination, in display order; each group keeps this order. */
  readonly items: ReadonlyArray<T>;

  /** The key of the open app or site; that entry renders as the current marker. */
  readonly current: string;

  /** The app name on the trigger. Default the current item's label, else `title`. */
  readonly label?: string;

  /** The trigger's second line, such as the organisation. Hidden below `breakpoint`. */
  readonly subtitle?: string;

  /** Whether the trigger shows the mark alone, as above an icon rail; its name stays. Default `false`. */
  readonly isCompact?: boolean;

  /** The open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** From this breakpoint up the menu is a popover; below it, a dialog. Default `md`. */
  readonly breakpoint?: Breakpoint;

  /** The menu heading. Default `"Apps"`, localized. */
  readonly title?: string;

  /** The sites group heading. Default `"Sites"`, localized. */
  readonly sitesLabel?: string;

  /** The dialog's close button name. Default `"Close"`, localized. */
  readonly closeLabel?: string;

  /** The screen-reader text after each site link. Default `"(opens in a new tab)"`, localized. */
  readonly newTabLabel?: string;

  /** The trigger's accessible name; `{app}` becomes the app name. Default `"{app} — switch app"`, localized. */
  readonly triggerLabel?: string;

  /** The panel's surface, such as `glass` for translucent chrome. Default the overlay's own. */
  readonly variant?: SurfaceVariant;

  /** The class of the popover and dialog panel, for an app's own material. */
  readonly panelClass?: HTMLAttributes['class'];
}
</script>

<script setup lang="ts" generic="T extends AppSwitcherItem">
import { computed, inject, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import type { ClassValue } from 'clsx';
import { ChevronDown, LayoutGrid } from 'lucide-vue-next';
import { DeviceClassKey, TailwindBreakpoints, useMediaQuery } from '../../../foundation/device';
import { dataAttr, openState } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { Placement } from '../../../foundation/primitives';
import { useOpenState } from '../../../foundation/state';
import Modal from '../../overlays/modal/Modal.vue';
import ModalContent from '../../overlays/modal/ModalContent.vue';
import OverlayCloseButton from '../../overlays/OverlayCloseButton.vue';
import OverlayTitle from '../../overlays/OverlayTitle.vue';
import Popover from '../../overlays/popover/Popover.vue';
import PopoverContent from '../../overlays/popover/PopoverContent.vue';
import PopoverTrigger from '../../overlays/popover/PopoverTrigger.vue';
import AppSwitcherMenuPanel from './AppSwitcherMenuPanel.vue';
import { AppSwitcherMenuExtensions } from './AppSwitcherMenuExtensions';

/** Renders a trigger naming the current app, which opens the suite's other apps and its public sites. */
defineOptions({ name: 'AppSwitcherMenu', inheritAttrs: false });

defineSlots<{
  /** The brand mark at the trigger's start. Default a grid glyph on the primary colour. */
  mark?(props: { current: T | undefined }): unknown;
}>();

const componentProps = withDefaults(defineProps<AppSwitcherMenuProps<T>>(), {
  label: undefined,
  subtitle: undefined,
  isCompact: false,
  open: undefined,
  defaultOpen: false,
  breakpoint: Breakpoint.Md,
  triggerLabel: undefined,
  variant: undefined,
  panelClass: undefined,
});

const props = useLocaleDefaults(componentProps, 'AppSwitcherMenu', {
  title: 'Apps',
  sitesLabel: 'Sites',
  closeLabel: 'Close',
  newTabLabel: '(opens in a new tab)',
});

const emit = defineEmits<{
  /** Fires when the menu opens or closes; the `v-model:open` half. */
  'update:open': [open: boolean];

  /** Fires when the reader opens another app or site. The link navigates unless the listener prevents it. */
  select: [item: T, event: MouseEvent];
}>();

const locale = useLocale();
const titleId = useId('app-switcher-title');
const trigger = useTemplateRef<InstanceType<typeof PopoverTrigger>>('trigger');

const { open: isOpen, setOpen } = useOpenState(componentProps, emit);

const { classes, rest } = useRootAttrs(() => TriggerClass);

/* Injected with a `null` default: `useDeviceClass()` throws in an app that never calls `provideDeviceTargets`. */
const providedClass = inject(DeviceClassKey, null);
const isViewportWide = useMediaQuery(() => `(min-width: ${TailwindBreakpoints[props.breakpoint]}px)`);
const isMounted = shallowRef(false);

/* Whether the menu is the popover; `false` on the server and in the first render. */
const isWide = computed(() => {
  if (!isMounted.value) return false;
  const served = providedClass?.effective.value;
  if (served !== undefined) {
    if (props.breakpoint === Breakpoint.Md) return served !== DeviceClass.Phone;
    if (props.breakpoint === Breakpoint.Lg) return served === DeviceClass.Desktop;
  }
  return isViewportWide.value;
});

/* Armed once the mount settles: a provided class reads `desktop` until its root mounts, just after this menu. */
const isArmed = shallowRef(false);

const currentItem = computed(() => props.items.find((item) => item.key === props.current));

/** The trigger's visible app name. */
const appName = computed(() => props.label ?? currentItem.value?.label ?? props.title);

const triggerName = computed(() =>
  props.triggerLabel === undefined
    ? locale.t('AppSwitcherMenu.triggerLabel', { app: appName.value }, '{app} — switch app')
    : props.triggerLabel.replaceAll('{app}', appName.value),
);

/** The destinations the menu can show: the current entry as given, the rest only with a safe href. */
const destinations = computed(() =>
  props.items.flatMap((item): Array<AppSwitcherItem> => {
    if (item.key === props.current) return [item];
    const href = AppSwitcherMenuExtensions.toSafeHref(item.href);
    return href === null ? [] : [{ ...item, href }];
  }),
);

const apps = computed(() => destinations.value.filter((item) => item.kind === AppSwitcherKind.App));
const sites = computed(() => destinations.value.filter((item) => item.kind === AppSwitcherKind.Site));

const subtitleClasses = computed(() =>
  cn('block max-w-40 truncate text-xs leading-tight text-muted-foreground', HiddenBelowClass[props.breakpoint]),
);

const popoverClasses = computed(() => cn('w-[min(28rem,calc(100vw-2rem))]', props.panelClass as ClassValue));

/** The trigger button. */
const el = computed(() => trigger.value?.el ?? null);

onMounted(() => {
  isMounted.value = true;
  void nextTick(() => {
    isArmed.value = true;
  });
});

/* An open menu closes when its surface changes kind; the first reading never closes one opened by `defaultOpen`. */
watch(isWide, () => {
  if (isArmed.value) close();
});

function close(): void {
  setOpen(false);
}

/** Reports the caller's own item, not the checked copy the panel rendered. */
function select(item: AppSwitcherItem, event: MouseEvent): void {
  const original = props.items.find((entry) => entry.key === item.key);
  if (original) emit('select', original, event);
}

defineExpose({ el });
</script>

<template>
  <Popover :open="isOpen && isWide" :placement="Placement.BottomStart" @update:open="setOpen">
    <PopoverTrigger ref="trigger" as-child>
      <button
        type="button"
        aria-haspopup="dialog"
        :aria-expanded="isOpen"
        :aria-label="triggerName"
        :data-state="openState(isOpen)"
        :data-compact="dataAttr(props.isCompact)"
        v-bind="rest"
        :class="classes"
      >
        <span aria-hidden="true" class="flex shrink-0" data-app-switcher-mark>
          <slot name="mark" :current="currentItem">
            <span class="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Icon :icon="LayoutGrid" :size="18" />
            </span>
          </slot>
        </span>
        <span
          aria-hidden="true"
          :class="[TriggerTextClass, props.isCompact ? 'grid-cols-[0fr] opacity-0' : 'grid-cols-[1fr]']"
        >
          <span class="min-w-0 overflow-hidden">
            <span class="flex items-center gap-2.5 ps-2.5 pe-1">
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold leading-tight">{{ appName }}</span>
                <span
                  v-if="props.subtitle"
                  :class="subtitleClasses"
                  :title="props.subtitle"
                  data-app-switcher-subtitle
                  >{{ props.subtitle }}</span
                >
              </span>
              <Icon :icon="ChevronDown" :size="16" :class="ChevronClass" data-app-switcher-chevron />
            </span>
          </span>
        </span>
      </button>
    </PopoverTrigger>
    <PopoverContent
      v-if="isWide"
      :aria-labelledby="titleId"
      :variant="props.variant"
      :radius="Radius.Xl"
      :class="popoverClasses"
    >
      <h2 :id="titleId" :class="['mb-3', HeadingClass]">{{ props.title }}</h2>
      <AppSwitcherMenuPanel
        :apps="apps"
        :sites="sites"
        :current="props.current"
        :sites-label="props.sitesLabel"
        :new-tab-label="props.newTabLabel"
        @select="select"
        @close="close"
      />
    </PopoverContent>
  </Popover>
  <Modal v-if="!isWide" :open="isOpen" @update:open="setOpen">
    <ModalContent :variant="props.variant" :radius="Radius.Xl" :padding="Padding.Lg" :class="props.panelClass">
      <div class="mb-4 flex shrink-0 items-center justify-between gap-3">
        <OverlayTitle>{{ props.title }}</OverlayTitle>
        <OverlayCloseButton :aria-label="props.closeLabel" class="static -me-2 h-11 w-11 rounded-xl" />
      </div>
      <AppSwitcherMenuPanel
        :apps="apps"
        :sites="sites"
        :current="props.current"
        :sites-label="props.sitesLabel"
        :new-tab-label="props.newTabLabel"
        @select="select"
        @close="close"
      />
    </ModalContent>
  </Modal>
</template>
