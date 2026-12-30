<script lang="ts">
import type { AccountMenuOrganization } from './AccountMenuEntries';

/** Defines props for the header of an account menu. */
export interface AccountMenuIdentityProps {
  /** The signed-in person's display name. */
  readonly name?: string;

  /** The second line — the email or the role. */
  readonly description?: string;

  /** The one organization the person belongs to. */
  readonly organization?: AccountMenuOrganization;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';

/** Renders who is signed in, heading the menu. */
defineOptions({ name: 'AccountMenuIdentity' });

const props = defineProps<AccountMenuIdentityProps>();

/** The organization line: its name, then the person's role there. */
const organizationLine = computed(() =>
  [props.organization?.label, props.organization?.description].filter(Boolean).join(' · '),
);
</script>

<template>
  <div class="min-w-0 px-2 py-1.5" data-account-menu-identity>
    <p v-if="props.name" class="truncate text-sm font-semibold text-foreground">{{ props.name }}</p>
    <p v-if="props.description" class="truncate text-xs text-muted-foreground">{{ props.description }}</p>
    <p v-if="organizationLine" class="truncate text-xs text-muted-foreground" data-account-menu-organization>
      {{ organizationLine }}
    </p>
  </div>
</template>
