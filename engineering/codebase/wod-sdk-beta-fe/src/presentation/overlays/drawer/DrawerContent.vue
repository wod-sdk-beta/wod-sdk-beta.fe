<script lang="ts">
import type {
  Side,
  SurfaceElevation,
  SurfacePadding,
  SurfaceRadius,
  SurfaceTone,
  SurfaceVariant,
} from '../../../foundation/styles';

/** Defines the max-size token for a `DrawerContent` panel. */
export const DrawerSize = {
  /** Refers to the small panel size. */
  Sm: 'sm',
  /** Refers to the medium panel size. */
  Md: 'md',
  /** Refers to the large panel size. */
  Lg: 'lg',
  /** Refers to the extra-large panel size. */
  Xl: 'xl',
  /** Refers to a panel that fills its cross-axis. */
  Full: 'full',
} as const;

export type DrawerSize = (typeof DrawerSize)[keyof typeof DrawerSize];

/** Defines a height a bottom `DrawerContent` sheet rests at. */
export const DrawerSnap = {
  /** Refers to a low rest (25% of the viewport) that keeps the page in view -- a map or media peek. */
  Peek: 'peek',
  /** Refers to half the viewport. */
  Half: 'half',
  /** Refers to three quarters of the viewport. */
  Tall: 'tall',
  /** Refers to the viewport less a 3rem strip, so the page edge stays visible above the sheet. */
  Full: 'full',
  /** Refers to the content's own height, capped at `full`. */
  Content: 'content',
} as const;

export type DrawerSnap = (typeof DrawerSnap)[keyof typeof DrawerSnap];

/* A sheet's rest as a class: no inline style at rest, so a caller's `class` and the theme keep their say. */
const DrawerSnapClass: Record<DrawerSnap, string> = {
  peek: 'h-[25dvh]',
  half: 'h-[50dvh]',
  tall: 'h-[75dvh]',
  full: 'h-[calc(100dvh-3rem)]',
  content: 'h-auto max-h-[calc(100dvh-3rem)]',
};

// Full-edge slide: the panel rests at translate-0 when open and is pushed
// fully off its own edge when closed. `transition-transform` (gated on
// `motion-safe:`) animates both enter and exit via Presence's data-state flip.
const SideBase: Record<Side, string> = {
  right:
    'inset-y-0 right-0 h-full w-full border-l ' +
    'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out) ' +
    'data-[state=closed]:translate-x-full',
  left:
    'inset-y-0 left-0 h-full w-full border-r ' +
    'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out) ' +
    'data-[state=closed]:-translate-x-full',
  top:
    'inset-x-0 top-0 w-full border-b ' +
    'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out) ' +
    'data-[state=closed]:-translate-y-full',
  bottom:
    'inset-x-0 bottom-0 w-full border-t ' +
    'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out) ' +
    'data-[state=closed]:translate-y-full',
};

const HorizontalSize: Record<DrawerSize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-2xl',
  full: '',
};

const VerticalSize: Record<DrawerSize, string> = {
  sm: 'max-h-[40vh]',
  md: 'max-h-[60vh]',
  lg: 'max-h-[75vh]',
  xl: 'max-h-[85vh]',
  full: 'max-h-dvh',
};

/**
 * Represents the prop surface of `DrawerContent`.
 *
 * React declared the surface axes by `extends SurfaceLayoutVariants`; they are
 * spelled out here because the SFC compiler's type resolver cannot follow a
 * `VariantProps<typeof …>` base and fails the build on it. The aliases below
 * are the canonical ones from `foundation/styles`, already locked against the
 * `surfaceVariants` config there, so the two cannot drift.
 */
export interface DrawerContentProps {
  /** Shows the default backdrop behind the panel. Default `true`. */
  readonly showBackdrop?: boolean;
  /** @deprecated Use `showBackdrop` (inverted); this alias is removed next release. */
  readonly hideBackdrop?: boolean;

  /** The backdrop-blur toggle. */
  readonly isBlurred?: boolean;

  /** The per-side max-size token. Default `md`. */
  readonly size?: DrawerSize;

  /** The visual recipe. Default `elevated`. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: SurfaceTone;

  /** The corner rounding. Default `none`. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `xl`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. Default `3`. */
  readonly elevation?: SurfaceElevation;

