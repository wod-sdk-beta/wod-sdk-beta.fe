import { describe, expect, it } from 'vitest';
import { createSSRApp, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { DataTable } from '@src/presentation/display';

/* A template parent compiles its slots for the server, which the rows call as plain slot functions. */
describe('DataTable server render', () => {
  it('renders the slots and the detail row of an expanded row', async () => {
    const app = createSSRApp({
      components: { DataTable: DataTable as Component },
      setup: () => ({
        columns: [
          { key: 'name', header: 'Name', isSortable: true },
          { key: 'team', header: 'Team', accessor: (row: { team: string }) => row.team },
        ],
        data: [{ name: 'Ada', team: 'Core' }],
      }),
      template: `
        <DataTable :columns="columns" :data="data" :default-expanded="[0]">
          <template #header="{ column }">h:{{ column.header }}</template>
          <template #cell="{ row, column }"><b v-if="column.key === 'name'">{{ row.name }}</b></template>
          <template #expanded="{ row }">about {{ row.name }}</template>
        </DataTable>`,
    });
    const html = await renderToString(app);
    expect(html).toContain('h:Name');
    expect(html).toContain('<b>Ada</b>');
    expect(html).toContain('Core');
    expect(html).toContain('about Ada');
  });
});
