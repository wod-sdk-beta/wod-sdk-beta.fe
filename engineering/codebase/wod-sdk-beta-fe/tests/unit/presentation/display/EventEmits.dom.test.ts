import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, type Component } from 'vue';
import { Temporal } from 'temporal-polyfill';
import {
  AudioWaveformPreview,
  DataTable,
  ListGroup,
  ListGroupItem,
  NotificationCenterGroup,
  NotificationCenterGroupItem,
  ScheduleView,
  StatCard,
  TreeViewer,
  TreeViewerGroup,
  TreeViewerItem,
  type DataTableColumn,
} from '@src/presentation/display';
import TreeViewerNodeRow from '@src/presentation/display/treeViewer/TreeViewerNodeRow.vue';

/* Fire-and-forget events are emits, so `@row-click`, `v-on` and `wrapper.emitted()` all see them. A listener's
   presence still drives the affordance (clickable row, button, tab stop), read from the vnode props. */

interface Person {
  readonly name: string;
}

const people: ReadonlyArray<Person> = [{ name: 'Ada' }, { name: 'Bo' }];
const columns: ReadonlyArray<DataTableColumn<Person>> = [{ key: 'name', header: 'Name', accessor: (row) => row.name }];
const day = Temporal.ZonedDateTime.from('2026-09-25T00:00:00[UTC]');

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function keep<T extends VueWrapper>(wrapper: T): T {
  wrappers.push(wrapper);
  return wrapper;
}

function mountWith(component: unknown, props: Record<string, unknown>, listeners: Record<string, unknown> = {}) {
  return keep(mount(component as Component, { props: { ...props, ...listeners }, attachTo: document.body }));
}

describe('declared events', () => {
  const declared: ReadonlyArray<[string, unknown, ReadonlyArray<string>, ReadonlyArray<string>]> = [
    ['DataTable', DataTable, ['row-click'], ['onRowClick']],
    ['ScheduleView', ScheduleView, ['slot-click'], ['onSlotClick']],
    ['ListGroupItem', ListGroupItem, ['select'], ['onSelect']],
    [
      'NotificationCenterGroupItem',
      NotificationCenterGroupItem,
      ['select', 'dismiss', 'delete'],
      ['onSelect', 'onDismiss', 'onDelete'],
    ],
    ['NotificationCenterGroup', NotificationCenterGroup, ['close'], ['onClose']],
    ['TreeViewerNodeRow', TreeViewerNodeRow, ['activate'], ['onActivate']],
    ['StatCard', StatCard, ['click'], ['onClick']],
    ['AudioWaveformPreview', AudioWaveformPreview, ['seek'], ['onSeek']],
  ];

  it.each(declared)('%s declares its events as emits, not callback props', (_name, component, events, props) => {
    const options = component as { emits?: ReadonlyArray<string>; props?: Record<string, unknown> };
    for (const event of events) expect(options.emits).toContain(event);
    for (const prop of props) expect(Object.keys(options.props ?? {})).not.toContain(prop);
  });
});

