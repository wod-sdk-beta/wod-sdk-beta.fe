<script lang="ts">
import { PressExtensions } from '../../../foundation/dom';
import { cn, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines one heading of the outline. */
export interface TableOfContentsItem {
  /** The heading's element id, the target of its entry. */
  readonly id: string;

  /** The heading's text. The `label` slot is its rich override. */
  readonly label: string | number;

  /** The indent level: `0` for the top, `1` for one step in. Default `0`. */
  readonly depth?: number;
}

/** Defines props for a page's outline. */
export interface TableOfContentsProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The outline's headings. Omitted, they are read from `source`. */
  readonly items?: ReadonlyArray<TableOfContentsItem>;

  /** The element whose headings with an id are read; pass the element of a template ref. */
  readonly source?: HTMLElement | null;

  /** The selector of the headings read from `source`. Default `h2, h3`. */
  readonly headingSelector?: string;

  /** The id of the marked entry. Omitted, it follows the scroll; `null` marks none. */
  readonly activeId?: string | null;

  /** Whether the outline sticks to the top of its scroll area. Default `false`. */
  readonly isSticky?: boolean;

  /** Whether an entry writes its `#id` into the URL. Default `true`; `false` suits a hash-routed app. */
  readonly canUpdateHash?: boolean;
}

/** @internal Matches a heading's tag name, capturing its level. */
const HeadingTagRegex = /^H([1-6])$/i;

/** @internal The indent of one depth step (px). */
const IndentStep = 12;

/** @internal Returns a heading's depth: an `h2` or an `h1` is the top, an `h3` one step in. */
function depthOf(heading: Element): number {
  const level = Number(HeadingTagRegex.exec(heading.tagName)?.[1] ?? 2);
  return Math.max(0, level - 2);
}
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { useLocale } from '../../../foundation/i18n';
import { useScrollSpy } from '../scrollSpy/UseScrollSpy';

/** Renders a page's outline, given or read from its headings, and marks the section in view. */
defineOptions({ name: 'TableOfContents', inheritAttrs: false });

defineSlots<{
  /** The rich override for an item's `label`. */
  label?(props: { item: TableOfContentsItem; index: number }): unknown;
}>();

const props = withDefaults(defineProps<TableOfContentsProps>(), {
  items: undefined,
  source: undefined,
  headingSelector: 'h2, h3',
  activeId: undefined,
  isSticky: false,
  canUpdateHash: true,
});

const locale = useLocale();
const reducedMotion = useReducedMotion();
const el = useTemplateRef<HTMLElement>('el');

const { classes, rest } = useRootAttrs(() => props.isSticky && 'sticky top-4 self-start');

/** The headings read from `source`. */
const extracted = shallowRef<ReadonlyArray<TableOfContentsItem>>([]);

const items = computed(() => props.items ?? extracted.value);
const spyId = useScrollSpy(() => items.value.map((item) => item.id));
const activeId = computed(() => (props.activeId === undefined ? spyId.value : props.activeId));

watch(
  [() => props.items, () => props.source, () => props.headingSelector],
  ([given, source, headingSelector]) => {
    if (given || !source) return;
    extracted.value = Array.from(source.querySelectorAll<HTMLElement>(headingSelector))
      .filter((heading) => heading.id)
      .map((heading) => ({ id: heading.id, label: heading.textContent ?? '', depth: depthOf(heading) }));
  },
  { immediate: true, flush: 'post' },
);

/* With `canUpdateHash` off the heading scrolls into view and takes focus, so Tab continues from its section. */
function follow(event: MouseEvent, id: string): void {
  if (props.canUpdateHash || !PressExtensions.isPlainClick(event)) return;
  const heading = el.value?.ownerDocument.getElementById(id);
  if (!heading) return;
  event.preventDefault();
  heading.scrollIntoView({ block: 'start', behavior: reducedMotion.value ? 'auto' : 'smooth' });
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

function entryClasses(item: TableOfContentsItem): string {
  return cn(
    'block rounded-sm px-2 py-1 transition-colors',
    item.id === activeId.value
      ? 'bg-muted font-medium text-foreground'
      : 'text-muted-foreground hover:bg-muted/40 active:bg-muted/40 hover:text-foreground active:text-foreground',
  );
}

defineExpose({ el });
</script>

<template>
  <nav
    v-if="items.length > 0"
    ref="el"
    :aria-label="locale.t('TableOfContents.tableOfContents', undefined, 'Table of contents')"
    v-bind="rest"
    :class="classes"
  >
    <ul class="space-y-1 text-sm">
      <li
        v-for="(item, i) in items"
        :key="item.id"
        :style="{ paddingInlineStart: `${(item.depth ?? 0) * IndentStep}px` }"
      >
        <a
          :href="`#${item.id}`"
          :aria-current="item.id === activeId ? 'location' : undefined"
          :class="entryClasses(item)"
          @click="follow($event, item.id)"
        >
          <slot name="label" :item="item" :index="i">{{ item.label }}</slot>
        </a>
      </li>
    </ul>
  </nav>
</template>
