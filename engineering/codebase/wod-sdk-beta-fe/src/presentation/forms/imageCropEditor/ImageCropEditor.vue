<script lang="ts">
import { Key } from '../../../foundation/dom';
import type { SizeValue } from '../../../foundation/styles';
import { CropHandle, type CropRect, type ResizeHandle } from './CropExtensions';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the image crop editor. */
export interface ImageCropEditorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The image to crop. Cross-origin images need CORS for `toDataURL()`. */
  readonly src: string;

  /** The image's text alternative. Default empty — the crop area carries the name. */
  readonly alt?: string;

  /** The crop in natural pixels, controlled. The `v-model` binding target; `null` shows the default crop. */
  readonly modelValue?: CropRect | null;

  /** The initial crop when uncontrolled. */
  readonly defaultValue?: CropRect | null;

  /** The locked width-to-height ratio (`1`, `16 / 9`); unset crops freely. */
  readonly ratio?: number;

  /** The smallest crop side in natural pixels. Default 16. */
  readonly minSize?: number;

  /** The tallest the image renders, as a CSS length. Default `24rem`. */
  readonly maxHeight?: SizeValue;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Shows the crop and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;
}

/** @internal The corner handles, which keep a locked ratio. */
const CornerHandles: ReadonlyArray<ResizeHandle> = [
  CropHandle.NorthWest,
  CropHandle.NorthEast,
  CropHandle.SouthWest,
  CropHandle.SouthEast,
];

/** @internal The edge handles, offered only when the ratio is free. */
const EdgeHandles: ReadonlyArray<ResizeHandle> = [CropHandle.North, CropHandle.South, CropHandle.East, CropHandle.West];

/** @internal The direction each arrow key moves in. */
const ArrowSteps: Readonly<Record<string, readonly [x: number, y: number]>> = {
  [Key.ArrowLeft]: [-1, 0],
  [Key.ArrowRight]: [1, 0],
  [Key.ArrowUp]: [0, -1],
  [Key.ArrowDown]: [0, 1],
};

/** @internal How many times farther an arrow moves with Shift. */
const LargeStepFactor = 10;
</script>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useResizeObserver } from '../../../foundation/observers';
import { useControlled } from '../../../foundation/state';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useTrackDrag, type TrackPoint } from '../UseTrackDrag';
import { CropExtensions, type CropPoint } from './CropExtensions';
import { imageCropEditorVariants } from './ImageCropEditor.variants';

/** Renders an image with a movable, resizable crop box and reports the crop in the image's natural pixels. */
defineOptions({ name: 'ImageCropEditor', inheritAttrs: false });

const props = withDefaults(defineProps<ImageCropEditorProps>(), {
  alt: '',
  modelValue: undefined,
  defaultValue: null,
  ratio: undefined,
  minSize: 16,
  maxHeight: '24rem',
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when a drag or a key press finishes changing the crop — the `v-model` half. */
  'update:modelValue': [crop: CropRect];
}>();

const locale = useLocale();
/* The root takes the field's id and messages; the `aria-label` names the crop box inside it. */
const control = useFieldControl(props, { owned: ['aria-label'], isHost: true, hasReadOnlyHint: true });
const hintId = useId('crop-hint');

const controlled = useControlled<CropRect | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => {
    if (next) emit('update:modelValue', next);
  },
});
const value = controlled.value;

const root = useTemplateRef<HTMLDivElement>('root');
const image = useTemplateRef<HTMLImageElement>('image');
const box = useTemplateRef<HTMLDivElement>('box');
const natural = shallowRef({ width: 0, height: 0 });

/** The rectangle being dragged, shown instead of the value until the drag ends. */
const draft = shallowRef<CropRect | null>(null);

/** The asked ratio while it is a positive number, else `undefined`: free. */
const lockedRatio = computed(() =>
  props.ratio !== undefined && Number.isFinite(props.ratio) && props.ratio > 0 ? props.ratio : undefined,
);

const limits = computed(() => ({
  image: natural.value,
  minSide: Math.max(1, props.minSize),
  ratio: lockedRatio.value,
}));

/** The crop on screen: a live drag, else the value kept inside the image, else the default. */
const crop = computed<CropRect>(() => {
  if (draft.value) return draft.value;
  if (value.value) return CropExtensions.fitted(value.value, natural.value);
  return CropExtensions.initial(natural.value, lockedRatio.value);
});

