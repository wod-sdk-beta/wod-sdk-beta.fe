<script lang="ts">
import type { FieldBinding } from '../../../foundation/primitives';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for a labelled control with its messages; `TValue` is the value of the bound `field`. */
export interface FieldProps<TValue = never> extends /* @vue-ignore */ NativeElementAttributes {
  /** The label text. Fill the `label` slot instead for richer content, such as a label with a tooltip. */
  readonly label?: string | number;

  /** The hint beneath the control, hidden while an error shows. */
  readonly helper?: string | number;

  /** The error text, which marks the control invalid. It overrides the errors of a bound `field`. */
  readonly error?: string | number;

  /** The required state, which the control takes too. */
  readonly isRequired?: boolean;

  /** The disabled state, which the control takes too. */
  readonly isDisabled?: boolean;

  /** The read-only state, which the control takes too. */
  readonly isReadOnly?: boolean;

  /** Keeps the layout and draws the label, control and helper as skeletons; defaults to the nearest `DataRegion`. */
  readonly isSkeleton?: boolean;

  /** The form field this block shows: its errors, its form's lock and the default slot's `field`. */
  readonly field?: FieldBinding<TValue>;
}
</script>

<script setup lang="ts" generic="TValue = never">
import { computed, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { FormControlProvider, useFormControl } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import LabelText from '../../display/labelText/LabelText.vue';
import FieldHelperText from '../../display/fieldHelperText/FieldHelperText.vue';
import FieldErrorCallout from '../../feedback/fieldErrorCallout/FieldErrorCallout.vue';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { openFieldWiring } from '../UseFieldWiring';

/** Renders label, control, helper and error as one block, wiring the control through form-control context. */
defineOptions({ name: 'Field', inheritAttrs: false });

const props = withDefaults(defineProps<FieldProps<TValue>>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the provider's flag. */
  isRequired: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isSkeleton: undefined,
});

defineSlots<{
  /** The control, which takes its id, name and state from the block; `field` is the bound one. */
  default?(props: { field: FieldBinding<TValue> }): unknown;

  /** The label's content, in place of the `label` prop. */
  label?(): unknown;

  /** The hint's content, in place of the `helper` prop. */
  helper?(): unknown;

  /** The error's content, which marks the control invalid as the `error` prop does. */
  error?(): unknown;
}>();

/* Spacing is a margin of the parts, never a flex `gap`, which would open around a password manager's icon. */
const { classes, rest } = useRootAttrs(() => 'flex flex-col');

/* One flag switches the label, the control and the helper; each draws its own skeleton in its own box. */
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

/* A live-getter object: read fields off it, never destructure. */
const parent = useFormControl();
openFieldWiring();

const hasLabelSlot = useHasSlot('label');
const hasHelperSlot = useHasSlot('helper');
const hasErrorSlot = useHasSlot('error');
const hasLabel = computed(() => Boolean(props.label) || hasLabelSlot.value);
const hasHelper = computed(() => Boolean(props.helper) || hasHelperSlot.value);
const hasOwnError = computed(() => Boolean(props.error) || hasErrorSlot.value);

/* A bound field replaces the surrounding provider as the source of the messages. */
const fieldErrors = computed(() => (props.field ? props.field.errors : parent?.errors));
const reportUnreadable = computed(() => (props.field ? props.field.reportUnreadable : parent?.reportUnreadable));
const fieldInvalid = computed(() => (props.field ? props.field.errors.length > 0 : (parent?.isInvalid ?? false)));

/** Whether `FieldErrorCallout` has something to show; the helper stays while it has not. */
const showError = computed(() => hasOwnError.value || ((fieldErrors.value?.length ?? 0) > 0 && fieldInvalid.value));

const parentId = computed(() => parent?.id);
const isInvalid = computed(() => hasOwnError.value || fieldInvalid.value);
const isRequired = computed(() => props.isRequired ?? parent?.isRequired);
const isDisabled = computed(
  () => (props.isDisabled ?? parent?.isDisabled ?? false) || (props.field?.isDisabled ?? false),
);
const isReadOnly = computed(() => props.isReadOnly ?? parent?.isReadOnly);

const root = useTemplateRef<HTMLDivElement>('root');

/* By reference, never spread: a copy of the getters loses the `value` setter. `undefined` while `field` is unbound. */
function slotField(): FieldBinding<TValue> {
  return props.field as FieldBinding<TValue>;
}

/** The root element. */
defineExpose({ el: root });
</script>

<template>
  <FormControlProvider
    :id="parentId"
    :errors="fieldErrors"
    :is-invalid="isInvalid"
    :is-required="isRequired"
    :is-disabled="isDisabled"
    :is-read-only="isReadOnly"
    :report-unreadable="reportUnreadable"
  >
    <div
      ref="root"
      :data-skeleton="skeleton.isSkeleton.value || undefined"
      :aria-busy="props.isSkeleton || undefined"
      :class="classes"
      v-bind="rest"
    >
      <LabelText v-if="hasLabel" class="mb-1.5">
        <slot name="label">{{ props.label }}</slot>
      </LabelText>

      <slot :field="slotField()" />

      <FieldErrorCallout v-if="showError" class="mt-1.5" :message="hasOwnError ? props.error : undefined">
        <!-- Only for an error of this Field's own: a slot that is always there would hide the provider's errors. -->
        <template v-if="hasErrorSlot" #default>
          <slot name="error" />
        </template>
      </FieldErrorCallout>
      <FieldHelperText v-else-if="hasHelper" class="mt-1.5">
        <slot name="helper">{{ props.helper }}</slot>
      </FieldHelperText>
    </div>
  </FormControlProvider>
</template>
