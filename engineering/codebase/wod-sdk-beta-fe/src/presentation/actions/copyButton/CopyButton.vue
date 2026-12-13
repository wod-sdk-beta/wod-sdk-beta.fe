<script lang="ts">
import { AriaAttribute, DomEvent, type HandlerProp } from '../../../foundation/dom';
import type { ButtonProps } from '../button';

/** @internal The attributes this component renders itself rather than forwarding. */
const OwnedAttributes = [AriaAttribute.Label] as const;

/** @internal An attribute name from {@link OwnedAttributes}. */
type OwnedAttribute = (typeof OwnedAttributes)[number];

/** @internal The `ButtonProps` handler this component replaces with its own emit. */
type ReplacedButtonProp = keyof Pick<ButtonProps, HandlerProp<typeof DomEvent.Error>>;

/** Defines the forwarded `ButtonProps`; `aria-label` is optional, so an icon-only button is named `Copy`. */
type CopyButtonAttributes = Omit<ButtonProps, ReplacedButtonProp | OwnedAttribute> &
  Partial<Record<OwnedAttribute, string>>;

/** Defines props for the clipboard-copy button. */
export interface CopyButtonProps extends /* @vue-ignore */ CopyButtonAttributes {
  /** The text to copy when the button is activated. */
  readonly text: string;

  /** The reset window for the `copied` state in ms. Default 2000. Set 0 to hold `copied` until the next mount. */
  readonly resetAfter?: number;

  /** The name and announcement while copied. Falls back to `aria-label` (name) and `Copied` (announcement). */
  readonly copiedAriaLabel?: string;

  /** The name and announcement after a failure. Falls back to `aria-label` (name) and `Copy failed` (announcement). */
  readonly failedAriaLabel?: string;

  /** The visual surface style. Default `ghost`. */
  readonly variant?: ButtonVariant;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue';
import { Check, Copy, X } from 'lucide-vue-next';

import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useClipboard } from '../../../foundation/clipboard';
import { AttributeValue } from '../../../foundation/dom';
import { OptionalExtensions } from '../../../foundation/optionals';
import Button from '../button/Button.vue';
import { ButtonVariant } from '../button';

/**
 * Renders a clipboard-copy button — for code blocks, ID / URL fields, and inline copy affordances.
 *
 * An icon-only button is named `Copy`; a copy or a failure is announced through a polite `sr-only` status beside it.
 */
defineOptions({ name: 'CopyButton', inheritAttrs: false });

const props = withDefaults(defineProps<CopyButtonProps>(), {
  resetAfter: 2000,
  variant: ButtonVariant.Ghost,
});

const emit = defineEmits<{
  /** Fires when the copy fails — the Clipboard API and the legacy fallback both refused — once per failure. */
  error: [error: Error];
}>();

const slots = defineSlots<{
  /** The content — receives `{ copied, error }` for a state-driven swap. Icon-only Copy/Check/X when omitted. */
  default?: (props: { copied: boolean; error: Error | null }) => unknown;
}>();

/** @internal {@link OwnedAttributes} as a lookup, for filtering the fallthrough set. */
const OwnedAttributeLookup: ReadonlySet<string> = new Set(OwnedAttributes);

const attrs = useAttrs();
const locale = useLocale();

const { copied, error, copy } = useClipboard({ resetAfter: () => props.resetAfter });

/** The fallthrough attributes minus the ones this component renders itself. */
const passthroughAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => !OwnedAttributeLookup.has(key))),
);

/** The resting name: the caller's `aria-label`, else `Copy` when there is no content to name the button. */
const restingLabel = computed(
  () =>
    (attrs[AriaAttribute.Label] as string | undefined) ??
    (slots.default ? undefined : locale.t('CopyButton.label', undefined, 'Copy')),
);

/** The accessible name for the current state — `copiedAriaLabel` while copied, `failedAriaLabel` after a failure. */
const effectiveAriaLabel = computed(() => {
  const label = restingLabel.value;
  if (copied.value) return props.copiedAriaLabel ?? label;
  return error.value ? (props.failedAriaLabel ?? label) : label;
});

/** The result a reader hears once, from the status beside the button; empty while the button is at rest. */
const announcement = computed(() => {
  if (copied.value) return props.copiedAriaLabel ?? locale.t('CopyButton.copied', undefined, 'Copied');
  if (error.value) return props.failedAriaLabel ?? locale.t('CopyButton.failed', undefined, 'Copy failed');
  return '';
});

/** The state icon shown when the consumer supplies no content: Check once copied, X once the copy failed. */
const fallbackIcon = computed(() => (copied.value ? Check : error.value ? X : Copy));

/** Emits `error` on each transition into a failed copy. */
watch(error, (next) => {
  if (next) emit(DomEvent.Error, next);
});

/** Copies the current text from the clicked button, discarding the settled promise. */
function handleClick(event: MouseEvent): void {
  void copy(props.text, event.target instanceof Element ? event.target : null);
}
</script>

<template>
  <Button
    :variant="variant"
    :aria-label="effectiveAriaLabel"
    :data-copied="OptionalExtensions.from(copied, AttributeValue.True)"
    :data-error="OptionalExtensions.from(error !== null, AttributeValue.True)"
    :class="error ? 'text-destructive-soft-foreground' : undefined"
    v-bind="passthroughAttrs"
    @click="handleClick"
  >
    <slot v-if="slots.default" :copied="copied" :error="error" />
    <Icon v-else :icon="fallbackIcon" :size="16" />
  </Button>
  <span role="status" class="sr-only">{{ announcement }}</span>
</template>
