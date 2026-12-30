# AppShellAside

Renders the rail at the end of `AppShellMain`, and nothing at all below `asideBreakpoint`.

Source: [AppShellAside.vue](AppShellAside.vue).

Public import: `import { AppShellAside } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- It needs an `AppShell` around it, which gives it `asideWidth` and `asideBreakpoint`.
- In a `region` shell it scrolls on its own beside the content; in a `document` shell it sticks below the header, at the shell's `--shell-header-height`.
- Attributes and `class` land on the `aside`.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning             |
| --------- | --------------------- | ------------------- |
| `default` | `default?(): unknown` | The rail's content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
- Focused tests: [AppShellGrid.browser.test.ts](../../../../tests/unit/presentation/layout/AppShellGrid.browser.test.ts): the rail under each header height.
