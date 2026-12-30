<script lang="ts">
import { AriaAttribute } from '../../../foundation/dom';
import { Tone, type ColorTone, type Size } from '../../../foundation/styles';
import { ButtonVariant, type ButtonProps } from '../../actions/button';
import type { ChoiceVariant } from '../ChoiceVariant';
import { ToggleInputElement, type ToggleInputVariants } from './ToggleInput.variants';

/** Defines a value, or a function of the pressed state that returns it. */
export type StateAware<T> = T | ((args: { isPressed: boolean }) => T);

/** @internal An attribute name this component derives or requires. */
type LabelAttribute = typeof AriaAttribute.Label;

/* On the ignored heritage: a declared `'aria-label'` would be camelized and never reach the DOM. */
type ToggleInputAttributes = Omit<ButtonProps, 'variant' | 'tone' | 'children' | 'title' | LabelAttribute | 'color'> &
  Partial<Record<LabelAttribute, StateAware<string>>>;

/* The heritage is `@vue-ignore`d: the rest falls through to `Button`, and the compiler cannot walk it. */
/** Defines props for the two-state button. */
export interface ToggleInputProps
  extends /* @vue-ignore */ ToggleInputAttributes, /* @vue-ignore */ Omit<ToggleInputVariants, 'variant' | 'tone'> {
  /** The press-state surface style. Default the group's, else `ghost`. */
  readonly variant?: ChoiceVariant;

  /** The semantic tone palette. Default the group's, else `primary`. */
  readonly tone?: ColorTone;

  /** The size step. Default the group's, else the button's. */
  readonly size?: Size;

  /** The pressed state, controlled: the `v-model` target. */
  readonly modelValue?: boolean;

  /** The initial pressed state when uncontrolled. */
  readonly defaultValue?: boolean;

  /** The identity in a `ToggleGroup`'s selection, and the text a pressed toggle submits. Default `on`. */
  readonly value?: string;

  /** The name the form submits a pressed toggle under; in a `ToggleGroup` the group's `name` does. */
  readonly name?: string;

  /** The tooltip text, or a function of `{ isPressed }`. */
  readonly title?: StateAware<string>;

  /** The rendered element; `div` (with `role="button"`) lets it hold interactive children. Default `button`. */
  readonly as?: ToggleInputElement;

  /** The disabled state. Default the surrounding field's; a disabled group also disables it. */
  readonly isDisabled?: boolean;

  /** Whether a press is in flight, which blocks another one. */
  readonly isLoading?: boolean;

  /** Keeps the state and refuses changes while staying focusable. Default the field's; a group also sets it. */
  readonly isReadOnly?: boolean;

  /** Whether the segment draws its label as a bar, inert. Default the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import type { ClassValue } from 'clsx';
import { dataAttr, KeyExtensions } from '../../../foundation/dom';
import { useControlled } from '../../../foundation/state';
import { cn } from '../../../foundation/styles';
import Button from '../../actions/button/Button.vue';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { ToggleGroupKey } from '../toggleGroup/ToggleGroupContext';
import { joinIds, useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { toggleButtonVariants } from './ToggleInput.variants';

/* `inheritAttrs: false` so `class` merges here and everything else reaches the `Button` by hand. */
/** Renders a two-state button that shows and announces whether it is pressed. */
defineOptions({ name: 'ToggleInput', inheritAttrs: false });

const props = withDefaults(defineProps<ToggleInputProps>(), {
  variant: undefined,
  tone: undefined,
  size: undefined,
  as: ToggleInputElement.Button,
  /* Explicit `undefined` keeps the model uncontrolled and each flag falling back to the field. */
  modelValue: undefined,
  defaultValue: undefined,
  isDisabled: undefined,
  isLoading: undefined,
  isReadOnly: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader presses or releases the toggle. */
  'update:modelValue': [pressed: boolean];
}>();

defineSlots<{
  /** The label, which gets `{ isPressed }`. */
  default(props: { isPressed: boolean }): unknown;
}>();

/* Present inside a `ToggleGroup` only; a lone toggle owns its state. */
const group = inject(ToggleGroupKey, null);
const attrs = useAttrs();

/** Whether a native attribute is set, which arrives as an attribute rather than a prop. */
const attrFlag = (key: string): boolean => attrs[key] === true || attrs[key] === '' || attrs[key] === 'true';

/* A lone toggle takes the field's id and description; in a group they belong to the group, which claimed them. */
const control = useFieldControl(
  {
    get isDisabled() {
      return props.isDisabled;
    },
    /* A group, or a native `readonly`, locks the toggle whatever its own flag says. */
    get isReadOnly() {
      return group?.isReadOnly || attrFlag('readonly') ? true : props.isReadOnly;
    },
  },
  { owned: [AriaAttribute.Label, 'form'], isHost: true, hasReadOnlyHint: true },
);

/* A segment keeps its box and only its label turns into a bar; the inner `Button` stays out of skeleton mode. */
const skeleton = useSkeletonState(() => props.isSkeleton);

const isToggleDisabled = computed(() => control.isDisabled || Boolean(group?.isDisabled));
/** Whether presses are refused because the toggle is unusable, which assistive technology hears as disabled. */
const isBlocked = computed(() => isToggleDisabled.value || Boolean(props.isLoading) || attrFlag('disabled'));
const inactive = computed(() => isBlocked.value || control.isReadOnly);

/* A button has no `aria-readonly`, so a hint describes the state while nothing blocks the press. */
const readOnlyHintId = computed(() => (isBlocked.value ? undefined : control.readOnlyHintId));
const describedBy = computed(() =>
  joinIds(control.field?.describedBy, attrs[AriaAttribute.DescribedBy] as string | undefined, readOnlyHintId.value),
);

const controlled = useControlled<boolean>({
  /* A group makes its items controlled; an item's own `modelValue` still wins. */
  controlled: () => props.modelValue ?? group?.isPressed(props.value),
  default: () => props.defaultValue ?? false,
  onChange: (pressed) => emit('update:modelValue', pressed),
});
const { value: pressed, setValue: setPressed } = controlled;

const isDiv = computed(() => props.as === ToggleInputElement.Div);

const tone = computed(() => props.tone ?? group?.tone ?? Tone.Primary);

const resolvedTitle = computed(() =>
  typeof props.title === 'function' ? props.title({ isPressed: pressed.value }) : props.title,
);

const resolvedAriaLabel = computed(() => {
  const label = attrs[AriaAttribute.Label] as StateAware<string> | undefined;
  return typeof label === 'function' ? label({ isPressed: pressed.value }) : label;
});

/* A title equal to `aria-label` would be read twice; a `div` keeps both, as its controls cannot be hidden. */
/** Whether the tooltip alone names the toggle, with its content hidden from assistive technology. */
const isNamedByTitle = computed(
  () => !isDiv.value && resolvedTitle.value !== undefined && resolvedTitle.value === resolvedAriaLabel.value,
);

const rootClass = computed(() =>
  cn(
    toggleButtonVariants({
      variant: props.variant ?? group?.variant ?? ButtonVariant.Ghost,
      tone: tone.value,
    }),
    'readonly:cursor-default',
    attrs.class as ClassValue,
  ),
);

/** Flips the toggle, unless presses are refused. */
function toggle(): void {
  if (inactive.value) return;
  setPressed(!pressed.value);
  group?.toggle(props.value);
}

/* Runs after the caller's own click, which can refuse the press with `preventDefault()`. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  toggle();
}

function handleDivKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || inactive.value) return;
  if (event.target !== event.currentTarget || !KeyExtensions.isActivation(event)) return;
  event.preventDefault();
  toggle();
}

/** What the toggle submits, as a checkbox does: its value while pressed, nothing while released. */
const submitted = computed(() => (pressed.value ? [props.value ?? 'on'] : []));

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);
</script>

<template>
  <!-- The press look layers over the `Button`'s ghost, so the size, shape, `asChild` and loading come from it. -->
  <Button
    :key="formResetRevision"
    :variant="ButtonVariant.Ghost"
    :tone="tone"
    :size="props.size ?? group?.size"
    :is-disabled="isToggleDisabled"
    :is-loading="props.isLoading"
    :as-child="isDiv"
    :value="props.value"
    :aria-pressed="pressed"
    :aria-disabled="isBlocked || undefined"
    :id="control.id"
    :aria-describedby="describedBy"
    :data-invalid="dataAttr(control.isInvalid)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :aria-label="isNamedByTitle ? undefined : resolvedAriaLabel"
    :data-pressed="pressed && !skeleton.isSkeleton.value ? 'true' : 'false'"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :inert="skeleton.isSkeleton.value || undefined"
    :is-skeleton="false"
    :title="resolvedTitle"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    @click="handleClick"
  >
    <!-- `as="div"` merges onto a real `<div>`, so it can hold interactive children; it gets its own keys. -->
    <div v-if="isDiv" role="button" :tabindex="isBlocked ? -1 : 0" @keydown="handleDivKeydown">
      <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value"><slot :is-pressed="pressed" /></SkeletonStateLine>
    </div>
    <SkeletonStateLine v-else :is-skeleton="skeleton.isSkeleton.value">
      <span v-if="isNamedByTitle" aria-hidden="true" class="contents"><slot :is-pressed="pressed" /></span>
      <slot v-else :is-pressed="pressed" />
    </SkeletonStateLine>
  </Button>
  <HiddenFormInput ref="formInput" :control="control" :name="group ? undefined : props.name" :value="submitted" />
  <ReadOnlyHint v-if="readOnlyHintId" :id="readOnlyHintId" />
</template>
