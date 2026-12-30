<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';

/** Defines props for one choice of an account menu. */
export interface AccountMenuOptionProps {
  /** The value this row selects. */
  readonly value: string;

  /** The row label. */
  readonly label: string;

  /** The leading icon. */
  readonly icon?: IconAdapter;

  /** The muted text at the end of the row. */
  readonly description?: string;
}
</script>

<script setup lang="ts">
import { Check } from 'lucide-vue-next';
import { Icon } from '../../../foundation/icons';
import MenuRadioItem from '../menu/MenuRadioItem.vue';

/** Renders one single-choice row, with a check beside the current one. */
defineOptions({ name: 'AccountMenuOption' });

const props = defineProps<AccountMenuOptionProps>();
</script>

<template>
  <MenuRadioItem :value="props.value">
    <template #indicator="{ isChecked }"><Icon v-if="isChecked" :icon="Check" :size="14" /></template>
    <Icon v-if="props.icon" :icon="props.icon" :size="15" class="text-muted-foreground" />
    <span class="min-w-0 truncate">{{ props.label }}</span>
    <span v-if="props.description" class="ms-auto shrink-0 text-xs text-muted-foreground">{{ props.description }}</span>
  </MenuRadioItem>
</template>
