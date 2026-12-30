<script lang="ts">
import {
  Padding,
  Radius,
  SurfaceVariant,
  type SurfaceElevation,
  type SurfacePadding,
  type SurfaceRadius,
  type Tone,
} from '../../../foundation/styles';
import { OverlaySize } from '../OverlaySize';
import type { DrawerSnap } from './DrawerSnap';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the panel of a `Drawer`. */
export interface DrawerContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Shows the backdrop behind the panel. Default `true`. */
  readonly showBackdrop?: boolean;

  /** Blurs what is behind the backdrop. Default `false`. */
  readonly isBlurred?: boolean;

  /** The width of a side drawer, or the height of a top or bottom one. Default `md`. */
  readonly size?: OverlaySize;

  /** The visual recipe. Default `elevated`. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. Default `none`. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `xl`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. Default 3. */
  readonly elevation?: SurfaceElevation;

  /** The heights a bottom drawer rests at, lowest first; set, it is a sheet dragged between them. */
  readonly snapPoints?: ReadonlyArray<DrawerSnap>;

  /** The rest the sheet sits at, controlled. The `v-model:snap` binding target. */
  readonly snap?: DrawerSnap;

  /** The rest an uncontrolled sheet opens at. Default the first of `snapPoints`. */
  readonly defaultSnap?: DrawerSnap;

  /** Closes a bottom drawer dragged down by its handle, which it draws. Default `true` with `snapPoints`. */
  readonly canDragToDismiss?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Presence } from '../../../foundation/primitives';
import { surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import OverlayFrame from '../OverlayFrame.vue';
import OverlayHandle from '../OverlayHandle.vue';
import OverlayLayer from '../OverlayLayer.vue';
import { useOverlayPanel } from '../UseOverlayPanel';
import { useDrawerContext } from './Drawer.vue';
import {
  DrawerBackdropClass,
  DrawerHandledClass,
  drawerSizeClass,
  DrawerSideClass,
  DrawerSnapClass,
} from './DrawerContent.variants';
import { useDrawerSheet } from './UseDrawerSheet';

/** Renders the drawer's panel over its backdrop, against one edge of the window. */
defineOptions({ name: 'DrawerContent', inheritAttrs: false });

/** The panel content: the header, the body and the footer. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<DrawerContentProps>(), {
  showBackdrop: true,
  isBlurred: false,
  // Left `undefined`, so a sheet can tell a size it ignores from the default.
  size: undefined,
  variant: SurfaceVariant.Elevated,
  radius: Radius.None,
  padding: Padding.Xl,
  elevation: 3,
  snapPoints: undefined,
  snap: undefined,
  defaultSnap: undefined,
  canDragToDismiss: undefined,
});

const emit = defineEmits<{
  /** Fires when a sheet moves to another rest, for `v-model:snap`. */
  'update:snap': [snap: DrawerSnap];
}>();

const context = useDrawerContext();
const isOpen = context.open;
const side = context.side;

const layer = useTemplateRef<InstanceType<typeof OverlayLayer>>('layer');
const handle = useTemplateRef<InstanceType<typeof OverlayHandle>>('handle');
const scroller = useTemplateRef<HTMLDivElement>('scroller');
const el = computed(() => layer.value?.el ?? null);

const { names, outside, handleOutsidePress, close } = useOverlayPanel(context, () => el.value);
const { currentSnap, restIndex, restCount, hasHandle, isAdjustable, drag } = useDrawerSheet(props, {
  side,
  isOpen,
  handle: () => handle.value?.el,
  panel: () => el.value,
  scroller: () => scroller.value,
  onSnap: (snap) => emit('update:snap', snap),
  close,
});

const { classes, rest } = useRootAttrs(() => [
  'fixed z-modal flex flex-col gap-4 outline-hidden',
  surfaceVariants({
    variant: props.variant,
    tone: props.tone,
    radius: props.radius,
    padding: props.padding,
    elevation: props.elevation,
  }),
  DrawerSideClass[side.value],
  // A sheet takes the height of its rest, which a size would cap.
  currentSnap.value === undefined && drawerSizeClass(side.value, props.size ?? OverlaySize.Md),
  hasHandle.value && DrawerHandledClass,
  currentSnap.value !== undefined && DrawerSnapClass[currentSnap.value],
]);

/** The live drag: a height between rests, and the offset below the lowest. */
const dragStyle = computed(() => {
  if (!hasHandle.value) return undefined;
  return {
    '--ui-sheet-offset': `${drag.offset.value}px`,
    height: drag.height.value === null ? undefined : `${drag.height.value}px`,
    transition: drag.isDragging.value ? 'none' : undefined,
  };
});

/** Focuses the handle first, where the keyboard steps the sheet. */
function focusHandle(event: CustomEvent): void {
  if (!isAdjustable.value) return;
  event.preventDefault();
  handle.value?.el?.focus();
}

defineExpose({ el });
</script>

<template>
  <!-- `layer` is the panel: the frame outlives `isOpen` for as long as `Presence` plays the exit. -->
  <OverlayFrame
    v-if="isOpen || layer"
    :is-open="isOpen"
    :show-backdrop="props.showBackdrop"
    :is-blurred="props.isBlurred"
    :backdrop-class="DrawerBackdropClass"
  >
    <!-- The focus scope makes the backdrop inert, so this layer around the panel takes the clicks outside it. -->
    <div class="fixed inset-0 z-modal" :class="!isOpen && 'pointer-events-none'" data-drawer-outside v-on="outside">
      <Presence :is-present="isOpen">
        <OverlayLayer
          ref="layer"
          :context="context"
          :on-mount-auto-focus="focusHandle"
          :on-outside-press="handleOutsidePress"
          role="dialog"
          aria-modal="true"
          :data-side="side"
          :data-snap="currentSnap"
          v-bind="{ ...names, ...rest }"
          :class="classes"
          :style="dragStyle"
        >
          <template v-if="hasHandle">
            <OverlayHandle
              ref="handle"
              :is-adjustable="isAdjustable"
              :index="restIndex"
              :count="restCount"
              @keydown="isAdjustable ? drag.onKeydown($event) : undefined"
            />
            <div ref="scroller" class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain">
              <slot />
            </div>
          </template>
          <slot v-else />
        </OverlayLayer>
      </Presence>
    </div>
  </OverlayFrame>
</template>
