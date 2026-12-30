<script lang="ts">
import { Placement } from '../../../foundation/primitives';
import type { SurfaceElevation, SurfacePadding, SurfaceRadius, Tone, SurfaceVariant } from '../../../foundation/styles';
import type { PickerOption } from '../PickerOption';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the combobox picker's panel. */
export interface ComboboxPickerContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The side of the box the panel opens on. Default the root's, else `bottom`. */
  readonly placement?: Placement;

  /** The gap between the box and the panel, in px. Default `6`. */
  readonly offset?: number;

  /** The visual recipe. Default `raised`. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `xs`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. */
  readonly elevation?: SurfaceElevation;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, watch, watchSyncEffect } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { AnchoredPositioner, DismissableLayer, Portal, Presence } from '../../../foundation/primitives';
import {
  Padding,
  PopMotion,
  SurfaceVariant as SurfaceVariantValue,
  surfaceVariants,
  useRootAttrs,
} from '../../../foundation/styles';
import { listboxVariants } from '../listboxPicker/ListboxPicker.variants';
import ListboxPickerEmpty from '../listboxPicker/ListboxPickerEmpty.vue';
import { ListboxScrollExtensions } from '../ListboxScrollExtensions';
import PickerOptionContent from '../PickerOptionContent.vue';
import { PickerOptionExtensions } from '../PickerOptionExtensions';
import { usePanelName } from '../UsePanelName';
import { useComboboxContext, type ComboboxPickerItemEntry } from './ComboboxPickerContext';
import ComboboxPickerItem from './ComboboxPickerItem.vue';

/** Renders the panel below the box: the root's `options` as rows, or the rows in its slot. */
defineOptions({ name: 'ComboboxPickerContent', inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxPickerContentProps>(), { offset: 6 });

const slots = defineSlots<{
  /** The rows, already narrowed by the caller: `ComboboxPickerItem` and the `ListboxPicker` group, rule and empty. */
  default?(): unknown;
  /** Replaces the content of a row drawn from the root's `options`. */
  option?(props: { option: PickerOption }): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useComboboxContext();
const locale = useLocale();

const noResultsLabel = computed(
  () => ctx.partDefaults.noResultsLabel ?? locale.t('SelectPickerContent.noResultsLabel', undefined, 'No results'),
);

/** Whether a row is the picked one and no search is going on, so Enter on it keeps the value. */
const isResting = (item: ComboboxPickerItemEntry): boolean =>
  item.value === ctx.value && (ctx.isAtRest || String(item.label) === ctx.inputValue);

/* The panel opens at the picked row; a search, and a highlighted row that leaves, move the highlight to the first. */
watch(
  [() => ctx.open, () => ctx.items, () => ctx.activeId],
  () => {
    if (!ctx.open || ctx.items.some((item) => item.id === ctx.activeId && !item.isDisabled)) return;
    const next = ctx.items.find((item) => !item.isDisabled && isResting(item)) ?? ctx.enabledItems().at(0);
    ctx.setActiveId(next?.id ?? null);
    const row = next && ctx.rowOf(next);
    if (ctx.contentEl.value && row) ListboxScrollExtensions.reveal(ctx.contentEl.value, row);
  },
  { flush: 'post' },
);

const name = usePanelName(ctx.control, () => (ctx.open ? ctx.inputEl.value : null));

const layer = useTemplateRef<InstanceType<typeof DismissableLayer>>('layer');
watchSyncEffect(() => {
  ctx.contentEl.value = layer.value?.el ?? null;
});

const { classes, rest } = useRootAttrs(() => [
  PopMotion.Own,
  // A closing panel takes no press, so a double click picks once.
  'min-w-(--anchor-width) data-[state=closed]:pointer-events-none',
  surfaceVariants({
    variant: props.variant ?? SurfaceVariantValue.Raised,
    tone: props.tone,
    radius: props.radius,
    padding: props.padding ?? Padding.Xs,
    elevation: props.elevation,
  }),
  listboxVariants(),
]);

/** Closes on a press outside; one in the box belongs to the picker. */
function onOutsidePointerDown(event: PointerEvent): void {
  if (!ctx.inputEl.value?.contains(event.target as Node)) ctx.setOpen(false);
}
</script>

<template>
  <!-- `Presence` holds the panel itself, so it waits for the panel's exit; the layers around it stay until then.
       A press on the panel keeps the focus in the box. -->
  <Portal v-if="ctx.open || layer">
    <AnchoredPositioner
      :anchor="ctx.inputEl.value"
      :placement="props.placement ?? ctx.partDefaults.placement ?? Placement.Bottom"
      :offset="props.offset"
      class="z-popover"
    >
      <Presence :is-present="ctx.open">
        <DismissableLayer
          ref="layer"
          :on-escape="() => ctx.setOpen(false)"
          :on-outside-pointer-down="onOutsidePointerDown"
          :id="ctx.listboxId"
          role="listbox"
          v-bind="{ ...name, ...rest }"
          :class="classes"
          @mousedown.prevent
        >
          <slot v-if="slots.default" />
          <template v-else>
            <ComboboxPickerItem
              v-for="(option, index) in ctx.matches"
              :key="PickerOptionExtensions.keyOf(option, index)"
              :value="option.value"
              :label="option.label"
              :is-disabled="option.isDisabled"
            >
              <slot name="option" :option="option"><PickerOptionContent :option="option" /></slot>
            </ComboboxPickerItem>
            <ListboxPickerEmpty v-if="ctx.matches.length === 0">{{ noResultsLabel }}</ListboxPickerEmpty>
          </template>
        </DismissableLayer>
      </Presence>
    </AnchoredPositioner>
  </Portal>
</template>
