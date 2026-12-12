<script setup lang="ts">
import { ExactNumberInput, Field } from '@wod-sdk-beta/fe/presentation/forms';
import { useAppForm } from '@wod-sdk-beta/fe/forms-engine/house';
import { ResultExtensions } from '@wod-sdk-beta/fe/foundation/results';
const form = useAppForm({ defaultValues: { title: '' }, onSubmit: async () => ResultExtensions.ok(undefined) });
</script>
<template>
  <ExactNumberInput :model-value="1" />
  <Field :field="form.field('title')" v-slot="{ field }">{{ field.value.toFixed() }}</Field>
</template>
