<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the emoji size control. */
export interface EmojiSizePickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The emoji each tile previews at its size. */
  readonly glyph: string;

  /** The current size as a share of the host's width, always controlled. The `v-model` binding target. */
  readonly modelValue?: number;

  /** The tiles' size. Default `sm`. */
  readonly size?: Size;

  /** The greatest font size of a preview, in pixels, so none is clipped by its tile. Default `24`. */
  readonly maxPreviewGlyph?: number;

  /** Disables every tile. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the size but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The root's id. Default the surrounding field's. */
  readonly id?: string;
}

/** Contains the sizes in display order. */
const Presets: ReadonlyArray<ControlSize> = [Size.Sm, Size.Md, Size.Lg];

/** The difference under which two ratios are the same one: a host may round what it stores. */
const RatioTolerance = 0.001;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { Orientation } from '../../../foundation/styles';
import ControlGroupField from '../controlGroupField/ControlGroupField.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import OptionTileGroupField from '../optionTileGroupField/OptionTileGroupField.vue';
import OptionTilePicker from '../optionTilePicker/OptionTilePicker.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { CenterEmojiSizeDisplays, DefaultEmojiSize, DefaultMaxPreviewGlyph } from './EmojiSizePicker.variants';

/** Renders the sizes of an emoji as a row of tiles, each previewing the emoji at its size. */
defineOptions({ name: 'EmojiSizePicker', inheritAttrs: false });

const props = withDefaults(defineProps<EmojiSizePickerProps>(), {
  maxPreviewGlyph: DefaultMaxPreviewGlyph,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks another size, with its ratio. The `v-model` half. */
  'update:modelValue': [ratio: number];
}>();

const locale = useLocale();
const formInput = useTemplateRef<FormElementHandle>('formInput');

/* The group is the field's control; its tiles take only the locks. */
const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });
isolateFieldWiring(control);

const ratio = computed(() => props.modelValue ?? DefaultEmojiSize);

const tiles = computed(() =>
  Presets.map((preset) => {
    const display = CenterEmojiSizeDisplays[preset];
    const name = locale.t(`EmojiSizePicker.${preset}`, undefined, display.label);
    return {
      preset,
      ratio: display.ratio,
      label: locale.t('EmojiSizePicker.sizeOption', { size: name }, 'Size: {size}'),
      isSelected: Math.abs(ratio.value - display.ratio) < RatioTolerance,
      style: { fontSize: `${Math.min(display.glyph, props.maxPreviewGlyph)}px`, lineHeight: 1 },
    };
  }),
);

const formResetRevision = useNativeFormReset(formInput, () => {
  if (ratio.value !== DefaultEmojiSize) emit('update:modelValue', DefaultEmojiSize);
});

function select(next: number): void {
  if (!control.isInactive) emit('update:modelValue', next);
}
</script>

<template>
  <ControlGroupField
    :key="formResetRevision"
    :label="locale.t('EmojiSizePicker.size', undefined, 'Size')"
    :orientation="Orientation.Vertical"
    :has-divider="false"
    v-bind="control.groupAttrs"
    :class="$attrs.class"
  >
    <OptionTileGroupField :label="locale.t('EmojiSizePicker.emojiSize', undefined, 'Emoji size')">
      <OptionTilePicker
        v-for="tile in tiles"
        :key="tile.preset"
        :size="props.size"
        :is-selected="tile.isSelected"
        :label="tile.label"
        @select="() => select(tile.ratio)"
      >
        <span class="flex h-full w-full items-center justify-center" :style="tile.style">{{ props.glyph }}</span>
      </OptionTilePicker>
    </OptionTileGroupField>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput ref="formInput" :control="control" :value="null" />
  </ControlGroupField>
</template>
