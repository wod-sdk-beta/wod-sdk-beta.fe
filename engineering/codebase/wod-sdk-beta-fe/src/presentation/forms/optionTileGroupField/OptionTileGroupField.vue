<script lang="ts">
import type { Align } from '../../../foundation/styles';
import type { NativeFieldsetAttributes } from '../NativeElementAttributes';

/** Defines props for a group of option tiles. */
export interface OptionTileGroupFieldProps extends /* @vue-ignore */ NativeFieldsetAttributes {
  /** The group's accessible name. */
  readonly label: string;

  /** The group's id. Default the surrounding field's. */
  readonly id?: string;

  /** Disables every tile through a native `<fieldset disabled>`. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Keeps the choice and refuses changes on every tile. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** Whether the tiles may flow onto several rows. Default `false`. */
  readonly canWrap?: boolean;

  /** The tiles' alignment along the row. Default `start`. */
  readonly align?: Align;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { AriaAttribute, dataAttr } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { FieldsetLayout } from '../../layout/fieldsetLayout';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { optionTileGroupVariants } from './OptionTileGroupField.variants';

/* `inheritAttrs: false` so `class` merges with the row's own classes. */
/** Renders a named `<fieldset>` around a row of option tiles, disabling every tile at once. */
defineOptions({ name: 'OptionTileGroupField', inheritAttrs: false });

/* Explicit `undefined`: the flag falls back to the field, and the variants keep their own `wrap` default. */
const props = withDefaults(defineProps<OptionTileGroupFieldProps>(), {
  isDisabled: undefined,
  isReadOnly: undefined,
  canWrap: undefined,
});

defineSlots<{
  /** The `OptionTilePicker` tiles. */
  default(): unknown;
}>();

const control = useFieldControl(props, { owned: [AriaAttribute.Label], isHost: true });
/* The tiles take the group's read-only, not the field's; `FieldsetLayout` below hands them its disabled lock. */
isolateFieldWiring(control);

/* `FieldsetLayout` owns the box reset, so only the row's layout is composed here. */
const { classes: rootClass } = useRootAttrs(() => optionTileGroupVariants({ wrap: props.canWrap, align: props.align }));

const root = useTemplateRef<{ el: HTMLFieldSetElement | null }>('root');

/** The rendered `<fieldset>`. */
defineExpose({ el: computed(() => root.value?.el ?? null) });
</script>

<template>
  <FieldsetLayout
    ref="root"
    :id="control.id"
    :is-disabled="control.isDisabled"
    :aria-label="props.label"
    :aria-describedby="control.describedBy"
    :data-invalid="dataAttr(control.isInvalid)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
  >
    <slot />
  </FieldsetLayout>
</template>
