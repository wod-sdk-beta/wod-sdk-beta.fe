<script lang="ts">
import { ImageEditFormat, type ImageEditRecipe } from '../../../domain/imageEditing';
import { Size } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';

/** Defines props for the output tool of the image editor. */
export interface ImageEditOutputPanelProps {
  readonly recipe: ImageEditRecipe;

  /** Whether background removal is offered. */
  readonly canRemoveBackground: boolean;

  readonly isDisabled: boolean;
}

/** @internal The encoders on offer. */
const Formats = Object.values(ImageEditFormat);
</script>

<script setup lang="ts">
import { useId } from '../../../foundation/identifiers';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { Button } from '../../actions/button';
import { CheckboxInput } from '../checkboxInput';
import { NumberInput } from '../numberInput';
import { useImageEditorLabel } from './UseImageEditorLabel';

/** Renders the encoder, its quality and background removal. Internal — never exported. */
defineOptions({ name: 'ImageEditOutputPanel' });

const props = defineProps<ImageEditOutputPanelProps>();

const emit = defineEmits<{
  /** Fires with the part of the recipe an output choice changes. */
  change: [patch: Partial<ImageEditRecipe>];
}>();

const label = useImageEditorLabel();
const id = useId('image-editor');

function pickFormat(format: ImageEditFormat): void {
  emit('change', { output: { ...props.recipe.output, format } });
}

function updateQuality(next: number | null): void {
  if (next === null || !Number.isFinite(next)) return;
  emit('change', {
    output: { ...props.recipe.output, quality: NumberExtensions.clamp(Math.round(next), 1, 100) },
  });
}
</script>

<template>
  <div class="flex flex-wrap gap-2" role="group" :aria-label="label('format', 'Output format')">
    <Button
      v-for="format in Formats"
      :key="format"
      type="button"
      :variant="ButtonVariant.Outline"
      :size="Size.Sm"
      :aria-pressed="props.recipe.output.format === format"
      :is-disabled="props.isDisabled"
      @click="pickFormat(format)"
      >{{ format.toUpperCase() }}</Button
    >
  </div>
  <label class="max-w-sm space-y-1" :for="`${id}-quality`"
    ><span>{{ label('quality', 'Output quality (JPEG and WebP)') }}</span
    ><NumberInput
      :id="`${id}-quality`"
      :model-value="props.recipe.output.quality"
      :min="1"
      :max="100"
      :is-disabled="props.isDisabled || props.recipe.output.format === ImageEditFormat.Png"
      @update:model-value="updateQuality"
  /></label>
  <label class="flex items-center gap-2"
    ><CheckboxInput
      :model-value="props.recipe.removeBackground"
      :is-disabled="props.isDisabled || (!props.canRemoveBackground && !props.recipe.removeBackground)"
      @update:model-value="emit('change', { removeBackground: $event })"
    />{{ label('removeBackground', 'Remove background') }}</label
  >
  <p v-if="!props.canRemoveBackground" class="text-sm text-muted-foreground">
    {{ label('backgroundUnavailable', 'Background removal is unavailable for this image.') }}
  </p>
</template>
