<script lang="ts">
import type { AppError } from '../../../foundation/results';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the failure alert. */
export interface FailureAlertProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The failure to explain; nothing renders without one, or for a cancelled call. */
  readonly failure?: AppError | null;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, useAttrs, watch } from 'vue';
import { ApiFailureExtensions } from '../../../foundation/http';
import { AppErrorType } from '../../../foundation/results';
import { Severity } from '../../../foundation/styles';
import AlertSimple from '../alertSimple/AlertSimple.vue';

/** Renders why a request failed, as an alert: the API's own problem text, else the failure's safe message. */
defineOptions({ name: 'FailureAlert', inheritAttrs: false });

const props = withDefaults(defineProps<FailureAlertProps>(), { failure: null });

const attrs = useAttrs();

/** The number of the failure shown; a new failure object takes the next one. */
const occurrence = shallowRef(0);

/** The sentence shown; empty without a failure, and for a call the app cancelled itself. */
const reason = computed(() =>
  props.failure && props.failure.type !== AppErrorType.Cancelled ? ApiFailureExtensions.reason(props.failure) : '',
);

/** Numbers each new failure, so its words are replaced and read again even when they are the same. */
watch(
  () => props.failure,
  () => (occurrence.value += 1),
);
</script>

<template>
  <AlertSimple v-if="reason" :severity="Severity.Danger" v-bind="attrs">
    <span :key="occurrence">{{ reason }}</span>
  </AlertSimple>
</template>
