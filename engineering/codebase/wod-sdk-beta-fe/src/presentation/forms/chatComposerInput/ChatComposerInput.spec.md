# ChatComposerInput

Renders a chat input row — auto-resizing textarea, send button, and leading / trailing slots.

Source: [ChatComposerInput.vue](ChatComposerInput.vue).

Public import: `import { ChatComposerInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- The text area is a surrounding `Field`'s control: it takes its id, label, description, disabled, read-only, required and invalid states. The controls in the slots stay unwired.
- An Enter that confirms an IME conversion sends nothing.
- The text area grows with its text up to `maxHeight`; while the composer is hidden it keeps its own height, since it measures nothing.
- Under a coarse pointer the text is 16px, so iOS never zooms the page into it, and the send button answers taps on a 44px area.
- A read-only composer is muted, carries `data-readonly`, and neither takes typing nor sends.
- A caller's `aria-label`, `aria-labelledby` and `aria-describedby` go to the text area; `class` and every other attribute land on the `<form>`.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `string` | no | `undefined` | The text value, controlled. The `v-model` binding target. |
| `defaultValue` | `string` | no | — | The initial text when uncontrolled. |
| `placeholder` | `string` | no | `'Write a message…'` | The placeholder text. |
| `isDisabled` | `boolean` | no | `undefined` | The disabled state of the text area and the send button. Falls back to the surrounding field's. |
| `isReadOnly` | `boolean` | no | `undefined` | Keeps the text and blocks typing and sending. Falls back to the surrounding field's `isReadOnly`. |
| `isRequired` | `boolean` | no | `undefined` | Marks the text area as required. Falls back to the surrounding field's `isRequired`. |
| `leading` | `string \| number` | no | — | The content rendered on the leading edge of the toolbar (e.g. attach button). Fill the `leading` slot for richer content. |
| `trailing` | `string \| number` | no | — | The content rendered between the leading slot and the send button. Fill the `trailing` slot for richer content. |
| `sendButton` | `string \| number` | no | — | The custom send button, replacing the default. Fill the `sendButton` slot for richer content. |
| `showSendButton` | `boolean` | no | `true` | Shows a send button, the default one or the `sendButton` slot. |
| `submitOn` | `SubmitTrigger` | no | `'enter'` | The submit keys: `enter` is Enter alone, `modEnter` is Cmd/Ctrl+Enter (Enter inserts a newline). |
| `maxHeight` | `number` | no | `200` | The maximum textarea pixel height before scroll kicks in. Default `200`. |
| `textareaProps` | `Record<string, unknown>` | no | — | The pass-through textarea attributes (`rows` is overridden). This is an attribute bag because the SFC prop resolver has to resolve the declared type at build time and cannot follow Vue's `TextareaHTMLAttributes` through a mapped `Omit`. Listener keys use Vue's spelling — `onKeydown`, not `onKeyDown`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `'update:modelValue': [value: string];` | Fires when the writer edits the draft message — the `v-model` half. |
| `submit` | `submit: [value: string];` | Fires when the writer sends — Enter, Mod+Enter or the button — carrying the trimmed text. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `leading` | `leading?(): unknown;` | What sits before the text area, such as an attach button. |
| `trailing` | `trailing?(): unknown;` | What sits between the text area and the send button. |
| `sendButton` | `sendButton?(): unknown;` | The send button in place of the default one; a `submit` button sends. |

## Exposed handle

`{ el: textarea }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
