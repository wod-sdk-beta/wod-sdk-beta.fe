<script lang="ts">
import type { OpenStateProps } from '../../../foundation/state';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one image the lightbox shows. */
export interface LightboxImage {
  /** The image URL. */
  readonly src: string;

  /** The text alternative; also announced when the image changes. */
  readonly alt: string;

  /** The caption shown under the image. */
  readonly caption?: string;

  /** The responsive image candidates. */
  readonly srcset?: string;

  /** A smaller image for the preview strip. Default `src`. */
  readonly thumbnailSrc?: string;
}

/** Defines props for the full-screen image viewer. */
export interface LightboxModalProps extends OpenStateProps, /* @vue-ignore */ NativeElementAttributes {
  /** The images, in viewing order. */
  readonly images: ReadonlyArray<LightboxImage>;

  /** The shown image's position, controlled. The `v-model:index` binding target. */
  readonly index?: number;

  /** The initial position when uncontrolled. Default 0. */
  readonly defaultIndex?: number;

  /** Wraps around when stepping past either end. Default `true`. */
  readonly canLoop?: boolean;

  /** The dialog's name. Default `"Image viewer"`, localized. */
  readonly label?: string;
}

/** @internal The horizontal travel that turns a touch drag into a swipe (px). */
const SwipeDistance = 48;
</script>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { ButtonType, isRightToLeft, Key, KeyExtensions, PointerKind } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers';
import { useControlled, useOpenState } from '../../../foundation/state';
import { cn, Padding, Radius, SurfaceVariant, useRootAttrs } from '../../../foundation/styles';
import { Modal, ModalClose, ModalContent, ModalPhoneLayout, ModalTitle } from '../modal';
import { LightboxPreviewClass, LightboxStageClass, LightboxStepClass } from './LightboxModal.variants';

/** Renders uncropped images on a black full-screen stage, with captions and a strip of previews. */
defineOptions({ name: 'LightboxModal', inheritAttrs: false });

defineSlots<{
  /** The triggers, typically thumbnails; `openAt(index)` opens the viewer on that image. */
  default?(props: { openAt: (index: number) => void }): unknown;
}>();

const componentProps = withDefaults(defineProps<LightboxModalProps>(), {
  open: undefined,
  defaultOpen: false,
  defaultIndex: 0,
  canLoop: true,
});
const props = useLocaleDefaults(componentProps, 'LightboxModal', { label: 'Image viewer' });

const emit = defineEmits<{
  /** Fires when the viewer opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];

  /** Fires when the reader steps to another image, for `v-model:index`. */
  'update:index': [index: number];
}>();

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => LightboxStageClass);
const { open: isOpen, setOpen } = useOpenState(props, emit);
const { value: requested, setValue: setIndex } = useControlled<number>({
  controlled: () => props.index,
  default: () => props.defaultIndex,
  onChange: (index) => emit('update:index', index),
});

const previews = useTemplateRef<HTMLElement>('previews');

/** The press a swipe started from. */
let press: { readonly x: number; readonly y: number; readonly pointerId: number } | null = null;

const count = computed(() => props.images.length);
const lastIndex = computed(() => Math.max(0, count.value - 1));
const current = computed(() => {
  const index = Number.isFinite(requested.value) ? Math.round(requested.value) : 0;
  return NumberExtensions.clamp(index, 0, lastIndex.value);
});
const image = computed(() => props.images[current.value]);
const hasMany = computed(() => count.value > 1);
const canGoBack = computed(() => props.canLoop || current.value > 0);
const canGoForward = computed(() => props.canLoop || current.value < lastIndex.value);

const counterText = computed(() =>
  locale.t('LightboxModal.counter', { current: current.value + 1, total: count.value }, '{current} of {total}'),
);
const announcement = computed(() => {
  if (!image.value) return '';
  return hasMany.value ? `${counterText.value}: ${image.value.alt}` : image.value.alt;
});

/** Keeps the shown image's preview in sight. */
watch(
  [isOpen, current, previews],
  () => {
    if (isOpen.value) currentPreview()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  },
  { flush: 'post' },
);

/** Fetches the images beside the shown one, so a step shows its image at once. */
watch([isOpen, current], () => {
  if (!isOpen.value || !hasMany.value || typeof Image === 'undefined') return;
  for (const offset of [-1, 1]) {
    const neighbour = props.images[wrap(current.value + offset)];
    if (neighbour) new Image().src = neighbour.src;
  }
});

/** Returns the preview of the shown image. */
function currentPreview(): HTMLButtonElement | null | undefined {
  return previews.value?.querySelector<HTMLButtonElement>('button[aria-current="true"]');
}

/** Returns a position counted around the ends. */
function wrap(index: number): number {
  return ((index % count.value) + count.value) % count.value;
}

