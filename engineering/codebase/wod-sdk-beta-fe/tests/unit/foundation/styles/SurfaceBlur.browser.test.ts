import { afterEach, describe, expect, it } from 'vitest';
import { cdp, server } from 'vitest/browser';
/* Brings the Playwright provider's typing of `cdp()` (its `send`) into the test's type graph. */
import type {} from '@vitest/browser-playwright';
import { surfaceVariants, SurfaceBlur, SurfaceStyle } from '@src/foundation/styles';
import '@src/index.css';

// `surface-blur` is the blur axis: it blurs what is behind an element by `--blur` and `--blur-saturate`, and
// `surface-blur-{size}` by a step of Tailwind's `--blur-*` scale with the same saturation. The glass styles never
// blur, so a glass surface that blurs adds the axis beside its style.

const knobs = ['--blur', '--blur-saturate', '--blur-md'];

afterEach(() => {
  document.body.innerHTML = '';
  for (const knob of knobs) document.documentElement.style.removeProperty(knob);
});

/** Appends an element with `className` to `parent` (the body by default) and returns it. */
function put(className: string, parent: HTMLElement = document.body, style = ''): HTMLElement {
  const node = document.createElement('div');
  node.className = className;
  if (style) node.setAttribute('style', style);
  parent.append(node);
  return node;
}

/** The backdrop filter, read from the standard property or WebKit's prefixed one. */
function backdrop(node: HTMLElement): string {
  const style = getComputedStyle(node);
  return style.getPropertyValue('backdrop-filter') || style.getPropertyValue('-webkit-backdrop-filter');
}

/** The computed value `backdrop-filter: value` takes in this engine, so comparisons ignore serialization. */
function reference(value: string): string {
  const node = put('', document.body, `backdrop-filter: ${value}; -webkit-backdrop-filter: ${value}`);
  const computed = backdrop(node);
  node.remove();
  return computed;
}

describe('surface-blur', () => {
  it('blurs by 12px and saturates by 100% where nothing sets them', () => {
    expect(backdrop(put(SurfaceBlur.Default))).toBe(reference('blur(12px) saturate(100%)'));
  });

  it('reads --blur and --blur-saturate set on :root', () => {
    document.documentElement.style.setProperty('--blur', '20px');
    expect(backdrop(put(SurfaceBlur.Default))).toBe(reference('blur(20px) saturate(100%)'));
    document.documentElement.style.setProperty('--blur-saturate', '140%');
    expect(backdrop(put(SurfaceBlur.Default))).toBe(reference('blur(20px) saturate(140%)'));
  });

  it('reads a subtree override, which beats :root', () => {
    document.documentElement.style.setProperty('--blur', '20px');
    const wrapperNode = put('', document.body, '--blur: 4px; --blur-saturate: 180%');
    expect(backdrop(put(SurfaceBlur.Default, wrapperNode))).toBe(reference('blur(4px) saturate(180%)'));
    expect(backdrop(put(SurfaceBlur.Default))).toBe(reference('blur(20px) saturate(100%)'));
  });

  it('is its own axis: a fill style computes no blur, and the blur beside it does not touch the fill', () => {
    const styles = Object.values(SurfaceStyle);
    for (const style of styles) expect(backdrop(put(style)), style).toBe('none');
    for (const style of styles) {
      const plain = getComputedStyle(put(style));
      const blurred = getComputedStyle(put(`${style} ${SurfaceBlur.Default}`));
      expect(blurred.backgroundColor, style).toBe(plain.backgroundColor);
      expect(blurred.borderTopColor, style).toBe(plain.borderTopColor);
      expect(backdrop(put(`${style} ${SurfaceBlur.Default}`)), style).toBe(reference('blur(12px) saturate(100%)'));
    }
  });
});

describe('surface-blur-{size}', () => {
  const steps = [
    [SurfaceBlur.Xs, '4px'],
    [SurfaceBlur.Sm, '8px'],
    [SurfaceBlur.Md, '12px'],
    [SurfaceBlur.Lg, '16px'],
    [SurfaceBlur.Xl, '24px'],
    [SurfaceBlur.Xxl, '40px'],
    [SurfaceBlur.Xxxl, '64px'],
  ] as const;

  it('computes blur(12px) for -md and blur(24px) for -xl', () => {
    expect(backdrop(put(SurfaceBlur.Md))).toBe(reference('blur(12px) saturate(100%)'));
    expect(backdrop(put(SurfaceBlur.Xl))).toBe(reference('blur(24px) saturate(100%)'));
  });

  it.each(steps)('%s blurs by its step of the --blur-* scale, %s', (member, size) => {
    expect(backdrop(put(member))).toBe(reference(`blur(${size}) saturate(100%)`));
  });

  it('does not read --blur, and reads --blur-saturate', () => {
    document.documentElement.style.setProperty('--blur', '2px');
    document.documentElement.style.setProperty('--blur-saturate', '150%');
    expect(backdrop(put(SurfaceBlur.Md))).toBe(reference('blur(12px) saturate(150%)'));
  });

  it('follows a subtree that moves its step of the scale', () => {
    const wrapperNode = put('', document.body, '--blur-md: 3px');
    expect(backdrop(put(SurfaceBlur.Md, wrapperNode))).toBe(reference('blur(3px) saturate(100%)'));
    expect(backdrop(put(SurfaceBlur.Md))).toBe(reference('blur(12px) saturate(100%)'));
  });

  it('computes no blur for a step the scale does not have', () => {
    expect(backdrop(put('surface-blur-huge'))).toBe('none');
  });
});

describe('the glass surface variants', () => {
  it('blur by the same 12px and 100% the glass utilities did before the axis', () => {
    const filter = reference('blur(12px) saturate(100%)');
    for (const variant of ['glass', 'glassOutline', 'glassSide', 'glassMenu'] as const) {
      expect(backdrop(put(surfaceVariants({ variant }))), variant).toBe(filter);
    }
  });

  it('follow --blur and --blur-saturate on a subtree', () => {
    const wrapperNode = put('', document.body, '--blur: 16px; --blur-saturate: 120%');
    const filter = reference('blur(16px) saturate(120%)');
    for (const variant of ['glass', 'glassOutline', 'glassSide', 'glassMenu'] as const) {
      expect(backdrop(put(surfaceVariants({ variant }), wrapperNode)), variant).toBe(filter);
    }
  });

  it('leave tint and frost blur-free', () => {
    expect(backdrop(put(surfaceVariants({ variant: 'tint' })))).toBe('none');
    expect(backdrop(put(surfaceVariants({ variant: 'frost' })))).toBe('none');
  });
});

describe.skipIf(server.browser !== 'chromium')('the blur under reduced transparency', () => {
  afterEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
  });

  it('computes no blur for the theme blur and every size', async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    expect(matchMedia('(prefers-reduced-transparency: reduce)').matches).toBe(true);
    for (const member of Object.values(SurfaceBlur)) expect(backdrop(put(member)), member).toBe('none');
  });
});
