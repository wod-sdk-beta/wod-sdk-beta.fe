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
import { ModalHeight } from './ModalHeight';
import { ModalPhoneLayout } from './ModalPhoneLayout';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the panel of a `Modal`. */
export interface ModalContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Shows the backdrop behind the panel. Default `true`. */
  readonly showBackdrop?: boolean;

  /** Blurs what is behind the backdrop. Default `false`. */
  readonly isBlurred?: boolean;

  /** The max-width step; a `max-w-*` class still overrides it. Default `md`. */
  readonly size?: OverlaySize;

  /** Fits the content or holds the height paired with `size`. Default `auto`. */
  readonly height?: ModalHeight;

  /** The visual recipe. Default `elevated`. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. Default `lg`. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `xl`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. */
  readonly elevation?: SurfaceElevation;

  /** The layout below the `sm` breakpoint; from there up it is the centred card. Default `fullscreen`. */
  readonly phoneLayout?: ModalPhoneLayout;

  /** Draws a grab handle on a phone `sheet` and closes the dialog when it is dragged down. Default `false`. */
  readonly canDragToDismiss?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import type { ClassValue } from 'clsx';
import { Presence } from '../../../foundation/primitives';
import { cn, surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import OverlayFrame from '../OverlayFrame.vue';
import OverlayHandle from '../OverlayHandle.vue';
import OverlayLayer from '../OverlayLayer.vue';
import { useOverlayPanel } from '../UseOverlayPanel';
import { useSheetDrag } from '../UseSheetDrag';
import { useModalContext } from './Modal.vue';
import {
  ModalFixedHeightClass,
  ModalFrameClass,
  ModalFramePhoneClass,
  ModalLayerClass,
  ModalLayerPhoneClass,
  ModalMotionClass,
  ModalPanelClass,
  ModalPanelPhoneClass,
  ModalSizeClass,
} from './ModalContent.variants';

/** Renders the modal dialog's panel over its backdrop. */
defineOptions({ name: 'ModalContent', inheritAttrs: false });

/** The panel content: the header, the body and the footer. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<ModalContentProps>(), {
  showBackdrop: true,
  isBlurred: false,
  size: OverlaySize.Md,
  height: ModalHeight.Auto,
  variant: SurfaceVariant.Elevated,
  radius: Radius.Lg,
  padding: Padding.Xl,
  phoneLayout: ModalPhoneLayout.Fullscreen,
  canDragToDismiss: false,
});

const attrs = useAttrs();
const context = useModalContext();
const isOpen = context.open;
const role = context.role;

const layer = useTemplateRef<InstanceType<typeof OverlayLayer>>('layer');
const handle = useTemplateRef<InstanceType<typeof OverlayHandle>>('handle');
const el = computed(() => layer.value?.el ?? null);

const { rest } = useRootAttrs();
const { names, outside, handleOutsidePress, close } = useOverlayPanel(context, () => el.value);

const hasHandle = computed(() => props.canDragToDismiss && props.phoneLayout === ModalPhoneLayout.Sheet);
const hasTopInset = computed(() => props.phoneLayout === ModalPhoneLayout.Fullscreen);
const hasBottomInset = computed(() => props.phoneLayout !== ModalPhoneLayout.Card);

const drag = useSheetDrag({
  handle: () => handle.value?.el,
  isOpen: () => isOpen.value,
  restHeights: () => [el.value?.offsetHeight ?? 0],
  canDismiss: () => props.canDragToDismiss,
  onDismiss: close,
});

const classes = computed(() =>
  cn(
    ModalPanelClass,
    ModalSizeClass[props.size],
    props.height === ModalHeight.Fixed && ModalFixedHeightClass[props.size],
    ModalMotionClass[props.phoneLayout],
    surfaceVariants({
      variant: props.variant,
      tone: props.tone,
      radius: props.radius,
      padding: props.padding,
      elevation: props.elevation,
    }),
    attrs.class as ClassValue,
    // After the caller's class, which shapes the card, not the phone layout.
    ModalPanelPhoneClass[props.phoneLayout],
    hasHandle.value && 'max-sm:pt-0',
  ),
);

/** The offset of a drag, which the exit leaves from, and the way back to rest. */
const dragStyle = computed(() => {
  if (!hasHandle.value) return undefined;
  return {
    transform: drag.offset.value > 0 ? `translateY(${drag.offset.value}px)` : undefined,
    transition: drag.isDragging.value ? 'none' : 'transform var(--duration-base) var(--ease-out)',
  };
});

defineExpose({ el });
</script>

<template>
  <!-- `layer` is the panel: the frame outlives `isOpen` for as long as `Presence` plays the exit. -->
  <OverlayFrame
    v-if="isOpen || layer"
    :is-open="isOpen"
    :show-backdrop="props.showBackdrop"
    :is-blurred="props.isBlurred"
  >
    <!-- `Presence` watches the full-window layer's own fade, which runs as long as the panel's motion. -->
    <Presence :is-present="isOpen">
      <div
        :class="cn(ModalLayerClass, ModalLayerPhoneClass[props.phoneLayout])"
        :data-phone-layout="props.phoneLayout"
        v-on="outside"
      >
        <div :class="cn(ModalFrameClass, ModalFramePhoneClass[props.phoneLayout])">
          <OverlayLayer
            ref="layer"
            :context="context"
            :on-outside-press="handleOutsidePress"
            :role="role"
            aria-modal="true"
            :data-phone-layout="props.phoneLayout"
            :data-height="props.height"
            v-bind="{ ...names, ...rest }"
            :class="classes"
            :style="dragStyle"
          >
            <OverlayHandle v-if="hasHandle" ref="handle" class="sm:hidden" />
            <span v-if="hasTopInset" aria-hidden="true" class="block h-[env(safe-area-inset-top)] shrink-0 sm:hidden" />
            <slot />
            <span
              v-if="hasBottomInset"
              aria-hidden="true"
              class="block h-[env(safe-area-inset-bottom)] shrink-0 sm:hidden"
            />
          </OverlayLayer>
        </div>
      </div>
    </Presence>
  </OverlayFrame>
</template>
