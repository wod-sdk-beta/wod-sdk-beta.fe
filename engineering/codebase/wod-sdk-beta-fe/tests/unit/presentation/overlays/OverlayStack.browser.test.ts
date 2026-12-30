import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type Ref, type VNode } from 'vue';
import { page, userEvent } from 'vitest/browser';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, MenuItem } from '@src/presentation/nav';
import {
  AlertModal,
  AlertModalAction,
  AlertModalContent,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  Modal,
  ModalContent,
  ModalTitle,
  ModalTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
} from '@src/presentation/overlays';
import '@src/index.css';

/* Overlays of different kinds opened from each other, driven by a real pointer, keyboard and focus. */

let wrapper: VueWrapper | null = null;

beforeAll(async () => {
  await page.viewport(1000, 700);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function render(node: () => VNode | Array<VNode | null>): void {
  wrapper = mount(defineComponent({ setup: () => () => h('main', node()) }), { attachTo: document.body });
}

const find = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);
const byText = (text: string): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('button, [role=menuitem]')].find((node) => node.textContent === text)!;
const focused = (): string | null | undefined => document.activeElement?.textContent;

/** Clicks a control once it is at rest, so the pointer lands on it. */
async function press(text: string): Promise<void> {
  await expect.poll(() => byText(text)).toBeDefined();
  await userEvent.click(byText(text));
}

/** Presses a control by key, where the case reads the focus a close hands back: WebKit focuses no clicked button. */
async function activate(text: string): Promise<void> {
  await expect.poll(() => byText(text)).toBeDefined();
  byText(text).focus();
  await userEvent.keyboard('{Enter}');
}

/** Presses the backdrop, beside every panel of these tests. */
async function pressBeside(): Promise<void> {
  await userEvent.click(page.elementLocator(document.documentElement), { position: { x: 60, y: 500 }, force: true });
}

/** Waits until the browser has painted `count` more frames. */
async function frames(count: number): Promise<void> {
  for (let frame = 0; frame < count; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** Whether a dialog is open: the lock goes the moment it starts to close, before its panel leaves. */
const isLocked = (): boolean => document.body.style.overflow === 'hidden';

/** The page once every overlay has gone: nothing locked, nothing inert, nothing left in the body. */
function residue(): Record<string, unknown> {
  return {
    overflow: document.body.style.overflow,
    inert: document.querySelectorAll('[inert]').length,
    panels: document.querySelectorAll('[role=dialog], [role=alertdialog], [role=menu], [role=tooltip]').length,
    backdrops: document.querySelectorAll('.ui-backdrop-overlay').length,
  };
}

const Clean = { overflow: '', inert: 0, panels: 0, backdrops: 0 };

const menu = (rows: () => Array<VNode>): VNode =>
  h(DropdownMenu, null, () => [
    h(DropdownMenuTrigger, null, () => 'Actions'),
    h(DropdownMenuContent, { 'aria-label': 'Actions' }, rows),
  ]);

const modal = (body: () => Array<VNode>): VNode =>
  h(Modal, null, () => [
    h(ModalTrigger, null, () => 'Open settings'),
    h(ModalContent, null, () => [h(ModalTitle, null, () => 'Settings'), ...body()]),
  ]);

const drawer = (body: () => Array<VNode>): VNode =>
  h(Drawer, null, () => [
    h(DrawerTrigger, null, () => 'Open filters'),
    h(DrawerContent, null, () => [h(DrawerTitle, null, () => 'Filters'), ...body()]),
  ]);

const popover = (body: () => Array<VNode>): VNode =>
  h(Popover, null, () => [
    h(PopoverTrigger, null, () => 'Pick a date'),
    h(PopoverContent, { 'aria-label': 'Date', 'data-popover': '' }, body),
  ]);

const row = (text: string, onSelect?: () => void): VNode => h(MenuItem, { onSelect }, () => text);

describe('Escape', () => {
  it('closes a menu before the modal it opened in, and hands focus back a step each time', async () => {
    render(() => modal(() => [menu(() => [row('Rename')])]));
    await activate('Open settings');
    await activate('Actions');
    await expect.poll(focused).toBe('Rename');

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => find('[role=menu]')).toBeNull();
    expect(find('[role=dialog]')).not.toBeNull();
    await expect.poll(focused).toBe('Actions');

    await userEvent.keyboard('{Escape}');
    await expect.poll(residue).toEqual(Clean);
    expect(focused()).toBe('Open settings');
  });

  it('closes a popover before the drawer it opened in', async () => {
    render(() => drawer(() => [popover(() => [h('button', 'Today')])]));
    await activate('Open filters');
    await activate('Pick a date');
    await expect.poll(focused).toBe('Today');

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => find('[data-popover]')).toBeNull();
    expect(find('[role=dialog]')).not.toBeNull();
    await expect.poll(focused).toBe('Pick a date');

    await userEvent.keyboard('{Escape}');
    await expect.poll(residue).toEqual(Clean);
    expect(focused()).toBe('Open filters');
  });

  it('closes a popover and its drawer on two quick presses', async () => {
    render(() => drawer(() => [popover(() => [h('button', 'Today')])]));
    await press('Open filters');
    await press('Pick a date');
    await expect.poll(focused).toBe('Today');
    await userEvent.keyboard('{Escape}{Escape}');
    await expect.poll(residue).toEqual(Clean);
  });
});

