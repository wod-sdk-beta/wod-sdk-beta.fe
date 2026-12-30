# SpeedDialGroupAction

Renders one icon button of an open speed dial, with an optional label pill beside it.

Source: [SpeedDialGroupAction.vue](SpeedDialGroupAction.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Mount within the owner supplying `useSpeedDialContext`; a compound part is not an independent root.
- The label pill sits on the inline end of its button while the dial fans up, down or toward the start, and on the inline start when it fans toward the end. The DOM keeps "before" and "after"; `data-side` on the item names the physical side the pill lands on, resolved from the reading direction (`useDirection`): `Start` gives `right` in LTR and `left` in RTL.
- `data-side` follows the direction a `DirectionProvider` supplies, and `ltr` when there is none. A page that sets only `<html dir="rtl">` gets the mirrored layout from CSS (the pill row flips), but `data-side` still reports the provider's direction (`ltr`); wrap the dial in a `DirectionProvider` for `data-side` to follow the page.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

Inherited contracts: `extends /* @vue-ignore */ SpeedDialGroupActionAttributes`. These members remain part of the component surface.

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `icon` | `IconAdapter` | no | `undefined` | The action's glyph as an icon component, drawn at 16px. The `icon` slot and plain children win. |
| `tooltip` | `string` | no | `undefined` | The label pill rendered beside the button. Prefer the `tooltip` named slot. |
| `type` | `ButtonType` | no | `ButtonType.Button` | The button type. Default `ButtonType.Button`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `select` | `select: [];` | Fires when the action is chosen — the dial closes and focus returns to the trigger afterwards. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `icon` | `icon?(): unknown;` | The action's glyph. Wins over plain children and the `icon` prop. |
| `default` | `default?(): unknown;` | The glyph, in the plain-children shape a Vue caller reaches for. Same slot as `icon`. |
| `tooltip` | `tooltip?(): unknown;` | The label pill beside the button. Preferred over the `tooltip` prop. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
