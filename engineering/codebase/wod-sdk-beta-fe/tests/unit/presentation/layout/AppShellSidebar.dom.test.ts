import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import { LocaleProvider } from '@src/foundation/i18n';
import { AppShell, AppShellMain, AppShellSidebar } from '@src/presentation/layout';
import { settle } from '../../../support/Async';

/** Mounts a shell whose sidebar is an open drawer. */
async function openDrawer(
  attributes: Record<string, unknown> = {},
  messages: Record<string, string> = {},
): Promise<HTMLElement> {
  mount(
    () =>
      h(LocaleProvider, { messages }, () =>
        h(AppShell, { isSidebarCollapsed: true, sidebarOpen: true }, () => [
          h(AppShellSidebar, attributes, () => 'Links'),
          h(AppShellMain, null, () => 'Page'),
        ]),
      ),
    { attachTo: document.body },
  );
  await settle();
  return document.querySelector<HTMLElement>('[role=dialog]')!;
}

/** The accessible name the drawer takes from the element it is labelled by. */
const nameOf = (dialog: HTMLElement): string | undefined =>
  document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent?.trim();

describe('AppShellSidebar as a drawer', () => {
  it('names the dialog for assistive technology', async () => {
    expect(nameOf(await openDrawer())).toBe('Navigation');
  });

  it('takes the name from the locale and from drawerLabel', async () => {
    const messages = { 'AppShellSidebar.drawerLabel': 'Seiten' };
    expect(nameOf(await openDrawer({}, messages))).toBe('Seiten');
    document.body.innerHTML = '';
    expect(nameOf(await openDrawer({ drawerLabel: 'Sections' }, messages))).toBe('Sections');
  });

  it('hands the caller’s attributes to the panel and the class to the box around the content', async () => {
    const dialog = await openDrawer({ id: 'side', 'data-part': 'rail', class: 'caller' });
    expect(dialog.id).toBe('side');
    expect(dialog.dataset.part).toBe('rail');
    expect(dialog.classList).not.toContain('caller');
    expect(dialog.querySelector('.caller')!.textContent).toBe('Links');
  });
});
