import { expect, it } from 'vitest';
import { Gap, GapClass } from '@src/foundation/styles';

it('maps every step to the Tailwind gap class of the same step', () => {
  expect(Object.keys(GapClass).sort()).toEqual(Object.values(Gap).sort());
  for (const step of Object.values(Gap)) expect(GapClass[step]).toBe(`gap-${step}`);
});
