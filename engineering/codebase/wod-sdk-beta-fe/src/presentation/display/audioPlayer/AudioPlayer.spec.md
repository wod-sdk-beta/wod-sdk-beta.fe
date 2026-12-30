# AudioPlayer

Renders an audio player with play/pause, a scrubber, volume, and speed over a native `<audio>`.

Source: [AudioPlayer.vue](AudioPlayer.vue).

Public import: `import { AudioPlayer } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Autoplay requests do not claim playback succeeded; native play/pause/ended events determine rendered playback state.
- Source changes and emptied events clear seek/time state. Unknown or live infinite duration does not enter numeric range bounds.
- Initial volume clamps to the native 0–1 domain. Nonfinite/unsupported playback rates fall back to 1.
- The box is focusable: Space plays or pauses, Left and Right seek 5s from where the media is, Up and Down move the volume by 0.1, `M` mutes. A key aimed at an inner control, or held with Alt, Ctrl or Meta, is left alone.
- Time runs left to right in every page direction, on the scrubber and for the arrow keys.
- At volume zero the player reads as muted; Unmute brings back the last volume heard.
- `class` styles the box, and `aria-label`, `aria-labelledby` and `aria-describedby` name it. Every other attribute and native listener reaches the media element, the caller's listener first. A prevented default skips the player's own handling of that event.
- The rate picker lists `defaultPlaybackRate` too when it is not one of the usual rates.
- What the media reached before mount, on a hydrated page, is read at mount.
- The chosen volume, mute and rate are applied again when a new source loads its metadata.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element | Touch change | Kind |
|---|---|---|
| playback-rate `<select>` | 12px → 16px text (`pointer-coarse:text-base`), so iOS never zooms the page into it on focus; the 28px box stays, its width follows the text | text size |

## Props

Inherited contracts: `extends /* @vue-ignore */ NativeAudioAttributes` -- the `<audio>`'s own attributes and the media
events, less `autoplay` (`autoPlay`) and the ones it emits itself, with the [element set](../../forms/NativeElementAttributes.spec.md).

| Prop                  | Type                    | Required | Default     | Meaning                                                                                       |
| --------------------- | ----------------------- | -------- | ----------- | --------------------------------------------------------------------------------------------- |
| `src`                 | `string`                | yes      | —           | The audio source URL.                                                                         |
| `peaks`               | `ReadonlyArray<number>` | no       | `undefined` | The pre-computed per-bin amplitudes — swaps the range scrubber for an `AudioWaveformPreview`. |
| `autoPlay`            | `boolean`               | no       | `undefined` | The autoplay state, forwarded to the native `<audio>`.                                        |
| `loop`                | `boolean`               | no       | `undefined` | The loop state, forwarded to the native `<audio>`.                                            |
| `defaultVolume`       | `number`                | no       | `1`         | The initial volume in 0..1. Default `1`.                                                      |
| `defaultPlaybackRate` | `number`                | no       | `1`         | The initial playback rate. Default `1`.                                                       |
| `isCompact`           | `boolean`               | no       | `undefined` | The dense layout. Default `false`.                                                            |

## Emits

| Event         | Signature                                          | Meaning                                                                          |
| ------------- | -------------------------------------------------- | -------------------------------------------------------------------------------- |
| `play`        | `play: [];`                                        | Fires when playback starts.                                                      |
| `pause`       | `pause: [];`                                       | Fires when playback pauses.                                                      |
| `time-update` | `'time-update': [time: number, duration: number];` | Fires when playback time advances, with the current time and the total duration. |
| `ended`       | `ended: [];`                                       | Fires when playback reaches the end.                                             |

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Behaviour: [MediaPlayerState.dom.test.ts](../../../../tests/unit/presentation/display/MediaPlayerState.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.
