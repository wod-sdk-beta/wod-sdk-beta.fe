<script setup lang="ts">
/**
 * Type fixture for the bound `Field` (`form.field(path)` into `Field :field`), compiled by `vue-tsc` in
 * `pnpm typecheck`; it never mounts. A line that must NOT compile carries `<!-- @vue-expect-error -->` above it, so the
 * fixture fails twice over: when a good binding stops compiling, and when a crossed one starts to.
 */
import { ResultExtensions } from '@src/foundation/results';
import { useFieldArray } from '@src/formsEngine';
import { useAppForm } from '@src/formsEngine/adapters/house';
import { CronInput, Field, TextInput } from '@src/presentation/forms';

interface Row {
  readonly name: string;
}

interface Values {
  readonly slug: string;
  readonly port: number;
  readonly rows: ReadonlyArray<Row>;
}

const form = useAppForm<Values>({
  defaultValues: { slug: '', port: 0, rows: [] },
  onSubmit: async () => ResultExtensions.ok(undefined),
});

// @ts-expect-error -- the engine carries no field component any more: the bound `Field` is the one route
void ('Field' satisfies keyof typeof form);

const rows = useFieldArray<Row>(form, 'rows');
const name: string = rows.field(0, 'name').value;
void name;
// @ts-expect-error -- `missing` is not a key of the row
rows.field(0, 'missing');
</script>

<template>
  <Field :field="form.field('slug')" v-slot="{ field }">
    <TextInput v-model="field.value" />
  </Field>
  <Field :field="form.field('slug')" v-slot="{ field }">
    <CronInput v-model="field.value" />
  </Field>
  <!-- a number field into a string-only control does not compile (TextInput itself takes `string | number`) -->
  <Field :field="form.field('port')" v-slot="{ field }">
    <!-- @vue-expect-error -->
    <CronInput v-model="field.value" />
  </Field>
</template>
