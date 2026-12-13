import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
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
});
