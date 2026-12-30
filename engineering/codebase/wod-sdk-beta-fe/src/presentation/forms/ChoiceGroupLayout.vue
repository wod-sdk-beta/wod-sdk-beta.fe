<script lang="ts">
import { Orientation } from '../../foundation/styles';
import type { FieldControl } from './UseFieldControl';

/** Defines props for the fieldset of a choice group. */
export interface ChoiceGroupLayoutProps {
  /** The group's field control: its id, flags, ARIA and form. */
  readonly control: FieldControl;

  /** The legend text; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The direction the items run in. */
  readonly orientation: Orientation;

  /** The fieldset's role, where the items make it more than a group. */
  readonly role?: 'radiogroup';
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { dataAttr, useHasSlot } from '../../foundation/dom';
import LegendText from '../display/legendText/LegendText.vue';
import FieldsetLayout from '../layout/fieldsetLayout/FieldsetLayout.vue';
import { isolateFieldWiring } from './UseFieldWiring';
import { useNativeFormReset } from './UseNativeFormReset';

/** Renders a choice group's fieldset: the legend, the items in a row or column, and the anchor of the form's reset. */
defineOptions({ name: 'ChoiceGroupLayout' });

const props = defineProps<ChoiceGroupLayoutProps>();

const emit = defineEmits<{
  /** Fires when the group's form is reset. */
  'form-reset': [];
}>();

defineSlots<{
  /** The items. */
  default(): unknown;
  label?(): unknown;
}>();

const hasLabelSlot = useHasSlot('label');
const hasLabel = computed(() => hasLabelSlot.value || (props.label !== undefined && props.label !== ''));

/* A control beside the items, such as the text of an "Other" item, takes the group's locks. */
isolateFieldWiring(props.control);

const root = useTemplateRef<{ el: HTMLFieldSetElement | null }>('root');
const formResetAnchor = useTemplateRef<HTMLInputElement>('formResetAnchor');
/* Called here, above the items, so they leave the reset to the group. */
const formResetRevision = useNativeFormReset(formResetAnchor, () => emit('form-reset'));

/** The rendered `<fieldset>`. */
defineExpose({ el: computed(() => root.value?.el ?? null) });
</script>

<template>
  <FieldsetLayout
    :key="formResetRevision"
    ref="root"
    :role="props.role"
    :id="props.control.id"
    :is-disabled="props.control.isDisabled"
    :aria-label="props.control.ariaLabel"
    :aria-labelledby="props.control.labelledBy"
    :aria-describedby="props.control.describedBy"
    :aria-invalid="props.control.isInvalid || undefined"
    :aria-readonly="(props.role && props.control.isReadOnly) || undefined"
    :data-readonly="dataAttr(props.control.isReadOnly)"
    v-bind="props.control.passthroughAttrs"
  >
    <LegendText v-if="hasLabel">
      <slot name="label">{{ props.label }}</slot>
    </LegendText>
    <div class="flex gap-3" :class="props.orientation === Orientation.Vertical ? 'flex-col' : 'flex-row flex-wrap'">
      <slot />
    </div>
    <input ref="formResetAnchor" type="hidden" :form="props.control.formId" aria-hidden="true" />
  </FieldsetLayout>
</template>
