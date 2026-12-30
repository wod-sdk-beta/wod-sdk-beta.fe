import { computed, onMounted, ref, watch, type Ref, type ShallowRef } from 'vue';
import { Key } from '../../foundation/dom';
import { NumberExtensions } from '../../foundation/numbers/NumberExtensions';

/** @internal The playback rates every media player offers. */
const PlaybackRates: ReadonlyArray<number> = [0.5, 0.75, 1, 1.25, 1.5, 2];

/** @internal How far an arrow key seeks, in seconds. */
const SeekStepSeconds = 5;

/** @internal How far an arrow key moves the volume, in its 0..1 range. */
const VolumeStep = 0.1;

/** @internal The letter that mutes, matched in either case. */
const MuteKey = 'm';

/** Defines what a player hands `useMediaPlayback`. */
export interface MediaPlaybackOptions {
  /** The source, watched so a new one starts from a clean state. */
  readonly src: () => string;

  /** The initial volume in 0..1. */
  readonly defaultVolume: number;

  /** The initial playback rate. */
  readonly defaultPlaybackRate: number;

  /** The initial muted state. */
  readonly isMuted?: boolean;

  /** Fires when playback starts. */
  readonly onPlay?: () => void;

  /** Fires when playback pauses. */
  readonly onPause?: () => void;

  /** Fires when the position advances, with the position and the duration in seconds. */
  readonly onTimeUpdate?: (time: number, duration: number) => void;

  /** Fires when playback reaches the end. */
  readonly onEnded?: () => void;
}

/** Defines the native media listeners a player binds after the caller's own; a prevented default skips one. */
export interface MediaPlaybackHandlers {
  readonly onPlay: (event: Event) => void;
  readonly onPause: (event: Event) => void;
  readonly onTimeupdate: (event: Event) => void;
  readonly onLoadedmetadata: (event: Event) => void;
  readonly onDurationchange: (event: Event) => void;
  readonly onEmptied: (event: Event) => void;
  readonly onEnded: (event: Event) => void;
}

/** Defines the playback state and commands of one native media element. */
export interface MediaPlayback {
  readonly isPlaying: Readonly<Ref<boolean>>;
  readonly currentTime: Readonly<Ref<number>>;
  /** The length in seconds; `0` while unknown or live. */
  readonly duration: Readonly<Ref<number>>;
  readonly isMuted: Readonly<Ref<boolean>>;
  /** Whether nothing is heard: muted, or at volume zero. */
  readonly isSilent: Readonly<Ref<boolean>>;
  readonly speed: Ref<number>;
  /** The rates to offer, the starting one among them. */
  readonly rates: ReadonlyArray<number>;
  readonly togglePlay: () => void;
  /** Mutes, or makes a silent player heard again at the last volume it had. */
  readonly toggleMute: () => void;
  readonly seekTo: (seconds: number) => void;
  /** Runs the command of a key aimed at the player's own box, with its extra letters; returns whether it took it. */
  readonly onKeydown: (event: KeyboardEvent, letters?: Readonly<Record<string, () => void>>) => boolean;
  readonly handlers: MediaPlaybackHandlers;
}

