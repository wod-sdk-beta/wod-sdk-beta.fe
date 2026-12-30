<script lang="ts">
import { Size } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { ToggleGroupVariant } from '../toggleGroup';
import { GradientKind } from './GradientKind';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines one colour stop of a CSS gradient. */
export interface GradientPickerStop {
  /** The stop's colour, any CSS colour. */
  readonly color: string;

  /** The position along the gradient, 0–100 percent. */
  readonly position: number;
}

/** Defines the gradient the editor holds. */
export interface GradientPickerValue {
  /** The geometry. */
  readonly kind: GradientKind;

  /** The direction of a linear gradient, or the start of a conic one, in degrees. */
  readonly angle: number;

  /** The colour stops, two or more. */
  readonly stops: ReadonlyArray<GradientPickerStop>;
}

/** Defines props for the gradient editor. */
export interface GradientPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The gradient, controlled. The `v-model` binding target. */
  readonly modelValue?: GradientPickerValue;

  /** The initial gradient when uncontrolled. Default a two-stop linear one. */
  readonly defaultValue?: GradientPickerValue;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the gradient and refuses changes; the fields stay focusable. Falls back to the surrounding field. */
  readonly isReadOnly?: boolean;

  /** The hidden input's name, which submits the CSS string. */
  readonly name?: string;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;
}

/** @internal The gradient an empty editor starts from. */
const DefaultGradient: GradientPickerValue = {
  kind: GradientKind.Linear,
  angle: 90,
  stops: [
    { color: '#3b82f6', position: 0 },
    { color: '#a855f7', position: 100 },
  ],
};

/** @internal The colour a colour field shows for a stop it cannot read, such as a named one. */
const UnreadableColor = '#000000';

/** @internal The colour of a stop the reader adds. */
const NewStopColor = '#ffffff';

/** @internal How far past the last stop an added one sits, in percent. */
const NewStopGap = 25;

/** @internal The fewest stops a gradient keeps. */
const MinStops = 2;

/** Writes a gradient as the CSS value of `background`. */
export function gradientToCss(g: GradientPickerValue): string {
  const stops = [...g.stops].sort((a, b) => a.position - b.position);
  const stopsStr = stops.map((s) => `${s.color} ${s.position}%`).join(', ');
  if (g.kind === GradientKind.Linear) return `linear-gradient(${g.angle}deg, ${stopsStr})`;
  if (g.kind === GradientKind.Radial) return `radial-gradient(circle, ${stopsStr})`;
  return `conic-gradient(from ${g.angle}deg, ${stopsStr})`;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Plus, Trash } from 'lucide-vue-next';
import { ColorExtensions } from '../../../domain/color';
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { ToggleGroup } from '../toggleGroup';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { gradientPickerVariants } from './GradientPicker.variants';

/** Renders a live gradient preview over editors for its kind, angle and colour stops. */
defineOptions({ name: 'GradientPicker', inheritAttrs: false });

const props = withDefaults(defineProps<GradientPickerProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the kind, the angle or a stop — the `v-model` half. */
  'update:modelValue': [value: GradientPickerValue];
}>();

const locale = useLocale();
/* The root `group` takes the field's id and name; the kind row and the fields inside take only its locks. */
const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });

const controlled = useControlled<GradientPickerValue>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? DefaultGradient,
  onChange: (next) => emit('update:modelValue', next),
});
const gradient = controlled.value;

const css = computed(() => gradientToCss(gradient.value));

const kindOptions = computed(() => [
  { value: GradientKind.Linear, label: locale.t('GradientPicker.linear', undefined, 'Linear') },
  { value: GradientKind.Radial, label: locale.t('GradientPicker.radial', undefined, 'Radial') },
  { value: GradientKind.Conic, label: locale.t('GradientPicker.conic', undefined, 'Conic') },
]);

function update(patch: Partial<GradientPickerValue>): void {
  if (!control.isInactive) controlled.setValue({ ...gradient.value, ...patch });
}

/** Picks a kind; a second press on the pressed one, which reports `null`, keeps it. */
function onKind(next: string | null): void {
  if (next !== null) update({ kind: next as GradientKind });
}

function updateStop(index: number, patch: Partial<GradientPickerStop>): void {
  update({ stops: gradient.value.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)) });
}

function addStop(): void {
  const last = gradient.value.stops.at(-1);
  const position = last ? Math.min(100, last.position + NewStopGap) : 50;
  update({ stops: [...gradient.value.stops, { color: NewStopColor, position }] });
}

function removeStop(index: number): void {
  if (gradient.value.stops.length > MinStops) update({ stops: gradient.value.stops.filter((_, i) => i !== index) });
}

/** Takes the number typed in a box, inside the bounds; an empty or half-typed box waits for the one that follows. */
function onNumberInput(event: Event, held: number, max: number, take: (next: number) => void): void {
  const { value } = event.target as HTMLInputElement;
  if (value === '') return;
  const next = NumberExtensions.clamp(Number(value), 0, max);
  if (next !== held) take(next);
}

