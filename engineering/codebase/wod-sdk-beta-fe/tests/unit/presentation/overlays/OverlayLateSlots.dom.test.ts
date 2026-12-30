import { expect, it, vi } from 'vitest';
import { h, nextTick, shallowRef, type VNode } from 'vue';
import { mount } from '@vue/test-utils';
import {
  ActionSheet,
  CommandPaletteModal,
  CommandPaletteModalContent,
  CommandPaletteModalGroup,
  CommandPaletteModalList,
  ConfirmPopover,
  Tooltip,
  TypedConfirmModal,
} from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

/* A slot the caller adds with a `v-if` once the overlay is up. */

type Slots = Record<string, () => VNode | string>;

interface LateSlotCase {
  readonly name: string;

  /** Renders the open overlay with the slots it has now. */
  readonly render: (late: Slots) => VNode;

  /** The slots that arrive after mount. */
  readonly late: ReadonlyArray<string>;
}

const Cases: ReadonlyArray<LateSlotCase> = [
  {
    name: 'ActionSheet',
    late: ['title', 'description'],
    render: (late) =>
      h(ActionSheet, { open: true, 'aria-label': 'Draft' }, { default: () => h('button', 'Delete'), ...late }),
  },
  {
    name: 'ConfirmPopover',
    late: ['description'],
    render: (late) =>
      h(ConfirmPopover, { open: true, title: 'Delete?' }, { default: () => h('button', 'Delete'), ...late }),
  },
  {
    name: 'TypedConfirmModal',
    late: ['description'],
    render: (late) => h(TypedConfirmModal, { open: true, title: 'Delete?' }, late),
  },
  {
    name: 'CommandPaletteModalGroup',
    late: ['label'],
    render: (late) =>
      h(CommandPaletteModal, { open: true }, () =>
        h(CommandPaletteModalContent, { 'aria-label': 'Commands' }, () =>
          h(CommandPaletteModalList, null, () =>
            h(CommandPaletteModalGroup, null, { default: () => h('button', 'Delete'), ...late }),
          ),
        ),
      ),
  },
  {
    name: 'Tooltip',
    late: ['content'],
    render: (late) => h(Tooltip, { open: true }, { default: () => h('button', 'Delete'), ...late }),
  },
];

it.each(Cases)('$name shows a slot that arrives after mount', async ({ render, late }) => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
  const isLate = shallowRef(false);
  const slots = (): Slots =>
    isLate.value ? Object.fromEntries(late.map((name) => [name, () => h('span', `the late ${name}`)])) : {};
  mount({ render: () => render(slots()) }, { attachTo: document.body });
  await settle();
  expect(document.body.textContent).not.toContain('the late');

  isLate.value = true;
  await nextTick();
  await settle();
  for (const name of late) expect(document.body.textContent).toContain(`the late ${name}`);
});
