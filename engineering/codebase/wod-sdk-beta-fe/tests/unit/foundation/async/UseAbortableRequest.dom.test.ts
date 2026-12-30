import { flushPromises, mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { deferred, useAbortableRequest } from '@src/foundation/async';
import { ResultExtensions, type Result } from '@src/foundation/results';

/* The form a page writes: the failure, else the answer. A retry must not bring back what the failure replaced. */

it('keeps the failure on screen while the retry goes, never the greeting from before it', async () => {
  const pending: Array<(result: Result<string, string>) => void> = [];
  const asked: Array<string> = [];
  const Greeter = defineComponent({
    setup() {
      const name = ref('Ann');
      const { value, failure, isPending, run } = useAbortableRequest((_signal, who: string) => {
        asked.push(who);
        const answer = deferred<Result<string, string>>();
        pending.push(answer.resolve);
        return answer.promise;
      });
      function submit(event: Event): void {
        event.preventDefault();
        void run(name.value);
      }
      return () =>
        h('form', { onSubmit: submit }, [
          h('input', {
            value: name.value,
            onInput: (event: Event) => (name.value = (event.target as HTMLInputElement).value),
          }),
          failure.value ? h('p', failure.value) : value.value ? h('p', value.value) : null,
          h('button', { disabled: isPending.value }, 'Greet'),
        ]);
    },
  });
  const form = mount(Greeter);
  const shown = (): string | null => (form.find('p').exists() ? form.get('p').text() : null);
  async function answer(result: Result<string, string>): Promise<void> {
    pending.shift()!(result);
    await flushPromises();
  }

  await form.trigger('submit');
  await answer(ResultExtensions.ok('Hello, Ann!'));
  expect(shown()).toBe('Hello, Ann!');

  await form.get('input').setValue('Bob');
  await form.trigger('submit');
  await answer(ResultExtensions.fail('Service unavailable'));
  expect(shown()).toBe('Service unavailable');

  await form.trigger('submit');
  expect(form.get('button').attributes('disabled')).toBeDefined();
  expect(shown()).toBe('Service unavailable');

  await answer(ResultExtensions.ok('Hello, Bob!'));
  expect(shown()).toBe('Hello, Bob!');
  expect(asked).toEqual(['Ann', 'Bob', 'Bob']);
});
