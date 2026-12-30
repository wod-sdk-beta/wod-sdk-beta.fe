import { expect, it } from 'vitest';
import { OpenState, openState } from '@src/foundation/dom';

it('reads an open flag as the data-state value the styles select on', () => {
  expect([openState(true), openState(false)]).toEqual([OpenState.Open, OpenState.Closed]);
  expect(Object.values(OpenState)).toEqual(['open', 'closed']);
});