/** Shows the number held in a box the reader leaves empty or half typed. */
function onNumberBlur(event: Event, held: number): void {
  (event.target as HTMLInputElement).value = String(held);
}

/** The stop's colour as a colour field takes it: six hex digits, and nothing else. */
function fieldColor(color: string): string {
  return ColorExtensions.formatHex(ColorExtensions.parseHex(color), { hasAlpha: false }) || UnreadableColor;
}

function textFrom(event: Event): string {
  return (event.target as HTMLInputElement).value;
}

/** A colour field has no `readonly`: a read-only one stays focusable and never opens its system picker. */
function keepColorClosed(event: Event): void {
  if (control.isReadOnly) event.preventDefault();
}

const styles = computed(() => gradientPickerVariants({ isDisabled: control.isDisabled }));

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

/* Passed as `class`, so the width replaces the field's own `w-full`. */
const angleInputClass = inputBaseVariants({ size: Size.Sm, class: 'w-20' });
const hexInputClass = inputBaseVariants({ size: Size.Sm, class: 'flex-1 font-mono' });
const positionInputClass = inputBaseVariants({ size: Size.Sm, class: 'w-16' });

const el = useTemplateRef<HTMLDivElement>('el');

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

defineExpose({ el });
</script>

<template>
  <div :key="formResetRevision" ref="el" v-bind="control.groupAttrs" :class="rootClass">
    <!-- Kind and angle: the switch keeps one row, and the angle takes the next one where both do not fit. -->
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <ToggleGroup
        class="shrink-0 flex-nowrap"
        :variant="ToggleGroupVariant.Segmented"
        :size="Size.Xs"
        :options="kindOptions"
        :model-value="gradient.kind"
        :is-disabled="control.isDisabled"
        :is-read-only="control.isReadOnly"
        :aria-label="locale.t('GradientPicker.gradientKind', undefined, 'Gradient kind')"
        @update:model-value="onKind"
      />
      <label
        v-if="gradient.kind !== GradientKind.Radial"
        class="ms-auto flex items-center gap-2 text-xs text-muted-foreground"
      >
        {{ locale.t('GradientPicker.angle', undefined, 'Angle') }}
        <input
          type="number"
          :min="0"
          :max="360"
          :value="gradient.angle"
          :disabled="control.isDisabled"
          :readonly="control.isReadOnly"
          :class="angleInputClass"
          @input="onNumberInput($event, gradient.angle, 360, (angle) => update({ angle }))"
          @blur="onNumberBlur($event, gradient.angle)"
        />
        °
      </label>
    </div>

    <!-- Preview bar -->
    <div aria-hidden="true" class="h-12 rounded-md border border-border" :style="{ background: css }" />

    <!-- Stops -->
    <ul class="flex flex-col gap-2">
      <!-- Keyed on the index: `GradientPickerStop` has no id, and keying on the edited colour drops focus. -->
      <li v-for="(stop, i) in gradient.stops" :key="i" class="flex items-center gap-2">
        <input
          type="color"
          :aria-label="locale.t('GradientPicker.stopColor', undefined, 'Stop color')"
          :value="fieldColor(stop.color)"
          :disabled="control.isDisabled"
          :class="styles.swatch()"
          :data-readonly="dataAttr(Boolean(control.readOnlyHintId))"
          @click="keepColorClosed"
          @input="updateStop(i, { color: textFrom($event) })"
        />
        <input
          type="text"
          dir="ltr"
          :aria-label="locale.t('GradientPicker.stopColorHex', undefined, 'Stop color hex')"
          :value="stop.color"
          :disabled="control.isDisabled"
          :readonly="control.isReadOnly"
          :class="hexInputClass"
          @input="updateStop(i, { color: textFrom($event) })"
        />
        <input
          type="number"
          :aria-label="locale.t('GradientPicker.stopPosition', undefined, 'Stop position')"
          :min="0"
          :max="100"
          :value="stop.position"
          :disabled="control.isDisabled"
          :readonly="control.isReadOnly"
          :class="positionInputClass"
          @input="onNumberInput($event, stop.position, 100, (position) => updateStop(i, { position }))"
          @blur="onNumberBlur($event, stop.position)"
        />
        <span class="text-xs text-muted-foreground">%</span>
        <button
          type="button"
          :aria-label="locale.t('GradientPicker.removeStop', undefined, 'Remove stop')"
          :disabled="control.isInactive || gradient.stops.length <= MinStops"
          :class="styles.remove()"
          @click="removeStop(i)"
        >
          <Icon :icon="Trash" :size="12" />
        </button>
      </li>
    </ul>

    <button type="button" :disabled="control.isInactive" :class="styles.add()" @click="addStop">
      <Icon :icon="Plus" :size="12" /> {{ locale.t('GradientPicker.addStop', undefined, 'Add stop') }}
    </button>

    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />

    <!-- CSS output -->
    <code dir="ltr" class="block break-all rounded-md bg-muted/40 px-2 py-1.5 text-[10px] text-muted-foreground">
      {{ css }}
    </code>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="css" />
  </div>
</template>
