<script lang="ts">
import type { IconAdapter } from '../../foundation/icons';
import type { InputSize } from './InputStyles';
import type { FieldControl } from './UseFieldControl';

/** @internal The role whose value a screen reader reads apart from its name. */
const ComboboxRole = 'combobox';

/** Defines props for the button that opens a picker's popover. */
export interface PickerTriggerProps {
  /** The picker's field control, made with `hasReadOnlyHint`: the trigger is a button, which has no `aria-readonly`. */
  readonly control: FieldControl;

  /** The trigger size. Default `md`. */
  readonly size?: InputSize;

  /** The icon at the inline end. Default none. */
  readonly icon?: IconAdapter;

  /** Whether nothing is picked, which mutes the text as a placeholder. */
  readonly isEmpty?: boolean;

  /** Whether a × button over the trigger empties the picker while it holds a value and is not locked. */
  readonly isClearable?: boolean;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** Renders the slot's own element as the trigger, wired but without the field look. */
  readonly asChild?: boolean;
}

/** Contains the clear button's distance from the end: the trigger's padding, its 16px icon and the divider. */
const ClearOffsetClass: Record<InputSize, string> = {
  xs: 'end-[37px]',
  sm: 'end-[39px]',
  md: 'end-[41px]',
  lg: 'end-[45px]',
};
</script>

<script setup lang="ts">
import { computed, mergeProps, useAttrs, useTemplateRef, type FunctionalComponent } from 'vue';
import type { ClassValue } from 'clsx';
import { useLocale } from '../../foundation/i18n';
import { useId } from '../../foundation/identifiers';
import { VisuallyHidden } from '../../foundation/primitives';
import { Size, cn, useRootAttrs } from '../../foundation/styles';
import { PopoverTrigger } from '../overlays';
import PickerClearButton from './PickerClearButton.vue';
import PickerClearGap from './PickerClearGap.vue';
import ReadOnlyHint from './ReadOnlyHint.vue';
import { selectTriggerVariants } from './selectPicker/SelectPicker.variants';
import { nameWithContent } from './UseFieldControl';

/** Renders the button that shows a picker's value and opens the enclosing `Popover`, wired to the field. */
defineOptions({ name: 'PickerTrigger', inheritAttrs: false });

const props = defineProps<PickerTriggerProps>();

defineSlots<{
  /** The value text, or the trigger element itself when `asChild`. */
  default(): unknown;
}>();

const emit = defineEmits<{
  /** Fires when the reader presses the × button; the picker empties itself. */
  clear: [];
}>();

const attrs = useAttrs();
const locale = useLocale();
const trigger = useTemplateRef<{ el: HTMLElement | null }>('trigger');

const { rest } = useRootAttrs();

/** The trigger's own class; the caller's goes to the outermost element, the box while the picker is clearable. */
const triggerClass = computed(() =>
  cn(
    !props.asChild && selectTriggerVariants({ size: props.size, state: props.control.state }),
    !props.isClearable && (attrs.class as ClassValue),
  ),
);

/** Whether the × button shows: there is a value to empty, and it is not locked. */
const showClear = computed(() => Boolean(props.isClearable) && !props.isEmpty && !props.control.isInactive);

/** Renders the trigger with no box around it. */
const NoBox: FunctionalComponent = (_props, { slots }) => slots.default?.();

/** The class of the box a clearable trigger and its × button share. */
const box = computed(() =>
  props.isClearable ? { class: cn('relative flex w-full', attrs.class as ClassValue) } : undefined,
);

/** The id of the description a required trigger carries, since a button has no `aria-required`. */
const requiredId = useId('required');
const describedBy = computed(
  () =>
    [props.control.describedBy, props.control.isRequired ? requiredId : undefined].filter(Boolean).join(' ') ||
    undefined,
);

/** The picker's attributes, then the ones set on this trigger. */
const triggerAttrs = computed(() => mergeProps(props.control.passthroughAttrs, rest.value));

/** The id the trigger names itself by; its own field or caller id, else one made for a labelled trigger. */
const selfId = useId('picker-trigger');
const triggerId = computed(() => props.control.id ?? (props.control.labelledBy ? selfId : undefined));
/** The label's ids with the trigger's own, so the picked value is heard; a combobox keeps the label alone. */
const labelledBy = computed(() => {
  if (triggerAttrs.value.role === ComboboxRole || !triggerId.value) return props.control.labelledBy;
  return nameWithContent(props.control, triggerId.value);
});

/** Refuses the click of a read-only trigger: it stays focusable, and `PopoverTrigger` skips a prevented click. */
function onClick(event: MouseEvent): void {
  if (props.control.isReadOnly) event.preventDefault();
}

/** Empties the picker, and keeps the keyboard on the trigger once the button is gone. */
function onClear(): void {
  emit('clear');
  trigger.value?.el?.focus();
}

/** The rendered trigger. */
defineExpose({ el: computed(() => trigger.value?.el ?? null) });
</script>

<template>
  <component :is="box ? 'span' : NoBox" v-bind="box">
    <PopoverTrigger
      ref="trigger"
      :as-child="props.asChild"
      :id="triggerId"
      :disabled="props.control.isDisabled"
      :data-readonly="Boolean(props.control.readOnlyHintId) || undefined"
      :aria-invalid="props.control.isInvalid || undefined"
      :aria-label="props.control.ariaLabel"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      v-bind="triggerAttrs"
      :class="triggerClass"
      @click="onClick"
    >
      <slot v-if="props.asChild" />
      <template v-else>
        <!-- `muted-foreground`, not `subtle-foreground`, which reads at only 4.2:1 on the muted read-only surface. -->
        <span :class="cn('truncate', props.isEmpty && 'text-muted-foreground')"><slot /></span>
        <span v-if="showClear" class="ms-auto flex shrink-0 items-center gap-1.5">
          <PickerClearGap :size="props.size" />
          <component :is="props.icon" v-if="props.icon" class="size-4 text-muted-foreground" />
        </span>
        <component :is="props.icon" v-else-if="props.icon" class="size-4 shrink-0 text-muted-foreground" />
      </template>
    </PopoverTrigger>
    <PickerClearButton
      v-if="showClear"
      :size="props.size"
      :label="props.clearLabel ?? locale.t('SelectPicker.clearLabel', undefined, 'Clear selection')"
      :class="ClearOffsetClass[props.size ?? Size.Md]"
      @click="onClear"
    />
  </component>
  <ReadOnlyHint v-if="props.control.readOnlyHintId" :id="props.control.readOnlyHintId" />
  <VisuallyHidden v-if="props.control.isRequired" :id="requiredId">
    {{ locale.t('Field.required', undefined, 'Required') }}
  </VisuallyHidden>
</template>
