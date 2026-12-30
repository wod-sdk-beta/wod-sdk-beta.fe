import { describe, expect, it, vi } from 'vitest';
import { CaretExtensions } from '@src/foundation/dom/CaretExtensions';

function textarea(value: string): HTMLTextAreaElement {
  const element = document.createElement('textarea');
  element.style.lineHeight = '20px';
  element.value = value;
  document.body.append(element);
  return element;
}

describe('CaretExtensions.offsetOf', () => {
  it('lays the text out around the offset in a copy, and removes the copy', () => {
    const element = textarea('Hi @ada');
    const append = vi.spyOn(document.body, 'append');

    const offset = CaretExtensions.offsetOf(element, 3);

    const mirror = append.mock.calls[0]![0] as HTMLElement;
    expect(mirror.firstChild!.textContent).toBe('Hi ');
    expect(mirror.lastElementChild!.textContent).toBe('@ada');
    expect(mirror.style.visibility).toBe('hidden');
    expect(offset.height).toBe(20);
    expect([...document.body.children]).toEqual([element]);
  });

  it('applies the scroll of the textarea', () => {
    const element = textarea('one\ntwo');
    element.scrollTop = 7;
    element.scrollLeft = 3;

    expect(CaretExtensions.offsetOf(element, 4)).toMatchObject({ top: -7, left: -3 });
  });
});
