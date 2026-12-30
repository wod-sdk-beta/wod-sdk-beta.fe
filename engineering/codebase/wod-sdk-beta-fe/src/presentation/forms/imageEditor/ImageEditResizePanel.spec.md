# ImageEditResizePanel

The output width and height, proportional unless unlocked, shrunk into the limits. The lock is its own state. Internal to [ImageEditor](ImageEditor.spec.md), not exported.

Source: [ImageEditResizePanel.vue](ImageEditResizePanel.vue).

## Props

| Prop | Type | Meaning |
|---|---|---|
| `sourceSize` | `{ width, height }` | The cropped and rotated size, whose proportions a resize keeps. |
| `outputSize` | `{ width, height }` | The size on screen. |
| `maxDimension, maxPixels` | `number` | The limits. |
| `isDisabled` | `boolean` | Disables every control of the tool. |

## Emits

| Event | Meaning |
|---|---|
| `change: [patch: Partial<ImageEditRecipe>]` | The part of the recipe an edit changes. |

## Verification

[ImageEditor.dom.test.ts](../../../../tests/unit/presentation/forms/ImageEditor.dom.test.ts), through the editor.
