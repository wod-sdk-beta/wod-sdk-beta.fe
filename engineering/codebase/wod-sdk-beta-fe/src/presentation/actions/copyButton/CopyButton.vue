<script lang="ts">
import { AriaAttribute, DomEvent, type HandlerProp } from '../../../foundation/dom';
import { ButtonVariant } from '../button/Button.variants';
import type { ButtonProps } from '../button';

/** @internal The attributes this component renders itself rather than forwarding. */
const OwnedAttributes = [AriaAttribute.Label] as const;

/** @internal An attribute name from {@link OwnedAttributes}. */
type OwnedAttribute = (typeof OwnedAttributes)[number];

/** @internal The `ButtonProps` handler this component replaces with its own emit. */
type ReplacedButtonProp = keyof Pick<ButtonProps, HandlerProp<typeof DomEvent.Error>>;

/** @internal The forwarded `ButtonProps`; `aria-label` is optional, so an icon-only button is named `Copy`. */
type CopyButtonAttributes = Omit<ButtonProps, ReplacedButtonProp | OwnedAttribute> &
  Partial<Record<OwnedAttribute, string>>;

/** Defines props for the clipboard-copy button. */
export interface CopyButtonProps extends /* @vue-ignore */ CopyButtonAttributes {
  /** The text to copy when the button is activated. */
  readonly text: string;

  /** The ms until the button returns to rest after a copy or a failure. Default 2000; 0 holds it. */
  readonly resetAfterMs?: number;

  /** The name and announcement while copied. Falls back to `aria-label` (name) and `Copied` (announcement). */
  readonly copiedLabel?: string;

  /** The name and announcement after a failure. Falls back to `aria-label` (name) and `Copy failed` (announcement). */
  readonly failedLabel?: string;

  /** The visual surface style. Default `ghost`. */
  readonly variant?: ButtonVariant;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue';
import { Check, Copy, X } from 'lucide-vue-next';
import { useClipboard } from '../../../foundation/clipboard';
import { AttributeValue, useHasSlot } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { OptionalExtensions } from '../../../foundation/optionals';
import { useRootAttrs } from '../../../foundation/styles';
import Button from '../button/Button.vue';

/** Renders a button that copies a text and says whether it landed, through its icon, name and a polite status. */
defineOptions({ name: 'CopyButton', inheritAttrs: false });

const props = withDefaults(defineProps<CopyButtonProps>(), {
  resetAfterMs: 2000,
  variant: ButtonVariant.Ghost,
});

const emit = defineEmits<{
  /** Fires after each copy that reaches the clipboard, with the text written. */
  copied: [text: string];

  /** Fires when the copy fails — the Clipboard API and the legacy fallback both refused — once per failure. */
  error: [error: Error];
}>();

defineSlots<{
  /** The content, for a state-driven swap. Icon-only Copy/Check/X when omitted. */
  default?: (props: { isCopied: boolean; error: Error | null }) => unknown;
}>();

const attrs = useAttrs();
const locale = useLocale();
const hasContent = useHasSlot('default');

const { isCopied, error, copy } = useClipboard({ resetAfterMs: () => props.resetAfterMs });

const { classes, rest: passthroughAttrs } = useRootAttrs(
  () => (error.value ? 'text-destructive-soft-foreground' : undefined),
  OwnedAttributes,
);

/** The resting name: the caller's `aria-label`, else `Copy` when there is no content to name the button. */
const restingLabel = computed(
  () =>
    (attrs[AriaAttribute.Label] as string | undefined) ??
    (hasContent.value ? undefined : locale.t('CopyButton.label', undefined, 'Copy')),
);

/** The accessible name for the current state — `copiedLabel` while copied, `failedLabel` after a failure. */
const effectiveAriaLabel = computed(() => {
  const label = restingLabel.value;
  if (isCopied.value) return props.copiedLabel ?? label;
  return error.value ? (props.failedLabel ?? label) : label;
});

/** The result a reader hears once, from the status beside the button; empty while the button is at rest. */
const announcement = computed(() => {
  if (isCopied.value) return props.copiedLabel ?? locale.t('CopyButton.copied', undefined, 'Copied');
  if (error.value) return props.failedLabel ?? locale.t('CopyButton.failed', undefined, 'Copy failed');
  return '';
});

/** The state icon shown when the consumer supplies no content: Check once copied, X once the copy failed. */
const fallbackIcon = computed(() => (isCopied.value ? Check : error.value ? X : Copy));

/** Emits `error` on each transition into a failed copy. */
watch(error, (next) => {
  if (next) emit(DomEvent.Error, next);
});

/** Copies the current text from the clicked button, and reports the copy that lands. */
async function handleClick(event: MouseEvent): Promise<void> {
  const text = props.text;
  const result = await copy(text, event.target instanceof Element ? event.target : null);
  if (result.ok) emit('copied', text);
}
</script>

<template>
  <Button
    :variant="variant"
    :aria-label="effectiveAriaLabel"
    :data-copied="OptionalExtensions.from(isCopied, AttributeValue.True)"
    :data-error="OptionalExtensions.from(error !== null, AttributeValue.True)"
    :class="classes"
    v-bind="passthroughAttrs"
    @click="handleClick"
  >
    <slot v-if="hasContent" :is-copied="isCopied" :error="error" />
    <Icon v-else :icon="fallbackIcon" :size="16" />
  </Button>
  <span role="status" class="sr-only">{{ announcement }}</span>
</template>
