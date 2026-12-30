# LinkItem

Renders a styled anchor with consistent focus and hover treatment, or lends its styling to a router link.

Source: [LinkItem.vue](LinkItem.vue).

Public import: `import { LinkItem } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- `href` passes the navigation check (http, https, mailto, tel or a relative path); any other scheme is dropped.
- With `asChild` the slotted router link keeps its own address.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

Anchor attributes such as `href`, `target` and `rel` reach the rendered element.

| Prop      | Type              | Required | Default   | Meaning                                                                                  |
| --------- | ----------------- | -------- | --------- | ---------------------------------------------------------------------------------------- |
| `tone`    | `LinkItemTone`    | no       | `default` | The color role.                                                                          |
| `size`    | `ControlSize`     | no       | `md`      | The text size.                                                                           |
| `asChild` | `boolean`         | no       | `false`   | Merges onto the single slot child, such as a router link, instead of rendering an `<a>`. |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                                                         |
| --------- | --------------------- | ------------------------------------------------------------------------------- |
| `default` | `default(): unknown;` | The link text, or — under `asChild` — the single element that becomes the link. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [PreviewTrust.dom.test.ts](../../../../tests/unit/presentation/forms/PreviewTrust.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
