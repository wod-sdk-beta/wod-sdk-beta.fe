<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeButtonAttributes } from '../NativeElementAttributes';

/** Defines props for the multi-select picker's closed control; an omitted one takes the root's. */
export interface MultiSelectPickerTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The trigger size. Default `md`. */
  readonly size?: InputSize;

  /** The number of tags shown before the rest collapse into `+N`; the default slot replaces the tags. */
  readonly maxVisible?: number;
}

/** Contains the height a trigger grows from as its tags wrap, per size. */
const MinHeightClass: Record<InputSize, string> = {
  xs: 'min-h-7 py-0.5',
  sm: 'min-h-8 py-1',
  md: 'min-h-10 py-1.5',
  lg: 'min-h-12 py-2',
};
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, watchSyncEffect } from 'vue';
import type { ClassValue } from 'clsx';
import { ChevronDown } from 'lucide-vue-next';
import { AriaAttribute, ButtonType, Key, KeyExtensions } from '../../../foundation/dom';
import { Size, cn, useRootAttrs } from '../../../foundation/styles';
import { PopoverTrigger } from '../../overlays';
import { SelectIconClass, selectTriggerVariants } from '../selectPicker/SelectPicker.variants';
import { joinIds } from '../UseFieldControl';
import { useMultiSelectContext } from './MultiSelectPickerContext';
import MultiSelectPickerTags from './MultiSelectPickerTags.vue';

/** Renders the button that opens the panel: the picked values as tags and a chevron. Backspace drops the last tag. */
defineOptions({ name: 'MultiSelectPickerTrigger', inheritAttrs: false });

const props = defineProps<MultiSelectPickerTriggerProps>();

defineSlots<{
  /** The content before the chevron. Default a `MultiSelectPickerTags`. */
  default?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useMultiSelectContext();
const attrs = useAttrs();
const { rest } = useRootAttrs(undefined, [AriaAttribute.DescribedBy, 'onKeydown']);

const finalSize = computed(() => props.size ?? ctx.partDefaults.size ?? Size.Md);
const ariaLabel = computed(() => (attrs[AriaAttribute.Label] as string | undefined) ?? ctx.control.ariaLabel);
const describedBy = computed(() =>
  joinIds(ctx.control.describedBy, attrs[AriaAttribute.DescribedBy] as string | undefined),
);

/** Runs the caller's handler first, then opens on an arrow key or drops the last value on Backspace. */
function onKeydown(event: KeyboardEvent): void {
  (attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined)?.(event);
  if (event.defaultPrevented || KeyExtensions.isComposing(event)) return;
  if (!ctx.open && (event.key === Key.ArrowDown || event.key === Key.ArrowUp)) {
    event.preventDefault();
    ctx.setOpen(true);
  } else if (event.key === Key.Backspace && ctx.values.length > 0) {
    ctx.setValues(ctx.values.slice(0, -1));
  }
}

const buttonClass = computed(() =>
  cn(
    selectTriggerVariants({ size: finalSize.value, state: ctx.control.state }),
    'h-auto flex-wrap',
    MinHeightClass[finalSize.value],
    attrs.class as ClassValue,
  ),
);

const root = useTemplateRef<HTMLButtonElement>('root');
watchSyncEffect(() => {
  ctx.triggerEl.value = root.value;
});

/** The rendered button. */
defineExpose({ el: root });
</script>

<template>
  <PopoverTrigger as-child>
    <!-- A read-only trigger is not disabled: it keeps its focus, and `aria-readonly` names its state. -->
    <button
      ref="root"
      :type="ButtonType.Button"
      role="combobox"
      :id="ctx.control.id"
      :disabled="ctx.control.isDisabled"
      :aria-readonly="(ctx.control.isReadOnly && !ctx.control.isDisabled) || undefined"
      :aria-required="ctx.control.isRequired || undefined"
      aria-haspopup="listbox"
      :aria-controls="ctx.listboxId"
      :aria-activedescendant="ctx.open ? (ctx.activeDescendant ?? undefined) : undefined"
      :aria-invalid="ctx.control.isInvalid || undefined"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabel ? undefined : ctx.control.labelledBy"
      :aria-describedby="describedBy"
      :class="buttonClass"
      v-bind="rest"
      @keydown="onKeydown"
    >
      <slot><MultiSelectPickerTags :max-visible="props.maxVisible" /></slot>
      <ChevronDown
        :class="
          cn(
            SelectIconClass[finalSize],
            'shrink-0 self-center text-muted-foreground motion-safe:transition-transform',
            ctx.open && 'rotate-180',
          )
        "
      />
    </button>
  </PopoverTrigger>
</template>
