<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Size, type ControlSize } from '../../../foundation/styles';
import type { RadioInputProps } from '../radioInput';

/** Defines props for the radio drawn as a whole card. */
export interface ChoiceCardProps extends Omit<RadioInputProps, 'size'> {
  /** The card title; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The description under the title; the `description` slot replaces it. */
  readonly description?: string | number;

  /** The icon beside the title; the `icon` slot replaces it. */
  readonly icon?: IconAdapter;

  /** The card size. Default `md`. */
  readonly size?: ControlSize;

  /** The value the radio submits, and its key in a surrounding `RadioGroup`'s selection. */
  readonly value?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { useRootAttrs } from '../../../foundation/styles';
import { useRadioGroup } from '../radioGroup/RadioGroupContext';
import RadioInput from '../radioInput/RadioInput.vue';
import { useChoiceItem } from '../UseChoiceItem';
import { ChoiceCardIconSize, ChoiceCardSizeClass } from './ChoiceCard.variants';

/** Renders a radio as a whole clickable card carrying a title, description and optional icon. */
/* `inheritAttrs: false` so `class` styles the card and the listeners reach the radio. */
defineOptions({ name: 'ChoiceCard', inheritAttrs: false });

const props = withDefaults(defineProps<ChoiceCardProps>(), {
  /* Explicit `undefined`: a cast `false` would override the inner input's default and the field. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isSkeleton: undefined,
  size: Size.Md,
  modelValue: undefined,
  defaultValue: undefined,
  icon: undefined,
});

defineSlots<{
  label?(): unknown;
  description?(): unknown;
  icon?(): unknown;
}>();

const group = useRadioGroup();

const hasIconSlot = useHasSlot('icon');

/* No `defineEmits`: the caller's `v-model` listeners stay in the attributes and reach the inner radio. */
const item = useChoiceItem(props, {
  group: group && { ...group, pick: group.select },
  omit: ['icon', 'size'],
});

const { classes: rootClass } = useRootAttrs(() => [
  'group relative block cursor-pointer rounded-lg border border-input bg-card text-card-foreground transition-colors',
  'hover:border-border-strong active:border-border-strong has-[:checked]:border-primary has-[:checked]:bg-primary-soft/30',
  'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
  ChoiceCardSizeClass[props.size],
  item.isReadOnly && 'cursor-default',
]);

/** The rendered `<input>`. */
defineExpose({ el: computed(() => item.el) });
</script>

<template>
  <label :for="item.inputId" :class="rootClass">
    <RadioInput ref="inner" v-bind="item.inputAttrs" class="absolute end-3 top-3" @change="item.onChange" />
    <div class="flex items-start gap-3 pe-7">
      <span v-if="props.icon || hasIconSlot" class="text-muted-foreground">
        <slot name="icon">
          <Icon v-if="props.icon" :icon="props.icon" :size="ChoiceCardIconSize[props.size]" />
        </slot>
      </span>
      <div class="min-w-0 flex-1">
        <div :id="item.labelId" class="font-medium text-foreground">
          <slot name="label">{{ props.label }}</slot>
        </div>
        <div v-if="item.hasDescription" :id="item.descriptionId" class="mt-0.5 text-muted-foreground">
          <slot name="description">{{ props.description }}</slot>
        </div>
      </div>
    </div>
  </label>
</template>
