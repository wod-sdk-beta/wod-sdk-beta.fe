# AudioWaveformPreview

Renders an SVG bar waveform from per-bin `peaks` amplitudes, seekable by click and arrow keys.

Source: [AudioWaveformPreview.vue](AudioWaveformPreview.vue).

Public import: `import { AudioWaveformPreview } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- `class` merges onto the SVG; every other attribute goes to it too.
- A change of `progress` moves the played mark only; the bars are derived from `peaks` and the dimensions.

## Geometry and interaction

Invalid non-positive dimensions/bar width fall back to defaults; invalid/negative gaps use the default.
Amplitudes and playback position normalize for display. Bars never outnumber source samples or horizontal
pixels; sparse samples spread across the width. Empty data renders one flat bar. This bounds derived work
by the provided data rather than allocating from an unchecked dimension.
While it seeks it is a `slider`: Right or Up steps 5% on, Left or Down 5% back, Home and End go to an end, and a key at
the end it already stands on tells nothing. Time runs left to right in every page direction.
Explicit `isInteractive=false`, canceled events and composing keyboard input suppress seeking.
A zero-sized SVG cannot produce a seek fraction. Static images omit slider-only ARIA values.
Regression: `tests/unit/presentation/display/DiffAndWaveform.dom.test.ts`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `peaks` | `ReadonlyArray<number>` | yes | `() => []` | The per-bin amplitudes in 0..1. |
| `progress` | `number` | no | `0` | The played fraction in 0..1. Default `0`. |
| `width` | `number` | no | `320` | The SVG width in px. Default `320`. |
| `height` | `number` | no | `48` | The SVG height in px. Default `48`. |
| `barWidth` | `number` | no | `2` | The width of a single bar in px. Default `2`. |
| `gap` | `number` | no | `1` | The gap between bars in px. Default `1`. |
| `tone` | `MarkTone` | no | `MarkTone.Primary` | The color tone. |
| `isInteractive` | `boolean` | no | `undefined` | The interactive state. Defaults to whether `@seek` is bound. |

## Emits

| Event | Payload | Meaning |
| --- | --- | --- |
| `seek` | `(progress: number)` | Fires with the seeked progress in 0..1; a bound `@seek` makes the waveform a slider when `isInteractive` is omitted. |

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [DiffAndWaveform.dom.test.ts](../../../../tests/unit/presentation/display/DiffAndWaveform.dom.test.ts), [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
