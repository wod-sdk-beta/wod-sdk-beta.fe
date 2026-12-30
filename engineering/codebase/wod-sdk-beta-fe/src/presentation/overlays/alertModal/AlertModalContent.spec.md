# AlertModalContent

Renders the alert dialog's panel, a bottom sheet on phones.

Source: [AlertModalContent.vue](AlertModalContent.vue).

Public import: `import { AlertModalContent } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Every `ModalContent` prop forwards unchanged; an absent prop keeps `ModalContent`'s default (the backdrop shows).
- `phoneLayout` defaults to `sheet`: below `sm` the confirmation docks to the bottom edge, rounded on top. Pass
  `fullscreen` or `card` to change it; from `sm` up it is the centred card.
- The sheet draws no grab handle by default. `canDragToDismiss` adds it, and its drag closes the dialog whatever the
  root's outside-click dismissal says (an alert's is off).
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop               | Type               | Required | Default    | Meaning                                                                               |
| ------------------ | ------------------ | -------- | ---------- | ------------------------------------------------------------------------------------- |
| `showBackdrop`     | `boolean`          | no       | `true`     | Shows the backdrop behind the panel.                                                  |
| `isBlurred`        | `boolean`          | no       | `false`    | Blurs what is behind the backdrop.                                                    |
| `size`             | `OverlaySize`      | no       | `md`       | The max-width step; a `max-w-*` class still overrides it.                             |
| `height`           | `ModalHeight`      | no       | `auto`     | Fits the content or holds the height paired with `size`.                              |
| `variant`          | `SurfaceVariant`   | no       | `elevated` | The visual recipe.                                                                    |
| `tone`             | `Tone`             | no       | —          | The color tone the recipe is tinted with.                                             |
| `radius`           | `SurfaceRadius`    | no       | `lg`       | The corner rounding.                                                                  |
| `padding`          | `SurfacePadding`   | no       | `xl`       | The inner spacing step.                                                               |
| `elevation`        | `SurfaceElevation` | no       | —          | The shadow depth.                                                                     |
| `phoneLayout`      | `ModalPhoneLayout` | no       | `sheet`    | The layout below the `sm` breakpoint; from there up it is the centred card.           |
| `canDragToDismiss` | `boolean`          | no       | `false`    | Draws a grab handle on a phone `sheet` and closes the dialog when it is dragged down. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                                 |
| --------- | -------------------- | ------------------------------------------------------- |
| `default` | `default(): unknown` | The panel content: the header, the body and the footer. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts),
  [ModalPhoneLayout.dom.test.ts](../../../../tests/unit/presentation/overlays/ModalPhoneLayout.dom.test.ts),
  [ModalPhone.browser.test.ts](../../../../tests/unit/presentation/overlays/ModalPhone.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- [OverlayPanel.dom.test.ts](../../../../tests/unit/presentation/overlays/OverlayPanel.dom.test.ts) — the exposed `el` is the panel.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
