# NativeElementAttributes

The types a component extends with `/* @vue-ignore */`, so `strictTemplates` accepts the attributes of the element they reach. Types only: the runtime forwards every attribute, typed or not.

Source: [NativeElementAttributes.ts](NativeElementAttributes.ts), [NativeControlAttributes.ts](NativeControlAttributes.ts).

## Every element

- Attributes: `id`, `title`, `tabindex`, `role`, `lang`, `dir`, `hidden` and any `aria-*`.
- Listeners: `click`, `dblclick`, `contextmenu`, `mousedown`, `mouseenter`, `mouseleave`, `pointerdown`, `pointerup`, `pointerenter`, `pointerleave`, `keydown`, `keyup`, `focus`, `blur`, `focusin`, `focusout`.

## What a kind adds

| Kind                              | Adds                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `NativeButtonAttributes`          | the `<button>`'s own, less `type`                                                  |
| `NativeTriggerAttributes`         | a button's, less `disabled` and `value`                                            |
| `NativeAnchorAttributes`          | the `<a>`'s own                                                                    |
| `NativeImageAttributes`           | the `<img>`'s own, `load` and `error`                                              |
| `NativeAudioAttributes`           | the `<audio>`'s own and the media events                                           |
| `NativeVideoAttributes`           | the `<video>`'s own and the media events                                           |
| `NativeSvgAttributes`             | the `<svg>`'s own, its presentation attributes included                            |
| `NativeTableCellAttributes`       | `colspan`, `rowspan`, `headers`                                                    |
| `NativeTableHeaderCellAttributes` | `colspan`, `rowspan`, `headers`, `scope`, `abbr`                                   |
| `NativeListItemAttributes`        | `value`                                                                            |
| `NativeOrderedListAttributes`     | `reversed`, `start`, `type`                                                        |
| `NativeTimeAttributes`            | `datetime`                                                                         |
| `NativeLabelAttributes`           | `for`, `form`                                                                      |
| `NativeBlockquoteAttributes`      | `cite`                                                                             |
| `NativeFieldsetAttributes`        | `form`, `name`, `change` and `input`                                               |
| `NativeFormAttributes`            | the `<form>`'s own, `change`, `input`, `reset` and `submit`                        |
| `NativeChoiceAttributes`          | `autofocus`, `form`, `name`, `value`, `change` and `input`                         |
| `NativeFileAttributes`            | `accept`, `autofocus`, `capture`, `form`, `multiple`, `name`, `change` and `input` |
| `NativeHostAttributes`            | `form`, `change` and `input`                                                       |

`NativeInputAttributes` and `NativeTextareaAttributes` type everything the element has, less what the control owns.

A component that owns one of these names leaves it out: `Omit<NativeElementAttributes, 'title'>`.

## Why the set is short

- `vue-tsc` builds a member for each name on every component that takes the type, in the SDK's check and in a product's.
- With every global attribute and listener on some 420 components the SDK's check took about 0.9 GB more, of a 4 GB limit.
- Add a name only when a product passes it, and measure with `vue-tsc --extendedDiagnostics`: a listener costs about 7,500 symbols.
- A name outside the set goes through `v-bind="{ … }"`, which `vue-tsc` does not check.

## Verification

- [NativeAttributeProps.ts](../../../tests/types/NativeAttributeProps.ts), compiled by `pnpm typecheck`.
- [consumer.vue](../../../scripts/fixtures/consumer.vue), compiled against the packed package by `scripts/check-package.mjs`.
