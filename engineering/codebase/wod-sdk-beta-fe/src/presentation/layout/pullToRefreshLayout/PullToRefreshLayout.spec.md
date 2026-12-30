# PullToRefreshLayout

Renders a pull-to-refresh wrapper.

Source: [PullToRefreshLayout.vue](PullToRefreshLayout.vue).

Public import: `import { PullToRefreshLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Unmount disposes the subscriptions, listeners or timers registered by this implementation.
- A primary press at the top starts the pull. A release past `threshold` calls `onRefresh` once, inside the container or
  outside it; a pull that `isDisabled` interrupts refreshes nothing.
- The refresh is announced politely, in the words of `PullToRefreshLayout.refreshing` (`Refreshing`).
- A rejected `onRefresh` resets the indicator and reaches the app's error handler (`onErrorCaptured`, `app.config.errorHandler`), never an unhandled rejection.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop         | Type                          | Required | Default | Meaning                                                                        |
| ------------ | ----------------------------- | -------- | ------- | ------------------------------------------------------------------------------ |
| `onRefresh`  | `() => Promise<void> \| void` | yes      | —       | Refreshes the content; the indicator stays until the returned promise settles. |
| `threshold`  | `number`                      | no       | `60`    | The pull distance that triggers a refresh, in px.                              |
| `maxPull`    | `number`                      | no       | `120`   | The furthest the content follows the pointer, in px.                           |
| `isDisabled` | `boolean`                     | no       | `false` | Whether the gesture is off.                                                    |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                 |
| --------- | -------------------- | ----------------------- |
| `default` | `default(): unknown` | The scrollable content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