/** Manages the state, settings, keys and native events of one `<audio>` or `<video>`. */
export function useMediaPlayback(
  el: Readonly<ShallowRef<HTMLMediaElement | null>>,
  options: MediaPlaybackOptions,
): MediaPlayback {
  const isPlaying = ref(false);
  const currentTime = ref(0);
  const duration = ref(0);
  const volume = ref(
    Number.isFinite(options.defaultVolume) ? NumberExtensions.clampFraction(options.defaultVolume) : 1,
  );
  const isMuted = ref(options.isMuted ?? false);
  const isSilent = computed(() => isMuted.value || volume.value === 0);
  /** The volume to come back to from zero. */
  let heardVolume = volume.value || 1;
  const speed = ref(
    Number.isFinite(options.defaultPlaybackRate) && options.defaultPlaybackRate > 0 ? options.defaultPlaybackRate : 1,
  );
  const rates = [...new Set([...PlaybackRates, speed.value])].sort((a, b) => a - b);

  /** Pushes the volume, the muted state and the rate onto the element. */
  function applySettings(): void {
    const media = el.value;
    if (!media) return;
    media.volume = volume.value;
    media.muted = isMuted.value;
    try {
      media.playbackRate = speed.value;
    } catch {
      // Rate support varies by media engine; keep a valid native default.
      speed.value = 1;
      media.playbackRate = 1;
    }
  }

  /** Drops the progress of the source that is gone. */
  function reset(): void {
    isPlaying.value = false;
    currentTime.value = 0;
    duration.value = 0;
  }

  function readDuration(): void {
    const media = el.value;
    if (media) duration.value = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 0;
  }

  /** Reads what the media reached before it had listeners, as on a hydrated page. */
  function readProgress(): void {
    const media = el.value;
    if (!media) return;
    isPlaying.value = !media.paused && !media.ended;
    currentTime.value = media.currentTime;
    readDuration();
  }

  function togglePlay(): void {
    const media = el.value;
    if (!media) return;
    if (!media.paused) media.pause();
    else {
      media.play().catch(() => {
        /* autoplay rejection */
      });
    }
  }

  function seekTo(seconds: number): void {
    const media = el.value;
    if (!media || !Number.isFinite(seconds)) return;
    media.currentTime = NumberExtensions.clamp(seconds, 0, media.duration || 0);
  }

  /** Seeks from the media's own position; `currentTime` follows it a quarter of a second late. */
  function seekBy(seconds: number): void {
    if (el.value) seekTo(el.value.currentTime + seconds);
  }

  /** Steps the volume on whole tenths, so ten steps down reach a true zero. */
  function stepVolume(step: number): void {
    volume.value = NumberExtensions.clampFraction(NumberExtensions.round(volume.value + step, 2));
    if (volume.value > 0) heardVolume = volume.value;
  }

  function toggleMute(): void {
    isMuted.value = !isSilent.value;
    if (!isMuted.value && volume.value === 0) volume.value = heardVolume;
  }

  const commands = new Map<string, () => void>([
    [Key.Space, togglePlay],
    [Key.ArrowRight, () => seekBy(SeekStepSeconds)],
    [Key.ArrowLeft, () => seekBy(-SeekStepSeconds)],
    [Key.ArrowUp, () => stepVolume(VolumeStep)],
    [Key.ArrowDown, () => stepVolume(-VolumeStep)],
    [MuteKey, toggleMute],
  ]);

  function onKeydown(event: KeyboardEvent, letters: Readonly<Record<string, () => void>> = {}): boolean {
    // Keys of the inner controls stay theirs, and a modified key stays the browser's.
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return false;
    const letter = event.key.toLowerCase();
    const run = commands.get(event.key) ?? commands.get(letter) ?? letters[letter];
    if (!run) return false;
    event.preventDefault();
    run();
    return true;
  }

  const unlessPrevented =
    (run: () => void) =>
    (event: Event): void => {
      if (!event.defaultPrevented) run();
    };

  const handlers: MediaPlaybackHandlers = {
    onPlay: unlessPrevented(() => {
      isPlaying.value = true;
      options.onPlay?.();
    }),
    onPause: unlessPrevented(() => {
      isPlaying.value = false;
      options.onPause?.();
    }),
    onTimeupdate: unlessPrevented(() => {
      const media = el.value;
      if (!media) return;
      currentTime.value = media.currentTime;
      options.onTimeUpdate?.(media.currentTime, media.duration);
    }),
    // A new source puts the element's rate back, so the chosen settings go on again.
    onLoadedmetadata: unlessPrevented(() => {
      readDuration();
      applySettings();
    }),
    onDurationchange: unlessPrevented(readDuration),
    onEmptied: unlessPrevented(reset),
    onEnded: unlessPrevented(() => {
      isPlaying.value = false;
      options.onEnded?.();
    }),
  };

  onMounted(() => {
    applySettings();
    readProgress();
  });
  watch([volume, isMuted, speed], applySettings, { flush: 'post' });
  watch(options.src, reset, { flush: 'post' });

  return {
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
  };
}
