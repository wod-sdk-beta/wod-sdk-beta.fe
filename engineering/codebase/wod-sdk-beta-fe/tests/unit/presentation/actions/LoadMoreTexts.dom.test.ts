import { mount } from '@vue/test-utils';
import { h, shallowRef } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider, type Messages } from '@src/foundation/i18n';
import { LoadMoreState } from '@src/foundation/virtualization';
import { BackToTopButton, LoadMoreButton, NewItemsButton } from '@src/presentation/actions';
import { settle } from '../../../support/Async';

/* The words and counts of the collection controls come from the locale; a function prop still wins. */

function fakeLoader(state: LoadMoreState = LoadMoreState.FirstLoad) {
  return {
    items: shallowRef<ReadonlyArray<number>>([]),
    state: shallowRef<LoadMoreState>(state),
    lastAdded: shallowRef(0),
    total: shallowRef<number>(),
    isLoadingNext: shallowRef(false),
    pendingCount: shallowRef(0),
    showMore: vi.fn(),
    showPending: vi.fn(),
  };
}

const items = (count: number): ReadonlyArray<number> => Array.from({ length: count }, (_, index) => index);

/** Mounts the button, lands a first page and returns a way to land the next ones. */
async function statusOf(props: Record<string, unknown> = {}, messages?: Messages) {
  const loader = fakeLoader();
  const wrapper = mount({
    render: () => h(LocaleProvider, { messages }, () => h(LoadMoreButton, { loader: loader as never, ...props })),
  });
  loader.items.value = items(30);
  loader.state.value = LoadMoreState.Gated;
  await settle();
  const land = async (added: number, state: LoadMoreState, total?: number) => {
    loader.lastAdded.value = added;
    loader.total.value = total;
    loader.items.value = items(loader.items.value.length + added);
    loader.state.value = state;
    await settle();
    return wrapper.get('[role=status]').text();
  };
  return { wrapper, loader, land };
}

describe('LoadMoreButton words', () => {
  it('announces each page and the end with counts in the form of the locale', async () => {
    const { land } = await statusOf();
    expect(await land(1200, LoadMoreState.Automatic, 2000)).toBe('1,200 more loaded, 1,230 of 2,000');
    expect(await land(1, LoadMoreState.Automatic)).toBe('1 more loaded');
    expect(await land(1, LoadMoreState.End)).toBe('All 1,232 loaded');
  });

  it('reads the label and each status line from the locale', async () => {
    const { wrapper, land } = await statusOf(
      {},
      {
        'LoadMoreButton.label': 'Mehr',
        'LoadMoreButton.loaded': '{added} neu',
        'LoadMoreButton.loadedOfTotal': '{added} neu, {loaded}/{total}',
        'LoadMoreButton.allLoaded': 'Alle {loaded}',
      },
    );
    expect(wrapper.get('button').text()).toBe('Mehr');
    expect(await land(5, LoadMoreState.Automatic, 90)).toBe('5 neu, 35/90');
    expect(await land(5, LoadMoreState.Automatic)).toBe('5 neu');
    expect(await land(5, LoadMoreState.End)).toBe('Alle 45');
  });

  it('keeps a caller function ahead of the locale', async () => {
    const { land } = await statusOf({
      announceLoaded: (added: number) => `+${added}`,
      announceEnd: (loaded: number) => `=${loaded}`,
    });
    expect(await land(2, LoadMoreState.Automatic)).toBe('+2');
    expect(await land(2, LoadMoreState.End)).toBe('=34');
  });

  it('speaks again when two pages in a row read the same', async () => {
    const { wrapper, land } = await statusOf();
    expect(await land(30, LoadMoreState.Automatic)).toBe('30 more loaded');
    const spoken = vi.fn();
    const changes = new MutationObserver(spoken);
    changes.observe(wrapper.get('[role=status]').element, { childList: true, characterData: true, subtree: true });
    expect(await land(30, LoadMoreState.Automatic)).toBe('30 more loaded');
    expect(spoken).toHaveBeenCalled();
    changes.disconnect();
  });

  it('says nothing about live items that join at the start, before a second page and after it', async () => {
    const { wrapper, loader, land } = await statusOf();
    const status = () => wrapper.get('[role=status]').text();
    loader.items.value = [-1, ...loader.items.value];
    await settle();
    expect(status()).toBe('');

    expect(await land(10, LoadMoreState.Automatic, 90)).toBe('10 more loaded, 41 of 90');
    loader.items.value = [-3, -2, ...loader.items.value];
    await settle();
    expect(status()).toBe('10 more loaded, 41 of 90');
  });
});

describe('attributes of the collection controls', () => {
  it('reach the root, with the class merged over its own', async () => {
    const attrs = { 'data-testid': 'end', class: 'justify-start' };
    const loader = fakeLoader(LoadMoreState.Gated);
    const end = mount(LoadMoreButton, { props: { loader: loader as never }, attrs });
    expect(end.attributes('data-testid')).toBe('end');
    expect(end.classes()).toContain('justify-start');
    expect(end.classes()).not.toContain('justify-center');

    loader.pendingCount.value = 2;
    const pill = mount(NewItemsButton, { props: { loader: loader as never }, attrs });
    expect(pill.attributes('data-testid')).toBe('end');
    expect(pill.classes()).toContain('justify-start');
    expect(pill.classes()).not.toContain('justify-center');
  });

  it('are kept, without a warning, while the new-items pill has nothing to show', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const loader = fakeLoader(LoadMoreState.Gated);
    const pill = mount(NewItemsButton, { props: { loader: loader as never }, attrs: { 'data-testid': 'new' } });
    expect(warn).not.toHaveBeenCalled();
    loader.pendingCount.value = 1;
    await settle();
    expect(pill.attributes('data-testid')).toBe('new');
    warn.mockRestore();
  });
});

describe('NewItemsButton words', () => {
  const pill = (props: Record<string, unknown> = {}, messages?: Messages) => {
    const loader = fakeLoader(LoadMoreState.Gated);
    loader.pendingCount.value = 1200;
    return mount({
      render: () => h(LocaleProvider, { messages }, () => h(NewItemsButton, { loader: loader as never, ...props })),
    }).text();
  };

  it('counts in the form of the locale, reads it, and keeps a caller function', () => {
    expect(pill()).toBe('1,200 new');
    expect(pill({}, { 'NewItemsButton.label': '{count} neu' })).toBe('1,200 neu');
    expect(pill({ label: (count: number) => `${count}!` })).toBe('1200!');
  });
});

describe('BackToTopButton label prop', () => {
  it.each(['Up', 0])('draws the label %s, and names no `aria-label` over it', async (label) => {
    const wrapper = mount({ render: () => h(BackToTopButton, { threshold: 0, label }) });
    await settle();
    expect(wrapper.get('button').text()).toBe(String(label));
    expect(wrapper.get('button').attributes('aria-label')).toBeUndefined();
  });
});
