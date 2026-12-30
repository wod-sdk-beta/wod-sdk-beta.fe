import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import AudioPlayer from '@src/presentation/display/audioPlayer/AudioPlayer.vue';
import VideoPlayer from '@src/presentation/display/videoPlayer/VideoPlayer.vue';
import { settle } from '../../../support/Async';

const Players = [
  ['audio', AudioPlayer, 'audio'],
  ['video', VideoPlayer, 'video'],
] as const;

/** The native element a player wraps. */
const mediaOf = (wrapper: VueWrapper, selector: string): HTMLMediaElement =>
  wrapper.get(selector).element as HTMLMediaElement;

/** Sends a key to the player's own box and returns the event, to read whether it was taken. */
function press(wrapper: VueWrapper, key: string, modifiers: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
  wrapper.element.dispatchEvent(event);
  return event;
}

describe.each(Players)('%s player state', (_label, component, selector) => {
  it('waits for actual autoplay and clears stale progress on source changes', async () => {
    const wrapper = mount(component, {
      props: { src: '/first.mp3', autoPlay: true, defaultVolume: 5, defaultPlaybackRate: NaN },
    });
    expect(wrapper.find('button[aria-label="Pause"]').exists()).toBe(false);
    const media = mediaOf(wrapper, selector);
    expect(media.volume).toBe(1);
    expect(media.playbackRate).toBe(1);
    Object.defineProperty(media, 'duration', { value: 120, configurable: true });
    media.currentTime = 30;
    await wrapper.get(selector).trigger('loadedmetadata');
    await wrapper.get(selector).trigger('timeupdate');
    await wrapper.get(selector).trigger('play');
    expect(wrapper.find('button[aria-label="Pause"]').exists()).toBe(true);
    expect(wrapper.get('input[type="range"]').attributes('max')).toBe('120');
    await wrapper.setProps({ src: '/second.mp3' });
    expect(wrapper.find('button[aria-label="Pause"]').exists()).toBe(false);
    expect(wrapper.get('input[type="range"]').attributes('max')).toBe('0');
    expect(wrapper.get('input[type="range"]').attributes('aria-valuetext')).toBe('0:00');
    Object.defineProperty(media, 'duration', { value: Infinity, configurable: true });
    await wrapper.get(selector).trigger('durationchange');
    expect(wrapper.get('input[type="range"]').attributes('max')).toBe('0');
  });

  it('leaves its state alone when the caller prevents a native event', async () => {
    const wrapper = mount(component, {
      props: { src: '/a.mp3' },
      attrs: { onLoadedmetadata: (event: Event) => event.preventDefault() },
    });
    const media = mediaOf(wrapper, selector);
    Object.defineProperty(media, 'duration', { value: 90, configurable: true });
    await settle();
    media.dispatchEvent(new Event('loadedmetadata', { cancelable: true }));
    await nextTick();
    expect(wrapper.get('input[type="range"]').attributes('max')).toBe('0');
  });

  it('pushes the chosen rate again once a new source has loaded its metadata', async () => {
    const wrapper = mount(component, { props: { src: '/a.mp3', defaultPlaybackRate: 1.5 } });
    const media = mediaOf(wrapper, selector);
    // The platform's load algorithm puts the rate back on a new source.
    media.playbackRate = 1;
    await wrapper.get(selector).trigger('loadedmetadata');
    expect(media.playbackRate).toBe(1.5);
  });

  it('drives the media from the keys of the focused player', async () => {
    const wrapper = mount(component, { props: { src: '/a.mp3' } });
    const media = mediaOf(wrapper, selector);
    const play = vi.spyOn(media, 'play').mockResolvedValue(undefined);
    Object.defineProperty(media, 'duration', { value: 100, configurable: true });
    media.currentTime = 20;
    await wrapper.get(selector).trigger('loadedmetadata');
    await wrapper.get(selector).trigger('timeupdate');

    expect(press(wrapper, ' ').defaultPrevented).toBe(true);
    expect(play).toHaveBeenCalledOnce();
    // A held key comes faster than `timeupdate`, so each step counts from where the media is.
    press(wrapper, 'ArrowRight');
    press(wrapper, 'ArrowRight');
    expect(media.currentTime).toBe(30);
    press(wrapper, 'ArrowLeft');
    expect(media.currentTime).toBe(25);
    press(wrapper, 'ArrowDown');
    await nextTick();
    expect(media.volume).toBeCloseTo(0.9);
    press(wrapper, 'ArrowUp');
    press(wrapper, 'ArrowUp');
    await nextTick();
    expect(media.volume).toBe(1);
    press(wrapper, 'M');
    await nextTick();
    expect(media.muted).toBe(true);
    expect(press(wrapper, 'x').defaultPrevented).toBe(false);
    // The scrubber agrees with those arrows in a right-to-left page.
    expect(wrapper.get('input[type="range"]').attributes('dir')).toBe('ltr');
  });

  it('is silent after ten steps down, and unmuting brings back the last volume heard', async () => {
    const wrapper = mount(component, { props: { src: '/a.mp3' } });
    const media = mediaOf(wrapper, selector);
    await settle();
    for (let step = 0; step < 10; step += 1) press(wrapper, 'ArrowDown');
    await nextTick();
    expect(media.volume).toBe(0);
    await wrapper.get('button[aria-label="Unmute"]').trigger('click');
    expect(media.muted).toBe(false);
    expect(media.volume).toBeCloseTo(0.1);
    await wrapper.get('button[aria-label="Mute"]').trigger('click');
    expect(media.muted).toBe(true);
    expect(media.volume).toBeCloseTo(0.1);
  });

  it('reads what the media reached before the player was hydrated', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'duration', 'get').mockReturnValue(90);
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockReturnValue(false);
    const wrapper = mount(component, { props: { src: '/a.mp3' } });
    await nextTick();
    expect(wrapper.get('input[type="range"]').attributes('max')).toBe('90');
    expect(wrapper.find('button[aria-label="Pause"]').exists()).toBe(true);
  });

  it('offers a starting rate the list does not have', () => {
    const picker = (props: Record<string, unknown>): HTMLSelectElement =>
      mount(component, { props: { src: '/a.mp3', ...props } }).get('select').element;
    expect(picker({ defaultPlaybackRate: 1.1 }).selectedOptions[0]?.textContent).toBe('1.1×');
    expect(picker({ defaultPlaybackRate: 1.1 }).options).toHaveLength(7);
    expect(picker({ defaultPlaybackRate: 1.5 }).options).toHaveLength(6);
  });

  it('gives the caller name to the region a reader meets, not to the hidden media', () => {
    const wrapper = mount(component, {
      props: { src: '/a.mp3' },
      attrs: { 'aria-label': 'Interview', 'aria-describedby': 'notes', id: 'take' },
    });
    expect(wrapper.get('[role="region"]').attributes('aria-label')).toBe('Interview');
    expect(wrapper.get('[role="region"]').attributes('aria-describedby')).toBe('notes');
    expect(wrapper.get(selector).attributes('aria-label')).toBeUndefined();
    expect(wrapper.get(selector).attributes('id')).toBe('take');
  });

  it('leaves a key pressed with a modifier to the browser', () => {
    const wrapper = mount(component, { props: { src: '/a.mp3' } });
    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      expect(press(wrapper, 'ArrowLeft', modifier).defaultPrevented).toBe(false);
      expect(press(wrapper, 'm', modifier).defaultPrevented).toBe(false);
    }
  });
});

