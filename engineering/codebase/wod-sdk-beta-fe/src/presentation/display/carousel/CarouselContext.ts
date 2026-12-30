import { inject, type InjectionKey } from 'vue';
import type { CarouselControls, CarouselNavVariant } from './Carousel.variants';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines what `Carousel` shares with its parts; every state member is a live getter, so never destructure. */
export interface CarouselContextValue {
  /** The index of the slide on screen. */
  readonly index: number;
  /** Moves to a slide, clamped or wrapped per `canLoop`. */
  readonly setIndex: (index: number) => void;
  /** The slide count. */
  readonly count: number;
  /** Publishes the number of rendered slides, which an explicit `slideCount` outranks. */
  readonly setCount: (count: number) => void;
  /** The wrap-around state. */
  readonly canLoop: boolean;
  /** Moves one slide back. */
  readonly prev: () => void;
  /** Moves one slide forward. */
  readonly next: () => void;
  /** The auto-play pause state, set by the reader, hover or focus. */
  readonly isPaused: boolean;
  /** Sets the reader's pause. */
  readonly setPaused: (isPaused: boolean) => void;
  /** The auto-play interval in ms, when enabled. */
  readonly autoPlayMs: number | undefined;
  /** Whether the slides advance by themselves right now: auto-play on, nothing pausing it, and a slide to go to. */
  readonly isRotating: boolean;
  /** When the arrows show. */
  readonly controls: CarouselControls;
}

export const CarouselKey: InjectionKey<CarouselContextValue> = Symbol('wod.carousel');

/** Provides access to the enclosing carousel. */
export function useCarouselContext(): CarouselContextValue {
  const context = inject(CarouselKey, null);
  if (!context) throw new Error('Carousel.* must be used inside <Carousel>');
  return context;
}

/** Defines the props `CarouselPrev` and `CarouselNext` share. */
export interface CarouselNavButtonProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The arrow's surface; `glass` reads over a photo. Default `surface`. */
  readonly variant?: CarouselNavVariant;
}
