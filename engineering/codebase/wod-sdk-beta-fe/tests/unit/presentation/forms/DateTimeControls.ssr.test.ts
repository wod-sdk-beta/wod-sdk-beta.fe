import { expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { Temporal } from 'temporal-polyfill';
import { DateInput } from '@src/presentation/forms';

it.each([true, false])('sends the date in the markup of the server, in a native field: %s', async (isNative) => {
  const modelValue = Temporal.PlainDate.from('2026-03-04');
  const html = await renderToString(createSSRApp({ render: () => h(DateInput, { isNative, modelValue }) }));
  expect(html).toContain('value="2026-03-04"');
});
