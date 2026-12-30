import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { SurfaceBlur } from '@src/foundation/styles';
import { InertPill, InertPillVariant } from '@src/presentation/display';

describe('InertPill blur', () => {
  it('draws no blur by default, for every variant', () => {
    for (const variant of Object.values(InertPillVariant)) {
      const wrapper = mount(InertPill, { props: { variant }, slots: { default: 'x' } });
      expect(
        wrapper.classes().filter((name) => name.startsWith('surface-blur')),
        variant,
      ).toEqual([]);
    }
  });

  it('keeps a caller class beside the blur', () => {
    const wrapper = mount(InertPill, {
      props: { blur: SurfaceBlur.Sm },
      attrs: { class: 'w-24' },
      slots: { default: 'x' },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['w-24', SurfaceBlur.Sm]));
  });
});
