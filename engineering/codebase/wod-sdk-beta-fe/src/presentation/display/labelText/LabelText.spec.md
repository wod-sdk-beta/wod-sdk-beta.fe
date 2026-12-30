# LabelText

Renders a `<label>` that takes `for` and `id` from `FormControl`, plus the required-field asterisk.

Source: [LabelText.vue](LabelText.vue).

Public import: `import { LabelText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Inside a `DataRegion` first load or a skeleton `Field`, the label keeps its line and its copy turns into a bar;
  the required asterisk keeps its space but hides.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `isRequired` | `boolean` | no | `undefined` | Shows the `*` indicator; defaults to the surrounding `FormControl`'s `isRequired`. |
| `size` | `CompactSize` | no | `Size.Md` | The visual size. |
| `for` | `string` | no | — | The id of the labelled control; defaults to the surrounding `FormControl`'s id. |
| `id` | `string` | no | — | The label's own id; it detaches the label from the context's naming chrome. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The label's copy, before the required asterisk. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test: [SmallDisplayRoots.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRoots.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
