<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import { TabsGroupActivationMode } from './TabsGroupContext';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the tabs root. */
export interface TabsGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The controlled active tab value. */
  readonly modelValue?: string;

  /** The initial active tab value when uncontrolled. */
  readonly defaultValue?: string;

  /** The layout axis. Default `horizontal`. */
  readonly orientation?: Orientation;

  /** Whether focus alone activates a tab. Default `automatic`. */
  readonly activationMode?: TabsGroupActivationMode;

  /** Keeps every tab's box and draws its label as a bar, inert; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { provide, useTemplateRef } from 'vue';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { TabsGroupKey, type TabsGroupContextValue } from './TabsGroupContext';

/** Renders the tabs root that owns the active value and shares it with its list, tabs and panels. */
defineOptions({ name: 'TabsGroup', inheritAttrs: false });

defineSlots<{
  /** The `TabsGroupList` and the `TabsGroupPanel` children. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TabsGroupProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  orientation: Orientation.Horizontal,
  activationMode: TabsGroupActivationMode.Automatic,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader selects a different tab, with its value. */
  'update:modelValue': [value: string];
}>();

const { classes, rest } = useRootAttrs(() =>
  props.orientation === Orientation.Vertical ? 'flex gap-2' : 'flex flex-col gap-2',
);
const el = useTemplateRef<HTMLDivElement>('el');

const { value: active, setValue: setActive } = useControlled<string>({
  controlled: () => props.modelValue,
  default: props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});

const baseId = useId();

// One flag switches the tabs and the panel content; each draws its own skeleton.
provideSkeletonState(useSkeletonState(() => props.isSkeleton));

provide<TabsGroupContextValue>(TabsGroupKey, {
  get value() {
    return active.value;
  },
  setValue: setActive,
  get orientation() {
    return props.orientation;
  },
  get activationMode() {
    return props.activationMode;
  },
  baseId,
});

defineExpose({ el });
</script>

<template>
  <div ref="el" :data-orientation="orientation" v-bind="rest" :class="classes"><slot /></div>
</template>
