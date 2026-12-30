<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Placement } from '../../../foundation/primitives';
import type { SurfaceVariant } from '../../../foundation/styles';
import type { AccountMenuLocale, AccountMenuOrganization, AccountMenuVersion } from './AccountMenuEntries';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the avatar menu that ends an app's top bar. */
export interface AccountMenuProps extends /* @vue-ignore */ Omit<NativeButtonAttributes, 'disabled'> {
  /** The signed-in person's display name. Omitted, the trigger shows a person glyph and the header hides. */
  readonly name?: string;

  /** Shows the name beside the avatar on a desktop-wide screen. Default `false`. */
  readonly showName?: boolean;

  /** The header's second line — the email or the role. */
  readonly description?: string;

  /** The avatar image; without one, or when it fails, the initials or the person glyph show. */
  readonly avatarSrc?: string | null;

  /** The open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** Where the menu sits against the trigger. Default `bottom-end`, for a trigger at the end of the bar. */
  readonly placement?: Placement;

  /** The disabled state — the trigger cannot open the menu, and an open menu closes. */
  readonly isDisabled?: boolean;

  /** The loading state — a session or sign-out in flight; blocks the trigger like `isDisabled` and marks it busy. */
  readonly isLoading?: boolean;

  /** The appearance toggle — the system, light and dark rows. Default `true`; needs a `ColorModeProvider`. */
  readonly showAppearance?: boolean;

  /** The interface languages, in display order. Fewer than two hide the language rows. */
  readonly locales?: ReadonlyArray<AccountMenuLocale>;

  /** The current interface language's `value`. The `v-model:locale` binding target. */
  readonly locale?: string;

  /** The person's organizations, in display order. Fewer than two hide the switcher. */
  readonly organizations?: ReadonlyArray<AccountMenuOrganization>;

  /** The current organization's `id`. The `v-model:organization` binding target. */
  readonly organization?: string;

  /** Every running service's version, in display order — the frontend first, then each backend service. */
  readonly versions?: ReadonlyArray<AccountMenuVersion>;

  /** Fires on sign out — bind `@sign-out`. A prop, not an emit, so its presence can render the row. */
  readonly onSignOut?: () => unknown;

  /** The menu's accessible name. Default `"Account"`, localized. */
  readonly menuLabel?: string;

  /** The trigger's accessible name; `{name}` becomes the name. Default `"Account menu for {name}"`, localized. */
  readonly triggerLabel?: string;

  /** The trigger's accessible name without a `name`. Default `"Account menu"`, localized. */
  readonly anonymousTriggerLabel?: string;

  /** The appearance group heading. Default `"Appearance"`, localized. */
  readonly appearanceLabel?: string;

  /** The row that follows the device setting. Default `"System"`, localized. */
  readonly systemModeLabel?: string;

  /** The light row. Default `"Light"`, localized. */
  readonly lightModeLabel?: string;

  /** The dark row. Default `"Dark"`, localized. */
  readonly darkModeLabel?: string;

  /** The language group heading. Default `"Language"`, localized. */
  readonly languageLabel?: string;

  /** The organization group heading. Default `"Organization"`, localized. */
  readonly organizationLabel?: string;

  /** The versions group heading. Default `"Versions"`, localized. */
  readonly versionsLabel?: string;

  /** The sign-out row. Default `"Sign out"`, localized. */
  readonly signOutLabel?: string;

  /** The menu's surface recipe. Default the menu's own. */
  readonly variant?: SurfaceVariant;

  /** Extra classes on the menu surface. */
  readonly panelClass?: HTMLAttributes['class'];
}
</script>

<script setup lang="ts">
import { computed, inject, useTemplateRef, watch } from 'vue';
import { ChevronDown, LogOut, Monitor, Moon, Sun, UserRound } from 'lucide-vue-next';
import { dataAttr } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { ColorModeKey } from '../../../foundation/primitives';
import { useOpenState } from '../../../foundation/state';
import { cn, ColorMode, ColorModePreference, Size, Tone, useRootAttrs } from '../../../foundation/styles';
import Avatar from '../../display/avatar/Avatar.vue';
import DropdownMenu from '../dropdownMenu/DropdownMenu.vue';
import DropdownMenuContent from '../dropdownMenu/DropdownMenuContent.vue';
import DropdownMenuTrigger from '../dropdownMenu/DropdownMenuTrigger.vue';
import MenuItem from '../menu/MenuItem.vue';
import MenuRadioGroup from '../menu/MenuRadioGroup.vue';
import MenuSeparator from '../menu/MenuSeparator.vue';
import {
  accountMenuChevronVariants,
  accountMenuPanelVariants,
  accountMenuTriggerVariants,
} from './AccountMenu.variants';
import AccountMenuIdentity from './AccountMenuIdentity.vue';
import AccountMenuOption from './AccountMenuOption.vue';
import { AccountMenuSection } from './AccountMenuSection';
import AccountMenuVersions from './AccountMenuVersions.vue';