describe('an outside press', () => {
  it('closes a popover and keeps the drawer under it', async () => {
    render(() => drawer(() => [popover(() => [h('button', 'Today')])]));
    await press('Open filters');
    await press('Pick a date');
    await expect.poll(focused).toBe('Today');
    await pressBeside();
    await expect.poll(() => find('[data-popover]')).toBeNull();
    expect(isLocked()).toBe(true);
    await pressBeside();
    await expect.poll(residue).toEqual(Clean);
  });

  it('closes a menu and keeps the modal under it', async () => {
    render(() => modal(() => [menu(() => [row('Rename')])]));
    await press('Open settings');
    await press('Actions');
    await expect.poll(focused).toBe('Rename');
    await pressBeside();
    await expect.poll(() => find('[role=menu]')).toBeNull();
    expect(isLocked()).toBe(true);
  });
});

describe('a dialog opened from a menu', () => {
  const confirmFromMenu = (isOpen: Ref<boolean>): Array<VNode> => [
    menu(() => [row('Delete', () => (isOpen.value = true))]),
    h(AlertModal, { open: isOpen.value, 'onUpdate:open': (next: boolean) => (isOpen.value = next) }, () =>
      h(AlertModalContent, { 'aria-label': 'Delete?' }, () => h(AlertModalAction, null, () => 'Yes, delete')),
    ),
  ];

  it('hands focus back to the menu trigger, since the row it was opened from is gone', async () => {
    const isOpen = ref(false);
    render(() => confirmFromMenu(isOpen));
    await press('Actions');
    await press('Delete');
    await expect.poll(focused).toBe('Yes, delete');
    await expect.poll(() => find('[role=menu]')).toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect.poll(residue).toEqual(Clean);
    expect(focused()).toBe('Actions');
  });
});

describe('leaving a page with overlays open', () => {
  it('leaves nothing locked, inert or painted when the owner of a modal and its menu unmounts', async () => {
    const isShown = ref(true);
    render(() => [
      h('button', 'Outside'),
      isShown.value
        ? h(
            'section',
            modal(() => [menu(() => [row('Rename')])]),
          )
        : null,
    ]);
    await press('Open settings');
    await press('Actions');
    await expect.poll(focused).toBe('Rename');
    isShown.value = false;
    await expect.poll(residue).toEqual(Clean);
  });

  it('closes a modal while its popover stays open', async () => {
    const isOpen = ref(true);
    render(() =>
      h(Modal, { open: isOpen.value }, () => [
        h(ModalTrigger, null, () => 'Open settings'),
        h(ModalContent, null, () => [h(ModalTitle, null, () => 'Settings'), popover(() => [h('button', 'Today')])]),
      ]),
    );
    await press('Pick a date');
    await expect.poll(focused).toBe('Today');
    isOpen.value = false;
    await expect.poll(residue).toEqual(Clean);
    expect(focused()).toBe('Open settings');
  });
});

