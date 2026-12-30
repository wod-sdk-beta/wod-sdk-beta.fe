<script lang="ts">
import { cn, CornerPosition, Size, useRootAttrs } from '../../../foundation/styles';
import { PresenceStatus } from './PresenceStatus';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** The spoken name of each status, before localization. */
const StatusLabel: Readonly<Record<PresenceStatus, string>> = {
  [PresenceStatus.Online]: 'Online',
  [PresenceStatus.Idle]: 'Idle',
  [PresenceStatus.Busy]: 'Busy',
  [PresenceStatus.Offline]: 'Offline',
  [PresenceStatus.Invisible]: 'Invisible',
};

/** Defines props for the presence dot. */
export interface PresenceIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The presence state. Default `online`. */
  readonly status?: PresenceStatus;

  /** The dot diameter. Default `sm`. */
  readonly size?: Exclude<Size, typeof Size.Xl>;

  /** The pulsing ring, drawn only for `online`. */
  readonly hasPulse?: boolean;

  /** The corner the dot takes on a positioned parent, such as an avatar wrapper. */
  readonly position?: CornerPosition;

  /** The accessible label. Defaults to the status name. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useLocale } from '../../../foundation/i18n';
import { PresencePositionClass, PresenceSizeClass, PresenceStatusClass } from './PresenceIndicator.variants';

/** Renders a colored dot for a person's presence, ringed in the background colour so it reads over an avatar. */
defineOptions({ name: 'PresenceIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<PresenceIndicatorProps>(), {
  status: PresenceStatus.Online,
  size: Size.Sm,
});

const locale = useLocale();
const el = useTemplateRef<HTMLSpanElement>('el');

const showPulse = computed(() => Boolean(props.hasPulse) && props.status === PresenceStatus.Online);

const { classes, rest } = useRootAttrs(() => [
  'inline-flex rounded-full ring-2 ring-background',
  PresenceStatusClass[props.status],
  PresenceSizeClass[props.size],
  props.position ? PresencePositionClass[props.position] : 'relative',
]);

defineExpose({ el });
</script>

<template>
  <span
    ref="el"
    role="status"
    :aria-label="props.label ?? locale.t('PresenceIndicator.' + props.status, undefined, StatusLabel[props.status])"
    :data-status="props.status"
    v-bind="rest"
    :class="classes"
  >
    <span
      v-if="showPulse"
      aria-hidden="true"
      :class="
        cn(
          'absolute inset-0 rounded-full opacity-75 motion-safe:animate-ping',
          PresenceStatusClass[PresenceStatus.Online],
        )
      "
    />
  </span>
</template>
