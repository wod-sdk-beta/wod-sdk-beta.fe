# HighlightText

Renders `text` with every occurrence of `query` wrapped in a `<MarkText>`.

Source: [HighlightText.vue](HighlightText.vue).

Public import: `import { HighlightText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Behavior

- Terms match case-insensitively and literally (regex symbols are plain text); the longest overlapping term wins.
- `isWholeWord` fences terms with Unicode letters and digits, so Cyrillic, accented and CJK words match whole.
- Regression: `tests/unit/presentation/display/TextAvatarsSlides.dom.test.ts`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `text` | `string` | yes | — | The text to render; a prop, since a slot's vnodes cannot be split into runs. |
| `query` | `string \| ReadonlyArray<string>` | yes | — | The substring or substrings to highlight, matched without regard to case. |
| `isWholeWord` | `boolean` | no | `false` | Matches whole words only. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
