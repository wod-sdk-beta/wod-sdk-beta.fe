<script setup lang="ts">
/**
 * Type fixture for the picker payload contract (`ChoiceValue`), compiled by `vue-tsc` in `pnpm typecheck`; it never
 * mounts. A line that must NOT compile carries `<!-- @vue-expect-error -->` above it, so the fixture fails twice
 * over: when a good binding stops compiling, and when a crossed one starts to.
 */
import { ref } from 'vue';
import {
  CascaderPicker,
  ComboboxPicker,
  ListboxPicker,
  PillSelect,
  SliderInput,
  ToggleGroup,
  TransferPicker,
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
const transfer = opts.map((key) => ({ key, label: key }));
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
</template>