/** Renders the avatar menu that ends an app's top bar: who is signed in, the app's preferences and sign out. */
defineOptions({ name: 'AccountMenu', inheritAttrs: false });

const slots = defineSlots<{
  /** The account-level destinations — `MenuItem` rows such as account settings, placed after the switcher. */
  items?(): unknown;
}>();

/* An absent `open` stays `undefined`, which selects uncontrolled mode. */
const componentProps = withDefaults(defineProps<AccountMenuProps>(), {
  name: undefined,
  showName: false,
  description: undefined,
  avatarSrc: undefined,
  open: undefined,
  defaultOpen: false,
  placement: Placement.BottomEnd,
  isDisabled: false,
  isLoading: false,
  showAppearance: true,
  locales: () => [],
  locale: undefined,
  organizations: () => [],
  organization: undefined,
  versions: () => [],
  onSignOut: undefined,
  triggerLabel: undefined,
  variant: undefined,
  panelClass: undefined,
});

const emit = defineEmits<{
  /** Fires when the menu opens or closes — the `v-model:open` half. */
  'update:open': [open: boolean];

  /** Fires when the reader picks another interface language — the `v-model:locale` half. */
  'update:locale': [locale: string];

  /** Fires when the reader picks another organization — the `v-model:organization` half. */
  'update:organization': [organization: string];
}>();

const props = useLocaleDefaults(componentProps, 'AccountMenu', {
  menuLabel: 'Account',
  anonymousTriggerLabel: 'Account menu',
  appearanceLabel: 'Appearance',
  systemModeLabel: 'System',
  lightModeLabel: 'Light',
  darkModeLabel: 'Dark',
  languageLabel: 'Language',
  organizationLabel: 'Organization',
  versionsLabel: 'Versions',
  signOutLabel: 'Sign out',
});

const i18n = useLocale();
const identityId = useId('account-menu-identity');
const trigger = useTemplateRef<InstanceType<typeof DropdownMenuTrigger>>('trigger');
const { open: isOpen, setOpen } = useOpenState(componentProps, emit);
const { classes, rest } = useRootAttrs(() => accountMenuTriggerVariants());

/* Optional: without a provider the appearance rows hide. */
const colorMode = inject(ColorModeKey, null);

const el = computed(() => trigger.value?.el ?? null);

/** Whether the trigger refuses to open the menu. */
const isBlocked = computed(() => props.isDisabled || props.isLoading);

/** The name to show, or nothing when nobody is named. */
const displayName = computed(() => props.name?.trim() || undefined);

/** The picture to show, or nothing — the avatar then shows the initials or the glyph. */
const pictureSrc = computed(() => props.avatarSrc?.trim() || undefined);

const triggerName = computed(() => {
  if (!displayName.value) return props.anonymousTriggerLabel;
  if (props.triggerLabel !== undefined) return props.triggerLabel.replaceAll('{name}', displayName.value);
  return i18n.t('AccountMenu.triggerLabel', { name: displayName.value }, 'Account menu for {name}');
});

/** The one organization a person belongs to, named in the header instead of a one-row switcher. */
const soleOrganization = computed(() => (props.organizations.length === 1 ? props.organizations[0] : undefined));

const hasIdentity = computed(() => Boolean(displayName.value || props.description || soleOrganization.value));

const appearances = computed(() => [
  { value: ColorModePreference.System, label: props.systemModeLabel, icon: Monitor },
  { value: ColorModePreference.Light, label: props.lightModeLabel, icon: Sun },
  { value: ColorModePreference.Dark, label: props.darkModeLabel, icon: Moon },
]);

/** The row the ambient mode marks: `system` while it follows the device, else the mode itself. */
const appearance = computed<ColorModePreference | null>(() => {
  if (!colorMode) return null;
  if (colorMode.followsSystem) return ColorModePreference.System;
  return colorMode.mode === ColorMode.Dark ? ColorModePreference.Dark : ColorModePreference.Light;
});

/** Closes a menu that is open while the trigger is blocked, since nothing in it may act then. */
watch(
  () => isOpen.value && isBlocked.value,
  (mustClose) => {
    if (mustClose) setOpen(false);
  },
  { immediate: true },
);

/** Returns the sections present, in display order; a function, because slots are read during render. */
function sections(): ReadonlyArray<AccountMenuSection> {
  const present: Record<AccountMenuSection, boolean> = {
    [AccountMenuSection.Identity]: hasIdentity.value,
    [AccountMenuSection.Organizations]: props.organizations.length > 1,
    [AccountMenuSection.Items]: slots.items !== undefined,
    [AccountMenuSection.Appearance]: props.showAppearance && colorMode !== null,
    [AccountMenuSection.Languages]: props.locales.length > 1,
    [AccountMenuSection.Versions]: props.versions.length > 0,
    [AccountMenuSection.SignOut]: props.onSignOut !== undefined,
  };
  return Object.values(AccountMenuSection).filter((section) => present[section]);
}

