# ImageEditCropPanel

The crop box over the original and the aspect presets (free, 1:1, 4:5, 16:9, full image). Internal to [ImageEditor](ImageEditor.spec.md), not exported.

Source: [ImageEditCropPanel.vue](ImageEditCropPanel.vue).

## Props

| Prop | Type | Meaning |
|---|---|---|
| `src` | `string` | The original. |
| `alt` | `string` | Its text alternative. |
| `naturalWidth, naturalHeight` | `number` | Its size in pixels. |
| `crop` | `ImageEditCrop` | The crop on screen. |
| `ratio` | `number` | The locked aspect ratio; absent crops freely. |
| `isDisabled` | `boolean` | Disables every control of the tool. |

## Emits

| Event | Meaning |
|---|---|
| `change: [patch: Partial<ImageEditRecipe>]` | The part of the recipe an edit changes. |
| `update:ratio: [ratio: number \| undefined]` | A preset locked another ratio. |

## Verification

[ImageEditor.dom.test.ts](../../../../tests/unit/presentation/forms/ImageEditor.dom.test.ts), through the editor.
