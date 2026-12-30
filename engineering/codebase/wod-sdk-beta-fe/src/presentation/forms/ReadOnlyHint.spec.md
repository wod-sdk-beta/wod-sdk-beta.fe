# ReadOnlyHint

Renders the visually hidden "Read only" description of a read-only control whose role has no `aria-readonly`.

Source: [ReadOnlyHint.vue](ReadOnlyHint.vue); the id comes from [useFieldControl](UseFieldControl.spec.md).

Internal implementation: compose through the family's public exports in [index.ts](index.ts).

## Contract

- A control whose role allows `aria-readonly` (`combobox`, `listbox`, `slider`, `checkbox`, `switch`) or a native `readonly` sets that and renders no hint. A `button`, `group`, `img`, `radio` or drop zone has no such attribute: it passes `hasReadOnlyHint` to `useFieldControl`, renders `<ReadOnlyHint :id="readOnlyHintId" />` beside itself while the control gives an id, and binds the control's `describedBy`, which already ends with it.
- The text is the locale key `Field.readOnly`, default `Read only`, and follows `LocaleProvider`.
- The hint is visually hidden and carries `aria-hidden` itself, so it is read as the control's description alone, never as content or as part of the name of a `<label>` around it.
- The hint id comes from Vue's `useId`, so a server render and its hydration agree.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `id` | `string` | yes | — | The element id the read-only control references from `aria-describedby`. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- This internal part is exercised through the controls that use it: [ReadOnlyState.browser.test.ts](../../../tests/unit/presentation/forms/ReadOnlyState.browser.test.ts), [ReadOnlyControls.browser.test.ts](../../../tests/unit/presentation/forms/ReadOnlyControls.browser.test.ts) and [ReadOnlyAria.dom.test.ts](../../../tests/unit/presentation/forms/ReadOnlyAria.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
