<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Orientation, type ColorTone, type Size } from '../../../foundation/styles';
import type { ChoiceValue } from '../ChoiceValue';
import type { ChoiceVariant } from '../ChoiceVariant';
import { ToggleGroupVariant } from './ToggleGroup.variants';
import type { HTMLAttributes } from 'vue';

/** Defines one item the `options` prop renders as a `ToggleGroupItem`. */
export interface ToggleGroupOption {
  /** The identity keying the item in the selection. */
  readonly value: string;

  /** The item's text and, with the count, its accessible name. */
  readonly label: string;

  /** The tally after the label. */
  readonly count?: number;

  /** The icon before the label. */
  readonly icon?: IconAdapter;

  /** Blocks this item. */
  readonly isDisabled?: boolean;
}

/** Defines the group element's fallthrough, every attribute of it, and the `form` of its hidden inputs. */
interface ToggleGroupAttributes extends Omit<HTMLAttributes, 'defaultValue' | 'onChange'> {
  /** The id of the form the value submits with, for a group that stands outside it. */
  form?: string;
}

/** Defines props for the group; the payload is a `ChoiceValue<T, TMultiple>`, an array while `isMultiple`. */
export interface ToggleGroupProps<
  T extends string = string,
  TMultiple extends boolean = false,
> extends /* @vue-ignore */ ToggleGroupAttributes {
  /** Whether several items can be pressed, which makes the value an array. */
  readonly isMultiple?: boolean & TMultiple;

  /** The pressed value, controlled: `T | null`, or `ReadonlyArray<T>` while `isMultiple`. */
  readonly modelValue?: ChoiceValue<T, TMultiple>;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: ChoiceValue<T, TMultiple>;

  /** The axis of the row or column. Default `horizontal`. */
  readonly orientation?: Orientation;

  /** Whether the items join into one row or column. Default `true`. */
  readonly isAttached?: boolean;

  /** The look: `default` buttons, a `segmented` track or detached `pill`s. Default `default`. */
  readonly variant?: ToggleGroupVariant;

  /** Whether the items share the row's width equally. Default `false`. */
  readonly hasEqualWidth?: boolean;

  /** Whether every segment draws its label as a bar, inert. Default the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;

  /** The items to render, one `ToggleGroupItem` each, before the default slot's. */
  readonly options?: ReadonlyArray<ToggleGroupOption>;

  /** The size of every item with none of its own. */
  readonly size?: Size;

  /** The surface of every item with none of its own. */
  readonly itemVariant?: ChoiceVariant;

  /** The tone of every item with none of its own. */
  readonly itemTone?: ColorTone;

  /** Disables every item. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Keeps the selection and refuses changes on every item. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** The name the form submits the pressed value under, once per value while `isMultiple`. */
  readonly name?: string;
}
</script>

<script setup lang="ts" generic="T extends string = string, TMultiple extends boolean = false">
import { computed, provide, useTemplateRef } from 'vue';
import { AriaAttribute, dataAttr } from '../../../foundation/dom';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import HiddenFormInput from '../HiddenFormInput.vue';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { ToggleGroupKey } from './ToggleGroupContext';
import ToggleGroupItem from './ToggleGroupItem.vue';
import {
  ToggleGroupEqualWidthClass,
  ToggleGroupJoinClass,
  ToggleGroupPillClass,
  ToggleGroupSegmentedClass,
  ToggleGroupSkeletonClass,
} from './ToggleGroup.variants';

/* `inheritAttrs: false` so `class` and the other attributes reach the row by hand. */
/** Renders a row of toggle buttons sharing one selection: at most one pressed, or any number. */
defineOptions({ name: 'ToggleGroup', inheritAttrs: false });

const props = withDefaults(defineProps<ToggleGroupProps<T, TMultiple>>(), {
  orientation: Orientation.Horizontal,
  isAttached: true,
  variant: ToggleGroupVariant.Default,
  hasEqualWidth: false,
  modelValue: undefined,
  defaultValue: undefined,
  isSkeleton: undefined,
  options: undefined,
  size: undefined,
  itemVariant: undefined,
  itemTone: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});

/* One flag switches every segment: each keeps its box and draws its label as a bar. */
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

const emit = defineEmits<{
  /** Fires when the reader changes the selection: `T | null`, or the array while `isMultiple`. */
  'update:modelValue': [value: ChoiceValue<T, TMultiple>];
}>();

