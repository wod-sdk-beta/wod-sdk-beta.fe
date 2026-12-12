<script lang="ts">
import type { FieldBinding } from '../../../foundation/primitives';

export interface FieldProps<TValue = never> {
  /** The label text. Fill the `label` slot instead for richer content (e.g. label + tooltip). */
  readonly label?: string | number;

  /** The helper / hint shown beneath the control. Hidden while errors show. */
  readonly helper?: string | number;

  /**
   * The error text — renders only when truthy. Sets `isInvalid` on the form context.
   * On a bound `Field` (`:field="form.field(path)"`) this is an OVERRIDE: leave it unset and the
   * field's own errors (client + server, all of them) render automatically.
   */
  readonly error?: string | number;

  /** The required state (also exposes `isRequired` to the control via context). */
  readonly isRequired?: boolean;

  /** The disabled state (also exposes `isDisabled` to the control). */
  readonly isDisabled?: boolean;

  /** The read-only state (also exposes `isReadOnly` to the control). */
  readonly isReadOnly?: boolean;

  /** Keeps the layout and draws the label, control and helper as skeletons; defaults to the nearest `DataRegion`. */
  readonly isSkeleton?: boolean;

  /**
   * The form field this block shows: its errors render (an `error` prop still overrides them), the form's disabled
   * state locks the control, and the default slot receives it as `field`. Leave unset outside a form.
   */
  readonly field?: FieldBinding<TValue>;
}
</script>

<script setup lang="ts" generic="TValue = never">
import { computed, useAttrs, useSlots, useTemplateRef } from 'vue';
import type { ClassValue } from 'clsx';
import { cn } from '../../../foundation/styles';
import { FormControlProvider, useFormControl } from '../../../foundation/primitives';
import LabelText from '../../display/labelText/LabelText.vue';
import FieldHelperText from '../../display/fieldHelperText/FieldHelperText.vue';
import FieldErrorCallout from '../../feedback/fieldErrorCallout/FieldErrorCallout.vue';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';

/**
 * Renders label, control, helper and error as one block, wiring the control through form-control context.
 *
 * Wraps the default slot in a `FormControlProvider` so the inner control auto-wires `id`,
 * `aria-describedby`, `aria-invalid`, `disabled`, `required`, `readOnly`.
 *
 * Form-aware: bound with `field` (`:field="form.field('slug')"`), it shows that field's errors and the
 * form's lock, and hands the field to its default slot. Inside a hand-written `FormControlProvider` it
 * adopts that provider's id, errors and flags. Standalone (no `field`, no surrounding provider) it behaves
 * exactly as before.
 *
 * Each of React's three `ReactNode` props keeps its scalar form and gains a
 * same-named slot for richer content; the prop stays the discriminator.
 */
/* `inheritAttrs: false` so `class` folds into the component's own `cn()` call — plain fallthrough
   appends outside it and loses tailwind-merge conflict resolution. */
defineOptions({ name: 'Field', inheritAttrs: false });

const props = withDefaults(defineProps<FieldProps<TValue>>(), {
  /* Explicit `undefined` defaults are load-bearing: each flag falls back to the PARENT
     context's value, and Vue's Boolean casting would turn an absent prop into an explicit
     `false` that shadows the parent instead of deferring to it. */
  isRequired: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isSkeleton: undefined,
});

/* One flag switches the label, the control and the helper; each draws its own skeleton in its own box. */
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

/** The single form control (TextInput, SelectPicker, …) — receives wired id/aria via context. */
defineSlots<{
  default?(props: { field: FieldBinding<TValue> }): unknown;
  label?(): unknown;
  helper?(): unknown;
  error?(): unknown;
}>();

const attrs = useAttrs();
const slots = useSlots();

/* `parent` is a live-getter object — read fields off it, never destructure. */
const parent = useFormControl();

/* Passed by reference, never spread: a spread copies the getters and loses the `value` setter. Undefined at run time
   while `field` is unbound, which is why the slot's `field` is only for a bound `Field`. */
const slotField = (): FieldBinding<TValue> => props.field as FieldBinding<TValue>;

const hasLabel = computed(() => Boolean(props.label) || Boolean(slots.label));
const hasHelper = computed(() => Boolean(props.helper) || Boolean(slots.helper));
const hasOwnError = computed(() => Boolean(props.error) || Boolean(slots.error));

/* A bound field replaces the parent provider as the source of the messages; with no `field` every value is the
   parent's, as before. */
const fieldErrors = computed(() => (props.field ? props.field.errors : parent?.errors));
const fieldInvalid = computed(() => (props.field ? props.field.errors.length > 0 : (parent?.isInvalid ?? false)));

/* Mirrors FieldErrorCallout's visibility so the helper never hides behind an error
   that won't render. */
const showError = computed(() => hasOwnError.value || ((fieldErrors.value?.length ?? 0) > 0 && fieldInvalid.value));

const parentId = computed(() => parent?.id);
const isInvalid = computed(() => hasOwnError.value || fieldInvalid.value);
const isRequired = computed(() => props.isRequired ?? parent?.isRequired);
const isDisabled = computed(
  () => (props.isDisabled ?? parent?.isDisabled ?? false) || (props.field?.isDisabled ?? false),
);
const isReadOnly = computed(() => props.isReadOnly ?? parent?.isReadOnly);

const OwnedAttributes: ReadonlySet<string> = new Set(['class']);
const passthroughAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => !OwnedAttributes.has(key))),
);

/* Spacing is the chrome's own margin, never a flex `gap`: a password manager (NordPass and others) inserts its icon
   element beside a focused `<input>`, and a gap would open around that element and push the block — and a page
   centred on it — by the gap's height. A zero-size or absolutely positioned insert now moves nothing. */
const rootClass = computed(() => cn('flex flex-col', attrs.class as ClassValue));

const root = useTemplateRef<HTMLDivElement>('root');

/** The rendered element — the Vue stand-in for the React original's forwarded ref. */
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
  >
    <div
      ref="root"
      :data-skeleton="skeleton.isSkeleton.value || undefined"
      :aria-busy="props.isSkeleton || undefined"
      :class="rootClass"
      v-bind="passthroughAttrs"
    >
      <LabelText v-if="hasLabel" class="mb-1.5">
        <slot name="label">{{ label }}</slot>
      </LabelText>

      <slot :field="slotField()" />

      <FieldErrorCallout v-if="showError" class="mt-1.5" :message="hasOwnError ? error : undefined">
        <!-- Passed only when this Field owns the error: an always-present default slot
             would read as an override and suppress the context's own `errors`. -->
        <template v-if="hasOwnError && $slots.error" #default>
          <slot name="error" />
        </template>
      </FieldErrorCallout>
      <FieldHelperText v-else-if="hasHelper" class="mt-1.5">
        <slot name="helper">{{ helper }}</slot>
      </FieldHelperText>
    </div>
  </FormControlProvider>
</template>
