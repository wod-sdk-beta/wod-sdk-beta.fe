# AppShell

Renders the top-level page frame.

Source: [AppShell.vue](AppShell.vue).

Public import: `import { AppShell } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- By default the shell fills the viewport (`h-dvh`) and `AppShellMain` is the one scroll container with a stable gutter; the header, sidebar and footer hold still and span the full window. The sidebar and aside scroll on their own.
- The content column is `minmax(0, 1fr)`: a wide header nav or wide page content overflows inside its region and never widens the shell.
- The sidebar collapses to a `Drawer` below `sidebarBreakpoint`. `isSidebarCollapsed` set to `true` collapses it at any width, and `useAppShell().isSidebarCollapsed` reports it; omitted, the viewport decides.
- `sidebarOpen` controlled is read from the prop and changes report through `update:sidebarOpen`; `defaultSidebarOpen` seeds the uncontrolled state once.
- In a `document` shell the sidebar and the aside stick below the header. The root then carries `--shell-header-height`, the height the mounted `AppShellHeader` reports: its fixed step, or the measured height of an `auto` one. Without a header the rails keep a 3.5rem offset. A `region` shell sets no such property.
- The first tab stop is a skip link that moves the focus to `AppShellMain`, whatever `id` that region has.
- `useAppShell()` gives a custom part the shell's state; it throws outside a shell.
- Attributes and `class` land on the root.

## Props

| Prop                 | Type             | Required | Default                  | Meaning                                                                                                                                                       |
| -------------------- | ---------------- | -------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sidebarWidth`       | `SizeValue`      | no       | `'240px'`                | The sidebar column width: a CSS length, or a number of pixels.                                                                                                |
| `asideWidth`         | `SizeValue`      | no       | `'280px'`                | The aside rail width: a CSS length, or a number of pixels.                                                                                                    |
| `sidebarBreakpoint`  | `Breakpoint`     | no       | `'lg'`                   | The sidebar collapses below this breakpoint. Default `lg`.                                                                                                    |
| `asideBreakpoint`    | `Breakpoint`     | no       | `'xl'`                   | The aside hides below this breakpoint. Default `xl`.                                                                                                          |
| `isSidebarCollapsed` | `boolean`        | no       | `undefined`              | Whether the sidebar renders as a Drawer. Omitted, it follows `sidebarBreakpoint`; `true` collapses it at any width.                                           |
| `sidebarOpen`        | `boolean`        | no       | `undefined`              | The mobile-sidebar open state, controlled. The `v-model:sidebarOpen` binding target.                                                                          |
| `defaultSidebarOpen` | `boolean`        | no       | `false`                  | The initial mobile-sidebar state when uncontrolled. Default `false`.                                                                                          |
| `scroll`             | `AppShellScroll` | no       | `region`                 | What scrolls: `region` scrolls only `AppShellMain`, so the header spans the full window beside a classic scrollbar; `document` scrolls the page.              |
| `navigation`         | `Orientation`    | no       | inferred                 | Where the navigation sits; omitted, an `AppShellSidebar` child makes it `vertical` and none makes it `horizontal`, so a top-bar app reserves no empty column. |
| `skipToContentLabel` | `string`         | no       | locale `Skip to content` | The skip link's text.                                                                                                                                         |

## Emits

| Event                | Signature                                | Meaning                                                                         |
| -------------------- | ---------------------------------------- | ------------------------------------------------------------------------------- |
| `update:sidebarOpen` | `'update:sidebarOpen': [open: boolean];` | Fires when the mobile sidebar opens or closes — the `v-model:sidebarOpen` half. |

## Slots

| Slot      | Signature            | Meaning                                                                       |
| --------- | -------------------- | ----------------------------------------------------------------------------- |
| `default` | `default(): unknown` | The shell's regions: the header, the sidebar, the main region and the footer. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts).
- Focused tests: [ShellNavigation.dom.test.ts](../../../../tests/unit/presentation/layout/ShellNavigation.dom.test.ts): what scrolls, where the navigation sits, the sidebar collapse · [AppShellGrid.browser.test.ts](../../../../tests/unit/presentation/layout/AppShellGrid.browser.test.ts): the columns, and the rails under each header height.