defineSlots<{
  /** The `ToggleInput` or `ToggleGroupItem` items whose selection the group holds. */
  default(): unknown;
}>();

/* The row takes the field's id and name; the items take none of the field's wiring. */
const control = useFieldControl(props, {
  owned: [AriaAttribute.Label, AriaAttribute.LabelledBy, 'form'],
  isHost: true,
});
/* The items take the group's locks, not the field's: a group may open itself in a locked field. */
isolateFieldWiring(control);

const isSegmented = computed(() => props.variant === ToggleGroupVariant.Segmented);
const isPill = computed(() => props.variant === ToggleGroupVariant.Pill);
const isHorizontal = computed(() => props.orientation === Orientation.Horizontal);
/* A segmented track reads as one control only while its segments touch; pills never attach. */
const isJoined = computed(() => !isPill.value && (isSegmented.value || props.isAttached));

const singleCtl = useControlled<string | null>({
  controlled: () => (props.isMultiple ? undefined : (props.modelValue as string | null | undefined)),
  default: () => (props.isMultiple ? null : ((props.defaultValue as string | null | undefined) ?? null)),
  onChange: (next) => {
    if (!props.isMultiple) emit('update:modelValue', next as ChoiceValue<T, TMultiple>);
  },
});
const { value: singleValue, setValue: setSingleValue } = singleCtl;

const multiCtl = useControlled<ReadonlyArray<string>>({
  controlled: () => (props.isMultiple ? (props.modelValue as ReadonlyArray<string> | undefined) : undefined),
  default: () => (props.isMultiple ? ((props.defaultValue as ReadonlyArray<string> | undefined) ?? []) : []),
  onChange: (next) => {
    if (props.isMultiple) emit('update:modelValue', next as ChoiceValue<T, TMultiple>);
  },
});
const { value: multiValue, setValue: setMultiValue } = multiCtl;

function isPressed(value: string | undefined): boolean {
  if (value === undefined) return false;
  return props.isMultiple ? multiValue.value.includes(value) : singleValue.value === value;
}

function toggle(value: string | undefined): void {
  if (value === undefined || control.isInactive) return;
  if (props.isMultiple) {
    setMultiValue(
      multiValue.value.includes(value)
        ? multiValue.value.filter((entry) => entry !== value)
        : [...multiValue.value, value],
    );
  } else {
    setSingleValue(singleValue.value === value ? null : value);
  }
}

/* Each `ToggleInput` reads its own slice off this; the getters stay live. */
provide(ToggleGroupKey, {
  isPressed,
  toggle,
  get size() {
    return props.size;
  },
  get variant() {
    return props.itemVariant;
  },
  get tone() {
    return props.itemTone;
  },
  get isDisabled() {
    return control.isDisabled;
  },
  get isReadOnly() {
    return control.isReadOnly;
  },
});

const { classes: rootClass } = useRootAttrs(() => [
  'inline-flex',
  /* A row wraps when it is too narrow. Its joins still address the first and last item only, not each line's. */
  isHorizontal.value ? 'flex-row flex-wrap' : 'flex-col',
  isJoined.value
    ? isHorizontal.value
      ? ToggleGroupJoinClass.attachedRow
      : ToggleGroupJoinClass.attachedColumn
    : isHorizontal.value
      ? ToggleGroupJoinClass.apartRow
      : ToggleGroupJoinClass.apartColumn,
  isSegmented.value && ToggleGroupSegmentedClass,
  isSegmented.value && skeleton.isSkeleton.value && ToggleGroupSkeletonClass,
  isPill.value && ToggleGroupPillClass,
  props.hasEqualWidth && ToggleGroupEqualWidthClass,
]);

const root = useTemplateRef<HTMLDivElement>('root');

/** The rendered row. */
defineExpose({ el: root });

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  if (props.isMultiple) multiCtl.reset();
  else singleCtl.reset();
});
</script>

<template>
  <div
    :key="formResetRevision"
    ref="root"
    role="group"
    :id="control.id"
    :aria-label="control.ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :data-invalid="dataAttr(control.isInvalid)"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-orientation="props.orientation"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
  >
    <ToggleGroupItem
      v-for="option in props.options"
      :key="option.value"
      :value="option.value"
      :label="option.label"
      :count="option.count"
      :icon="option.icon"
      :is-disabled="option.isDisabled"
    />
    <slot />
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name"
      :value="props.isMultiple ? multiValue : singleValue"
    />
  </div>
</template>
