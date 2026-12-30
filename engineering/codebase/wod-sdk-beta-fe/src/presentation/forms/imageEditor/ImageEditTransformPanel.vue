<script lang="ts">
import type { ImageEditRecipe, ImageEditRotation } from '../../../domain/imageEditing';
import { Size } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';

/** Defines props for the rotate and flip tool of the image editor. */
export interface ImageEditTransformPanelProps {
  readonly recipe: ImageEditRecipe;

  /** The output size the recipe leads to, shown beside the rotation. */
  readonly size: { readonly width: number; readonly height: number };

  readonly isDisabled: boolean;
}
</script>

<script setup lang="ts">
import { Button } from '../../actions/button';
import { useImageEditorLabel } from './UseImageEditorLabel';

/** Renders the quarter turns and mirrors of an edit recipe. Internal — never exported. */
defineOptions({ name: 'ImageEditTransformPanel' });

const props = defineProps<ImageEditTransformPanelProps>();

const emit = defineEmits<{
  /** Fires with the part of the recipe a turn or a mirror changes. */
  change: [patch: Partial<ImageEditRecipe>];
}>();

const label = useImageEditorLabel();

function rotate(delta: number): void {
  emit('change', { rotate: ((props.recipe.rotate + delta + 360) % 360) as ImageEditRotation, resize: null });
}
</script>

<template>
  <div class="flex flex-wrap gap-2" role="group" :aria-label="label('transform', 'Rotate and flip')">
    <Button
      type="button"
      :variant="ButtonVariant.Outline"
      :size="Size.Sm"
      :is-disabled="props.isDisabled"
      @click="rotate(-90)"
      >{{ label('left', 'Rotate left') }}</Button
    >
    <Button
      type="button"
      :variant="ButtonVariant.Outline"
      :size="Size.Sm"
      :is-disabled="props.isDisabled"
      @click="rotate(90)"
      >{{ label('right', 'Rotate right') }}</Button
    >
    <Button
      type="button"
      :variant="ButtonVariant.Outline"
      :size="Size.Sm"
      :aria-pressed="props.recipe.flipHorizontal"
      :is-disabled="props.isDisabled"
      @click="emit('change', { flipHorizontal: !props.recipe.flipHorizontal })"
      >{{ label('horizontal', 'Flip horizontal') }}</Button
    >
    <Button
      type="button"
      :variant="ButtonVariant.Outline"
      :size="Size.Sm"
      :aria-pressed="props.recipe.flipVertical"
      :is-disabled="props.isDisabled"
      @click="emit('change', { flipVertical: !props.recipe.flipVertical })"
      >{{ label('vertical', 'Flip vertical') }}</Button
    >
    <span class="self-center text-sm" aria-live="polite"
      >{{ props.recipe.rotate }}° · {{ props.size.width }} × {{ props.size.height }}</span
    >
  </div>
</template>
