<script lang="ts">
import type { NativeVideoAttributes } from '../../forms/NativeElementAttributes';

/** Defines the kind of a video text track. */
export const VideoTrackKind = {
  /** Refers to translation subtitles. */
  Subtitles: 'subtitles',
  /** Refers to closed captions. */
  Captions: 'captions',
  /** Refers to audio descriptions. */
  Descriptions: 'descriptions',
  /** Refers to chapter markers. */
  Chapters: 'chapters',
  /** Refers to script-only metadata. */
  Metadata: 'metadata',
} as const;

export type VideoTrackKind = (typeof VideoTrackKind)[keyof typeof VideoTrackKind];

/** Defines one `<track>` of a video. */
export interface VideoTrack {
  readonly src: string;
  readonly srcLang: string;
  readonly label: string;
  readonly kind?: VideoTrackKind;
  readonly default?: boolean;
}

/** Defines props for the video player. */
export interface VideoPlayerProps extends /* @vue-ignore */ Omit<NativeVideoAttributes, 'autoplay'> {
  /** The video source URL. */
  readonly src: string;

  /** The preview image shown before playback. */
  readonly poster?: string;

  /** The caption and subtitle tracks rendered as `<track>` children. */
  readonly tracks?: ReadonlyArray<VideoTrack>;

  /** The width over the height of the frame. Default `16 / 9`. */
  readonly ratio?: number;

  /** The autoplay state, forwarded to the native `<video>`. */
  readonly autoPlay?: boolean;

  /** The loop state, forwarded to the native `<video>`. */
  readonly loop?: boolean;

  /** The initial muted state, which seeds the player's own toggle. */
  readonly muted?: boolean;

  /** The initial volume in 0..1. Default `1`. */
  readonly defaultVolume?: number;

  /** The initial playback rate. Default `1`. */
  readonly defaultPlaybackRate?: number;
}

/** @internal The idle delay, in ms, before the controls bar fades out during playback. */
const IdleHideMs = 3000;

/** @internal The letters the video adds to the shared media keys. */
const VideoKey = { Fullscreen: 'f', Captions: 'c' } as const;

