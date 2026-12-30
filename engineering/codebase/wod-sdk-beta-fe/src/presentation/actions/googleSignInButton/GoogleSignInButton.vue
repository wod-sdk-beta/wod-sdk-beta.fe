<script lang="ts">
import type { GoogleButtonOptions } from '../../../foundation/oauth';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the props for {@link GoogleSignInButton}. */
export interface GoogleSignInButtonProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The button surface. Default `outline`. */
  readonly theme?: GoogleButtonOptions['theme'];

  /** The button height band. Default `large`. */
  readonly size?: GoogleButtonOptions['size'];

  /** The label wording. Default `signin_with`. */
  readonly text?: GoogleButtonOptions['text'];

  /** The button outline. Default `rectangular`. */
  readonly shape?: GoogleButtonOptions['shape'];

  /** The rendered width in px. GIS caps this at 400; omit to size to the host element. */
  readonly width?: number;

  /** The logo placement. Default `left`. */
  readonly logoAlignment?: GoogleButtonOptions['logo_alignment'];

  /** The BCP-47 locale for the button copy. Defaults to the browser's. */
  readonly locale?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';

import { GoogleIdentityStatus, useGoogleIdentity } from '../../../foundation/oauth';

/** Renders Google's own sign-in button for the GIS ID-token flow; the owner receives a signed JWT, no session. */
defineOptions({ name: 'GoogleSignInButton', inheritAttrs: false });

const props = withDefaults(defineProps<GoogleSignInButtonProps>(), {
  theme: 'outline',
  size: 'large',
  text: 'signin_with',
  shape: 'rectangular',
  logoAlignment: 'left',
});

const host = ref<HTMLElement | null>(null);
const identity = useGoogleIdentity();
const isConfigured = computed(() => identity.status.value !== GoogleIdentityStatus.Unresolved);

/** The options GIS reads once per render, so a change to any of them renders the button again. */
const buttonOptions = computed<GoogleButtonOptions>(() => ({
  theme: props.theme,
  size: props.size,
  text: props.text,
  shape: props.shape,
  width: props.width,
  logo_alignment: props.logoAlignment,
  locale: props.locale,
}));

const isReady = computed(() => identity.status.value === GoogleIdentityStatus.Ready);

/** Renders the button once the script and the host are both there; `nextTick` waits out a host not yet mounted. */
watch(
  [isReady, buttonOptions, host],
  async () => {
    if (!isReady.value) {
      host.value?.replaceChildren();
      return;
    }
    await nextTick();
    if (!isReady.value) return;

    const target = host.value;
    if (!target) return;

    // GIS appends, so a second render without the clear stacks a second button.
    target.replaceChildren();
    identity.renderButton(target, buttonOptions.value);
  },
  { immediate: true },
);
</script>

<template>
  <div v-if="isConfigured" ref="host" v-bind="$attrs" />
</template>