describe('DataTable rowClick', () => {
  it('emits row-click with the row and its data index', async () => {
    const onRowClick = vi.fn();
    const wrapper = mountWith(DataTable, { columns, data: people }, { onRowClick });
    await wrapper.findAll('tbody tr')[1]!.trigger('click');
    expect(onRowClick).toHaveBeenCalledWith(people[1], 1);
    expect(wrapper.emitted('row-click')).toEqual([[people[1], 1]]);
  });

  it('keeps the clickable row only while a listener is bound', () => {
    const bound = mountWith(DataTable, { columns, data: people }, { onRowClick: vi.fn() });
    const row = bound.find('tbody tr');
    expect(row.attributes('tabindex')).toBe('0');
    expect(row.classes()).toContain('cursor-pointer');
    const plain = mountWith(DataTable, { columns, data: people });
    expect(plain.find('tbody tr').attributes('tabindex')).toBeUndefined();
    expect(plain.find('tbody tr').classes()).not.toContain('cursor-pointer');
  });

  it('fires from a template `@row-click` binding', async () => {
    const handler = vi.fn();
    const Host = defineComponent({
      components: { DataTable: DataTable as Component },
      setup: () => ({ columns, people, handler }),
      template: '<DataTable :columns="columns" :data="people" @row-click="handler" />',
    });
    const wrapper = keep(mount(Host, { attachTo: document.body }));
    await wrapper.findAll('tbody tr')[0]!.trigger('click');
    expect(handler).toHaveBeenCalledWith(people[0], 0);
  });

  it('fires from `v-on` and `v-bind` objects, which carry the same listener', async () => {
    const handler = vi.fn();
    const Host = defineComponent({
      components: { DataTable: DataTable as Component },
      setup: () => ({ columns, people, handler }),
      template: `<div>
        <DataTable :columns="columns" :data="people" v-on="{ 'row-click': handler }" />
        <DataTable :columns="columns" :data="people" v-bind="{ onRowClick: handler }" />
      </div>`,
    });
    const wrapper = keep(mount(Host, { attachTo: document.body }));
    for (const table of wrapper.findAll('table')) await table.find('tbody tr').trigger('click');
    expect(handler).toHaveBeenCalledTimes(2);
  });

  /* A kebab `:on-row-click` attribute is not an emit listener to Vue (`on-` is not `on` + a capital), so it does
     not fire; it falls through as a plain attribute. MIGRATION.md tells consumers to write `@row-click`. */
  it('does not treat a kebab `:on-row-click` attribute as a listener', async () => {
    const handler = vi.fn();
    const Host = defineComponent({
      components: { DataTable: DataTable as Component },
      setup: () => ({ columns, people, handler }),
      template: '<DataTable :columns="columns" :data="people" :on-row-click="handler" />',
    });
    const wrapper = keep(mount(Host, { attachTo: document.body }));
    await wrapper.findAll('tbody tr')[0]!.trigger('click');
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('ScheduleView slotClick', () => {
  const props = { resources: [{ id: 'r1', label: 'Room' }], bookings: [], date: day, hourRange: [8, 10] };

  it('emits slot-click with the resource id and the slot time', async () => {
    const onSlotClick = vi.fn();
    const wrapper = mountWith(ScheduleView, props, { onSlotClick });
    await wrapper.find('button[aria-label^="Empty slot"]').trigger('click');
    expect(onSlotClick).toHaveBeenCalledTimes(1);
    const [resourceId, time] = wrapper.emitted('slot-click')![0] as [string, Temporal.ZonedDateTime];
    expect(resourceId).toBe('r1');
    expect(time.hour).toBe(8);
  });

  it('draws the slot overlay only while a listener is bound', () => {
    expect(
      mountWith(ScheduleView, props, { onSlotClick: vi.fn() }).find('button[aria-label^="Empty slot"]').exists(),
    ).toBe(true);
    expect(mountWith(ScheduleView, props).find('button[aria-label^="Empty slot"]').exists()).toBe(false);
  });
});

describe('ListGroupItem select', () => {
  function mountItem(listeners: Record<string, unknown> = {}) {
    return keep(
      mount(
        defineComponent({
          setup: () => () => h(ListGroup, null, () => [h(ListGroupItem, { ...listeners }, () => 'row')]),
        }),
        { attachTo: document.body },
      ),
    );
  }

  it('emits select and turns the row into a button only while a listener is bound', async () => {
    const onSelect = vi.fn();
    const wrapper = mountItem({ onSelect });
    await wrapper.find('li button').trigger('click');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(wrapper.findComponent(ListGroupItem).emitted('select')).toHaveLength(1);
    expect(mountItem().find('li button').exists()).toBe(false);
  });
});

describe('NotificationCenterGroupItem select, dismiss and delete', () => {
  it('emits select on click and on Enter, and is a button only while bound', async () => {
    const onSelect = vi.fn();
    const wrapper = mountWith(NotificationCenterGroupItem, { title: 'Built' }, { onSelect });
    expect(wrapper.attributes('role')).toBe('button');
    expect(wrapper.attributes('tabindex')).toBe('0');
    await wrapper.trigger('click');
    await wrapper.trigger('keydown', { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted('select')).toHaveLength(2);
    const plain = mountWith(NotificationCenterGroupItem, { title: 'Built' });
    expect(plain.attributes('role')).toBeUndefined();
    expect(plain.attributes('tabindex')).toBeUndefined();
  });

  it('emits dismiss without selecting, and renders the button only while bound', async () => {
    const onSelect = vi.fn();
    const onDismiss = vi.fn();
    const wrapper = mountWith(NotificationCenterGroupItem, { title: 'Built' }, { onSelect, onDismiss });
    await wrapper.find('button[aria-label="Dismiss notification"]').trigger('click');
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('dismiss')).toHaveLength(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(mountWith(NotificationCenterGroupItem, { title: 'Built' }).find('button').exists()).toBe(false);
  });

  it('emits delete, and renders the button only while bound', async () => {
    const onDelete = vi.fn();
    const wrapper = mountWith(NotificationCenterGroupItem, { title: 'Built' }, { onDelete });
    await wrapper.find('button[aria-label="Delete notification"]').trigger('click');
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('delete')).toHaveLength(1);
    expect(mountWith(NotificationCenterGroupItem, { title: 'Built' }).find('button').exists()).toBe(false);
  });
});

describe('NotificationCenterGroup close', () => {
  it('emits close, and renders the close button only while bound', async () => {
    const onClose = vi.fn();
    const wrapper = mountWith(NotificationCenterGroup, {}, { onClose });
    await wrapper.find('button[aria-label="Close notifications"]').trigger('click');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(mountWith(NotificationCenterGroup, {}).find('button[aria-label="Close notifications"]').exists()).toBe(
      false,
    );
  });
});

describe('TreeViewerNodeRow activate', () => {
  it('toggles a branch and selects a leaf through the activate emit', async () => {
    const wrapper = keep(
      mount(
        defineComponent({
          setup: () => () =>
            h(TreeViewer, null, () => [
              h(TreeViewerGroup, { value: 'src', label: 'src' }, () => [
                h(TreeViewerItem, { value: 'index' }, () => 'index.ts'),
              ]),
            ]),
        }),
        { attachTo: document.body },
      ),
    );
    const branch = wrapper.find('[role="treeitem"][aria-expanded]');
    expect(branch.attributes('aria-expanded')).toBe('false');
    await branch.trigger('click');
    expect(branch.attributes('aria-expanded')).toBe('true');
    await wrapper.find('[role="treeitem"]:not([aria-expanded])').trigger('click');
    expect(wrapper.find('[role="treeitem"]:not([aria-expanded])').attributes('aria-selected')).toBe('true');
  });
});

describe('StatCard click', () => {
  it('emits click, and is a button only while a listener is bound', async () => {
    const onClick = vi.fn();
    const wrapper = mountWith(StatCard, { label: 'Revenue', value: '48' }, { onClick });
    await wrapper.find('button').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('click')).toHaveLength(1);
    expect(mountWith(StatCard, { label: 'Revenue', value: '48' }).find('button').exists()).toBe(false);
  });
});

describe('AudioWaveformPreview seek', () => {
  it('emits seek from the keyboard, and is a slider only while a listener is bound', async () => {
    const onSeek = vi.fn();
    const wrapper = mountWith(AudioWaveformPreview, { peaks: [0.2, 0.8], progress: 0.5 }, { onSeek });
    expect(wrapper.find('svg').attributes('role')).toBe('slider');
    await wrapper.find('svg').trigger('keydown', { key: 'Home' });
    expect(onSeek).toHaveBeenCalledWith(0);
    expect(wrapper.emitted('seek')).toEqual([[0]]);
    expect(
      mountWith(AudioWaveformPreview, { peaks: [0.2, 0.8] })
        .find('svg')
        .attributes('role'),
    ).toBe('img');
  });

  it('follows a listener bound after the first render', async () => {
    const Host = defineComponent({
      components: { AudioWaveformPreview },
      props: { listen: { type: Boolean, default: false } },
      setup: () => ({ peaks: [0.2, 0.8], seek: vi.fn() }),
      template: '<AudioWaveformPreview :peaks="peaks" @seek="listen ? seek : undefined" />',
    });
    const wrapper = keep(mount(Host, { attachTo: document.body }));
    expect(wrapper.find('svg').attributes('role')).toBe('slider');
  });
});