/** Reads the painted colour of one point of the page, whatever is on top there. */
async function paintedAt(x: number, y: number): Promise<string> {
  const { base64 } = await page.screenshot({ base64: true, element: document.documentElement });
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: image.naturalWidth, height: image.naturalHeight });
  const context = canvas.getContext('2d')!;
  context.drawImage(image, 0, 0);
  const scale = image.naturalWidth / document.documentElement.clientWidth;
  return [...context.getImageData(x * scale, y * scale, 1, 1).data.slice(0, 3)].join(' ');
}

describe('one modal over another', () => {
  const panel = (color: string, height: number) => ({ style: `background: ${color}; height: ${height}px` });

  it('paints the one opened last on top, wherever it is declared', async () => {
    const isAsking = ref(false);
    render(() => [
      h(Modal, { open: isAsking.value }, () =>
        h(ModalContent, { 'aria-label': 'Ask', ...panel('rgb(0, 200, 0)', 200) }),
      ),
      h(Modal, { open: true }, () => h(ModalContent, { 'aria-label': 'Edit', ...panel('rgb(200, 0, 0)', 500) })),
    ]);
    await expect.poll(() => find('[aria-label=Edit]')).not.toBeNull();
    isAsking.value = true;
    await expect.poll(() => paintedAt(500, 350)).toBe('0 200 0');
  });

  it('dims the one below like the page', async () => {
    render(() =>
      h(Modal, { open: true }, () =>
        h(ModalContent, { 'aria-label': 'Edit', ...panel('rgb(200, 200, 200)', 500) }, () =>
          h(Modal, { open: true }, () => h(ModalContent, { 'aria-label': 'Ask', ...panel('rgb(0, 200, 0)', 200) })),
        ),
      ),
    );
    await expect.poll(() => paintedAt(500, 350)).toBe('0 200 0');
    expect(await paintedAt(500, 130)).toBe('100 100 100');
  });
});

describe('a modal opened over an anchored panel', () => {
  const PanelRed = 'rgb(200, 0, 0)';
  const ModalGreen = 'rgb(0, 200, 0)';
  const fill = (color: string, height: number) => ({ style: `background: ${color}; height: ${height}px` });

  /** A popover whose tall red panel lies over the middle of the page, where a modal opens. */
  const overMiddle = (body: () => Array<VNode>): VNode =>
    h('div', { style: 'position: fixed; left: 440px; top: 40px' }, [
      h(Popover, null, () => [
        h(PopoverTrigger, null, () => 'Pick a date'),
        h(PopoverContent, { 'aria-label': 'Date', 'data-popover': '', ...fill(PanelRed, 500) }, body),
      ]),
    ]);

  const saveDialog = (onSave: () => void): VNode =>
    h(ModalContent, { 'aria-label': 'Edit', ...fill(ModalGreen, 300) }, () =>
      h('button', { style: 'width: 100%', onClick: onSave }, 'Save'),
    );

  /** The modal is painted over the middle, holds focus and takes the click on its own control. */
  async function expectOnTop(onSave: () => void): Promise<void> {
    await expect.poll(focused).toBe('Save');
    await expect.poll(() => paintedAt(500, 350)).toBe('0 200 0');
    await press('Save');
    expect(onSave).toHaveBeenCalledTimes(1);
  }

  it('covers the popover whose control opened it', async () => {
    const isOpen = ref(false);
    const onSave = vi.fn();
    render(() => [
      overMiddle(() => [h('button', { onClick: () => (isOpen.value = true) }, 'Rename')]),
      h(Modal, { open: isOpen.value }, () => saveDialog(onSave)),
    ]);
    await press('Pick a date');
    await press('Rename');
    await expectOnTop(onSave);
  });

  it('covers the popover it is declared in, and Escape gives the popover back', async () => {
    const onSave = vi.fn();
    render(() => overMiddle(() => [h(Modal, null, () => [h(ModalTrigger, null, () => 'Rename'), saveDialog(onSave)])]));
    await press('Pick a date');
    await press('Rename');
    await expectOnTop(onSave);

    await userEvent.keyboard('{Escape}');
    await expect.poll(() => find('[aria-label=Edit]')).toBeNull();
    await expect.poll(focused).toBe('Rename');
    await expect.poll(() => paintedAt(500, 350)).toBe('200 0 0');
  });

  it('covers the menu whose row opened it', async () => {
    const isOpen = ref(false);
    const onSave = vi.fn();
    render(() => [
      menu(() => [row('Rename', () => (isOpen.value = true))]),
      h(Modal, { open: isOpen.value }, () => saveDialog(onSave)),
    ]);
    await press('Actions');
    await press('Rename');
    await expect.poll(() => find('[role=menu]')).toBeNull();
    await expectOnTop(onSave);
  });

  it('stays under a popover opened from inside it', async () => {
    render(() =>
      h(Modal, { open: true }, () =>
        h(ModalContent, { 'aria-label': 'Edit', ...fill(ModalGreen, 500) }, () =>
          h(Popover, null, () => [
            h(PopoverTrigger, null, () => 'Pick a date'),
            h(PopoverContent, { 'aria-label': 'Date', ...fill(PanelRed, 300) }),
          ]),
        ),
      ),
    );
    await press('Pick a date');
    const panel = await vi.waitUntil(() => find('[aria-label=Date]'));
    await expect.poll(() => panel.getAnimations().length).toBe(0);
    const { left, top, width, height } = panel.getBoundingClientRect();
    await expect.poll(() => paintedAt(left + width / 2, top + height / 2)).toBe('200 0 0');
  });
});

