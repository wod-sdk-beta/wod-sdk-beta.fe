import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { FloatingCorner } from '@src/foundation/styles';
import { BackToTopButton, FabButton, SpeedDialGroup, SpeedDialGroupTrigger } from '@src/presentation/actions';

/*
 * FE2-16: the three floating actions share one logical corner map (`end` / `start`, never `right` / `left`), and the
 * speed dial centres its fan on the cross axis in both horizontal directions.
 */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('floating action positions', () => {
  it('BackToTopButton, FabButton and SpeedDialGroup place bottom-end with end-6', async () => {
    const classes: string[][] = [];

    wrapper = mount({ render: () => h(BackToTopButton, { threshold: 0, position: 'bottom-end' as never }) });
    await nextTick();
    classes.push(wrapper.get('button').classes());
    wrapper.unmount();

    wrapper = mount(FabButton, { props: { position: 'bottom-end', 'aria-label': 'Add' } as never });
    classes.push(wrapper.get('button').classes());
    wrapper.unmount();

    wrapper = mount(SpeedDialGroup, { props: { position: 'bottom-end' as never } });
    classes.push(wrapper.classes());

    for (const list of classes) {
      expect(list).toContain('end-6');
      expect(list).toContain('bottom-6');
      expect(list).not.toContain('right-6');
    }
  });

  it('the default position of each is bottom-end', async () => {
    wrapper = mount(FabButton, { attrs: { 'aria-label': 'Add' } });
    expect(wrapper.get('button').classes()).toContain('end-6');
    wrapper.unmount();
    wrapper = mount(SpeedDialGroup);
    expect(wrapper.classes()).toContain('end-6');
  });

  it('SpeedDialGroup centres the start and end directions alike', () => {
    const stack = (direction: string): string[] => {
      wrapper?.unmount();
      wrapper = mount(SpeedDialGroup, {
        props: { defaultOpen: true, direction: direction as never },
        slots: { default: () => [h(SpeedDialGroupTrigger)] },
        attachTo: document.body,
      });
      return wrapper.get('[role=menu]').classes();
    };
    for (const direction of ['start', 'end']) {
      const classes = stack(direction);
      expect(classes, direction).toContain('top-1/2');
      expect(classes, direction).toContain('-translate-y-1/2');
    }
  });

  it('pins every FloatingCorner with logical classes only, on all three', async () => {
    /* Written out, not read from the shared map, so a corner mapped to the wrong edge or offset fails here. */
    const pins: Record<FloatingCorner, string[]> = {
      'bottom-end': ['bottom-6', 'end-6'],
      'bottom-start': ['bottom-6', 'start-6'],
      'top-end': ['top-6', 'end-6'],
      'top-start': ['top-6', 'start-6'],
      'top-center': ['top-6', 'left-1/2', '-translate-x-1/2'],
      'bottom-center': ['bottom-6', 'left-1/2', '-translate-x-1/2'],
    };
    /* Every class an edge or offset could come from; centred corners keep `left-1/2 -translate-x-1/2`, which centre
       alike in both directions, and the physical `left-6` / `right-6` never appear. */
    const edges = ['top-6', 'bottom-6', 'start-6', 'end-6', 'left-6', 'right-6', 'left-1/2', '-translate-x-1/2'];
    const mounts: Record<string, (position: FloatingCorner) => Promise<string[]>> = {
      BackToTopButton: async (position) => {
        wrapper = mount({ render: () => h(BackToTopButton, { threshold: 0, position }) });
        await nextTick();
        return wrapper.get('button').classes();
      },
      FabButton: async (position) => {
        wrapper = mount(FabButton, { props: { position, 'aria-label': 'Add' } as never });
        return wrapper.get('button').classes();
      },
      SpeedDialGroup: async (position) => {
        wrapper = mount(SpeedDialGroup, { props: { position } });
        return wrapper.classes();
      },
    };

    const corners = Object.values(FloatingCorner);
    expect(corners.sort()).toEqual(Object.keys(pins).sort());
    for (const [name, classesOf] of Object.entries(mounts)) {
      for (const corner of corners) {
        const classes = await classesOf(corner);
        wrapper?.unmount();
        wrapper = null;
        for (const edge of edges) {
          const label = `${name} ${corner} ${edge}`;
          if (pins[corner].includes(edge)) expect(classes, label).toContain(edge);
          else expect(classes, label).not.toContain(edge);
        }
      }
    }
  });

  it('SpeedDialGroupTrigger clears the inherited inset so it sits in the dial, not in the corner', () => {
    wrapper = mount(SpeedDialGroup, {
      slots: { default: () => [h(SpeedDialGroupTrigger)] },
      attachTo: document.body,
    });
    const classes = wrapper.get('[aria-haspopup="menu"]').classes();
    expect(classes).toContain('!inset-auto');
    expect(classes).toContain('static');
    expect(classes).not.toContain('fixed');
  });
});
