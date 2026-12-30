# AlertModalAction

Renders the confirming button of an `AlertModal`; it fires `select`, then closes the dialog.

Source: [AlertModalAction.vue](AlertModalAction.vue).

Public import: `import { AlertModalAction } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- A click fires `select`, then closes the dialog; a second press while it closes fires nothing.
- A prevented `click` neither fires nor closes.
- The dialog does not wait for the listener; a rejection from an async one goes to the app's error handler.
- Attributes and `class` reach the button.

## Props

No declared props.

## Emits

| Event    | Payload | Meaning                                                        |
| -------- | ------- | -------------------------------------------------------------- |
| `select` | `[]`    | Fires when the reader confirms, just before the dialog closes. |

## Slots

| Slot      | Signature            | Meaning           |
| --------- | -------------------- | ----------------- |
| `default` | `default(): unknown` | The button label. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts) · [OverlayActions.dom.test.ts](../../../../tests/unit/presentation/overlays/OverlayActions.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