const isLoaded = computed(() => natural.value.width > 0 && natural.value.height > 0);

/* Sized from the natural width and capped through the ratio: `max-height` would squash a width-sized image. */
const imageStyle = computed(() => {
  const { width, height } = natural.value;
  const maxHeight = CssExtensions.toCss(props.maxHeight);
  if (!isLoaded.value) return { maxWidth: '100%', maxHeight };
  return { width: `${width}px`, height: 'auto', maxWidth: `min(100%, calc(${maxHeight} * ${width / height}))` };
});

/* The frame follows the rendered image: a wrapper fitted to an SVG with only a `viewBox` collapses to zero. */
const frameStyle = shallowRef<Record<string, string>>({});

function measureFrame(): void {
  const element = image.value;
  if (!element) return;
  frameStyle.value = {
    left: `${element.offsetLeft}px`,
    top: `${element.offsetTop}px`,
    width: `${element.offsetWidth}px`,
    height: `${element.offsetHeight}px`,
  };
}

useResizeObserver(image, measureFrame);

function onLoad(): void {
  const element = image.value;
  if (!element) return;
  natural.value = { width: element.naturalWidth, height: element.naturalHeight };
  measureFrame();
}

/* An image the browser loaded before the page hydrated fires no `load` for this listener. */
onMounted(() => {
  if (image.value?.complete) onLoad();
});

/* Another image has another size: the crop waits for its `load`. */
watch(
  () => props.src,
  () => {
    natural.value = { width: 0, height: 0 };
  },
);

/** The crop box's placement as percentages of the rendered image. */
const boxStyle = computed(() => {
  const { width, height } = natural.value;
  if (!isLoaded.value) return { display: 'none' };
  const rect = crop.value;
  return {
    left: `${(rect.x / width) * 100}%`,
    top: `${(rect.y / height) * 100}%`,
    width: `${(rect.width / width) * 100}%`,
    height: `${(rect.height / height) * 100}%`,
  };
});

/** Natural pixels per rendered pixel. */
function scale(): number {
  const box = image.value?.getBoundingClientRect();
  return box && box.width > 0 ? natural.value.width / box.width : 1;
}

/** What the running drag holds, where it was pressed and the crop it started from. */
const held = shallowRef<{ handle: CropHandle; origin: CropPoint; start: CropRect } | null>(null);

/** The handle being dragged, whose cursor the box shows meanwhile. */
const heldHandle = computed(() => {
  const handle = held.value?.handle;
  return handle === CropHandle.Move ? undefined : handle;
});

/** A place on the rendered image, in natural pixels. */
function naturalPoint({ x, y }: TrackPoint): CropPoint {
  return { x: x * natural.value.width, y: y * natural.value.height };
}

/* The box takes every press, those on its handles too: a handle may leave the page mid-drag, with its capture. */
const drag = useTrackDrag({
  el: image,
  isInactive: () => control.isInactive || !isLoaded.value,
  onStart: (point, event) => {
    const grip = (event.target as Element).closest<HTMLElement>('[data-handle]')?.dataset.handle;
    held.value = { handle: (grip as ResizeHandle) ?? CropHandle.Move, origin: naturalPoint(point), start: crop.value };
    draft.value = crop.value;
    /* The accepted press is prevented, so the focus it would have given is set here. */
    box.value?.focus({ preventScroll: true });
  },
  onMove: (point) => {
    if (!held.value) return;
    const { handle, origin, start } = held.value;
    const at = naturalPoint(point);
    draft.value = CropExtensions.dragged(start, handle, at.x - origin.x, at.y - origin.y, limits.value);
  },
  onEnd: () => {
    const next = draft.value;
    held.value = null;
    draft.value = null;
    if (next && !control.isInactive && isLoaded.value) commit(next);
  },
});

/** Reports a crop in whole pixels; the one on screen is not reported. */
function commit(rect: CropRect): void {
  const next = CropExtensions.rounded(rect);
  if (CropExtensions.isSame(next, CropExtensions.rounded(crop.value))) return;
  controlled.setValue(next);
  announcement.value = describe(next);
}

