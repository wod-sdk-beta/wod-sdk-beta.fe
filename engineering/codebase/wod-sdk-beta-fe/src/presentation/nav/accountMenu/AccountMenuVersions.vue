<script lang="ts">
import type { AccountMenuVersion } from './AccountMenuEntries';

/** Defines props for the versions band of an account menu. */
export interface AccountMenuVersionsProps {
  /** The group heading. */
  readonly label: string;

  /** The running services, in display order. */
  readonly versions: ReadonlyArray<AccountMenuVersion>;
}

/** @internal The visible length of a commit hash. */
const CommitLength = 7;
</script>

<script setup lang="ts">
import MenuGroup from '../menu/MenuGroup.vue';

/** Renders each running service's version, read-only. */
defineOptions({ name: 'AccountMenuVersions' });

const props = defineProps<AccountMenuVersionsProps>();

/** Returns the start of a commit hash, or nothing without one. */
function shortCommit(commit?: string): string {
  return commit?.trim().slice(0, CommitLength) ?? '';
}
</script>

<template>
  <MenuGroup :label="props.label" data-account-menu-versions>
    <div
      v-for="(entry, index) in props.versions"
      :key="`${index}:${entry.label}`"
      class="flex items-baseline justify-between gap-3 px-2 py-0.5 text-xs"
      data-account-menu-version
    >
      <span class="min-w-0 truncate text-muted-foreground">{{ entry.label }}</span>
      <span class="shrink-0 font-mono tabular-nums text-foreground"
        >{{ entry.version
        }}<span v-if="shortCommit(entry.commit)" class="text-muted-foreground">
          · {{ shortCommit(entry.commit) }}</span
        ></span
      >
    </div>
  </MenuGroup>
</template>
