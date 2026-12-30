import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { GradientPicker, JsonEditor, MarkdownEditor } from '@src/presentation/forms';
import '@src/index.css';

/* The view and kind switches of the editors stay on one row in a narrow box; what stands beside them gives way. */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts a control in a box of a width and returns the box. */
function mountAt(width: number, component: Component): HTMLElement {
  wrapper = mount(
    { render: () => h('div', { style: `width: ${width}px` }, [h(component)]) },
    { attachTo: document.body },
  );
  return wrapper.element as HTMLElement;
}

const rightOf = (element: Element): number => element.getBoundingClientRect().right;

describe.each([242, 390])('in a box %ipx wide', (width) => {
  it.each([
    ['GradientPicker', GradientPicker, 'Gradient kind'],
    ['MarkdownEditor', MarkdownEditor, 'View mode'],
    ['JsonEditor', JsonEditor, 'JSON mode'],
  ] as const)('keeps the switch of %s on one row, inside the box', (_name, component, label) => {
    const box = mountAt(width, component);
    const group = box.querySelector(`[aria-label="${label}"]`)!;
    const tops = [...group.querySelectorAll('button')].map((button) => Math.round(button.getBoundingClientRect().top));

    expect(tops.length).toBeGreaterThan(1);
    expect(new Set(tops).size).toBe(1);
    expect(rightOf(group)).toBeLessThanOrEqual(rightOf(box) + 0.5);
  });

  it('keeps the toolbar of MarkdownEditor one row high', () => {
    const toolbar = mountAt(width, MarkdownEditor).querySelector('[role=toolbar]')!.parentElement!;

    expect(toolbar.getBoundingClientRect().height).toBeLessThanOrEqual(38);
  });

  it('keeps the angle of GradientPicker inside the box', () => {
    const box = mountAt(width, GradientPicker);
    const angle = box.querySelector('label input[type=number]')!.parentElement!;

    expect(rightOf(angle)).toBeLessThanOrEqual(rightOf(box) + 0.5);
  });
});
