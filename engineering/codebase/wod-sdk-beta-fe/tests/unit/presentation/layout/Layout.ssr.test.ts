import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { ResizablePanel, ResizablePanelsLayout, ResizableSeparator } from '@src/presentation/layout';
import { layoutCases } from './LayoutCases';
import { assertRendersOnServer } from '../../../support/Smoke';

/*
 * SSR tier: runs in the `ssr` project, which has no DOM globals. A component that touches
 * `window` / `document` at setup — or from an `immediate: true` watcher, which Vue runs on
 * the server — throws here and only here.
 */
describe('presentation/layout — server render', () => {
  for (const testCase of layoutCases) {
    if (testCase.skipSsr !== undefined) {
      it.skip(`${testCase.name} server-renders — ${testCase.skipSsr}`, () => undefined);
      continue;
    }

    it(`${testCase.name} server-renders`, async () => {
      await assertRendersOnServer(testCase);
    });
  }

  it('ResizablePanelsLayout gives each pane its share in the server page', async () => {
    const page = await renderToString(
      createSSRApp({
        render: () =>
          h(ResizablePanelsLayout, { defaultSizes: [30, 70] }, () => [
            h(ResizablePanel),
            h(ResizableSeparator),
            h(ResizablePanel),
          ]),
      }),
    );
    expect(page.match(/width:\d+%/g)).toEqual(['width:30%', 'width:70%']);
    expect(page).toContain('aria-valuenow="30"');
  });
});