/** @internal Whether a track kind is one the captions toggle owns; a track without a kind is captions. */
const isCaptionKind = (kind: string | undefined): boolean =>
  kind === undefined || kind === VideoTrackKind.Captions || kind === VideoTrackKind.Subtitles;
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import {
  Captions,
  CaptionsOff,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-vue-next';
import { UrlExtensions } from '../../../foundation/dom';
import { formatTimecode } from '../../../foundation/formatters';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { enterFullscreen, exitFullscreen, getFullscreenElement, onFullscreenChange } from '../../../foundation/screen';
import { cn } from '../../../foundation/styles';
import { useMediaAttrs } from '../UseMediaAttrs';
import { useMediaPlayback } from '../UseMediaPlayback';
import { VideoPlayerClass } from './VideoPlayer.variants';

/** Renders a video whose own controls fade 3s into playback; Space, F, M, C and the arrows drive it. */
defineOptions({ name: 'VideoPlayer', inheritAttrs: false });

const props = withDefaults(defineProps<VideoPlayerProps>(), {
  poster: undefined,
  tracks: undefined,
  ratio: 16 / 9,
  // An absent Boolean is not cast to `false`, so the native element keeps its own default.
  autoPlay: undefined,
  loop: undefined,
  muted: undefined,
  defaultVolume: 1,
  defaultPlaybackRate: 1,
});

const locale = useLocale();
/** The frame, which fullscreen and the idle timer work on. */
const container = useTemplateRef<HTMLDivElement>('container');
/** The native `<video>`. */
const el = useTemplateRef<HTMLVideoElement>('el');
/** The play button over the frame, which only a paused video has. */
const bigPlay = useTemplateRef<HTMLButtonElement>('bigPlay');

const {
  isPlaying,
  currentTime,
  duration,
  isMuted,
  isSilent,
  speed,
  rates,
  togglePlay,
  toggleMute,
  seekTo,
  onKeydown,
  handlers,
} = useMediaPlayback(el, {
  src: () => props.src,
  defaultVolume: props.defaultVolume,
  defaultPlaybackRate: props.defaultPlaybackRate,
  isMuted: props.muted,
});

const preferredTrack = computed(() => props.tracks?.find((track) => track.default && isCaptionKind(track.kind)));
const hasTracks = computed(() => props.tracks?.some((track) => isCaptionKind(track.kind)) ?? false);

const isFullscreen = ref(false);
const isCaptionsOn = ref(preferredTrack.value !== undefined);
const isControlsShown = ref(true);
/** Whether a control holds the focus; the frame's own focus lets the bar fade. */
const hasControlFocus = ref(false);

let idleTimer: number | undefined;

/** Shows at most one caption or subtitle track; metadata and chapter tracks stay the caller's. */
function applyCaptionMode(): void {
  const video = el.value;
  if (!video?.textTracks) return;
  const tracks = Array.from(video.textTracks).filter((track) => isCaptionKind(track.kind));
  const preferred = preferredTrack.value;
  const selected =
    tracks.find((track) => track.language === preferred?.srcLang && track.label === preferred?.label) ??
    tracks.find((track) => track.mode === 'showing') ??
    tracks[0];
  for (const track of tracks) track.mode = isCaptionsOn.value && track === selected ? 'showing' : 'hidden';
}

onMounted(applyCaptionMode);
watch([isCaptionsOn, () => props.tracks], applyCaptionMode, { flush: 'post' });

let stopFollowingFullscreen: (() => void) | undefined;

onMounted(() => {
  stopFollowingFullscreen = onFullscreenChange(() => {
    isFullscreen.value = getFullscreenElement() === container.value;
  });
});

onBeforeUnmount(() => stopFollowingFullscreen?.());

function toggleFullscreen(): void {
  const node = container.value;
  if (!node) return;
  void (getFullscreenElement() === node ? exitFullscreen() : enterFullscreen(node));
}

function togglePictureInPicture(): void {
  const video = el.value;
  if (!video) return;
  if (document.pictureInPictureElement === video) {
    void document.exitPictureInPicture?.().catch(() => {
      /* not in picture-in-picture */
    });
  } else {
    void video.requestPictureInPicture?.().catch(() => {
      /* refused by the user agent */
    });
  }
}

function toggleCaptions(): void {
  if (hasTracks.value) isCaptionsOn.value = !isCaptionsOn.value;
}

function onKey(event: KeyboardEvent): void {
  if (onKeydown(event, { [VideoKey.Fullscreen]: toggleFullscreen, [VideoKey.Captions]: toggleCaptions }))
    bumpControls();
}

/** Hands the focus of the big play button to the frame, right before the button goes. */
watch(isPlaying, () => {
  if (bigPlay.value !== null && bigPlay.value === document.activeElement)
    container.value?.focus({ preventScroll: true });
});

/** Shows the controls, and starts the idle fade again while playing with no control focused. */
function bumpControls(): void {
  isControlsShown.value = true;
  window.clearTimeout(idleTimer);
  if (isPlaying.value && !hasControlFocus.value) {
    idleTimer = window.setTimeout(() => {
      isControlsShown.value = false;
    }, IdleHideMs);
  }
}

onMounted(bumpControls);
watch([isPlaying, hasControlFocus], bumpControls);
onBeforeUnmount(() => window.clearTimeout(idleTimer));

function onMouseLeave(): void {
  if (isPlaying.value && !hasControlFocus.value) isControlsShown.value = false;
}

function onFocusin(event: FocusEvent): void {
  hasControlFocus.value = event.target !== container.value;
}

function onFocusout(event: FocusEvent): void {
  const node = container.value;
  if (!(event.relatedTarget instanceof Node) || !node?.contains(event.relatedTarget)) hasControlFocus.value = false;
}

function onVideoClick(event: MouseEvent): void {
  if (!event.defaultPrevented) togglePlay();
}

function onRangeInput(event: Event): void {
  seekTo(Number((event.target as HTMLInputElement).value));
}

/** Matches the captions to the tracks the new metadata brought. */
function onMetadata(event: Event): void {
  if (!event.defaultPrevented) applyCaptionMode();
}

const { classes, region, media } = useMediaAttrs(
  () => VideoPlayerClass.Root,
  () => locale.t('VideoPlayer.videoPlayer', undefined, 'Video player'),
  handlers,
);

defineExpose({ el });
</script>

<template>
  <div
    ref="container"
    role="region"
    v-bind="region"
    :tabindex="0"
    :class="classes"
    :style="{ aspectRatio: String(props.ratio) }"
    @keydown="onKey"
    @mousemove="bumpControls"
    @mouseleave="onMouseLeave"
    @focusin="onFocusin"
    @focusout="onFocusout"
  >
    <video
      ref="el"
      :src="UrlExtensions.safeResource(src)"
      :poster="UrlExtensions.safeResource(poster)"
      :autoplay="autoPlay"
      :loop="loop"
      :muted="isMuted"
      v-bind="media"
      :class="VideoPlayerClass.Video"
      @loadedmetadata="onMetadata"
      @durationchange="onMetadata"
      @click="onVideoClick"
    >
      <track
        v-for="item in tracks"
        :key="item.src"
        :src="UrlExtensions.safeResource(item.src)"
        :srclang="item.srcLang"
        :label="item.label"
        :kind="item.kind ?? VideoTrackKind.Captions"
        :default="item.default"
        @load="applyCaptionMode"
      />
    </video>

    <!-- Big center play button when paused -->
    <button
      v-if="!isPlaying"
      ref="bigPlay"
      type="button"
      :aria-label="locale.t('VideoPlayer.play', undefined, 'Play')"
      :class="VideoPlayerClass.BigPlay"
      @click="togglePlay"
    >
      <span :class="VideoPlayerClass.BigPlayGlyph">
        <Icon :icon="Play" :size="28" />
      </span>
    </button>

    <!-- Controls bar -->
    <div
      :class="
        cn(
          VideoPlayerClass.Controls,
          isControlsShown ? VideoPlayerClass.ControlsShown : VideoPlayerClass.ControlsHidden,
        )
      "
    >
      <button
        type="button"
        :aria-label="
          locale.t(isPlaying ? 'VideoPlayer.pause' : 'VideoPlayer.play', undefined, isPlaying ? 'Pause' : 'Play')
        "
        :class="VideoPlayerClass.PlayToggle"
        @click="togglePlay"
      >
        <Icon :icon="isPlaying ? Pause : Play" :size="14" />
      </button>
      <span class="text-xs tabular-nums"> {{ formatTimecode(currentTime) }} / {{ formatTimecode(duration) }} </span>
      <input
        type="range"
        role="slider"
        dir="ltr"
        :aria-label="locale.t('VideoPlayer.seek', undefined, 'Seek')"
        :aria-valuetext="formatTimecode(currentTime)"
        :min="0"
        :max="duration || 0"
        step="any"
        :value="currentTime"
        class="flex-1 accent-primary"
        @input="onRangeInput"
      />
      <button
        type="button"
        :aria-label="
          locale.t(isSilent ? 'VideoPlayer.unmute' : 'VideoPlayer.mute', undefined, isSilent ? 'Unmute' : 'Mute')
        "
        :class="VideoPlayerClass.IconButton"
        @click="toggleMute"
      >
        <Icon :icon="isSilent ? VolumeX : Volume2" :size="14" />
      </button>
      <select
        v-model="speed"
        :aria-label="locale.t('VideoPlayer.playbackSpeed', undefined, 'Playback speed')"
        :class="VideoPlayerClass.Speed"
      >
        <option v-for="rate in rates" :key="rate" :value="rate" class="text-foreground">{{ rate }}×</option>
      </select>
      <button
        v-if="hasTracks"
        type="button"
        :aria-label="
          locale.t(
            isCaptionsOn ? 'VideoPlayer.hideCaptions' : 'VideoPlayer.showCaptions',
            undefined,
            isCaptionsOn ? 'Hide captions' : 'Show captions',
          )
        "
        :aria-pressed="isCaptionsOn"
        :class="VideoPlayerClass.IconButton"
        @click="toggleCaptions"
      >
        <Icon :icon="isCaptionsOn ? Captions : CaptionsOff" :size="14" />
      </button>
      <button
        type="button"
        :aria-label="locale.t('VideoPlayer.pictureInPicture', undefined, 'Picture in picture')"
        :class="VideoPlayerClass.IconButton"
        @click="togglePictureInPicture"
      >
        <Icon :icon="PictureInPicture2" :size="14" />
      </button>
      <button
        type="button"
        :aria-label="
          locale.t(
            isFullscreen ? 'VideoPlayer.exitFullscreen' : 'VideoPlayer.enterFullscreen',
            undefined,
            isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen',
          )
        "
        :class="VideoPlayerClass.IconButton"
        @click="toggleFullscreen"
      >
        <Icon :icon="isFullscreen ? Minimize : Maximize" :size="14" />
      </button>
    </div>
  </div>
</template>
