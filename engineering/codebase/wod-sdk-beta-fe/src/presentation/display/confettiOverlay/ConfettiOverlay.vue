<script lang="ts">
/** Defines the viewport point a burst starts from, in px; a missing axis takes the middle. */
export interface ConfettiOverlayOrigin {
  readonly x?: number;
  readonly y?: number;
}

/** Defines what one `fire()` overrides for its own burst. */
export interface ConfettiOverlayFireOptions {
  readonly particleCount?: number;
  readonly colors?: ReadonlyArray<string>;
  readonly spread?: number;
  readonly velocity?: number;
  readonly origin?: ConfettiOverlayOrigin;
}

/** Defines props for the confetti overlay. */
export interface ConfettiOverlayProps {
  /** The particles of one burst. Default `60`. */
  readonly particleCount?: number;

  /** The colours the particles are drawn from. */
  readonly colors?: ReadonlyArray<string>;

  /** The downward pull, in px per second squared. Default `1200`. */
  readonly gravity?: number;

  /** The width of the burst cone, in degrees. Default `60`. */
  readonly spread?: number;

  /** The launch speed, in px per second. Default `500`. */
  readonly velocity?: number;

  /** The longest a particle lives, in ms. Default `3000`. */
  readonly lifetimeMs?: number;

  /** The point a burst starts from. Default the middle of the viewport. */
  readonly origin?: ConfettiOverlayOrigin;

  /** The auto-fire-on-mount mode, for one-shot confetti on a route landing. */
  readonly canAutoFire?: boolean;
}

/** Defines the imperative handle a template ref reaches. */
export interface ConfettiOverlayHandle {
  readonly fire: (options?: ConfettiOverlayFireOptions) => void;
}

/** Defines a confetti particle's silhouette. */
const ConfettiOverlayShape = {
  /** Refers to a rectangular particle. */
  Rect: 'rect',
  /** Refers to a circular particle. */
  Circle: 'circle',
} as const;

type ConfettiOverlayShape = (typeof ConfettiOverlayShape)[keyof typeof ConfettiOverlayShape];

/** Represents one particle in flight. */
interface Particle {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly rotation: number;
  readonly rotationSpeed: number;
  readonly size: number;
  readonly color: string;
  readonly shape: ConfettiOverlayShape;
  readonly bornAt: number;
}

const DefaultColors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ec4899'];

let nextParticleId = 0;
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { Portal } from '../../../foundation/primitives';

/** Renders a burst of SVG confetti from an imperative `fire()`; reduced motion fires nothing. */
defineOptions({ name: 'ConfettiOverlay', inheritAttrs: false });

const props = withDefaults(defineProps<ConfettiOverlayProps>(), {
  particleCount: 60,
  colors: () => DefaultColors,
  gravity: 1200,
  spread: 60,
  velocity: 500,
  lifetimeMs: 3000,
  origin: undefined,
  canAutoFire: undefined,
});

const reducedMotion = useReducedMotion();

/* The array is replaced whole every frame, and deep proxies would cost more than the render. */
const particles = shallowRef<ReadonlyArray<Particle>>([]);

let raf: number | null = null;
let lastTime = 0;
/** Set for good on unmount, since a caller may still hold the handle. */
let isGone = false;

function stop(): void {
  if (raf != null) cancelAnimationFrame(raf);
  raf = null;
  lastTime = 0;
}

/** Moves every particle one frame, and ends the loop once none is left in view and alive. */
function tick(now: number): void {
  const last = lastTime || now;
  const dt = (now - last) / 1000;
  lastTime = now;
  particles.value = particles.value
    .map((p) => ({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vy: p.vy + props.gravity * dt,
      rotation: p.rotation + p.rotationSpeed * dt,
    }))
    .filter((p) => p.y < window.innerHeight + 80 && now - p.bornAt < props.lifetimeMs);

  if (particles.value.length === 0) {
    stop();
    return;
  }
  raf = requestAnimationFrame(tick);
}

function start(): void {
  if (raf != null) return;
  lastTime = 0;
  raf = requestAnimationFrame(tick);
}

function fire(options?: ConfettiOverlayFireOptions): void {
  if (reducedMotion.value || isGone) return;

  const count = options?.particleCount ?? props.particleCount;
  const palette = options?.colors ?? props.colors;
  const spread = options?.spread ?? props.spread;
  const velocity = options?.velocity ?? props.velocity;
  const origin = options?.origin ?? props.origin;
  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;

  const burst: Array<Particle> = [];
  const now = performance.now();
  for (let i = 0; i < count; i++) {
    // Angle: upward (-90deg) ± spread/2.
    const angle = -Math.PI / 2 + ((Math.random() - 0.5) * (spread * Math.PI)) / 180;
    const speed = velocity * (0.7 + Math.random() * 0.6);
    burst.push({
      id: ++nextParticleId,
      x,
      y,
      vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 60,
      vy: Math.sin(angle) * speed,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 720,
      size: 6 + Math.random() * 6,
      color: palette[Math.floor(Math.random() * palette.length)] ?? '#000',
      shape: Math.random() > 0.5 ? ConfettiOverlayShape.Rect : ConfettiOverlayShape.Circle,
      bornAt: now,
    });
  }

  particles.value = [...particles.value, ...burst];
  start();
}

/* Fires on mount and whenever the flag itself turns on. */
onMounted(() => {
  if (props.canAutoFire) fire();
});

watch(
  () => props.canAutoFire,
  (value) => {
    if (value) fire();
  },
);

/* Clears a burst in flight when the reader asks for less motion. */
watch(reducedMotion, (isReduced) => {
  if (!isReduced) return;
  stop();
  particles.value = [];
});

onBeforeUnmount(() => {
  isGone = true;
  stop();
});

defineExpose<ConfettiOverlayHandle>({ fire });
</script>

<template>
  <Portal v-if="particles.length > 0">
    <svg
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 z-toast"
      :style="{ width: '100vw', height: '100dvh' }"
    >
      <template v-for="p in particles" :key="p.id">
        <rect
          v-if="p.shape === ConfettiOverlayShape.Rect"
          :x="p.x - p.size / 2"
          :y="p.y - p.size / 2"
          :width="p.size"
          :height="p.size * 0.5"
          :fill="p.color"
          :transform="`rotate(${p.rotation} ${p.x} ${p.y})`"
        />
        <circle v-else :cx="p.x" :cy="p.y" :r="p.size / 2" :fill="p.color" />
      </template>
    </svg>
  </Portal>
</template>
