<script lang="ts">
import type { NativeAudioAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the audio player. */
export interface AudioPlayerProps extends /* @vue-ignore */ Omit<
  NativeAudioAttributes,
  'autoplay' | 'onEnded' | 'onPause' | 'onPlay'
> {
  /** The audio source URL. */
  readonly src: string;

  /** The pre-computed per-bin amplitudes, which swap the range scrubber for an `AudioWaveformPreview`. */
  readonly peaks?: ReadonlyArray<number>;

  /** The autoplay state, forwarded to the native `<audio>`. */
  readonly autoPlay?: boolean;

  /** The loop state, forwarded to the native `<audio>`. */
  readonly loop?: boolean;

  /** The initial volume in 0..1. Default `1`. */
  readonly defaultVolume?: number;

  /** The initial playback rate. Default `1`. */
  readonly defaultPlaybackRate?: number;

  /** The dense layout. Default `false`. */
  readonly isCompact?: boolean;
}

/** @internal The least width of a time readout, so the scrubber does not move as the digits change. */
const TimeStyle = { minWidth: '3.5rem' } as const;

/** @internal The duration readout, end-aligned against the controls. */
const DurationStyle = { minWidth: '3.5rem', textAlign: 'end' } as const;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Pause, Play, Volume2, VolumeX } from 'lucide-vue-next';
import { UrlExtensions } from '../../../foundation/dom';
import { formatTimecode } from '../../../foundation/formatters';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { cn } from '../../../foundation/styles';
import { AudioWaveformPreview } from '../audioWaveformPreview';
import { useMediaAttrs } from '../UseMediaAttrs';
import { useMediaPlayback } from '../UseMediaPlayback';
import { AudioPlayerClass } from './AudioPlayer.variants';

/** Renders play, scrubber, volume and speed over a native `<audio>`; `peaks` turn the scrubber into a waveform. */
defineOptions({ name: 'AudioPlayer', inheritAttrs: false });

const props = withDefaults(defineProps<AudioPlayerProps>(), {
  peaks: undefined,
  autoPlay: undefined,
  loop: undefined,
  defaultVolume: 1,
  defaultPlaybackRate: 1,
  isCompact: undefined,
});

const emit = defineEmits<{
  /** Fires when playback starts. */
  play: [];
  /** Fires when playback pauses. */
  pause: [];
  /** Fires when playback time advances, with the current time and the total duration. */
  'time-update': [time: number, duration: number];
  /** Fires when playback reaches the end. */
  ended: [];
}>();

const locale = useLocale();
/** The native `<audio>`. */
const el = useTemplateRef<HTMLAudioElement>('el');

const {
  isPlaying,
  currentTime,
  duration,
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
  onPlay: () => emit('play'),
  onPause: () => emit('pause'),
  onTimeUpdate: (time, length) => emit('time-update', time, length),
  onEnded: () => emit('ended'),
});

const { classes, region, media } = useMediaAttrs(
  () => [AudioPlayerClass.Root, props.isCompact && AudioPlayerClass.Compact],
  () => locale.t('AudioPlayer.audioPlayer', undefined, 'Audio player'),
  handlers,
);

const progress = computed(() => (duration.value > 0 ? currentTime.value / duration.value : 0));

function seekProgress(fraction: number): void {
  if (duration.value > 0) seekTo(fraction * duration.value);
}

function onRangeInput(event: Event): void {
  seekTo(Number((event.target as HTMLInputElement).value));
}

defineExpose({ el });
</script>

<template>
  <div
    role="region"
    v-bind="region"
    :tabindex="0"
    :data-playing="isPlaying || undefined"
    :class="classes"
    @keydown="onKeydown"
  >
    <audio ref="el" :src="UrlExtensions.safeResource(src)" :autoplay="autoPlay" :loop="loop" v-bind="media" />
    <button
      type="button"
      :aria-label="
        locale.t(isPlaying ? 'AudioPlayer.pause' : 'AudioPlayer.play', undefined, isPlaying ? 'Pause' : 'Play')
      "
      :class="
        cn(
          AudioPlayerClass.PlayToggle,
          isCompact ? AudioPlayerClass.PlayToggleCompact : AudioPlayerClass.PlayToggleRegular,
        )
      "
      @click="togglePlay"
    >
      <Icon :icon="isPlaying ? Pause : Play" :size="isCompact ? 12 : 14" />
    </button>
    <span :class="AudioPlayerClass.Time" :style="TimeStyle">{{ formatTimecode(currentTime) }}</span>
    <div class="flex-1">
      <AudioWaveformPreview
        v-if="peaks"
        :aria-label="locale.t('AudioPlayer.seek', undefined, 'Seek')"
        :aria-valuetext="formatTimecode(currentTime)"
        :peaks="peaks"
        :progress="progress"
        @seek="seekProgress"
        :width="isCompact ? 200 : 320"
        :height="isCompact ? 32 : 40"
      />
      <input
        v-else
        type="range"
        role="slider"
        dir="ltr"
        :aria-label="locale.t('AudioPlayer.seek', undefined, 'Seek')"
        :aria-valuetext="formatTimecode(currentTime)"
        :min="0"
        :max="duration || 0"
        step="any"
        :value="currentTime"
        class="w-full accent-primary"
        @input="onRangeInput"
      />
    </div>
    <span :class="AudioPlayerClass.Time" :style="DurationStyle">{{ formatTimecode(duration) }}</span>
    <button
      type="button"
      :aria-label="
        locale.t(isSilent ? 'AudioPlayer.unmute' : 'AudioPlayer.mute', undefined, isSilent ? 'Unmute' : 'Mute')
      "
      :class="AudioPlayerClass.Mute"
      @click="toggleMute"
    >
      <Icon :icon="isSilent ? VolumeX : Volume2" :size="14" />
    </button>
    <select
      v-model="speed"
      :aria-label="locale.t('AudioPlayer.playbackSpeed', undefined, 'Playback speed')"
      :class="AudioPlayerClass.Speed"
    >
      <option v-for="rate in rates" :key="rate" :value="rate">{{ rate }}×</option>
    </select>
  </div>
</template>
