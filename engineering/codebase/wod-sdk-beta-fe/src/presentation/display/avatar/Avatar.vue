<script lang="ts">
import type { Shape } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';
/* Value imports: the one binding serves as both the prop type and the runtime enum of the auto-colour guard. */
import {
  AvatarAutoColorClass,
  AvatarBackground,
  AvatarHues,
  AvatarSize,
  AvatarTone,
  avatarVariants,
  type AvatarVariants,
} from './Avatar.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** @internal Picks the hue of a name, the same one for the same name. */
function pickHue(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index++) {
    hash = (hash * 31 + name.charCodeAt(index)) | 0;
  }
  return AvatarHues[Math.abs(hash) % AvatarHues.length]!;
}

/** @internal The first character of a word by code point: `[0]` would split an astral character. */
function firstCharacter(word: string | undefined): string {
  return word ? (Array.from(word)[0] ?? '') : '';
}

/** @internal The first characters of the first and last words. */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = firstCharacter(parts[0]);
  const last = parts.length > 1 ? firstCharacter(parts[parts.length - 1]) : '';
  return (first + last).toUpperCase();
}

/** Defines props for the avatar. */
export interface AvatarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The silhouette. */
  readonly shape?: Extract<Shape, typeof Shape.Circle | typeof Shape.Square>;

  /** The tone palette (`none` cedes color to the auto colour). */
  readonly tone?: AvatarTone;

  /** The background fill style. */
  readonly background?: AvatarBackground;

  /** The focus or emphasis ring tone. */
  readonly ringTone?: AvatarTone;

  /** Pulses the tile and hides its content; defaults to the nearest `DataRegion` first load. */
  readonly isLoading?: boolean;

  /** The image source; falls back to the initials or the `fallback` on error. */
  readonly src?: string;

  /** The person or entity name, the source of the initials when there is no image. */
  readonly name?: string;

  /** The custom fallback, over the initials. Rich content goes through the `fallback` slot. */
  readonly fallback?: string | number;

  /** The alt text of the image; defaults to `name`. */
  readonly alt?: string;

  /** Tints the tile by a hue picked from `name`; a non-neutral `tone` or a gradient `background` wins. */
  readonly canAutoColor?: boolean;

  /** The size step. Default `md` through the variants. */
  readonly size?: AvatarSize;
}

/* Compile-time lock: the hand-written `isLoading` prop equals the variant key. */
const _assertAvatarLoading: AssertExact<
  NonNullable<AvatarProps['isLoading']>,
  NonNullable<AvatarVariants['isLoading']>
> = true;
void _assertAvatarLoading;
</script>

<script setup lang="ts">
import { computed, normalizeStyle, ref, useAttrs, useTemplateRef, watch } from 'vue';
import { dataAttr, UrlExtensions } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';

/** Renders an avatar image that falls back to initials, with tone, ring, auto colour and loading skeleton. */
defineOptions({ name: 'Avatar', inheritAttrs: false });

defineSlots<{
  /** The custom fallback content, over the `fallback` prop and the initials. */
  fallback?(): unknown;
}>();

/* `isLoading` and `canAutoColor` default to `undefined`, not `false`: the variants take the tri-state. */
const props = withDefaults(defineProps<AvatarProps>(), {
  name: '',
  isLoading: undefined,
  canAutoColor: undefined,
});

const attrs = useAttrs();
const el = useTemplateRef<HTMLSpanElement>('el');

const errored = ref(false);

/* A new src deserves a fresh load attempt. */
watch(
  () => props.src,
  () => {
    errored.value = false;
  },
);

/* An absent `isLoading` follows the nearest `DataRegion` first load; an explicit one wins either way. */
const skeleton = useSkeletonState(() => props.isLoading);
const loading = computed(() => skeleton.isSkeleton.value);

/** The image address, kept only for a scheme an image may load: anything else falls back to the initials. */
const safeSrc = computed(() => UrlExtensions.safeResource(props.src));
const showImage = computed(() => Boolean(safeSrc.value) && !errored.value && !loading.value);

/* The auto colour needs a name; an explicit non-neutral tone or a gradient wins. */
const hue = computed(() =>
  props.canAutoColor &&
  props.name &&
  props.background !== AvatarBackground.Gradient &&
  (props.tone === undefined || props.tone === AvatarTone.Neutral)
    ? pickHue(props.name)
    : undefined,
);

/* The auto colour suppresses the tone variant, so its theme classes do not compete in the cascade. */
const { classes, rest } = useRootAttrs(
  () => [
    avatarVariants({
      size: props.size,
      shape: props.shape,
      tone: hue.value === undefined ? props.tone : AvatarTone.None,
      background: props.background,
      ringTone: props.ringTone,
      isLoading: loading.value,
    }),
    hue.value !== undefined && AvatarAutoColorClass,
  ],
  ['style'],
);

/** The hue first, so a caller's `style` wins. */
const styles = computed(() =>
  normalizeStyle([hue.value === undefined ? undefined : { '--avatar-hue': hue.value }, attrs.style]),
);

const initials = computed(() => getInitials(props.name));

/* Initials are not a name, so without an image the tile speaks as one image; an empty `alt` marks it decorative. */
const fallbackName = computed(() => (props.alt === '' ? undefined : (props.alt ?? (props.name || undefined))));
const isDecorative = computed(() => props.alt === '');

/* In the template the own attributes precede `v-bind="rest"`, so a caller's `data-loading` or `aria-busy` wins. */
defineExpose({ el });
</script>

<template>
  <span
    ref="el"
    :data-loading="dataAttr(loading)"
    :aria-busy="loading ? true : undefined"
    :role="!showImage && fallbackName ? 'img' : undefined"
    :aria-label="!showImage ? fallbackName : undefined"
    :aria-hidden="isDecorative ? 'true' : undefined"
    v-bind="rest"
    :class="classes"
    :style="styles"
  >
    <img
      v-if="showImage"
      :src="safeSrc"
      :alt="props.alt ?? props.name"
      class="h-full w-full object-cover"
      @error="errored = true"
    />
    <span v-else :aria-hidden="fallbackName ? 'true' : undefined" class="contents">
      <slot name="fallback">{{ props.fallback ?? initials }}</slot>
    </span>
  </span>
</template>
