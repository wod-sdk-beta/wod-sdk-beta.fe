<script lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import type { AppSwitcherItem } from './AppSwitcherMenu.vue';
import { HeadingClass, OtherSiteClass, SiteClass, TileClass, TileIconClass } from './AppSwitcherMenu.variants';

/** @internal Defines props for the app switcher's body, shared by its popover and its phone dialog. */
export interface AppSwitcherMenuPanelProps {
  /** The workspace apps, drawn as tiles; their hrefs are already checked. */
  readonly apps: ReadonlyArray<AppSwitcherItem>;

  /** The public sites, drawn as new-tab links under a divider; their hrefs are already checked. */
  readonly sites: ReadonlyArray<AppSwitcherItem>;

  /** The key of the open app or site. */
  readonly current: string;

  /** The sites group heading. */
  readonly sitesLabel: string;

  /** The screen-reader text after each new-tab link. */
  readonly newTabLabel: string;
}

/** @internal The attributes of the open entry, a button that only closes the menu. */
const CurrentAttrs = { type: 'button', 'aria-current': 'true' } as const;

/** @internal The attributes that open a site beside the app. */
const NewTabAttrs = { target: '_blank', rel: 'noopener noreferrer' } as const;
</script>

<script setup lang="ts">
import { ExternalLink } from 'lucide-vue-next';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';

/** Renders the app switcher's body: the workspace apps as tiles, then the public sites as new-tab links. */
defineOptions({ name: 'AppSwitcherMenuPanel', inheritAttrs: false });

const props = defineProps<AppSwitcherMenuPanelProps>();

const emit = defineEmits<{
  /** Fires when the reader opens another app or site; the link's own navigation proceeds. */
  select: [item: AppSwitcherItem, event: MouseEvent];

  /** Fires when the reader picks anything, the current entry included; the owner closes the menu. */
  close: [];
}>();

const sitesId = useId('app-switcher-sites');

function isCurrent(item: AppSwitcherItem): boolean {
  return item.key === props.current;
}

function elementOf(item: AppSwitcherItem): HtmlElement {
  return isCurrent(item) ? HtmlElement.Button : HtmlElement.Anchor;
}

/** Returns the glyph of an app without an icon: its label's first character. */
function initialOf(label: string): string {
  return (Array.from(label.trim())[0] ?? '').toLocaleUpperCase();
}

function pick(item: AppSwitcherItem, event: MouseEvent): void {
  if (!isCurrent(item)) emit('select', item, event);
  emit('close');
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <ul v-if="props.apps.length > 0" role="list" class="grid grid-cols-1 gap-1 sm:grid-cols-2">
      <li v-for="app in props.apps" :key="app.key">
        <component
          :is="elementOf(app)"
          v-bind="isCurrent(app) ? CurrentAttrs : { href: app.href }"
          :class="[TileClass, isCurrent(app) ? 'bg-primary-soft' : 'hover:bg-muted active:bg-muted']"
          @click="pick(app, $event)"
        >
          <span
            aria-hidden="true"
            :class="[
              TileIconClass,
              isCurrent(app)
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'border-primary/10 bg-primary-soft/70 text-primary-soft-foreground',
            ]"
            data-app-switcher-icon
          >
            <Icon v-if="app.icon" :icon="app.icon" :size="18" />
            <template v-else>{{ initialOf(app.label) }}</template>
          </span>
          <span class="min-w-0">
            <span
              :class="[
                'block truncate text-sm font-semibold',
                isCurrent(app) ? 'text-primary-soft-foreground' : 'text-foreground',
              ]"
              >{{ app.label }}</span
            >
            <span
              v-if="app.description"
              class="block truncate text-xs text-muted-foreground"
              :title="app.description"
              >{{ app.description }}</span
            >
          </span>
        </component>
      </li>
    </ul>
    <template v-if="props.sites.length > 0">
      <div v-if="props.apps.length > 0" aria-hidden="true" class="h-px bg-border" data-app-switcher-divider />
      <h3 :id="sitesId" :class="HeadingClass">{{ props.sitesLabel }}</h3>
      <ul role="list" :aria-labelledby="sitesId" class="flex flex-wrap gap-2 px-1 [--coarse-hit-gap:10px]">
        <li v-for="site in props.sites" :key="site.key">
          <component
            :is="elementOf(site)"
            v-bind="isCurrent(site) ? CurrentAttrs : { href: site.href, ...NewTabAttrs }"
            :class="[
              SiteClass,
              isCurrent(site) ? 'border-primary/15 bg-primary-soft text-primary-soft-foreground' : OtherSiteClass,
            ]"
            @click="pick(site, $event)"
            >{{ site.label
            }}<template v-if="!isCurrent(site)"
              ><Icon :icon="ExternalLink" :size="14" /><span class="sr-only">{{
                ` ${props.newTabLabel}`
              }}</span></template
            ></component
          >
        </li>
      </ul>
    </template>
  </div>
</template>