  /**
   * The heights a bottom drawer rests at, lowest first. Set, the drawer is a sheet: it takes the height of its rest
   * (not `size`), draws a grab handle, and drags between its rests. Ignored on the other sides.
   */
  readonly snapPoints?: ReadonlyArray<DrawerSnap>;

  /** The rest the sheet sits at, controlled. The `v-model:snap` binding target. */
  readonly snap?: DrawerSnap;

  /** The rest an uncontrolled sheet opens at, each time it opens. Default the first of `snapPoints`. */
  readonly defaultSnap?: DrawerSnap;

  /**
   * Lets a bottom drawer be dragged down by its handle to close; set alone, it adds a close-only handle to a drawer
   * without `snapPoints`. Default `true` with `snapPoints`, else `false`. Ignored on the other sides.
   */
  readonly canDragToDismiss?: boolean;
}
</script>

<script setup lang="ts">
import {
  computed,
  provide,
  ref,
  useAttrs,
  useTemplateRef,
  watch,
  watchEffect,
  type ComponentPublicInstance,
} from 'vue';
import { IsDevelopment } from '../../../foundation/config';
import { cn, surfaceVariants } from '../../../foundation/styles';
import { useControlled } from '../../../foundation/state';
import { DismissableLayer, FocusScope, Portal, Presence, ScrollLockProvider } from '../../../foundation/primitives';
import BackdropOverlay from '../backdropOverlay/BackdropOverlay.vue';
import { overlayChromeContextKey } from '../OverlayChrome';
import { OverlayExtensions } from '../OverlayExtensions';
import OverlayHandle from '../OverlayHandle.vue';
import { useSheetDrag } from '../UseSheetDrag';
import { useDrawerContext } from './Drawer.vue';

/** Renders the portalled edge panel — scrim, focus trap, scroll lock, and the sliding a11y surface. */
defineOptions({ name: 'DrawerContent', inheritAttrs: false });

/** The panel content — chrome subcomponents and the drawer body. React's `children`. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<DrawerContentProps>(), {
  size: undefined,
  showBackdrop: undefined,
  hideBackdrop: undefined,
  snapPoints: undefined,
  snap: undefined,
  defaultSnap: undefined,
  canDragToDismiss: undefined,
});

const emit = defineEmits<{
  /** Fires when a sheet moves to another rest -- the `v-model:snap` half. */
  'update:snap': [snap: DrawerSnap];
}>();

/** `showBackdrop` first, then the inverted deprecated `hideBackdrop`. */
const hasBackdrop = computed(() => props.showBackdrop ?? !(props.hideBackdrop ?? false));

const attrs = useAttrs();
const context = useDrawerContext();

/* Refs lifted to setup consts so the template auto-unwraps them (a plain injected object does not). */
const isOpen = context.open;
const side = context.side;
const dismissOnEscape = context.dismissOnEscape;

function close(): void {
  context.setOpen(false);
}

const hasTitle = ref(false);
const hasDescription = ref(false);

provide(overlayChromeContextKey, {
  titleId: context.titleId,
  descriptionId: context.descriptionId,
  hasTitle,
  hasDescription,
  close,
});

const isHorizontal = computed(() => side.value === 'right' || side.value === 'left');
const size = computed(() => props.size ?? DrawerSize.Md);
const sizeClass = computed(() => (isHorizontal.value ? HorizontalSize[size.value] : VerticalSize[size.value]));

/* A bottom drawer with `snapPoints` is a sheet: heights to rest at, a handle, a drag between them. Alone,
   `canDragToDismiss` adds a close-only handle to a drawer that keeps its `size`. */
const isBottom = computed(() => side.value === 'bottom');
const isSheet = computed(() => isBottom.value && (props.snapPoints?.length ?? 0) > 0);
const canDrag = computed(() => isBottom.value && (props.canDragToDismiss ?? isSheet.value));
const hasHandle = computed(() => isSheet.value || canDrag.value);
const isAdjustable = computed(() => isSheet.value && (props.snapPoints?.length ?? 0) > 1);

const snapControl = useControlled<DrawerSnap | undefined>({
  controlled: () => props.snap,
  default: () => props.defaultSnap ?? props.snapPoints?.[0],
  onChange: (value) => {
    if (value) emit('update:snap', value);
  },
});

