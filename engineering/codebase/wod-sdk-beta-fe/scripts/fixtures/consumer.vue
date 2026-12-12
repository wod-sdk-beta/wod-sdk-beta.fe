<script setup lang="ts">
import { defineConfig, json } from '@wod-sdk-beta/fe/foundation/config';
import { createFlagClient, useObjectFlag } from '@wod-sdk-beta/fe/flags';
import { createAuthBridge } from '@wod-sdk-beta/fe/auth';
import { createApiClient, ApiFailureFactory } from '@wod-sdk-beta/fe/foundation/http';
import { shallowRef } from 'vue';
import { ExactNumber } from '@wod-sdk-beta/fe/foundation/numbers';
import { ResultExtensions } from '@wod-sdk-beta/fe/foundation/results';
import { useAppForm } from '@wod-sdk-beta/fe/forms-engine/house';
import { useFieldArray } from '@wod-sdk-beta/fe/forms-engine';
import { Button } from '@wod-sdk-beta/fe/presentation/actions';
import { ExactNumberInput, TextInput, Field } from '@wod-sdk-beta/fe/presentation/forms';
import { DataTable, type DataTableColumn } from '@wod-sdk-beta/fe/presentation/display';

const decodeTitle = (value: unknown) =>
  typeof value === 'object' && value !== null && 'title' in value && typeof value.title === 'string'
    ? ResultExtensions.ok({ title: value.title })
    : ResultExtensions.fail('invalid');
const config = defineConfig({ view: json(decodeTitle, { defaultFactory: () => ({ title: '' }) }) }, { sources: [] });
config.view.title.toUpperCase();
const flags = createFlagClient();
flags.getObject('view', { title: '' }, decodeTitle).title.toUpperCase();
const view = useObjectFlag('view', { title: '' }, decodeTitle);
view.value.title.toUpperCase();
const bridge = createAuthBridge<{ id: string }>({ getIdentity: (user) => user.id });
const api = createApiClient({ scope: bridge.scope, onUnauthorized: bridge.onUnauthorized });
async function detailed(): Promise<void> {
  const response = await api.detailed.get('/title', {
    decode: (value) => ResultExtensions.mapFailure(decodeTitle(value), () => ApiFailureFactory.create('validation')),
  });
  if (response.ok) response.value.value.title.toUpperCase();
}
void detailed;

const result = ExactNumber.parse('9223372036854775807.01');
const amount = shallowRef<ExactNumber | null>(result.ok ? result.value : null);
type Item = { kind: 'link'; title: string } | { kind: 'counter'; count: number };
const form = useAppForm({
  defaultValues: { name: '', count: 1, links: [{ title: 'Example' }], items: [] as Item[] },
  onSubmit: async () => ResultExtensions.ok(undefined),
});
const links = useFieldArray<{ title: string }>(form, 'links');
const items = useFieldArray<Item>(form, 'items');
const counters = items.variant((item): item is Extract<Item, { kind: 'counter' }> => item.kind === 'counter');
const rows = [{ name: 'Ada', count: 1 }];
const columns: ReadonlyArray<DataTableColumn<(typeof rows)[number]>> = [
  { key: 'name', header: 'Name', accessor: (row) => row.name },
];
</script>

<template>
  <form id="consumer-form" @submit.prevent="form.handleSubmit">
    <Field :field="form.field('name')" :label="form.field('name').value.toUpperCase()" v-slot="{ field }">
      <TextInput
        v-model="field.value"
        name="name"
        form="consumer-form"
        autocomplete="name"
        @blur="field.onBlur"
        @input="(event) => event.currentTarget"
        @keydown="(event) => event.key.toUpperCase()"
      />
    </Field>
    <Field :field="form.field('count')" v-slot="{ field }"
      ><span>{{ field.value.toFixed(2) }}</span></Field
    >
    <template v-for="row in links.rows" :key="row.key">
      <Field :field="links.field(row.index, 'title')" v-slot="{ field }"><TextInput v-model="field.value" /></Field>
    </template>
    <template v-for="row in items.rows" :key="row.key">
      <Field v-if="counters.matches(row.index)" :field="counters.field(row.index, 'count')" v-slot="{ field }">
        {{ field.value.toFixed(2) }}
      </Field>
    </template>
    <ExactNumberInput
      v-model="amount"
      @invalid="
        (failure, draft) => {
          failure.code.toUpperCase();
          draft.toUpperCase();
        }
      "
    />
    <DataTable :data="rows" :columns="columns">
      <template #cell="{ row }">{{ row.name.toUpperCase() }}: {{ row.count.toFixed() }}</template>
    </DataTable>
    <Button type="submit">Save</Button>
  </form>
</template>
