import type { Placement as FloatingPlacement } from '@floating-ui/vue';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { Placement } from '@src/foundation/primitives/anchoredPositioner/Placement';

describe('Placement', () => {
  it('names every placement the positioner takes: four sides, each centred, at its start and at its end', () => {
    // Checked by `vue-tsc`: the members and Floating UI's union are one set.
    expectTypeOf<Placement>().toEqualTypeOf<FloatingPlacement>();

    const sides = ['top', 'right', 'bottom', 'left'];
    const expected = sides.flatMap((side) => [side, `${side}-start`, `${side}-end`]);
    expect(Object.values(Placement)).toEqual(expected);
  });
});