/** The rest the sheet shows: the snap while it is one of the `snapPoints`, else the first of them. */
const currentSnap = computed<DrawerSnap | undefined>(() => {
  const points = props.snapPoints;
  const value = snapControl.value.value;
  return value && points?.includes(value) ? value : points?.[0];
});
const restIndex = computed(() =>
  isSheet.value && currentSnap.value ? Math.max(0, props.snapPoints!.indexOf(currentSnap.value)) : 0,
);

const panel = useTemplateRef<ComponentPublicInstance>('panel');
const handle = useTemplateRef<{ el: HTMLElement | null }>('handle');
const scroller = useTemplateRef<HTMLElement>('scroller');

/** `DismissableLayer` renders the panel div and exposes it, so `$el` is the drawer element. */
function panelEl(): HTMLElement | null {
  return OverlayExtensions.toHtmlElement(panel.value?.$el);
}

/** The px a rest resolves to now: viewport shares, the viewport less 3rem, or the content's own height. */
function snapPx(snap: DrawerSnap): number {
  const viewport = window.innerHeight;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const full = viewport - 3 * rem;
  switch (snap) {
    case DrawerSnap.Peek:
      return viewport * 0.25;
    case DrawerSnap.Half:
      return viewport * 0.5;
    case DrawerSnap.Tall:
      return viewport * 0.75;
    case DrawerSnap.Full:
      return full;
    case DrawerSnap.Content: {
      const panelBox = panelEl();
      const body = scroller.value;
      /* The panel's own chrome plus the scroller's full content; the scroller's current share is not part of it. */
      return panelBox && body ? Math.min(panelBox.offsetHeight - body.clientHeight + body.scrollHeight, full) : full;
    }
  }
}

const drag = useSheetDrag({
  handle: () => handle.value?.el,
  restHeights: () => (isSheet.value ? props.snapPoints!.map(snapPx) : [panelEl()?.offsetHeight ?? 0]),
  restIndex: () => restIndex.value,
  canDismiss: () => canDrag.value,
  isDisabled: () => !hasHandle.value || !isOpen.value,
  onSettle: (index) => {
    const next = props.snapPoints?.[index];
    if (next) snapControl.setValue(next);
  },
  onDismiss: close,
});

/* Each time the sheet opens it starts clean, at `defaultSnap` unless the owner holds the snap. The props are read
   again here: `useControlled` reads its default once, so `reset()` would miss a changed `snapPoints`. */
watch(isOpen, (open) => {
  if (!open) return;
  drag.reset();
  if (!snapControl.isControlled) snapControl.setValue(props.defaultSnap ?? props.snapPoints?.[0]);
});

const warned = new Set<string>();
function warnOnce(code: string, message: string): void {
  if (warned.has(code)) return;
  warned.add(code);
  console.warn(`[DrawerContent] ${message}`);
}

watchEffect(() => {
  if (!IsDevelopment) return;
  if (!isBottom.value && (props.snapPoints !== undefined || props.canDragToDismiss !== undefined)) {
    warnOnce('side', '`snapPoints` and `canDragToDismiss` apply to `side="bottom"` only; ignored on other sides.');
  }
  if (isSheet.value && props.size !== undefined) {
    warnOnce('size', '`size` is ignored while `snapPoints` is set; a sheet takes the height of its rest.');
  }
});

/** The handle is the sheet's keyboard affordance (ArrowUp/ArrowDown step the snap): give it initial focus. */
function focusHandle(event: CustomEvent): void {
  event.preventDefault();
  handle.value?.el?.focus();
}

const classes = computed(() =>
  cn(
    'fixed z-modal flex flex-col gap-4 outline-hidden',
    surfaceVariants({
      variant: props.variant ?? 'elevated',
      tone: props.tone,
      radius: props.radius ?? 'none',
      padding: props.padding ?? 'xl',
      elevation: props.elevation ?? 3,
    }),
    SideBase[side.value],
    /* A sheet's `max-h-*` would cap its rest. */
    !isSheet.value && sizeClass.value,
    /* The handle strip is the top room; the exit slides from wherever the drag let go, through the offset. */
    hasHandle.value &&
      'gap-0 rounded-t-xl pt-0 translate-y-(--ui-sheet-offset) motion-safe:transition-[height,translate,transform]',
    isSheet.value && currentSnap.value && DrawerSnapClass[currentSnap.value],
    attrs.class as string | undefined,
  ),
);

