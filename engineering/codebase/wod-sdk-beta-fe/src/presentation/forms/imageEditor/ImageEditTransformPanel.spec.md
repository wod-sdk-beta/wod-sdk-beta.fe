# ImageEditTransformPanel

Quarter turns and mirrors, with the rotation and output size beside them. Internal to [ImageEditor](ImageEditor.spec.md), not exported.

Source: [ImageEditTransformPanel.vue](ImageEditTransformPanel.vue).

## Props

| Prop | Type | Meaning |
|---|---|---|
| `recipe` | `ImageEditRecipe` | The recipe on screen. |
| `size` | `{ width, height }` | The output size shown. |
| `isDisabled` | `boolean` | Disables every control of the tool. |

## Emits

| Event | Meaning |
|---|---|
| `change: [patch: Partial<ImageEditRecipe>]` | The part of the recipe an edit changes. |

## Verification

[ImageEditor.dom.test.ts](../../../../tests/unit/presentation/forms/ImageEditor.dom.test.ts), through the editor.
