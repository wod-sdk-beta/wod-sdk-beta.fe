<script lang="ts">
import { Orientation, type SizeValue } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for a labelled group of controls. */
export interface ControlGroupFieldProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The group's label, which names the group. Fill the `label` slot instead for richer content. */
  readonly label: string | number;

  /** Whether the label sits beside the controls or above them. Default `horizontal`. */
  readonly orientation?: Orientation;

  /** Whether a hairline parts the group from the next one. Default `true`. */
  readonly hasDivider?: boolean;

  /** The fixed label width beside the controls, such as `"6rem"`, which aligns rows. Default the label's own. */
  readonly labelWidth?: SizeValue;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type CSSProperties } from 'vue';
import { AriaAttribute } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { controlGroupVariants } from './ControlGroupField.variants';

/** Renders a muted label with the controls it names, as one row of a settings list or stacked. */
defineOptions({ name: 'ControlGroupField', inheritAttrs: false });

const props = withDefaults(defineProps<ControlGroupFieldProps>(), {
  orientation: Orientation.Horizontal,
  hasDivider: true,
});

defineSlots<{
  /** The label's content, in place of the `label` prop. */
  label?(): unknown;

  /** The controls the label names. */
  default(): unknown;
}>();

const styles = computed(() => controlGroupVariants({ orientation: props.orientation, divided: props.hasDivider }));
const { classes, rest } = useRootAttrs(() => styles.value.root());

const labelId = useId('control-group-label');
const el = useTemplateRef<HTMLDivElement>('el');

/** The root's attributes: a caller's own role and name win, but not ones left `undefined`. */
const rootAttrs = computed<Record<string, unknown>>(() => ({
  ...rest.value,
  role: rest.value.role ?? 'group',
  [AriaAttribute.LabelledBy]:
    rest.value[AriaAttribute.LabelledBy] ?? (rest.value[AriaAttribute.Label] === undefined ? labelId : undefined),
}));

const labelStyle = computed<CSSProperties | undefined>(() =>
  props.labelWidth === undefined ? undefined : { flex: `0 0 ${CssExtensions.toCss(props.labelWidth)}` },
);

/** The root element. */
defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rootAttrs" :class="classes">
    <span :id="labelId" :class="styles.label()" :style="labelStyle">
      <slot name="label">{{ props.label }}</slot>
    </span>
    <div :class="styles.content()"><slot /></div>
  </div>
</template>
