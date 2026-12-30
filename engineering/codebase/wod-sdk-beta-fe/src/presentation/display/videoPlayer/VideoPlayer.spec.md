# VideoPlayer

Renders a video player whose custom controls auto-hide 3s into playback.

Source: [VideoPlayer.vue](VideoPlayer.vue).

Public import: `import { VideoPlayer } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Autoplay requests do not claim playback succeeded; native play/pause/ended events determine rendered playback state.
- Source changes and emptied events clear seek/time state. Unknown or live infinite duration does not enter numeric range bounds.
- The controls fade 3s into playback, or when the pointer leaves, unless one of them holds the focus. The frame's own focus does not hold them; a key the player takes shows them again.
- The big play button hands its focus to the frame when playback removes it.
- Caption toggles select one caption/subtitle language, preferring the declared default. Metadata and chapter track modes remain unchanged.
- Fullscreen and picture-in-picture toggles exit only sessions belonging to this player.
- The box is focusable: Space plays or pauses, Left and Right seek 5s from where the media is, Up and Down move the volume by 0.1, `M` mutes. A key aimed at an inner control, or held with Alt, Ctrl or Meta, is left alone.
- Time runs left to right in every page direction, on the scrubber and for the arrow keys.
- At volume zero the player reads as muted; Unmute brings back the last volume heard.
- `class` styles the box, and `aria-label`, `aria-labelledby` and `aria-describedby` name it. Every other attribute and native listener reaches the media element, the caller's listener first. A prevented default skips the player's own handling of that event.
- The rate picker lists `defaultPlaybackRate` too when it is not one of the usual rates.
- What the media reached before mount, on a hydrated page, is read at mount.
- The chosen volume, mute and rate are applied again when a new source loads its metadata.
- `F` toggles fullscreen and `C` the captions.
- Unmount removes the fullscreen listener and the idle timer.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element | Touch change | Kind |
|---|---|---|
| playback-rate `<select>` | 12px → 16px text (`pointer-coarse:text-base`), so iOS never zooms the page into it on focus; the 28px box stays, its width follows the text | text size |

## Props

Inherited contracts: `extends /* @vue-ignore */ NativeVideoAttributes` -- the `<video>`'s own attributes and the media
events, less `autoplay` (`autoPlay`), with the [element set](../../forms/NativeElementAttributes.spec.md).

| Prop                  | Type                        | Required | Default     | Meaning                                                                                 |
| --------------------- | --------------------------- | -------- | ----------- | --------------------------------------------------------------------------------------- |
| `src`                 | `string`                    | yes      | —           | The video source URL.                                                                   |
| `poster`              | `string`                    | no       | `undefined` | The preview image shown before playback.                                                |
| `tracks`              | `ReadonlyArray<VideoTrack>` | no       | `undefined` | The caption/subtitle tracks rendered as `<track>` children.                             |
| `ratio`               | `number`                    | no       | `16 / 9`    | The width over the height of the frame.                                                 |
| `autoPlay`            | `boolean`                   | no       | `undefined` | The autoplay state, forwarded to the native `<video>`.                                  |
| `loop`                | `boolean`                   | no       | `undefined` | The loop state, forwarded to the native `<video>`.                                      |
| `muted`               | `boolean`                   | no       | `undefined` | The initial muted state, which seeds the player's own toggle.                           |
| `defaultVolume`       | `number`                    | no       | `1`         | The initial volume in 0..1. Default `1`.                                                |
| `defaultPlaybackRate` | `number`                    | no       | `1`         | The initial playback rate. Default `1`.                                                 |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Behaviour: [MediaPlayerState.dom.test.ts](../../../../tests/unit/presentation/display/MediaPlayerState.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