/** Shows the image at a position, wrapped or held at the ends. */
function show(index: number): void {
  if (count.value === 0) return;
  const target = props.canLoop ? wrap(index) : NumberExtensions.clamp(index, 0, lastIndex.value);
  if (target !== current.value) setIndex(target);
}

/** Opens the viewer on one image. */
function openAt(index: number): void {
  show(index);
  setOpen(true);
}

/** Steps with the arrows, Home and End, taking focus along when it is in the strip. */
function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(event.currentTarget as Element));
  const isInStrip = event.target instanceof Node && previews.value?.contains(event.target);
  if (event.key === next) show(current.value + 1);
  else if (event.key === previous) show(current.value - 1);
  else if (event.key === Key.Home) show(0);
  else if (event.key === Key.End) show(lastIndex.value);
  else return;
  event.preventDefault();
  if (isInStrip) void nextTick(() => currentPreview()?.focus({ preventScroll: true }));
}

/** Starts a swipe, which a mouse does not make. */
function onPointerDown({ pointerType, clientX: x, clientY: y, pointerId }: PointerEvent): void {
  press = pointerType === PointerKind.Mouse ? null : { x, y, pointerId };
}

/** Steps on a swipe that travels mostly sideways. */
function onPointerUp(event: PointerEvent): void {
  const start = press;
  press = null;
  if (start?.pointerId !== event.pointerId) return;
  const travel = event.clientX - start.x;
  const distance = Math.abs(travel);
  if (distance < SwipeDistance || distance < Math.abs(event.clientY - start.y)) return;
  const isForward = travel < 0 !== isRightToLeft(event.currentTarget as Element);
  show(current.value + (isForward ? 1 : -1));
}

/** Drops a swipe the browser took for itself. */
function onPointerCancel(): void {
  press = null;
}
</script>

<template>
  <Modal :open="isOpen" @update:open="setOpen">
    <slot :open-at="openAt" />
    <ModalContent
      v-bind="rest"
      :phone-layout="ModalPhoneLayout.Card"
      :variant="SurfaceVariant.Flat"
      :radius="Radius.None"
      :padding="Padding.None"
      :show-backdrop="false"
      :class="classes"
      @keydown="onKeydown"
    >
      <ModalTitle class="sr-only">{{ props.label }}</ModalTitle>
      <div class="flex min-h-11 shrink-0 items-center gap-2 text-sm text-frost-80">
        <span v-if="hasMany" aria-hidden="true" data-counter>{{ counterText }}</span>
        <ModalClose class="ms-auto size-11 text-white hover:bg-frost-10 active:bg-frost-10" />
      </div>
      <figure
        class="relative flex min-h-0 flex-1 touch-pan-y touch-pinch-zoom flex-col items-center justify-center gap-2"
        @pointerdown="onPointerDown"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <img
          v-if="image"
          :key="image.src"
          :src="image.src"
          :srcset="image.srcset"
          :alt="image.alt"
          draggable="false"
          class="min-h-0 max-w-full flex-1 object-contain select-none"
        />
        <figcaption v-if="image?.caption" class="text-center text-sm text-frost-90">{{ image.caption }}</figcaption>
        <template v-if="hasMany">
          <button
            :type="ButtonType.Button"
            :aria-label="locale.t('LightboxModal.previous', undefined, 'Previous image')"
            :disabled="!canGoBack"
            :class="cn(LightboxStepClass, 'start-2')"
            @click="show(current - 1)"
          >
            <ChevronLeft class="size-5 rtl:-scale-x-100" />
          </button>
          <button
            :type="ButtonType.Button"
            :aria-label="locale.t('LightboxModal.next', undefined, 'Next image')"
            :disabled="!canGoForward"
            :class="cn(LightboxStepClass, 'end-2')"
            @click="show(current + 1)"
          >
            <ChevronRight class="size-5 rtl:-scale-x-100" />
          </button>
        </template>
      </figure>
      <div
        v-if="hasMany"
        ref="previews"
        role="group"
        :aria-label="locale.t('LightboxModal.previews', undefined, 'Image previews')"
        class="shrink-0 overflow-x-auto overscroll-x-contain p-1.5"
      >
        <div class="flex w-max min-w-full justify-center gap-2">
          <button
            v-for="(photo, index) in props.images"
            :key="index"
            :type="ButtonType.Button"
            :aria-label="locale.t('LightboxModal.showImage', { number: index + 1 }, 'Show image {number}')"
            :aria-current="index === current ? 'true' : undefined"
            :tabindex="index === current ? 0 : -1"
            :class="LightboxPreviewClass"
            @click="show(index)"
          >
            <img
              :src="photo.thumbnailSrc ?? photo.src"
              alt=""
              loading="lazy"
              decoding="async"
              draggable="false"
              class="size-full object-contain"
            />
          </button>
        </div>
      </div>
      <p class="sr-only" aria-live="polite">{{ announcement }}</p>
    </ModalContent>
  </Modal>
</template>