describe('AudioPlayer emits', () => {
  it('reports play, pause, time and end', async () => {
    const wrapper = mount(AudioPlayer, { props: { src: '/a.mp3' } });
    const media = mediaOf(wrapper, 'audio');
    Object.defineProperty(media, 'duration', { value: 100, configurable: true });
    media.currentTime = 7;
    for (const event of ['play', 'timeupdate', 'pause', 'ended']) await wrapper.get('audio').trigger(event);
    expect(wrapper.emitted('play')).toHaveLength(1);
    expect(wrapper.emitted('time-update')).toEqual([[7, 100]]);
    expect(wrapper.emitted('pause')).toHaveLength(1);
    expect(wrapper.emitted('ended')).toHaveLength(1);
  });
});

describe('AudioPlayer waveform', () => {
  it('names the scrubber and reads its time, as the plain range does', async () => {
    const wrapper = mount(AudioPlayer, { props: { src: '/a.mp3', peaks: [0.2, 0.9] } });
    const media = mediaOf(wrapper, 'audio');
    Object.defineProperty(media, 'duration', { value: 100, configurable: true });
    media.currentTime = 65;
    await wrapper.get('audio').trigger('loadedmetadata');
    await wrapper.get('audio').trigger('timeupdate');
    const scrubber = wrapper.get('[role="slider"]');
    expect(scrubber.attributes('aria-label')).toBe('Seek');
    expect(scrubber.attributes('aria-valuetext')).toBe('1:05');
    await scrubber.trigger('keydown', { key: 'Home' });
    expect(media.currentTime).toBe(0);
  });
});

