import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Shape, SurfaceBlur } from '@src/foundation/styles';
import { InertPill, InertPillVariant } from '@src/presentation/display';
import { normalizeColor } from '../../../support/CssColors';
import '@src/index.css';

// `blur` is the pill's own blur axis: it adds the SDK's `surface-blur-{size}` utility beside the variant's style, so an
// icon-only provider mark over media blurs what is behind it and the style's fill, edge and text stay as they were.

const steps = [
  [SurfaceBlur.Default, '12px'],
  [SurfaceBlur.Xs, '4px'],
  [SurfaceBlur.Sm, '8px'],
  [SurfaceBlur.Md, '12px'],
  [SurfaceBlur.Lg, '16px'],
  [SurfaceBlur.Xl, '24px'],
  [SurfaceBlur.Xxl, '40px'],
  [SurfaceBlur.Xxxl, '64px'],
] as const;

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts a pill, optionally inside a wrapper that carries `knobs` as an inline style, and returns the pill. */
function mountPill(props: Record<string, unknown>, knobs = ''): HTMLElement {
  wrapper = mount(
    {
      render: () => h('div', { style: knobs, 'data-host': '' }, [h(InertPill, props, { default: () => 'x' })]),
    },
    { attachTo: document.body },
  );
  return wrapper.get('[data-host] > *').element as HTMLElement;
}

/** The backdrop filter, read from the standard property or WebKit's prefixed one. */
function backdrop(node: HTMLElement): string {
  const style = getComputedStyle(node);
  return style.getPropertyValue('backdrop-filter') || style.getPropertyValue('-webkit-backdrop-filter');
}

/** The computed value `backdrop-filter: value` takes in this engine, so comparisons ignore serialization. */
function reference(value: string): string {
  const node = document.createElement('div');
  node.setAttribute('style', `backdrop-filter: ${value}; -webkit-backdrop-filter: ${value}`);
  document.body.append(node);
  const computed = backdrop(node);
  node.remove();
  return computed;
}

describe('the pill blur', () => {
  it('draws no blur without the prop, for the provider mark too', () => {
    expect(backdrop(mountPill({ variant: InertPillVariant.Tint, shape: Shape.Circle }))).toBe('none');
    expect(backdrop(mountPill({}))).toBe('none');
  });

  it.each(steps)('%s blurs by %s and keeps the saturation at 100%', (member, size) => {
    expect(backdrop(mountPill({ blur: member }))).toBe(reference(`blur(${size}) saturate(100%)`));
  });

  it('blurs the 32px circle provider mark and keeps it a circle of the size step', () => {
    const mark = mountPill({
      variant: InertPillVariant.Tint,
      shape: Shape.Circle,
      size: 'xl',
      blur: SurfaceBlur.Md,
    });
    const box = mark.getBoundingClientRect();
    expect(backdrop(mark)).toBe(reference('blur(12px) saturate(100%)'));
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([32, 32]);
    expect(getComputedStyle(mark).borderTopLeftRadius).not.toBe('0px');
  });

  it('leaves the fill, edge and text of the variant as they were', () => {
    for (const variant of [InertPillVariant.Tint, InertPillVariant.Frost, InertPillVariant.Primary]) {
      const plain = getComputedStyle(mountPill({ variant }));
      const plainLook = [
        normalizeColor(plain.backgroundColor),
        plain.backgroundImage,
        normalizeColor(plain.borderTopColor),
        plain.borderTopWidth,
        normalizeColor(plain.color),
      ];
      wrapper?.unmount();
      const blurred = getComputedStyle(mountPill({ variant, blur: SurfaceBlur.Md }));
      expect(
        [
          normalizeColor(blurred.backgroundColor),
          blurred.backgroundImage,
          normalizeColor(blurred.borderTopColor),
          blurred.borderTopWidth,
          normalizeColor(blurred.color),
        ],
        variant,
      ).toEqual(plainLook);
      wrapper?.unmount();
    }
  });

  it('reads the --blur-saturate knob and a subtree that moves its step of the scale', () => {
    expect(backdrop(mountPill({ blur: SurfaceBlur.Md }, '--blur-md: 3px'))).toBe(reference('blur(3px) saturate(100%)'));
    wrapper?.unmount();
    expect(backdrop(mountPill({ blur: SurfaceBlur.Md }, '--blur-saturate: 150%'))).toBe(
      reference('blur(12px) saturate(150%)'),
    );
  });
});
