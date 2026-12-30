import { describe, expect, it } from 'vitest';
import { createHouseFormEngine } from '@src/formsEngine/adapters/house/HouseFormCore';
import { ResultExtensions, type Result } from '@src/foundation/results';

/** Drains the microtasks an engine takes to reach `onSubmit` or to settle a released one. */
async function flush(): Promise<void> {
  for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
}

/** A house engine whose `onSubmit` records each title and answers when the case releases it. */
function heldForm() {
  const sent: Array<string> = [];
  const releases: Array<() => void> = [];
  const form = createHouseFormEngine(() => ({
    defaultValues: { title: 'saved' },
    onSubmit: ({ title }: { title: string }) => {
      sent.push(title);
      return new Promise<Result<unknown>>((resolve) => releases.push(() => resolve(ResultExtensions.ok(undefined))));
    },
  }));
  return { form, sent, release: () => releases.shift()!() };
}

describe('the submit queue', () => {
  it('queues one trailing latest snapshot behind a submit in flight', async () => {
    const { form, sent, release } = heldForm();
    form.setValue('title', 'first');
    const pending = form.submit();
    await flush();
    form.setValue('title', 'second');
    void form.submit();
    form.setValue('title', 'third');
    void form.submit();
    release();
    await flush();
    release();
    expect(await pending).toBe(true);
    expect(sent).toEqual(['first', 'third']);
  });

  it.each([
    ['a reset', (form: ReturnType<typeof heldForm>['form']) => form.reset()],
    ['a cancel', (form: ReturnType<typeof heldForm>['form']) => form.cancelSubmit()],
    ['a disposal', (form: ReturnType<typeof heldForm>['form']) => form.dispose()],
  ])('drops the queued snapshot on %s, even with an edit in the same turn', async (_label, interrupt) => {
    const { form, sent } = heldForm();
    form.setValue('title', 'first');
    const pending = form.submit();
    await flush();
    form.setValue('title', 'second');
    void form.submit();
    interrupt(form);
    form.setValue('title', 'edited after');
    expect(await pending).toBe(false);
    await flush();
    expect(sent).toEqual(['first']);
  });
});
