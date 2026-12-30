<script lang="ts">
import {
  Padding,
  SurfaceVariant,
  type SurfaceElevation,
  type SurfacePadding,
  type SurfaceRadius,
  type Tone,
} from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the panel of a `Popover`. */
export interface PopoverContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Draws no surface: no fill, border, shadow, padding or width. Default `false`. */
  readonly isBare?: boolean;

  /** The visual recipe. Default `raised`. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `lg`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. */
  readonly elevation?: SurfaceElevation;

  /** Moves focus into the panel when it opens; a modal popover always does. Default `true`. */
  readonly canAutoFocus?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { AnchoredPositioner, DismissableLayer, FocusScope, Portal, Presence } from '../../../foundation/primitives';
import { PopMotion, surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import { usePopoverContext } from './Popover.vue';

/** Renders the popover's panel against its trigger. */
defineOptions({ name: 'PopoverContent', inheritAttrs: false });

/** The panel content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<PopoverContentProps>(), {
  isBare: false,
  variant: SurfaceVariant.Raised,
  padding: Padding.Lg,
  canAutoFocus: true,
});

const { open, setOpen, triggerEl, placement, offset, isModal, dismissOnEscape, dismissOnOutsideClick } =
  usePopoverContext();

const layer = useTemplateRef<InstanceType<typeof DismissableLayer>>('layer');
const el = computed(() => layer.value?.el ?? null);

const { classes, rest } = useRootAttrs(() => [
  // A closing panel takes no press, so a double click picks once.
  'outline-hidden data-[state=closed]:pointer-events-none',
  PopMotion.Own,
  !props.isBare && [
    'w-72',
    surfaceVariants({
      variant: props.variant,
      tone: props.tone,
      radius: props.radius,
      padding: props.padding,
      elevation: props.elevation,
    }),
  ],
]);

/** Focuses a panel that reopens during its exit, which `FocusScope` has already focused once. */
watch(open, (isOpen) => {
  if (!isOpen || !el.value || (!props.canAutoFocus && !isModal.value)) return;
  void nextTick(() => el.value?.focus({ preventScroll: true }));
});

/** Closes on a press outside the panel; one on the trigger toggles the popover itself. */
function handleOutsidePointerDown(event: PointerEvent): void {
  if (triggerEl.value?.contains(event.target as Node)) return;
  setOpen(false);
}

/** Leaves focus where it is when the panel opens. */
function handleMountAutoFocus(event: CustomEvent): void {
  if (!props.canAutoFocus && !isModal.value) event.preventDefault();
}

defineExpose({ el });
</script>

<template>
  <!-- `Presence` holds the panel itself, so it waits for the panel's exit; the layers around it stay until then. -->
  <Portal v-if="open || layer">
    <AnchoredPositioner :anchor="triggerEl" :placement="placement" :offset="offset" class="z-popover">
      <Presence :is-present="open">
        <FocusScope
          as-child
          :is-trapped="isModal"
          :can-loop="isModal"
          :is-modal="isModal"
          :on-mount-auto-focus="handleMountAutoFocus"
        >
          <DismissableLayer
            ref="layer"
            :can-dismiss-on-escape="dismissOnEscape"
            :can-dismiss-on-outside-click="dismissOnOutsideClick"
            :on-escape="() => setOpen(false)"
            :on-outside-pointer-down="handleOutsidePointerDown"
            role="dialog"
            :aria-modal="isModal || undefined"
            v-bind="rest"
            :class="classes"
          >
            <slot />
          </DismissableLayer>
        </FocusScope>
      </Presence>
    </AnchoredPositioner>
  </Portal>
</template>
