<script lang="ts">
import type { MenuItemTone } from './Menu.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the activatable menu row. */
export interface MenuItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The tone of the row. Default `neutral`. */
  readonly tone?: MenuItemTone;

  /** The disabled state — blocks activation. */
  readonly isDisabled?: boolean;

  /** The close-after-activate toggle. Default `true`; `false` keeps the menu open for repeated actions. */
  readonly canCloseOnSelect?: boolean;

  /** The link destination; set, the row is an `<a>`. A scheme it cannot navigate to leaves the button row. */
  readonly href?: string;

  /** The link's browsing context; `_blank` opens a new tab and adds the new-tab label. Needs `href`. */
  readonly target?: string;

  /** The link relationship. Default `noopener noreferrer` for an absolute URL or a new tab; `""` sets none. */
  readonly rel?: string;

  /** The as-child flag — renders the single child element, such as a router `AppLink`, as the row. */
  readonly asChild?: boolean;

  /** The screen-reader text after a new-tab link. Default `"(opens in a new tab)"`, localized; `""` omits it. */
  readonly newTabLabel?: string;
}

/** @internal An absolute web URL, scheme-relative included — a link that may leave the app. */
const AbsoluteWebUrlRegex = /^(?:https?:)?\/\//iu;

/** @internal The browsing context that opens a new tab. */
const NewTabTarget = '_blank';

/** @internal The link relationship an external or new-tab row gets unless the caller sets its own. */
const ExternalRel = 'noopener noreferrer';
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { resolveElement, UrlExtensions } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Primitive } from '../../../foundation/primitives';
import { useMenuRow } from './UseMenuRow';

/** Renders one activatable menu row — a button, a link (`href`) or the caller's own link element (`asChild`). */
defineOptions({ name: 'MenuItem', inheritAttrs: false });

/** The row content; under `asChild`, the single element that becomes the row. */
defineSlots<{ default(): unknown }>();

/* An absent `isDisabled` stays absent, so the row carries no `disabled` of its own. */
const componentProps = withDefaults(defineProps<MenuItemProps>(), {
  tone: undefined,
  isDisabled: undefined,
  canCloseOnSelect: true,
  href: undefined,
  target: undefined,
  rel: undefined,
  asChild: false,
  newTabLabel: undefined,
});

const props = useLocaleDefaults(componentProps, 'MenuItem', { newTabLabel: '(opens in a new tab)' });

const emit = defineEmits<{
  /** Fires when the reader activates the row with Enter, Space, or a click; the menu closes after by default. */
  select: [];
}>();

/** The checked destination; `undefined` renders the button row. */
const safeHref = computed(() => (props.asChild ? undefined : UrlExtensions.safeNavigation(props.href)));

const isLink = computed(() => safeHref.value !== undefined);

const opensNewTab = computed(() => isLink.value && props.target === NewTabTarget);

const linkRel = computed(() => {
  if (props.rel !== undefined) return props.rel === '' ? undefined : props.rel;
  return opensNewTab.value || AbsoluteWebUrlRegex.test(safeHref.value ?? '') ? ExternalRel : undefined;
});

const { el, classes, attributes, handlers } = useMenuRow({
  tone: () => props.tone,
  isDisabled: () => props.isDisabled,
  isLink: () => isLink.value || props.asChild,
  canCloseOnSelect: () => props.canCloseOnSelect,
  activate: () => emit('select'),
});

/** Takes the row element from the as-child primitive, whose root is the caller's element. */
function setChild(instance: unknown): void {
  el.value = resolveElement(instance);
}

defineExpose({ el });
</script>

<template>
  <!-- The handlers come last, so the caller's own run first and `defaultPrevented` opts out. -->
  <a
    v-if="isLink"
    ref="el"
    role="menuitem"
    :href="props.isDisabled ? undefined : safeHref"
    :target="props.target"
    :rel="linkRel"
    v-bind="attributes"
    :class="classes"
    v-on="handlers"
  >
    <slot /><span v-if="opensNewTab && props.newTabLabel" class="sr-only">{{ ` ${props.newTabLabel}` }}</span>
  </a>
  <Primitive
    v-else-if="props.asChild"
    :ref="setChild"
    as-child
    role="menuitem"
    v-bind="attributes"
    :class="classes"
    v-on="handlers"
  >
    <slot />
  </Primitive>
  <button
    v-else
    ref="el"
    type="button"
    role="menuitem"
    :disabled="props.isDisabled"
    v-bind="attributes"
    :class="classes"
    v-on="handlers"
  >
    <slot />
  </button>
</template>
