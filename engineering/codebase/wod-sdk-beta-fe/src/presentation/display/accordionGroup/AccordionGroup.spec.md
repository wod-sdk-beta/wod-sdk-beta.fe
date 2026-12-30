# AccordionGroup

Renders a vertical disclosure group that owns the open set and shares it with its items.

Source: [AccordionGroup.vue](AccordionGroup.vue).

Public import: `import { AccordionGroup } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `isMultiple` | `boolean` | no | `false` | Whether several panels may be open at once, which makes the model a list. |
| `modelValue` | `string \| ReadonlyArray<string>` | no | `undefined` | The controlled open value: one item's `value`, or a list of them under `isMultiple`. |
| `defaultValue` | `string \| ReadonlyArray<string>` | no | `undefined` | The open value the group starts with when uncontrolled. |
| `isCollapsible` | `boolean` | no | `false` | Whether a click closes the open panel; under `isMultiple` it always does. Default `false`. |
| `isDisabled` | `boolean` | no | `false` | The disabled state for every item in the group. Default `false`. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `'update:modelValue': [value: string \| ReadonlyArray<string>];` | Fires when the reader opens or closes a panel, with the new open value. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The `AccordionGroupItem` children. |

## Exposed handle

`{ el: computed(() => group.value?.el ?? null) }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
