# TimelineItem

Renders one rail row: the marker or avatar with its connector, then the content column.

Source: [TimelineItem.vue](TimelineItem.vue).

Public import: `import { TimelineItem } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useTimelineContext`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `tone` | `Tone` | no | `Tone.Neutral` | The semantic tone of the node marker. Default `neutral`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `icon` | `icon?(): unknown` | The marker glyph; a filled dot without it. |
| `avatar` | `avatar?(): unknown` | An avatar in place of the marker, which makes the row an activity. |
| `default` | `default(): unknown` | The row content, such as a title and description, or the activity sentence. |
| `timestamp` | `timestamp?(): unknown` | The time, muted after the content. |
| `preview` | `preview?(): unknown` | A boxed preview under the content: a quoted comment, a file name, an image. |
| `actions` | `actions?(): unknown` | The actions under the content. |

```vue
<Timeline is-compact>
  <TimelineItem>
    <template #avatar><Avatar name="Ada Lovelace" size="sm" /></template>
    Ada Lovelace commented on the report
    <template #timestamp>2h ago</template>
    <template #preview>The totals are off by one day.</template>
    <template #actions><Button variant="link" size="xs">Reply</Button></template>
  </TimelineItem>
</Timeline>
```

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
