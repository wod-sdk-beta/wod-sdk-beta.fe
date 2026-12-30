<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import type { InputSize } from '../InputStyles';
import type { NativeButtonAttributes } from '../NativeElementAttributes';

/** Defines props for the select picker's closed control; an omitted one takes the root's. */
export interface SelectPickerTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The trigger size. Default `md`. */
  readonly size?: InputSize;

  /** Whether the trigger fills its container; `false` sizes it to its value. Default `true`. */
  readonly isFullWidth?: boolean;

  /** The trigger width: a number is px, a string any CSS length. Wins over `isFullWidth`. */
  readonly width?: SizeValue;

  /** Draws the trigger as its own placeholder, inert; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}

/** Defines what the trigger's `data-state` says; it carries none while closed, idle and valid. */
const TriggerState = {
  /** Refers to a trigger whose panel is open. */
  Open: 'open',
  /** Refers to a trigger whose options are on their way. */
  Loading: 'loading',
  /** Refers to a disabled trigger. */
  Disabled: 'disabled',
  /** Refers to a trigger whose value is not accepted. */
  Invalid: 'invalid',
} as const;

type TriggerState = (typeof TriggerState)[keyof typeof TriggerState];
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, watchSyncEffect } from 'vue';
import type { ClassValue } from 'clsx';
import { ChevronDown, Loader2 } from 'lucide-vue-next';
import { AriaAttribute, ButtonType, Key, KeyExtensions } from '../../../foundation/dom';
import { Announce } from '../../../foundation/primitives';
import { CssExtensions, Size, cn, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { PopoverTrigger } from '../../overlays';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import PickerClearButton from '../PickerClearButton.vue';
import PickerClearGap from '../PickerClearGap.vue';
import type { PickerOption } from '../PickerOption';
import { joinIds } from '../UseFieldControl';
import { useOptionTypeahead } from '../UseOptionTypeahead';
import { SelectClearOffsetClass, SelectIconClass, selectTriggerVariants } from './SelectPicker.variants';
import { useSelectContext } from './SelectPickerContext';
import SelectPickerValue from './SelectPickerValue.vue';

/** Renders the button that opens the panel: the picked option's text, a chevron and the clear button. */
defineOptions({ name: 'SelectPickerTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<SelectPickerTriggerProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the root's flag. */
  isFullWidth: undefined,
  isSkeleton: undefined,
});

defineSlots<{
  /** The content before the chevron. Default a `SelectPickerValue`. */
  default?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useSelectContext();
const attrs = useAttrs();
const { rest } = useRootAttrs(undefined, [AriaAttribute.DescribedBy, 'onKeydown']);

/* The trigger keeps its height, width, radius and border width; its value, chevron and clear control are masked. */
const skeleton = useSkeletonState(() => props.isSkeleton);

const finalSize = computed(() => props.size ?? ctx.partDefaults.size ?? Size.Md);
const finalWidth = computed(() => props.width ?? ctx.partDefaults.width);
const fillsContainer = computed(
  () => finalWidth.value === undefined && (props.isFullWidth ?? ctx.partDefaults.isFullWidth ?? true),
);

const ariaLabel = computed(() => (attrs[AriaAttribute.Label] as string | undefined) ?? ctx.control.ariaLabel);
const describedBy = computed(() =>
  joinIds(ctx.control.describedBy, attrs[AriaAttribute.DescribedBy] as string | undefined),
);

/* Typing on the closed trigger picks the next match without opening, as a native select does. */
const typeahead = useOptionTypeahead<PickerOption>({
  items: () => ctx.items,
  getLabel: OptionSearchExtensions.textOf,
  isDisabled: (option) => option.isDisabled ?? false,
  getActiveIndex: () => ctx.items.findIndex((item) => ctx.isEqual(item.value, ctx.value)),
  onMatch: (option) => ctx.select(option.value),
  isEnabled: () => !ctx.open && ctx.isEditable,
});

/** Runs the caller's handler first, then opens on an arrow key or picks by typing while closed. */
function onKeydown(event: KeyboardEvent): void {
  (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined)?.(event);
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || ctx.open) return;
  if (event.key === Key.ArrowDown || event.key === Key.ArrowUp) {
    event.preventDefault();
    ctx.setOpen(true);
    return;
  }
  /* A consumed Space must not also open the panel through the button. */
  if (typeahead.onKeydown(event)) event.preventDefault();
}

const showClear = computed(() => ctx.isClearable && ctx.hasSelection && ctx.isEditable && !skeleton.isSkeleton.value);

/** Empties the picker, and keeps the keyboard on the trigger once the button is gone. */
function onClear(): void {
  ctx.clear();
  root.value?.focus();
}

const dataState = computed<TriggerState | undefined>(() => {
  if (ctx.open) return TriggerState.Open;
  if (ctx.isLoading) return TriggerState.Loading;
  if (ctx.control.isDisabled) return TriggerState.Disabled;
  return ctx.control.isInvalid ? TriggerState.Invalid : undefined;
});

const buttonClass = computed(() =>
  cn(
    selectTriggerVariants({ size: finalSize.value, state: ctx.control.state }),
    attrs.class as ClassValue,
    skeleton.boxClass.value,
  ),
);

/* The box carries the width: the clear button is placed against its end, so the button fills it. */
const boxClass = computed(() => cn('relative inline-flex', fillsContainer.value ? 'w-full' : 'max-w-full'));
const boxStyle = computed(() =>
  finalWidth.value === undefined ? undefined : { width: CssExtensions.toCss(finalWidth.value) },
);

const root = useTemplateRef<HTMLButtonElement>('root');
watchSyncEffect(() => {
  ctx.triggerEl.value = root.value;
});

/** The rendered button. */
defineExpose({ el: root });
</script>

<template>
  <span
    :class="boxClass"
    :style="boxStyle"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :inert="skeleton.isSkeleton.value || undefined"
  >
    <!-- Always mounted: a live region announces a change of its text, not its own arrival. -->
    <Announce>{{ ctx.isLoading ? ctx.loadingLabel : '' }}</Announce>
    <PopoverTrigger as-child>
      <!-- A read-only trigger is not disabled: it keeps its focus, and `aria-readonly` names its state. -->
      <button
        ref="root"
        :type="ButtonType.Button"
        role="combobox"
        :id="ctx.control.id"
        :disabled="ctx.control.isDisabled || ctx.isLoading"
        :aria-readonly="(ctx.control.isReadOnly && !ctx.control.isDisabled) || undefined"
        :aria-required="ctx.control.isRequired || undefined"
        :aria-busy="ctx.isLoading || undefined"
        aria-haspopup="listbox"
        :aria-controls="ctx.listboxId"
        :aria-activedescendant="ctx.open ? (ctx.activeDescendant ?? undefined) : undefined"
        :aria-invalid="ctx.control.isInvalid || undefined"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabel ? undefined : ctx.control.labelledBy"
        :aria-describedby="describedBy"
        :data-state="dataState"
        :class="buttonClass"
        v-bind="rest"
        @keydown="onKeydown"
      >
        <slot><SelectPickerValue /></slot>
        <span class="ms-auto flex shrink-0 items-center gap-1.5">
          <PickerClearGap v-if="showClear" :size="finalSize" />
          <Loader2
            v-if="ctx.isLoading"
            :class="cn(SelectIconClass[finalSize], 'animate-spin text-subtle-foreground')"
          />
          <ChevronDown
            v-else
            :class="
              cn(SelectIconClass[finalSize], 'text-muted-foreground transition-transform', ctx.open && 'rotate-180')
            "
          />
        </span>
      </button>
    </PopoverTrigger>
    <PickerClearButton
      v-if="showClear"
      :size="finalSize"
      :label="ctx.clearLabel"
      :class="SelectClearOffsetClass[finalSize]"
      @click="onClear"
    />
  </span>
</template>
