<script lang="ts">
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines the image format a signature is exported as. */
export const SignatureFormat = {
  /** Refers to a vector `image/svg+xml` data URL, crisp at any size. */
  Svg: 'svg',
  /** Refers to a raster `image/png` data URL at the device pixel ratio. */
  Png: 'png',
} as const;

export type SignatureFormat = (typeof SignatureFormat)[keyof typeof SignatureFormat];

/** Defines props for the drawn-signature field. */
export interface SignatureInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The signature as a data URL, controlled. The `v-model` binding target; `null` is unsigned. */
  readonly modelValue?: string | null;

  /** The initial signature when uncontrolled — shown until the reader signs again. */
  readonly defaultValue?: string | null;

  /** The export format. Default `svg`. */
  readonly format?: SignatureFormat;

  /** The ink color, as any CSS color. Default the field's text color. */
  readonly penColor?: string;

  /** The stroke width in CSS pixels. Default 2.5. */
  readonly penWidth?: number;

  /** The hint drawn on an empty pad. Default `"Sign here"`, localized. */
  readonly placeholder?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the signature and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The hidden input's name, which submits the data URL. */
  readonly name?: string;

  /** The pad's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;
}

/** @internal The closest two samples may sit before the second is dropped. */
const MinPointGap = 0.5;
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useResizeObserver } from '../../../foundation/observers';
import { useControlled } from '../../../foundation/state';
import { Size, useRootAttrs } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useTrackDrag } from '../UseTrackDrag';
import { SignatureExtensions, type SignatureInk, type SignaturePoint } from './SignatureExtensions';
import { signatureInputVariants } from './SignatureInput.variants';

/** Renders a pad the reader signs with a pointer, with undo and clear, and reports an image data URL. */
defineOptions({ name: 'SignatureInput', inheritAttrs: false });

const componentProps = withDefaults(defineProps<SignatureInputProps>(), {
  modelValue: undefined,
  defaultValue: null,
  format: SignatureFormat.Svg,
  penColor: undefined,
  penWidth: 2.5,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
  name: undefined,
});
const props = useLocaleDefaults(componentProps, 'SignatureInput', { placeholder: 'Sign here' });

const emit = defineEmits<{
  /** Fires when the reader finishes a stroke, undoes one or clears the pad — the `v-model` half. */
  'update:modelValue': [signature: string | null];
}>();

const locale = useLocale();
/* The pad is an `img`, whose role has no `aria-readonly`: a hint describes the state. */
const control = useFieldControl(props, {
  owned: ['form', 'aria-label', 'aria-labelledby'],
  hasReadOnlyHint: true,
});

const controlled = useControlled<string | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const root = useTemplateRef<HTMLDivElement>('root');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');

/** The strokes drawn since the last reset; `strokeCount` is their reactive shadow. */
const strokes: Array<Array<SignaturePoint>> = [];
const strokeCount = ref(0);

/** @internal The stroke under the pen. */
let running: Array<SignaturePoint> | null = null;

/** @internal The signature the strokes were last exported as. */
let exported: string | null = null;

/** A saved signature shows until the reader signs again. */
const showsSaved = computed(() => value.value !== null && strokeCount.value === 0);
const isEmpty = computed(() => value.value === null && strokeCount.value === 0);

/** The pen: the asked color, else the pad's computed text color. */
function ink(): SignatureInk {
  const computedColor = canvas.value ? getComputedStyle(canvas.value).color : '';
  return { color: props.penColor || computedColor || '#000', penWidth: props.penWidth };
}

function context2d(): CanvasRenderingContext2D | null {
  return canvas.value?.getContext('2d') ?? null;
}

/** Repaints every stroke — after a resize, an undo, a clear or a reset. */
function redraw(): void {
  const element = canvas.value;
  const context = context2d();
  if (!element || !context) return;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, element.width, element.height);
  context.restore();
  const pen = ink();
  for (const stroke of strokes) SignatureExtensions.drawStroke(context, stroke, pen);
}

/** Matches the bitmap to the pad's CSS size at the device pixel ratio, then repaints. */
function fitBitmap(): void {
  const element = canvas.value;
  const context = context2d();
  if (!element || !context) return;
  const ratio = window.devicePixelRatio || 1;
  const box = element.getBoundingClientRect();
  element.width = Math.max(1, Math.round(box.width * ratio));
  element.height = Math.max(1, Math.round(box.height * ratio));
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  redraw();
}

onMounted(fitBitmap);
useResizeObserver(canvas, fitBitmap);

