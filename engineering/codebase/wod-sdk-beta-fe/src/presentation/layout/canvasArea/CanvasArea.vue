<script lang="ts">
import { CanvasBounds } from './CanvasBounds';
import type { CanvasControls, CanvasViewport, FitZoom } from './CanvasModels';
import { CanvasWheel } from './CanvasWheel';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `CanvasArea`. */
export interface CanvasAreaProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The controlled viewport. Pair it with `update:viewport`; omit it and the area keeps its own. */
  readonly viewport?: CanvasViewport;
  /** Where an uncontrolled area opens: a zoom factor, or `FitZoom` to show all content once measured. Default `1`. */
  readonly initialZoom?: number | typeof FitZoom;
  /** The lower zoom bound. Default `0.25`. */
  readonly minZoom?: number;
  /** The upper zoom bound. Default `4`. */
  readonly maxZoom?: number;
  /** The factor one button or key step multiplies the zoom by. Default `1.25`. */
  readonly zoomStep?: number;
  /** How far the plane may move. Default `content`. */
  readonly bounds?: CanvasBounds;
  /** What an unmodified wheel does. Default `pan`. */
  readonly wheel?: CanvasWheel;
  /** The gap `fit` keeps around the content, in pixels. Default `16`. */
  readonly fitPadding?: number;
  /** Whether the built-in zoom controls render in the bottom-end corner. Default `true`. */
  readonly showControls?: boolean;
  /** The words of the built-in controls and the area's role description, over the localized defaults. */
  readonly labels?: Partial<Record<'canvas' | 'controls' | 'zoomIn' | 'zoomOut' | 'reset' | 'fit', string>>;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { canvasAreaVariants } from './CanvasArea.variants';
import CanvasAreaControls from './CanvasAreaControls.vue';
import { useCanvasGestures } from './UseCanvasGestures';
import { useCanvasViewport } from './UseCanvasViewport';

/** Renders content on a plane that pans and zooms inside a fixed box; a click inside still reaches the content. */
defineOptions({ name: 'CanvasArea', inheritAttrs: false });

const props = withDefaults(defineProps<CanvasAreaProps>(), {
  viewport: undefined,
  initialZoom: 1,
  minZoom: 0.25,
  maxZoom: 4,
  zoomStep: 1.25,
  bounds: CanvasBounds.Content,
  wheel: CanvasWheel.Pan,
  fitPadding: 16,
  showControls: true,
  labels: undefined,
});

const emit = defineEmits<{
  /** Requests the next viewport after a drag, wheel, pinch, key or control. */
  'update:viewport': [viewport: CanvasViewport];
}>();

const slots = defineSlots<{
  /** The content placed on the plane, laid out at actual size. */
  default?(): unknown;
  /** Replaces the built-in zoom buttons inside the corner group. */
  controls?(props: CanvasControls): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const content = useTemplateRef<HTMLDivElement>('content');

const model = useCanvasViewport({
  settings: props,
  area: el,
  plane: content,
  onChange: (next) => emit('update:viewport', next),
});
const gestures = useCanvasGestures({ area: el, viewport: model, settings: props });

const locale = useLocale();
const labels = computed(() => ({
  canvas: locale.t('CanvasArea.canvas', undefined, 'canvas'),
  controls: locale.t('CanvasArea.controls', undefined, 'Zoom'),
  zoomIn: locale.t('CanvasArea.zoomIn', undefined, 'Zoom in'),
  zoomOut: locale.t('CanvasArea.zoomOut', undefined, 'Zoom out'),
  reset: locale.t('CanvasArea.reset', undefined, 'reset zoom'),
  fit: locale.t('CanvasArea.fit', undefined, 'Fit to view'),
  ...props.labels,
}));

const { classes, rest } = useRootAttrs(() => canvasAreaVariants({ isPanning: gestures.isPanning.value }));

/** Vue appends no `px` to a numeric `:style` value, so every length is spelled out. */
const planeStyle = computed(() => {
  const { x, y, zoom } = model.view.value;
  return { transform: `translate(${x}px, ${y}px) scale(${zoom})` };
});

const { controls, zoomIn, zoomOut, zoomTo, reset, fit, panBy } = model;

defineExpose({ el, zoomIn, zoomOut, zoomTo, reset, fit, panBy });
</script>

<template>
  <div
    ref="el"
    tabindex="0"
    role="group"
    :aria-roledescription="labels.canvas"
    v-bind="rest"
    :class="classes"
    @pointerdown="gestures.onPointerDown"
    @pointermove="gestures.onPointerMove"
    @pointerup="gestures.onPointerEnd"
    @pointercancel="gestures.onPointerEnd"
    @click.capture="gestures.onClickCapture"
    @dragstart.prevent
    @keydown="gestures.onKeydown"
  >
    <div ref="content" data-canvas-plane class="absolute left-0 top-0 w-max origin-top-left" :style="planeStyle">
      <slot />
    </div>
    <CanvasAreaControls v-if="props.showControls" :controls="controls" :labels="labels">
      <template v-if="slots.controls" #default="controlsProps">
        <slot name="controls" v-bind="controlsProps" />
      </template>
    </CanvasAreaControls>
  </div>
</template>