function onKeydown(event: KeyboardEvent): void {
  const step = ArrowSteps[event.key];
  if (!step || control.isInactive || !isLoaded.value) return;
  event.preventDefault();
  const distance = Math.max(1, (event.shiftKey ? LargeStepFactor : 1) * scale());
  const rect = crop.value;
  if (!event.altKey) {
    commit(CropExtensions.moved(rect, step[0] * distance, step[1] * distance, natural.value));
    return;
  }
  const ratio = lockedRatio.value;
  const corner = {
    x:
      ratio !== undefined && step[0] === 0
        ? rect.x + (rect.height + step[1] * distance) * ratio
        : rect.x + rect.width + step[0] * distance,
    y: rect.y + rect.height + step[1] * distance,
  };
  commit(CropExtensions.resized(rect, CropHandle.SouthEast, corner, limits.value));
}

const handles = computed(() => (lockedRatio.value === undefined ? [...CornerHandles, ...EdgeHandles] : CornerHandles));

const announcement = ref('');

function describe(rect: CropRect): string {
  return locale.t(
    'ImageCropEditor.status',
    { width: rect.width, height: rect.height, x: rect.x, y: rect.y },
    '{width} × {height} at {x}, {y}',
  );
}

/** Renders the cropped pixels at natural size; `null` before the image loads or when the canvas is tainted. */
function toDataURL(type = 'image/png', quality?: number): string | null {
  const element = image.value;
  if (!element || !isLoaded.value || typeof document === 'undefined') return null;
  const rect = CropExtensions.rounded(crop.value);
  const canvas = document.createElement('canvas');
  canvas.width = rect.width;
  canvas.height = rect.height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.drawImage(element, rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height);
  try {
    return canvas.toDataURL(type, quality);
  } catch {
    return null;
  } finally {
    /* Safari caps the memory of all canvases together, and frees a dropped one late. */
    canvas.width = 0;
  }
}

defineExpose({ el: root, toDataURL });

const areaName = computed(() => control.ariaLabel ?? locale.t('ImageCropEditor.label', undefined, 'Crop area'));

const styles = computed(() =>
  imageCropEditorVariants({ isDisabled: control.isDisabled, isLocked: control.isInactive }),
);
const { classes: rootClass } = useRootAttrs(() => styles.value.root());
</script>

<template>
  <div
    ref="root"
    :id="control.id"
    :role="control.field ? 'group' : undefined"
    :aria-labelledby="control.field?.labelledBy"
    :aria-describedby="control.describedBy"
    :data-invalid="dataAttr(control.isInvalid)"
    v-bind="control.passthroughAttrs"
    :class="rootClass"
    :data-dragging="dataAttr(draft !== null)"
  >
    <img
      ref="image"
      :src="props.src"
      :alt="props.alt"
      draggable="false"
      :class="styles.image()"
      :style="imageStyle"
      @load="onLoad"
    />
    <!-- The shade is clipped to the image; the box is not, so its handles stay whole at the edge. -->
    <div :class="styles.surround()" :style="frameStyle" aria-hidden="true">
      <div :class="styles.shade()" :style="boxStyle" />
    </div>
    <div class="absolute" :style="frameStyle">
      <div
        ref="box"
        role="group"
        :aria-label="areaName"
        :aria-describedby="control.readOnlyHintId ?? hintId"
        :aria-disabled="control.isDisabled || undefined"
        :tabindex="control.isDisabled || !isLoaded ? -1 : 0"
        :class="styles.box({ position: heldHandle })"
        :style="boxStyle"
        data-crop-box
        v-on="drag.listeners"
        @keydown="onKeydown"
      >
        <!-- Thirds guides while dragging. -->
        <template v-if="draft">
          <span :class="styles.guide({ class: 'inset-y-0 start-1/3 border-s' })" aria-hidden="true" />
          <span :class="styles.guide({ class: 'inset-y-0 start-2/3 border-s' })" aria-hidden="true" />
          <span :class="styles.guide({ class: 'inset-x-0 top-1/3 border-t' })" aria-hidden="true" />
          <span :class="styles.guide({ class: 'inset-x-0 top-2/3 border-t' })" aria-hidden="true" />
        </template>
        <template v-if="!control.isInactive">
          <span
            v-for="handle in handles"
            :key="handle"
            :class="styles.handle({ position: handle })"
            :data-handle="handle"
            aria-hidden="true"
          />
        </template>
      </div>
    </div>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <span v-else :id="hintId" class="sr-only">
      {{
        locale.t(
          'ImageCropEditor.hint',
          undefined,
          'Arrow keys move the crop; Alt with arrow keys resizes it; Shift moves ten times farther.',
        )
      }}
    </span>
    <span class="sr-only" aria-live="polite">{{ announcement }}</span>
  </div>
</template>
