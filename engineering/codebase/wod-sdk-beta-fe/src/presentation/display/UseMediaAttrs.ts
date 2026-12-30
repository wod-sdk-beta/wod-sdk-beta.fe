import type { ClassValue } from 'clsx';
import { computed, mergeProps, useAttrs, type ComputedRef } from 'vue';
import { AriaAttribute } from '../../foundation/dom';
import { useRootAttrs } from '../../foundation/styles';
import type { MediaPlaybackHandlers } from './UseMediaPlayback';

/** @internal The attributes that name the player, kept off the media element, which no reader meets. */
const RegionAttributes = [AriaAttribute.Label, AriaAttribute.LabelledBy, AriaAttribute.DescribedBy] as const;

/** Defines the bindings a media player makes from its fallthrough attributes. */
export interface MediaAttrs {
  /** The classes of the player's box, the caller's merged in. */
  readonly classes: ComputedRef<string>;

  /** The attributes that name the box. */
  readonly region: ComputedRef<Record<string, unknown>>;

  /** Every other attribute and listener, with the player's own native handlers after the caller's. */
  readonly media: ComputedRef<Record<string, unknown>>;
}

/**
 * Splits a player's fallthrough attributes between its box and its media element.
 * @param base - The box's own classes, read reactively.
 * @param name - The box's name where the caller gives none.
 * @param handlers - The player's native listeners.
 */
export function useMediaAttrs(
  base: () => ClassValue,
  name: () => string,
  handlers: Partial<MediaPlaybackHandlers>,
): MediaAttrs {
  const attrs = useAttrs();
  const { classes, rest } = useRootAttrs(base, RegionAttributes);

  const region = computed(() => {
    const named: Record<string, unknown> = { [AriaAttribute.Label]: name() };
    for (const key of RegionAttributes) if (attrs[key] !== undefined) named[key] = attrs[key];
    return named;
  });
  const media = computed(() => mergeProps(rest.value, { ...handlers }));

  return { classes, region, media };
}
