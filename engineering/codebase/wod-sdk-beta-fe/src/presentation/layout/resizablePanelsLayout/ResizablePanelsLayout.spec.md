# ResizablePanelsLayout

Renders two-or-more resizable panes split by draggable separators.

Source: [ResizablePanelsLayout.vue](ResizablePanelsLayout.vue).

Public import: `import { ResizablePanelsLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Panel registration derives initial sizes without emitting `update:sizes`; only resizing gestures emit intent.
- Keyboard, drag and reset preserve adjacent total and clamp through both panels’ feasible interval. Impossible constraints are ignored.
- Zero default weights reset to equal sizes. A drag shows the resize cursor on the page and restores the page's own after.
- The panes and separators keep document order, so one that mounts again or moves takes its own place and share.
- The server page gives each pane its share from `sizes` or `defaultSizes`; without either, the shares settle on mount.
- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop           | Type                    | Required | Default                  | Meaning                                                                                            |
| -------------- | ----------------------- | -------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| `orientation`  | `Orientation`           | no       | `Orientation.Horizontal` | The split axis — `horizontal` (side-by-side panels) or `vertical` (stacked). Default `horizontal`. |
| `defaultSizes` | `ReadonlyArray<number>` | no       | `undefined`              | The share of each pane before any resize, in percent; omitted, the panes are equal.                |
| `sizes`        | `ReadonlyArray<number>` | no       | `undefined`              | The controlled share of each pane, in percent; pair it with `update:sizes`.                        |

## Emits

| Event          | Signature                                        | Meaning                                       |
| -------------- | ------------------------------------------------ | --------------------------------------------- |
| `update:sizes` | `'update:sizes': [sizes: ReadonlyArray<number>]` | The shares a drag, a key or a reset asks for. |

## Slots

| Slot      | Signature            | Meaning                                         |
| --------- | -------------------- | ----------------------------------------------- |
| `default` | `default(): unknown` | The panels, with a separator between each pair. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
