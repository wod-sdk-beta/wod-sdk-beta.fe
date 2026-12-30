# ImageEditOutputPanel

The format (PNG, JPEG, WebP), its quality (not for PNG) and background removal. Internal to [ImageEditor](ImageEditor.spec.md), not exported.

Source: [ImageEditOutputPanel.vue](ImageEditOutputPanel.vue).

## Props

| Prop | Type | Meaning |
|---|---|---|
| `recipe` | `ImageEditRecipe` | The recipe on screen. |
| `canRemoveBackground` | `boolean` | Whether removal is offered. |
| `isDisabled` | `boolean` | Disables every control of the tool. |

## Emits

| Event | Meaning |
|---|---|
| `change: [patch: Partial<ImageEditRecipe>]` | The part of the recipe an edit changes. |

## Verification

[ImageEditor.dom.test.ts](../../../../tests/unit/presentation/forms/ImageEditor.dom.test.ts), through the editor.