/** The live drag: a height between rests, the offset below the lowest; the keys are only set while there is one. */
const dragStyle = computed(() => {
  if (!hasHandle.value) return undefined;
  const style: Record<string, string> = { '--ui-sheet-offset': `${drag.offset.value}px` };
  if (drag.height.value !== null) style.height = `${drag.height.value}px`;
  if (drag.isDragging.value) style.transition = 'none';
  return style;
});

/** Everything but `class`, which is re-applied through `cn` above. */
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

/** The scrim's fade runs in lock-step with the slide — same token duration on both. */
const backdropClasses =
  'motion-safe:transition-opacity motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out) data-[state=closed]:opacity-0';

/**
 * The outside layer spans the window above the scrim and holds the panel. The panel's modal FocusScope marks every
 * body branch outside it inert, the scrim beside it included, so a click on the scrim reached nothing; an ancestor of
 * the panel stays live, so clicks outside the panel land on this layer. Closed, it lets every pointer through.
 */
const outsideClasses = computed(() => cn('fixed inset-0 z-modal', !isOpen.value && 'pointer-events-none'));

/** A click on the outside layer itself (`.self`), not on the panel inside it. */
function handleOutsideClick(): void {
  if (context.dismissOnOutsideClick.value) context.setOpen(false);
}

function handleEscape(): void {
  context.setOpen(false);
}
</script>

<template>
  <!--
    React nested `Portal` + `ScrollLockProvider` *inside* the Presence-cloned
    surface and forwarded the injected `ref` past them onto the panel with
    `forwardRef`. Vue resolves a cloned `ref` through `$el`, and a Teleport /
    renderless root has no element, so the portal and the lock are hoisted above
    `Presence` and the lock now follows open state rather than mount — the shape
    React's own `ModalContent` already used. Presence's cloned child is the panel
    itself, which is what has to carry `data-state` and the slide it times against.
  -->
  <Portal>
    <ScrollLockProvider :is-enabled="isOpen">
      <!-- The scrim runs on `BackdropOverlay`'s own `Presence` (its `isOpen` prop); React
           mirrored the panel's `data-state` onto it by hand for the same effect. It is inert while the panel is up;
           the outside layer takes the clicks. -->
      <BackdropOverlay
        v-if="hasBackdrop"
        is-inline
        :is-open="isOpen"
        :is-blurred="props.isBlurred"
        :class="backdropClasses"
      />
      <div :class="outsideClasses" data-drawer-outside @click.self="handleOutsideClick">
        <Presence :is-present="isOpen">
          <!--
            `FocusScope as-child` merges into `DismissableLayer`, whose own root div
            *is* the dialog panel — React kept the layer div and the panel div
            separate and forwarded `data-state` down to the inner one. Collapsing
            them keeps every attribute of React's panel (`role`, `aria-modal`,
            `aria-labelledby`, `aria-describedby`, `data-state`, `data-side`, the
            surface classes) on one node, which is also the node `Presence` clones
            and whose `transition-transform` end defers the unmount.
          -->
          <FocusScope
            as-child
            is-trapped
            can-loop
            is-modal
            :return-focus="() => context.triggerEl.value"
            :on-mount-auto-focus="isAdjustable ? focusHandle : undefined"
          >
            <DismissableLayer
              ref="panel"
              :is-escape-disabled="!dismissOnEscape"
              is-outside-click-disabled
              :on-escape="handleEscape"
              role="dialog"
              aria-modal="true"
              :aria-labelledby="hasTitle ? context.titleId : undefined"
              :aria-describedby="hasDescription ? context.descriptionId : undefined"
              :data-side="side"
              :data-snap="isSheet ? currentSnap : undefined"
              v-bind="rest"
              :class="classes"
              :style="dragStyle"
            >
              <template v-if="hasHandle">
                <OverlayHandle
                  ref="handle"
                  :is-adjustable="isAdjustable"
                  :index="restIndex"
                  :count="props.snapPoints?.length ?? 1"
                  @keydown="isAdjustable ? drag.onKeydown($event) : undefined"
                />
                <div ref="scroller" class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain">
                  <slot />
                </div>
              </template>
              <slot v-else />
            </DismissableLayer>
          </FocusScope>
        </Presence>
      </div>
    </ScrollLockProvider>
  </Portal>
</template>