function handleOpen(open: boolean): void {
  if (!open || !isBlocked.value) setOpen(open);
}

function handleAppearance(value: string | null): void {
  if (value === ColorModePreference.System) colorMode?.followSystem();
  else if (value === ColorModePreference.Light) colorMode?.setMode(ColorMode.Light);
  else if (value === ColorModePreference.Dark) colorMode?.setMode(ColorMode.Dark);
}

function handleLocale(value: string | null): void {
  if (value !== null && value !== props.locale) emit('update:locale', value);
}

function handleOrganization(id: string | null): void {
  if (id !== null && id !== props.organization) emit('update:organization', id);
}

defineExpose({ el });
</script>

<template>
  <DropdownMenu :open="isOpen" :placement="props.placement" @update:open="handleOpen">
    <DropdownMenuTrigger
      ref="trigger"
      :aria-label="triggerName"
      :aria-busy="props.isLoading || undefined"
      :disabled="isBlocked"
      :data-loading="dataAttr(props.isLoading)"
      v-bind="rest"
      :class="classes"
    >
      <Avatar
        v-if="displayName || pictureSrc"
        :name="displayName"
        :src="pictureSrc"
        alt=""
        :size="Size.Sm"
        :is-loading="props.isLoading"
        data-account-menu-avatar
      >
        <!-- A picture without a name that fails to load falls back to the glyph, not to empty initials. -->
        <template v-if="!displayName" #fallback><Icon :icon="UserRound" :size="18" /></template>
      </Avatar>
      <span
        v-else
        aria-hidden="true"
        class="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
        data-account-menu-avatar
      >
        <Icon :icon="UserRound" :size="18" />
      </span>
      <span
        v-if="props.showName && displayName"
        :title="displayName"
        aria-hidden="true"
        class="hidden max-w-40 truncate text-sm font-medium lg:block"
        >{{ displayName }}</span
      >
      <Icon :icon="ChevronDown" :size="14" :class="accountMenuChevronVariants()" data-account-menu-chevron />
    </DropdownMenuTrigger>
    <DropdownMenuContent
      :aria-label="props.menuLabel"
      :aria-describedby="hasIdentity ? identityId : undefined"
      :variant="props.variant"
      :class="cn(accountMenuPanelVariants(), props.panelClass)"
    >
      <template v-for="(section, index) in sections()" :key="section">
        <MenuSeparator v-if="index > 0" />
        <AccountMenuIdentity
          v-if="section === AccountMenuSection.Identity"
          :id="identityId"
          :name="displayName"
          :description="props.description"
          :organization="soleOrganization"
        />
        <MenuRadioGroup
          v-else-if="section === AccountMenuSection.Organizations"
          :label="props.organizationLabel"
          :model-value="props.organization ?? null"
          data-account-menu-organizations
          @update:model-value="handleOrganization"
        >
          <!-- Many memberships scroll in their own band, so sign out stays in reach. -->
          <div class="max-h-44 overflow-y-auto overscroll-contain" data-account-menu-organization-list>
            <AccountMenuOption
              v-for="entry in props.organizations"
              :key="entry.id"
              :value="entry.id"
              :label="entry.label"
              :description="entry.description"
            />
          </div>
        </MenuRadioGroup>
        <slot v-else-if="section === AccountMenuSection.Items" name="items" />
        <MenuRadioGroup
          v-else-if="section === AccountMenuSection.Appearance"
          :label="props.appearanceLabel"
          :model-value="appearance"
          data-account-menu-appearance
          @update:model-value="handleAppearance"
        >
          <AccountMenuOption v-for="entry in appearances" :key="entry.value" v-bind="entry" />
        </MenuRadioGroup>
        <MenuRadioGroup
          v-else-if="section === AccountMenuSection.Languages"
          :label="props.languageLabel"
          :model-value="props.locale ?? null"
          data-account-menu-languages
          @update:model-value="handleLocale"
        >
          <AccountMenuOption
            v-for="entry in props.locales"
            :key="entry.value"
            :value="entry.value"
            :label="entry.label"
            :lang="entry.value"
          />
        </MenuRadioGroup>
        <AccountMenuVersions
          v-else-if="section === AccountMenuSection.Versions"
          :label="props.versionsLabel"
          :versions="props.versions"
        />
        <MenuItem v-else :tone="Tone.Danger" data-account-menu-sign-out @select="props.onSignOut?.()">
          <Icon :icon="LogOut" :size="15" />
          {{ props.signOutLabel }}
        </MenuItem>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
