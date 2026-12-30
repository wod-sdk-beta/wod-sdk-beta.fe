import { nextTick } from 'vue';
import { spokenText } from './SpokenText';

/** Refers to how often a picker is looked at before it counts as stuck. */
const Attempts = 200;

/** Refers to the wait between two looks, in milliseconds. */
const IntervalMs = 5;

/** Picks the option read as `label` in the picker behind `trigger`; needs real timers and an attached mount. */
export async function pickOption(trigger: Element, label: string): Promise<void> {
  if (trigger.getAttribute('aria-expanded') !== 'true') (trigger as HTMLElement).click();

  let labels: Array<string> = [];
  const { list, option } = await until(
    () => {
      // Read at each look: a trigger may name its list only while the list is open.
      const listId = trigger.getAttribute('aria-controls');
      const list = listId ? trigger.ownerDocument.getElementById(listId) : null;
      const options = [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
      labels = options.map(spokenText);
      const option = options[labels.indexOf(label)];
      return list && option ? { list, option } : null;
    },
    () => `No option "${label}" in the picker: [${labels.join(', ')}]`,
  );
  if (option.getAttribute('aria-disabled') === 'true') throw new Error(`The option "${label}" is disabled`);

  option.click();
  await nextTick();
  if (list.getAttribute('aria-multiselectable') === 'true') return;
  await until(
    () => !list.isConnected,
    () => `The picker stayed open after "${label}" was picked`,
  );
}

async function until<T>(read: () => T | null | false, failure: () => string): Promise<T> {
  for (let attempt = 0; attempt < Attempts; attempt++) {
    await nextTick();
    const found = read();
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, IntervalMs));
  }
  throw new Error(failure());
}
