import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Menu, MenuItem } from '@src/presentation/nav/menu';

/* Type-to-select in a menu compares labels and typed letters as the option pickers do. */

async function openMenu(labels: ReadonlyArray<string>): Promise<(key: string) => string | null | undefined> {
  const anchor = document.body.appendChild(document.createElement('button'));
  mount(Menu, {
    props: { open: true, anchor },
    slots: { default: () => labels.map((label) => h(MenuItem, {}, () => label)) },
    attachTo: document.body,
  });
  await nextTick();
  const menu = document.querySelector('[role=menu]')!;
  return (key) => {
    menu.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    return document.activeElement?.textContent?.trim();
  };
}

describe('menu type-to-select', () => {
  it('finds an accented label by the plain letter, and a plain one by the accented letter', async () => {
    const type = await openMenu(['Alpha', 'École', 'Zone']);

    expect(type('e')).toBe('École');
    expect(type('é')).toBe('École');
  });

  it('takes an apostrophe as typed but no letter of the match', async () => {
    const type = await openMenu(['Oslo', 'O‘zbekiston']);

    type('o');
    type("'");
    expect(type('z')).toBe('O‘zbekiston');
  });
});