describe('VideoPlayer', () => {
  /** Whether the controls bar shows, which only its opacity tells. */
  const isBarShown = (wrapper: VueWrapper): boolean =>
    wrapper.get('input[type="range"]').element.parentElement!.classList.contains('opacity-100');

  it('fades the controls while the frame itself holds the focus, and a key brings them back', async () => {
    vi.useFakeTimers();
    const wrapper = mount(VideoPlayer, { props: { src: '/movie.mp4' }, attachTo: document.body });
    vi.advanceTimersByTime(1);
    (wrapper.element as HTMLElement).focus();
    await wrapper.get('video').trigger('play');
    vi.advanceTimersByTime(3000);
    await nextTick();
    expect(isBarShown(wrapper)).toBe(false);
    press(wrapper, 'ArrowRight');
    await nextTick();
    expect(isBarShown(wrapper)).toBe(true);
    vi.advanceTimersByTime(3000);
    await nextTick();
    expect(isBarShown(wrapper)).toBe(false);
  });

  it('hands the focus of the big play button to the frame when playing removes it', async () => {
    const wrapper = mount(VideoPlayer, { props: { src: '/movie.mp4' }, attachTo: document.body });
    const play = wrapper.get<HTMLButtonElement>('button[aria-label="Play"]');
    play.element.focus();
    await wrapper.get('video').trigger('play');
    expect(play.element.isConnected).toBe(false);
    expect(document.activeElement).toBe(wrapper.element);
  });

  it('keeps controls visible while a keyboard action owns focus', async () => {
    const wrapper = mount(VideoPlayer, { props: { src: '/movie.mp4' } });
    await wrapper.get('video').trigger('play');
    const button = wrapper.get('button[aria-label="Pause"]');
    await button.trigger('focusin');
    await wrapper.trigger('mouseleave');
    expect(button.element.parentElement?.classList.contains('opacity-100')).toBe(true);
    await button.trigger('focusout');
    await wrapper.trigger('mouseleave');
    expect(button.element.parentElement?.classList.contains('opacity-0')).toBe(true);
  });

  it('locks its frame to `ratio`, 16 / 9 unless given', () => {
    const wide = mount(VideoPlayer, { props: { src: '/movie.mp4' } });
    expect(wide.attributes('style')).toContain('aspect-ratio: 1.7777');
    const classic = mount(VideoPlayer, { props: { src: '/movie.mp4', ratio: 4 / 3 } });
    expect(classic.attributes('style')).toContain('aspect-ratio: 1.3333');
  });

  it('toggles one subtitle language without taking ownership of metadata or chapter tracks', async () => {
    const wrapper = mount(VideoPlayer, {
      props: {
        src: '/movie.mp4',
        tracks: [
          { src: '/en.vtt', srcLang: 'en', label: 'English' },
          { src: '/fr.vtt', srcLang: 'fr', label: 'French', default: true },
        ],
      },
    });
    const english = { kind: 'captions', language: 'en', label: 'English', mode: 'disabled' };
    const french = { kind: 'subtitles', language: 'fr', label: 'French', mode: 'disabled' };
    const metadata = { kind: 'metadata', mode: 'hidden' };
    const chapters = { kind: 'chapters', mode: 'disabled' };
    Object.defineProperty(wrapper.get('video').element, 'textTracks', {
      value: [english, french, metadata, chapters],
      configurable: true,
    });
    await wrapper.get('video').trigger('loadedmetadata');
    expect([english.mode, french.mode, metadata.mode, chapters.mode]).toEqual([
      'hidden',
      'showing',
      'hidden',
      'disabled',
    ]);
    await wrapper.get('button[aria-label="Hide captions"]').trigger('click');
    expect([english.mode, french.mode, metadata.mode, chapters.mode]).toEqual([
      'hidden',
      'hidden',
      'hidden',
      'disabled',
    ]);
  });

  it('enters and leaves picture-in-picture for its own video', async () => {
    const wrapper = mount(VideoPlayer, { props: { src: '/movie.mp4' } });
    const video = wrapper.get('video').element;
    const request = vi.fn(async () => undefined);
    const exit = vi.fn(async () => undefined);
    Object.defineProperty(video, 'requestPictureInPicture', { value: request, configurable: true });
    Object.defineProperty(document, 'exitPictureInPicture', { value: exit, configurable: true });
    const button = wrapper.get('button[aria-label="Picture in picture"]');
    await button.trigger('click');
    expect(request).toHaveBeenCalledOnce();
    Object.defineProperty(document, 'pictureInPictureElement', { value: video, configurable: true });
    await button.trigger('click');
    expect(exit).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledOnce();
    Reflect.deleteProperty(document, 'pictureInPictureElement');
    Reflect.deleteProperty(document, 'exitPictureInPicture');
  });

  it('does not exit fullscreen owned by another element', async () => {
    const wrapper = mount(VideoPlayer, { props: { src: '/movie.mp4' } });
    const exit = vi.fn(async () => undefined);
    const request = vi.fn(async () => undefined);
    Object.defineProperty(document, 'fullscreenElement', { value: document.createElement('div'), configurable: true });
    Object.defineProperty(document, 'exitFullscreen', { value: exit, configurable: true });
    Object.defineProperty(wrapper.element, 'requestFullscreen', { value: request, configurable: true });
    await wrapper.get('button[aria-label="Enter fullscreen"]').trigger('click');
    await nextTick();
    expect(request).toHaveBeenCalledOnce();
    expect(exit).not.toHaveBeenCalled();
    Reflect.deleteProperty(document, 'fullscreenElement');
    Reflect.deleteProperty(document, 'exitFullscreen');
  });
});
