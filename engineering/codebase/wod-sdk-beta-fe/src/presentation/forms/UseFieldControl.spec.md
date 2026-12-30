# UseFieldControl

Resolves the id, flags, drawn state and ARIA a form control shows, from its props, its attributes and the surrounding `Field`.

Source: [UseFieldControl.ts](UseFieldControl.ts). Internal: not exported from the barrel.

## Contract

- `useFieldControl(props, options?)` returns a `FieldControl`, a live-getter object: read fields off it in a template or a computed, never destructure it. Pass a flag on as a getter (`() => control.isInactive`).
- A flag is the control's own prop, `false` included, else the field's; inside a disabled `FieldsetLayout` the control is disabled whatever its own flag says. The control declares each flag prop with an explicit `undefined` default, or Vue casts an absent boolean to `false` and the field never shows through.
- `isInvalid` is the control's own prop, else the field's; `state` is the surface drawn for it. Bind it as `control.isInvalid || undefined`.
- `isInactive` is disabled or read-only: every handler that changes the value returns early on it.
- `describedBy` joins the field's messages, the caller's `aria-describedby` and the read-only hint, each id once. The caller's attribute is always owned, so the control always binds `describedBy`.
- `labelledBy` is the caller's `aria-labelledby`, else the field's label unless the caller set an `aria-label`.
- `ownIdLabel` is `labelledBy` for a control whose `id` differs from the field's, which the label's `for` does not point at; else `undefined`. A native input that binds `id` by hand binds it as `aria-labelledby`, before the passthrough attributes.
- `nameWithContent(control, contentId)` names a button that shows its own text or value: `labelledBy`, then the content's id; `undefined` with no label. `PickerTrigger`, both file pickers and `KeyboardShortcutPicker` take it.
- `passthroughAttrs` is the caller's attributes without `class`, `aria-describedby` and the `owned` names; one that arrives after mount shows up too.
- `inputAttrs` is everything above a native text field binds, the passthrough attributes last. The label's `for` names a field with the field's id; one with an `id` of its own takes `ownIdLabel` instead.
- `groupAttrs` is the same for the root of a composite control (an editor, a set of tiles): `role="group"`, id, name, description, `aria-disabled`, `data-invalid` and `data-readonly`.

## Options

| Option            | Type                    | Meaning                                                                                                                                                                                                                                                                                            |
| ----------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `owned`           | `ReadonlyArray<string>` | The attributes the control binds itself, beside `class` and `aria-describedby`: `value` for a native input, `form` with hidden inputs, `aria-label` and `aria-labelledby` when their element is not the one that takes the passthrough.                                                            |
| `isHost`          | `boolean`               | The control embeds other controls: it takes the field's id, name and state from them, and they keep the locks. A control inside it, host or not, therefore never repeats the field's id. Replaces a call to `claimFieldWiring()` or `useFieldWiring()`. A host inside another host gets no wiring. |
| `hasReadOnlyHint` | `boolean`               | The control's role has no `aria-readonly`: `readOnlyHintId` is set while it is read-only and not disabled, and the control renders `ReadOnlyHint` with it. `PickerTrigger` does that itself.                                                                                                       |

## Verification

- [UseFieldControl.dom.test.ts](../../../tests/unit/presentation/forms/UseFieldControl.dom.test.ts); every control's wiring in [FieldWiring.dom.test.ts](../../../tests/unit/presentation/forms/FieldWiring.dom.test.ts) over [FieldControlCases.ts](../../../tests/unit/presentation/forms/FieldControlCases.ts).
