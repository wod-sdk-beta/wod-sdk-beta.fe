<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the pill that names an app's version beside its logo. */
export interface VersionPillProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The version this tab loaded, such as `0.15.4+abc1234`; the build metadata after `+` is not shown. */
  readonly version: string;

  /** The version the host serves now, from `useRunningVersion`; while it differs, the pill asks for a reload. */
  readonly runningVersion?: string | null;

  /** The pill's tooltip; `{version}` becomes the shown version. Default `Version {version}`, localized. */
  readonly label?: string;

  /** The stale pill's tooltip and name, `{version}` the loaded release and `{running}` the served one. */
  readonly updateLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { RefreshCw } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useRootAttrs } from '../../../foundation/styles';
import { VersionPillClass, VersionPillCurrentClass, VersionPillStaleClass } from './VersionPill.variants';
import { VersionPillExtensions } from './VersionPillExtensions';

/** Renders the app's version beside a logo, offering the reload once the host serves a newer release. */
defineOptions({ name: 'VersionPill', inheritAttrs: false });

// The required `version` defaults to empty, so a missing build constant never throws.
const props = withDefaults(defineProps<VersionPillProps>(), {
  version: '',
  runningVersion: undefined,
  label: undefined,
  updateLabel: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader asks for the newer release; the caller reloads the page. */
  reload: [];
}>();

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => [
  VersionPillClass,
  isStale.value ? VersionPillStaleClass : VersionPillCurrentClass,
]);
const el = useTemplateRef<HTMLElement>('el');

const isStale = computed(() => VersionPillExtensions.isStale(props.version, props.runningVersion));
const loaded = computed(() => VersionPillExtensions.display(props.version));
const shown = computed(() =>
  isStale.value ? VersionPillExtensions.display(props.runningVersion ?? props.version) : loaded.value,
);

const name = computed(() => {
  if (isStale.value) {
    const variables = { version: loaded.value, running: shown.value };
    return props.updateLabel === undefined
      ? locale.t(
          'VersionPill.updateLabel',
          variables,
          'Version {running} is live; this tab runs {version}. Reload to update.',
        )
      : props.updateLabel.replaceAll('{version}', variables.version).replaceAll('{running}', variables.running);
  }
  return props.label === undefined
    ? locale.t('VersionPill.label', { version: shown.value }, 'Version {version}')
    : props.label.replaceAll('{version}', shown.value);
});

defineExpose({ el });
</script>

<template>
  <button
    v-if="isStale"
    ref="el"
    type="button"
    data-version-pill
    data-stale
    :title="name"
    :aria-label="name"
    v-bind="rest"
    :class="classes"
    @click="emit('reload')"
  >
    <Icon :icon="RefreshCw" :size="11" />
    <span class="truncate">{{ shown }}</span>
  </button>
  <span v-else ref="el" data-version-pill :title="name" v-bind="rest" :class="classes"
    ><span class="truncate">{{ shown }}</span></span
  >
</template>
