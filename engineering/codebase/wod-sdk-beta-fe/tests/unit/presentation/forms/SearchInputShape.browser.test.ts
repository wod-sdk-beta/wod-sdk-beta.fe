import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Shape } from '@src/foundation/styles';
import { SearchInput } from '@src/presentation/forms';
import '@src/index.css';

// The pill shape rounds the whole control: the field's ends and the clear button inside it, so the button's hover
// wash is a circle against a round end, not a square-cornered chip.

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts a search field holding a value, so its clear button shows, and returns the field and the button. */
function mountSearch(props: Record<string, unknown> = {}): { input: HTMLInputElement; clear: HTMLButtonElement } {
  wrapper = mount(SearchInput, {
    props: { defaultValue: 'abc', 'aria-label': 'Search posts', ...props },
    attachTo: document.body,
  });
  return {
    input: wrapper.get('input').element as HTMLInputElement,
    clear: wrapper.get('button').element as HTMLButtonElement,
  };
}

/** The button's corner radius in px, read from the computed style. */
function radius(element: HTMLElement): number {
  return parseFloat(getComputedStyle(element).borderTopLeftRadius);
}

describe('SearchInput shape pill', () => {
  it('rounds the clear button into a circle: its radius reaches half its side', () => {
    const { clear } = mountSearch({ shape: Shape.Pill });
    const box = clear.getBoundingClientRect();
    expect(Math.round(box.width)).toBe(32);
    expect(radius(clear)).toBeGreaterThanOrEqual(box.height / 2);
  });

  it('rounds the field and the clear button by the same full radius', () => {
    const { input, clear } = mountSearch({ shape: Shape.Pill });
    expect(radius(input)).toBeGreaterThanOrEqual(input.getBoundingClientRect().height / 2);
    expect(getComputedStyle(clear).borderTopLeftRadius).toBe(getComputedStyle(input).borderTopLeftRadius);
  });

  it('keeps the clear button inside the field and its place at the right edge', () => {
    const { input, clear } = mountSearch({ shape: Shape.Pill });
    const field = input.getBoundingClientRect();
    const button = clear.getBoundingClientRect();
    expect(button.right).toBeLessThanOrEqual(field.right);
    expect(button.top).toBeGreaterThanOrEqual(field.top);
    expect(button.bottom).toBeLessThanOrEqual(field.bottom);
  });
});

describe('SearchInput default shape', () => {
  it('keeps the clear button at the control corner, well under a circle', () => {
    const { clear } = mountSearch();
    expect(radius(clear)).toBeGreaterThan(0);
    expect(radius(clear)).toBeLessThan(clear.getBoundingClientRect().height / 2);
  });

  it('keeps the field at the control corner too', () => {
    const { input } = mountSearch({ shape: Shape.Default });
    expect(radius(input)).toBeLessThan(input.getBoundingClientRect().height / 2);
  });
});
