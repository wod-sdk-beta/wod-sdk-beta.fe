<script lang="ts">
import type { EmojiCatalogEntry } from '../../../domain/emoji';
import { Placement } from '../../../foundation/primitives';
import type { StorageBroker } from '../../../foundation/storage';
import type { CategoryNavVariant, EmojiPickerSizeInput, EmojiTileShape } from './EmojiPicker.variants';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the emoji picker in a popover. */
export interface EmojiPickerPopoverProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The current emoji, or `null` for none, always controlled. The `v-model` binding target. */
  readonly modelValue?: EmojiCatalogEntry | null;

  /** The storage of the recently used emoji: `localStorageBroker`, `memoryBroker()` or one of your own. */
  readonly storage: StorageBroker;

  /** The layout of the category switch. Default `strip`. */
  readonly categoryNavVariant?: CategoryNavVariant;

  /** One size for every element, or a size per element: `{ search, nav, tile, icon }`. Default `md`. */
  readonly size?: EmojiPickerSizeInput;

  /** The tiles' frame. Default `rounded`. */
  readonly tileShape?: EmojiTileShape;

  /** The height of the scrolling grid, in tile rows. Default `6`. */
  readonly rowCount?: number;

  /** The heading above the picker. Default `"Emoji"`, localized. */
  readonly label?: string;

  /** Whether a picker with no recent emoji opens on the first category instead. Default `false`. */
  readonly showFirstCategoryWhenRecentsEmpty?: boolean;

  /** The scrollbar thumb's CSS color. Default `var(--color-border-strong)`. */
  readonly scrollThumbColor?: string;

  /** The panel's side and alignment against the trigger. Default `bottom`. */
  readonly placement?: Placement;

  /** The open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** Disables the trigger. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the emoji but blocks changes: the trigger takes focus and opens nothing. Falls back to the field's. */
  readonly isReadOnly?: boolean;

  /** The built-in trigger's id. Default the surrounding field's. */
  readonly id?: string;
}

/** The glyph on the built-in trigger while no emoji is picked. */
const EmptyGlyph = '🙂';
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { dataAttr, useHasSlot } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { Padding, Shape, Size, Tone } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerTrigger from '../PickerTrigger.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import EmojiPicker from './EmojiPicker.vue';

/** Renders a button that opens an `EmojiPicker` in a popover and closes it on a pick. */
defineOptions({ name: 'EmojiPickerPopover', inheritAttrs: false });

const props = withDefaults(defineProps<EmojiPickerPopoverProps>(), {
  placement: Placement.Bottom,
  defaultOpen: false,
  /* Explicit `undefined`: an absent boolean prop is `false`, which would read as controlled, or shadow the field. */
  open: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks an emoji or clears it. The `v-model` half. */
  'update:modelValue': [entry: EmojiCatalogEntry | null];
  /** Fires when the popover opens or closes. The `v-model:open` half. */
  'update:open': [open: boolean];
}>();

defineSlots<{
  /** A custom trigger: one focusable element, which takes the popover wiring and the read-only marks only. */
  trigger?(): unknown;
}>();

const locale = useLocale();
const formInput = useTemplateRef<FormElementHandle>('formInput');
const hasCustomTrigger = useHasSlot('trigger');

const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });
/* The trigger is the field's control; the panel's picker is its part and takes only its locks. */
isolateFieldWiring(control);

const openControl = useControlled<boolean>({
  controlled: () => props.open,
  default: () => props.defaultOpen,
  onChange: (next) => {
    emit('update:open', next);
  },
});
const isOpen = openControl.value;
const value = computed(() => props.modelValue ?? null);
/** @internal The emoji a form reset asks for: the one the popover started with. */
const startValue = value.value;

const formResetRevision = useNativeFormReset(formInput, () => {
  openControl.reset();
  if (value.value !== startValue) emit('update:modelValue', startValue);
});

/** The name of the built-in trigger while nothing else names it. */
const fallbackName = computed(() =>
  control.ariaLabel || control.labelledBy
    ? undefined
    : { 'aria-label': locale.t('EmojiPickerPopover.chooseEmoji', undefined, 'Choose emoji') },
);

function pick(entry: EmojiCatalogEntry | null): void {
  if (control.isInactive) return;
  emit('update:modelValue', entry);
  if (entry !== null) openControl.setValue(false);
}

/** A read-only custom trigger stays focusable: `PopoverTrigger` skips a click its caller prevented. */
function onTriggerClick(event: MouseEvent): void {
  if (control.isReadOnly) event.preventDefault();
}
</script>

<template>
  <Popover :key="formResetRevision" :open="isOpen" :placement="props.placement" @update:open="openControl.setValue">
    <template v-if="hasCustomTrigger">
      <PopoverTrigger
        as-child
        :disabled="control.isDisabled"
        :data-readonly="dataAttr(Boolean(control.readOnlyHintId))"
        :aria-describedby="control.readOnlyHintId"
        @click="onTriggerClick"
      >
        <slot name="trigger" />
      </PopoverTrigger>
      <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    </template>

    <PickerTrigger v-else :control="control" as-child v-bind="fallbackName" :class="$attrs.class">
      <Button
        :variant="ButtonVariant.Ghost"
        :tone="Tone.Neutral"
        :size="Size.Sm"
        :shape="Shape.Square"
        class="readonly:cursor-default readonly:text-muted-foreground readonly:hover:bg-transparent readonly:active:bg-transparent"
      >
        {{ value?.glyph ?? EmptyGlyph }}
      </Button>
    </PickerTrigger>

    <PopoverContent class="w-80" :padding="Padding.Sm">
      <EmojiPicker
        :model-value="value"
        :storage="props.storage"
        :category-nav-variant="props.categoryNavVariant"
        :size="props.size"
        :tile-shape="props.tileShape"
        :row-count="props.rowCount"
        :label="props.label"
        :show-first-category-when-recents-empty="props.showFirstCategoryWhenRecentsEmpty"
        :scroll-thumb-color="props.scrollThumbColor"
        @update:model-value="pick"
      />
    </PopoverContent>

    <HiddenFormInput ref="formInput" :control="control" :value="null" />
  </Popover>
</template>
