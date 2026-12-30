<script lang="ts">
import { PressExtensions, UrlExtensions } from '../../../foundation/dom';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one place on a breadcrumb's trail. */
export interface BreadcrumbItem {
  /** The place's name. The `label` slot is its rich override. */
  readonly label: string | number;

  /** The place's address. Without one, and always on the last item, the label is plain text. */
  readonly href?: string;
}

/** Defines props for the trail to the current place. */
export interface BreadcrumbProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The trail from the root to the current place, which is the last item. */
  readonly items: ReadonlyArray<BreadcrumbItem>;

  /** Keeps the trail on one line: items shorten, the last is emphasised, only two show below `md`. Default `false`. */
  readonly isSingleLine?: boolean;

  /** Opens an in-app link (an `href` starting with `/`) on a plain click, in place of a page load. */
  readonly onNavigate?: (href: string, event: MouseEvent) => unknown;
}

/** @internal Matches an address inside the app: one leading slash, not a protocol-relative two. */
const InAppHrefRegex = /^\/(?!\/)/;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';

/** Renders the trail of links from the root to the current place, which is marked and not a link. */
defineOptions({ name: 'Breadcrumb', inheritAttrs: false });

defineSlots<{
  /** The rich override for an item's `label`. */
  label?(props: { item: BreadcrumbItem; index: number }): unknown;

  /** The separator between two items. Default a chevron. */
  separator?(): unknown;
}>();

/* `onNavigate` is a prop, not an emit: its presence replaces the page load. Bind it as `@navigate`. */
const props = withDefaults(defineProps<BreadcrumbProps>(), { isSingleLine: false, onNavigate: undefined });

const locale = useLocale();
const el = useTemplateRef<HTMLElement>('el');

const { classes, rest } = useRootAttrs(() => ['text-sm', props.isSingleLine && 'min-w-0']);

const lastIndex = computed(() => props.items.length - 1);

const listClasses = computed(() =>
  cn('flex items-center gap-1.5', props.isSingleLine ? 'min-w-0 flex-nowrap' : 'flex-wrap'),
);

/** Whether a one-line trail drops the item and its separator below `md`: all but the last two. */
function isEarly(index: number): boolean {
  return props.isSingleLine && index < lastIndex.value - 1;
}

function itemClasses(index: number): string | undefined {
  if (!props.isSingleLine) return undefined;
  return cn('min-w-0 truncate', index === lastIndex.value && 'font-semibold', isEarly(index) && 'max-md:hidden');
}

function separatorClasses(index: number): string {
  return cn('text-subtle-foreground', props.isSingleLine && 'shrink-0', isEarly(index) && 'max-md:hidden');
}

/** Hands a plain click on an in-app link to `onNavigate`; every other click stays the browser's. */
function navigate(event: MouseEvent): void {
  const href = (event.currentTarget as HTMLAnchorElement).getAttribute('href');
  if (!props.onNavigate || !href || !InAppHrefRegex.test(href) || !PressExtensions.isPlainClick(event)) return;
  event.preventDefault();
  props.onNavigate(href, event);
}

defineExpose({ el });
</script>

<template>
  <nav ref="el" :aria-label="locale.t('Breadcrumb.breadcrumb', undefined, 'Breadcrumb')" v-bind="rest" :class="classes">
    <ol :class="listClasses">
      <template v-for="(item, i) in props.items" :key="`${i}:${item.href ?? item.label}`">
        <li :class="itemClasses(i)">
          <a
            v-if="item.href && i !== lastIndex"
            :href="UrlExtensions.safeNavigation(item.href)"
            :class="[
              'rounded-sm text-muted-foreground hover:text-foreground active:text-foreground',
              'hover:underline active:underline',
              FocusRing.Ring,
            ]"
            @click="navigate"
          >
            <slot name="label" :item="item" :index="i">{{ item.label }}</slot>
          </a>
          <span v-else :aria-current="i === lastIndex ? 'page' : undefined" class="text-foreground">
            <slot name="label" :item="item" :index="i">{{ item.label }}</slot>
          </span>
        </li>
        <li v-if="i !== lastIndex" aria-hidden="true" :class="separatorClasses(i)">
          <slot name="separator"><Icon :icon="ChevronRight" :size="14" class="rtl:-scale-x-100" /></slot>
        </li>
      </template>
    </ol>
  </nav>
</template>
