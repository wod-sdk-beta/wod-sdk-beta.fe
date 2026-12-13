import { describe, expect, expectTypeOf, it } from 'vitest';
import * as Messages from '@src/foundation/validators/Messages';
import * as RuleCodes from '@src/foundation/validators/RuleCodes';
import type { FieldIssue, ValidationCode } from '@src/foundation/validators/Messages';

describe('Messages keeps the rule-code names reachable', () => {
  it('re-exports the code tables as the very values RuleCodes holds', () => {
    expect(Messages.ValidationCodes).toBe(RuleCodes.ValidationCodes);
    expect(Messages.FluentValidationCodes).toBe(RuleCodes.FluentValidationCodes);
    expect(Messages.FluentValidationParameters).toBe(RuleCodes.FluentValidationParameters);
  });

  it('re-exports the FieldIssue and ValidationCode types', () => {
    expectTypeOf<FieldIssue>().toEqualTypeOf<RuleCodes.FieldIssue>();
    expectTypeOf<ValidationCode>().toEqualTypeOf<RuleCodes.ValidationCode>();
    expectTypeOf<ValidationCode>().toEqualTypeOf<(typeof Messages.ValidationCodes)[number]>();
  });
});