function pointOf(event: PointerEvent): SignaturePoint {
  const box = canvas.value!.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

/** Paints a stroke, or its latest segment, when a 2D context exists. */
function paint(stroke: ReadonlyArray<SignaturePoint>): void {
  const context = context2d();
  if (context) SignatureExtensions.drawStroke(context, stroke, ink());
}

const drag = useTrackDrag({
  el: canvas,
  isInactive: () => control.isInactive,
  onStart: (_point, event) => {
    running = [pointOf(event)];
    strokes.push(running);
    strokeCount.value = strokes.length;
    paint(running);
  },
  onMove: (_point, event) => {
    const previous = running?.at(-1);
    if (!running || !previous) return;
    const point = pointOf(event);
    if (Math.hypot(point.x - previous.x, point.y - previous.y) < MinPointGap) return;
    running.push(point);
    paint([previous, point]);
  },
  onEnd: () => {
    if (!running) return;
    running = null;
    if (!control.isInactive) {
      commit();
      return;
    }
    /* A pad that locked under the pen drops the stroke. */
    dropLast();
    settle();
  },
});

/** Exports the strokes — `null` once none remain. */
function exportSignature(): string | null {
  if (strokes.length === 0) return null;
  if (props.format === SignatureFormat.Png && canvas.value && context2d()) return canvas.value.toDataURL('image/png');
  return SignatureExtensions.toSvg(strokes, ink(), canvas.value?.getBoundingClientRect());
}

/** Requests the strokes as the signature. */
function commit(): void {
  exported = exportSignature();
  controlled.setValue(exported);
  /* An owner that declines the signature renders no change, so the strokes go by hand. */
  void nextTick(settle);
}

/** Wipes strokes the model does not hold: its owner put another signature in place, cleared or declined them. */
function settle(): void {
  if (!running && strokes.length > 0 && value.value !== exported) wipe();
}

watch(value, settle);

/** Drops every stroke and wipes the pad. */
function wipe(): void {
  running = null;
  strokes.length = 0;
  strokeCount.value = 0;
  redraw();
}

/** Drops the last stroke. */
function dropLast(): void {
  strokes.pop();
  strokeCount.value = strokes.length;
  redraw();
}

function undo(): void {
  if (control.isInactive || running || strokes.length === 0) return;
  dropLast();
  commit();
}

function clear(): void {
  if (control.isInactive || isEmpty.value) return;
  wipe();
  controlled.setValue(null);
}

const padName = computed(() => control.ariaLabel ?? locale.t('SignatureInput.label', undefined, 'Signature'));
const statusText = computed(() =>
  isEmpty.value
    ? locale.t('SignatureInput.unsigned', undefined, 'Not signed')
    : locale.t('SignatureInput.signed', undefined, 'Signed'),
);

const styles = computed(() =>
  signatureInputVariants({
    isInvalid: control.isInvalid,
    isReadOnly: control.isReadOnly,
    isDisabled: control.isDisabled,
  }),
);
const { classes: rootClass } = useRootAttrs(() => 'flex flex-col gap-1.5');

const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, () => {
  wipe();
  controlled.reset();
});

defineExpose({ el: root });
</script>

<template>
  <div ref="root" :class="rootClass" v-bind="control.passthroughAttrs">
    <div :class="styles.pad()" :data-empty="dataAttr(isEmpty)">
      <span v-if="isEmpty" :class="styles.placeholder()" aria-hidden="true">{{ props.placeholder }}</span>
      <img v-if="showsSaved" :src="value!" alt="" :class="styles.saved()" data-saved />
      <canvas
        ref="canvas"
        role="img"
        :id="control.id"
        :aria-label="padName"
        :aria-labelledby="control.labelledBy"
        :aria-describedby="control.describedBy"
        :aria-invalid="control.isInvalid || undefined"
        :aria-disabled="control.isDisabled || undefined"
        :class="styles.canvas()"
        v-on="drag.listeners"
      />
    </div>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <div class="flex items-center gap-1">
      <span class="me-auto text-xs text-muted-foreground" aria-live="polite">{{ statusText }}</span>
      <Button
        :size="Size.Sm"
        :variant="ButtonVariant.Ghost"
        :is-disabled="control.isInactive || strokeCount === 0"
        @click="undo"
      >
        {{ locale.t('SignatureInput.undo', undefined, 'Undo') }}
      </Button>
      <Button
        :size="Size.Sm"
        :variant="ButtonVariant.Ghost"
        :is-disabled="control.isInactive || isEmpty"
        @click="clear"
      >
        {{ locale.t('SignatureInput.clear', undefined, 'Clear') }}
      </Button>
    </div>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="value ?? ''" />
  </div>
</template>
