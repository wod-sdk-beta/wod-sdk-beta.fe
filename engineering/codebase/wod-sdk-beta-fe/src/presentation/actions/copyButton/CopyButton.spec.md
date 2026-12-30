# CopyButton

Renders a clipboard-copy button — for code blocks, ID / URL fields, and inline copy affordances.

Source: [CopyButton.vue](CopyButton.vue).

Public import: `import { CopyButton } from '@wod-sdk-beta/fe/presentation/actions';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- An icon-only button (no default slot, no `aria-label`) is named by the localized `CopyButton.label`, default `Copy`; a caller `aria-label` wins, and a button with slot content takes its name from the content.
- The result reaches assistive technology through a polite `sr-only` `role="status"` rendered beside the button (two root nodes; `class` and attributes still land on the button): `Copied` (`CopyButton.copied`) after a copy, `Copy failed` (`CopyButton.failed`) after a failure, or `copiedLabel` / `failedLabel` when given. The `aria-label` swap stays.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Behavior

- Each copy that lands emits `copied` with the text written, a repeat within `resetAfterMs` too.
- The copy writes through `navigator.clipboard.writeText`. When the Clipboard API is missing (a non-secure context, an older engine) or refuses the write, it retries through a hidden-textarea `document.execCommand('copy')`.
- Success sets `data-copied="true"` and shows the Check icon, then returns to Copy after `resetAfterMs`.
- Failure sets `data-error="true"`, shows the X icon in the destructive colour and emits `error`, then returns to Copy after `resetAfterMs`.

## Props

Inherited contracts: `extends /* @vue-ignore */ CopyButtonAttributes`. These members remain part of the component surface.

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `text` | `string` | yes | — | The text to copy when the button is activated. |
| `resetAfterMs` | `number` | no | `2000` | The ms until the button returns to rest after a copy or a failure; 0 holds it. |
| `copiedLabel` | `string` | no | — | The name and announcement while copied. Falls back to `aria-label` for the name and to `Copied` for the announcement. |
| `failedLabel` | `string` | no | — | The name and announcement while the last copy has failed. Falls back to `aria-label` for the name and to `Copy failed` for the announcement. |
| `variant` | `ButtonVariant` | no | `ButtonVariant.Ghost` | The visual surface style. Default `ghost`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `copied` | `copied: [text: string];` | Fires after each copy that reaches the clipboard. |
| `error` | `error: [error: Error];` | Fires when the copy fails — the Clipboard API and the legacy fallback both refused — once per failure. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?: (props: { isCopied: boolean; error: Error \| null }) => unknown;` | The content — receives `{ isCopied, error }` for a state-driven swap. Icon-only Copy/Check/X when omitted. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Name, announcement and emits test: [CopyButtonName.dom.test.ts](../../../../tests/unit/presentation/actions/CopyButtonName.dom.test.ts).
- Focused test references: [Actions.a11y.dom.test.ts](../../../../tests/unit/presentation/actions/Actions.a11y.dom.test.ts) and [CopyButton.browser.test.ts](../../../../tests/unit/presentation/actions/CopyButton.browser.test.ts) (real clicks: copied, fallback, failure). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
