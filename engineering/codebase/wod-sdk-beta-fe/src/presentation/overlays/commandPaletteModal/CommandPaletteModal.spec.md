# CommandPaletteModal

Renders a modal dialog that finds and runs one of the commands in it.

Source: [CommandPaletteModal.vue](CommandPaletteModal.vue).

Public import: `import { CommandPaletteModal } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- `inputValue` / `update:inputValue` is the second axis, seeded by `defaultInputValue`; closing keeps the search text and clears the highlight.
- `triggerKey` opens the palette with Cmd or Ctrl on every platform; it never closes it.
- `filter(searchText, search)` decides which items stay; an empty search keeps every one without a call.
- Renders no element of its own: attributes on it are dropped.

## Props

| Prop                | Type                                              | Required | Default                      | Meaning                                                                           |
| ------------------- | ------------------------------------------------- | -------- | ---------------------------- | --------------------------------------------------------------------------------- |
| `open`              | `boolean`                                         | no       | —                            | The open state, controlled.                                                       |
| `defaultOpen`       | `boolean`                                         | no       | `false`                      | The initial open state when uncontrolled.                                         |
| `inputValue`        | `string`                                          | no       | —                            | The search text, controlled. The `v-model:input-value` binding target.            |
| `defaultInputValue` | `string`                                          | no       | `empty`                      | The initial search text when uncontrolled.                                        |
| `triggerKey`        | `string`                                          | no       | —                            | The key that opens the palette with Cmd or Ctrl; without it there is no shortcut. |
| `filter`            | `(searchText: string, search: string) => boolean` | no       | a case-insensitive substring | Checks whether an item's text matches the search.                                 |

## Emits

| Event               | Payload           | Meaning                                                                 |
| ------------------- | ----------------- | ----------------------------------------------------------------------- |
| `update:open`       | `[open: boolean]` | Fires when the palette opens or closes, for `v-model:open`.             |
| `update:inputValue` | `[input: string]` | Fires when the reader edits the search text, for `v-model:input-value`. |

## Slots

| Slot      | Signature            | Meaning                                         |
| --------- | -------------------- | ----------------------------------------------- |
| `default` | `default(): unknown` | The `CommandPaletteModalContent` and its parts. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- [CommandPaletteModal.dom.test.ts](../../../../tests/unit/presentation/overlays/CommandPaletteModal.dom.test.ts) — the shortcut, the filter and the caller predicate.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
