import { afterEach, describe, expect, it } from 'vitest';
import { FocusRing } from '@src/foundation/styles';
import { nativeTab } from '../../../BrowserKeyboard';
import '@src/index.css';

const RingColor = 'rgb(1, 2, 3)';

afterEach(() => {
  document.body.innerHTML = '';
});

/** Puts a button with the ring's classes on the page and reaches it with Tab. */
async function focused(ring: string): Promise<CSSStyleDeclaration> {
  const button = document.createElement('button');
  button.className = ring;
  button.style.setProperty('--color-ring', RingColor);
  button.textContent = 'Target';
  document.body.append(button);
  const style = getComputedStyle(button);
  expect([style.outlineStyle, style.boxShadow]).toEqual(['none', 'none']);
  await nativeTab();
  expect(document.activeElement).toBe(button);
  return style;
}

describe('FocusRing', () => {
  it.each([
    ['Default', '2px'],
    ['Snug', '1px'],
    ['Roomy', '4px'],
    ['Flush', '0px'],
  ] as const)(
    'draws a 2px outline in the ring colour once a key reaches it: %s, %s off the edge',
    async (name, gap) => {
      const style = await focused(FocusRing[name]);
      expect([style.outlineStyle, style.outlineWidth, style.outlineOffset, style.outlineColor]).toEqual([
        'solid',
        '2px',
        gap,
        RingColor,
      ]);
    },
  );

  it('draws a 2px box shadow in place of the outline: Ring', async () => {
    const style = await focused(FocusRing.Ring);
    expect(style.boxShadow).toContain(`${RingColor} 0px 0px 0px 2px`);
    expect(style.outlineColor).not.toBe(RingColor);
  });
});
