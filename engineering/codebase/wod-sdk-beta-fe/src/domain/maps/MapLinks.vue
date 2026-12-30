<script lang="ts">
import { MapProvider } from './MapProvider';
import type { HTMLAttributes } from 'vue';

/** The side of a mark when `size` is not a positive number (px). */
const DefaultSize = 16;

/** Defines props for the row of map links that opens a place in Yandex Maps and Google Maps. */
export interface MapLinksProps extends /* @vue-ignore */ Omit<HTMLAttributes, 'class' | 'style'> {
  /** The place's name or address, which each map searches. */
  readonly query?: string | null;

  /** The latitude in degrees; counts only with `lng`. */
  readonly lat?: number | null;

  /** The longitude in degrees; counts only with `lat`. */
  readonly lng?: number | null;

  /** The maps in display order, both by default; an unknown or repeated one is skipped. */
  readonly providers?: ReadonlyArray<MapProvider>;

  /** The side of each mark (px), 16 by default; the link adds `0.5rem` of hit area. */
  readonly size?: number;

  /** The BCP 47 tag of the map's interface language, which only Google honors. */
  readonly locale?: string | null;

  /** The Yandex link's name and tooltip; else the locale provider's, else English. */
  readonly yandexLabel?: string;

  /** The Google link's name and tooltip; else the locale provider's, else English. */
  readonly googleLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { ClassValue } from 'clsx';
import { useLocaleDefaults } from '../../foundation/i18n';
import { cn } from '../../foundation/styles';
import MapBrandMark from './MapBrandMark.vue';
import { isMapProvider, MapProviders } from './MapProvider';
import { mapSearchUrl } from './MapSearchUrl';

/** Renders icon links that open a place in each map; nothing when no URL can be built. */
defineOptions({ name: 'MapLinks', inheritAttrs: false });

const componentProps = withDefaults(defineProps<MapLinksProps>(), {
  query: undefined,
  lat: undefined,
  lng: undefined,
  providers: () => MapProviders,
  size: DefaultSize,
  locale: undefined,
  yandexLabel: undefined,
  googleLabel: undefined,
});
const props = useLocaleDefaults(componentProps, 'MapLinks', {
  yandexLabel: 'Open in Yandex Maps',
  googleLabel: 'Open in Google Maps',
});

const attrs = useAttrs();

// `z-20` lifts the row over a card's stretched link.
const RowClass = 'relative z-20 inline-flex items-center gap-0.5 align-middle';

// The hit area is the mark plus `p-1` on each side, 24px at the default size.
const LinkClass =
  'group/map-link inline-grid place-items-center rounded-sm p-1 text-inherit ' +
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring';

// Two marks share a cell and swap by opacity, so the muted one stays tied to the text color.
const RestMarkClass =
  'col-start-1 row-start-1 opacity-60 motion-safe:transition-opacity motion-safe:duration-150 ' +
  'group-hover/map-link:opacity-0 group-active/map-link:opacity-0 group-focus-visible/map-link:opacity-0';
const ColorMarkClass =
  'col-start-1 row-start-1 opacity-0 motion-safe:transition-opacity motion-safe:duration-150 ' +
  'group-hover/map-link:opacity-100 group-active/map-link:opacity-100 group-focus-visible/map-link:opacity-100';

const classes = computed(() => cn(RowClass, attrs.class as ClassValue));

/** Every attribute but `class`, which `cn` applies above. */
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

const markSize = computed(() => (Number.isFinite(props.size) && props.size > 0 ? props.size : DefaultSize));

/** The known providers once each, in the caller's order, with their URL and name. */
const links = computed(() => {
  const names: Record<MapProvider, string> = {
    [MapProvider.Yandex]: props.yandexLabel,
    [MapProvider.Google]: props.googleLabel,
  };
  const seen = new Set<MapProvider>();
  const result: Array<{ provider: MapProvider; href: string; label: string }> = [];
  for (const provider of props.providers) {
    if (!isMapProvider(provider) || seen.has(provider)) continue;
    seen.add(provider);
    const href = mapSearchUrl(provider, {
      query: props.query,
      lat: props.lat,
      lng: props.lng,
      locale: props.locale,
    });
    if (href !== undefined) result.push({ provider, href, label: names[provider] });
  }
  return result;
});
</script>

<template>
  <span v-if="links.length > 0" v-bind="rest" data-map-links :class="classes" @click.stop @auxclick.stop>
    <a
      v-for="link in links"
      :key="link.provider"
      :href="link.href"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="link.label"
      :title="link.label"
      :data-map-provider="link.provider"
      :class="LinkClass"
    >
      <MapBrandMark :provider="link.provider" :size="markSize" is-monochrome :class="RestMarkClass" />
      <MapBrandMark :provider="link.provider" :size="markSize" :class="ColorMarkClass" />
    </a>
  </span>
</template>