describe('a tooltip on a clicked control', () => {
  it('leaves with the pointer after a click', async () => {
    render(() => [
      h(Tooltip, { content: 'Saves the draft', openDelayMs: 0 }, () => h('button', 'Save')),
      h('button', { style: 'position:fixed;left:600px;top:500px' }, 'Away'),
    ]);
    await press('Save');
    await expect.poll(() => find('[role=tooltip]')).not.toBeNull();
    await userEvent.hover(byText('Away'));
    await expect.poll(() => find('[role=tooltip]')).toBeNull();
  });

  it('stays away when a dialog the click opened hands focus back', async () => {
    const isOpen = ref(false);
    render(() => [
      h(Tooltip, { content: 'Edits the draft', openDelayMs: 0, fadeDurationMs: 0 }, () =>
        h('button', { onClick: () => (isOpen.value = true) }, 'Edit'),
      ),
      h(Modal, { open: isOpen.value }, () =>
        h(ModalContent, { 'aria-label': 'Edit' }, () => h('button', { onClick: () => (isOpen.value = false) }, 'Save')),
      ),
    ]);
    await press('Edit');
    await press('Save');
    await expect.poll(residue).toEqual(Clean);
    expect(focused()).toBe('Edit');
    await frames(3);
    expect(find('[role=tooltip]')).toBeNull();
  });
});

describe('a trigger that leaves while its popover is open', () => {
  it('leaves the panel where it stood', async () => {
    const isEditing = ref(true);
    render(() =>
      h('div', { style: 'padding: 200px' }, [
        h(Popover, { open: true }, () => [
          isEditing.value ? h(PopoverTrigger, null, () => 'Pick a date') : null,
          h(PopoverContent, { 'aria-label': 'Date', 'data-popover': '' }, () => 'July'),
        ]),
      ]),
    );
    const place = (): Array<number> => {
      const { left, top } = find('[data-popover]')!.getBoundingClientRect();
      return [Math.round(left), Math.round(top)];
    };
    await expect.poll(() => find('[data-popover]')?.getAnimations().length).toBe(0);
    const before = place();
    expect(before[1]).toBeGreaterThan(150);

    isEditing.value = false;
    await frames(2);
    window.dispatchEvent(new Event('resize'));
    await frames(2);
    expect(place()).toEqual(before);
  });
});

describe('a dialog without a control', () => {
  it('takes focus itself, so its name is spoken', async () => {
    render(() => h(Modal, { open: true }, () => h(ModalContent, null, () => h(ModalTitle, null, () => 'Saved'))));
    await expect.poll(() => document.activeElement?.getAttribute('role')).toBe('dialog');
  });
});
