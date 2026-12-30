<script setup lang="ts">
/**
 * Type fixture for the picker payload contract (`ChoiceValue`), compiled by `vue-tsc` in `pnpm typecheck`; it never
 * mounts. A line that must NOT compile carries `<!-- @vue-expect-error -->` above it, so the fixture fails twice
 * over: when a good binding stops compiling, and when a crossed one starts to.
 */
import { ref } from 'vue';
import { Equality } from '@src/foundation/collections';
import {
  CascaderPicker,
  ComboboxPicker,
  ListboxPicker,
  MultiSelectPicker,
  PillSelect,
  SelectPicker,
  SliderInput,
  ToggleGroup,
  TransferPicker,
  optionsOf,
} from '@src/presentation/forms';

const opts = ['a', 'b'] as const;
type Opt = (typeof opts)[number];
const options = opts.map((value) => ({ value, label: value }));

const single = ref<Opt | null>(null);
const multiple = ref<ReadonlyArray<Opt>>([]);
const text = ref<string | null>(null);
const texts = ref<ReadonlyArray<string>>([]);
const level = ref<number>(5);
const cascade = [{ value: 'a', label: 'A', children: [{ value: 'b', label: 'B' }] }];
const transfer = options;
const status = ref<Opt>('a');
const statusOptions = optionsOf({ a: 'A', b: 'B' } satisfies Record<Opt, string>);
const counted = [{ value: 'a', label: 'A', count: 3 }];
interface User {
  readonly id: number;
  readonly name: string;
}
const users: ReadonlyArray<User> = [{ id: 1, name: 'Aziza' }];
const ownerId = ref(1);
const owner = ref<User | null>(null);
const pageSize = ref(10);
</script>

<template>
  <ListboxPicker v-model="single" />
  <ListboxPicker v-model="multiple" is-multiple />
  <!-- @vue-expect-error -->
  <ListboxPicker v-model="single" is-multiple />
  <!-- @vue-expect-error -->
  <ListboxPicker v-model="multiple" />

  <PillSelect v-model="text" :options="options" />
  <PillSelect v-model="texts" :options="options" is-multiple />
  <!-- @vue-expect-error -->
  <PillSelect v-model="text" :options="options" is-multiple />
  <!-- @vue-expect-error -->
  <PillSelect v-model="texts" :options="options" />

  <ToggleGroup v-model="single" :options="options" />
  <ToggleGroup v-model="multiple" :options="options" is-multiple />
  <!-- @vue-expect-error -->
  <ToggleGroup v-model="single" :options="options" is-multiple />
  <!-- @vue-expect-error -->
  <ToggleGroup v-model="multiple" :options="options" />

  <!-- a typed handler that mutates the emitted path or keys does not compile: both arrive readonly -->
  <CascaderPicker :options="cascade" @update:model-value="(path) => path?.length" />
  <!-- @vue-expect-error -->
  <CascaderPicker :options="cascade" @update:model-value="(path) => path?.push('x')" />
  <TransferPicker :options="transfer" @update:model-value="(keys) => keys.length" />
  <!-- @vue-expect-error -->
  <TransferPicker :options="transfer" @update:model-value="(keys) => keys.push('a')" />

  <SliderInput v-model="level" />
  <!-- @vue-expect-error -->
  <SliderInput model-value="5" />

  <ComboboxPicker v-model="text" />
  <ComboboxPicker v-model="text" :options="options" />

  <!-- the options give the value type; a picker that cannot be cleared never emits `null` -->
  <SelectPicker v-model="status" :options="statusOptions" />
  <SelectPicker :options="counted" @update:model-value="(value) => value.toUpperCase()" />
  <!-- @vue-expect-error -->
  <SelectPicker is-clearable :options="counted" @update:model-value="(value) => value.toUpperCase()" />
  <!-- @vue-expect-error -->
  <SelectPicker :model-value="5" :options="statusOptions" />

  <!-- the option shapes of `SelectPicker.spec.md` § Options -->
  <SelectPicker v-model="ownerId" :options="users.map(({ id, name }) => ({ value: id, label: name }))" />
  <SelectPicker
    v-model="owner"
    is-clearable
    :options="users.map((user) => ({ value: user, label: user.name }))"
    :is-equal="Equality.byKey((user) => user.id)"
    :serialize-value="(user) => String(user.id)"
  />
  <SelectPicker v-model="single" :options="[{ value: null, label: 'All' }, ...statusOptions]" />
  <!-- @vue-expect-error -->
  <SelectPicker
    :options="[{ value: null, label: 'All' }, ...statusOptions]"
    @update:model-value="(value) => value.toUpperCase()"
  />
  <SelectPicker v-model="status" :options="statusOptions.map((option) => ({ ...option, isDisabled: true }))" />
  <SelectPicker v-model="pageSize" :options="[10, 25].map((size) => ({ value: size, label: size }))" />

  <!-- the option slot gets the caller's own option type -->
  <SelectPicker :options="counted">
    <template #option="{ option }">{{ option.count.toFixed() }}</template>
  </SelectPicker>
  <MultiSelectPicker v-model="multiple" :options="statusOptions" />
  <MultiSelectPicker :options="counted">
    <template #option="{ option }">{{ option.count.toFixed() }}</template>
  </MultiSelectPicker>
</template>
