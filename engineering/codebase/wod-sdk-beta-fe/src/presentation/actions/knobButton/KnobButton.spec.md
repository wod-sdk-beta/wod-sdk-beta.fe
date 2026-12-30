# KnobButton

Renders a toggle-shaped button: a pill track with words and a knob that rests at one of its ends.

Source: [KnobButton.vue](KnobButton.vue) · [KnobButton.variants.ts](KnobButton.variants.ts).

Public import: `import { KnobButton } from '@wod-sdk-beta/fe/presentation/actions';`.

## Contract

- A `<button type="button">`: Enter, Space and a click emit `click`. `knobSide` says where the knob rests; the parent
  moves it, the control holds no state of its own.
- `isLoading` puts a spinner in the knob and sets `aria-busy` and `aria-disabled`; clicks wait, and the control keeps
  its focus.
- `isDisabled` sets `disabled` and `data-disabled`, dims the track and drops clicks and the tab stop. Unset, it follows
  an enclosing `Field`.
- `isReadOnly` renders a `div`: the same track, with no tab stop and no action. A named one is a `role="group"`, since a
  bare `div` cannot carry a name.
- An `aria-label` or `aria-labelledby` names the control, and the words then describe it through `aria-describedby`.
- The track is 42px tall and takes the parent's width. Under a coarse pointer an invisible hit area of at least
  44 x 44px (`CoarseHitArea`) takes the tap, so the track does not grow.
- Automatic attribute inheritance is disabled; `class` merges into the track and the other attributes reach it.

## Props

Inherited contracts: `extends /* @vue-ignore */ KnobButtonAttributes` -- the native button attributes minus `type`,
`disabled` and `onClick`, which is the `click` emit.

| Prop         | Type            | Required | Default     | Meaning                                       |
| ------------ | --------------- | -------- | ----------- | --------------------------------------------- |
| `knobSide`   | `InlineSide`    | yes      | --          | The side of the track the knob rests at.      |
| `tone`       | `KnobTrackTone` | no       | `'neutral'` | The colouring of the track.                   |
| `knobTone`   | `KnobTone`      | no       | `'outline'` | The fill of the knob.                         |
| `isDisabled` | `boolean`       | no       | `undefined` | Dims the track and drops clicks; follows a `Field`. |
| `isLoading`  | `boolean`       | no       | `false`     | A spinner in the knob; clicks wait.           |
| `isReadOnly` | `boolean`       | no       | `false`     | A `div` that shows the track, with no action. |

## Emits

| Event   | Signature                    | Meaning                               |
| ------- | ---------------------------- | ------------------------------------- |
| `click` | `click: [event: MouseEvent]` | The press, while the control can act. |

## Slots

| Slot      | Meaning                                                |
| --------- | ------------------------------------------------------ |
| `default` | The words on the track.                                |
| `knob`    | The icon in the knob; the loading spinner replaces it. |

## Exposed handle

`{ el }` -- the rendered button or `div`.

## Styling hooks

`data-knob-side` and `data-track-tone` on the control; `data-knob` with `data-knob-tone`, `data-knob-spinner` and
`data-knob-words` inside it.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts).
- Focused tests: [KnobButton.dom.test.ts](../../../../tests/unit/presentation/actions/KnobButton.dom.test.ts).
