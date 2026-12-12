import { describe, expect, it } from 'vitest';
import { email, object, string, ValidationCodes } from '@src/foundation/validators';

function issueOf(result: ReturnType<ReturnType<typeof string>['validate']>) {
  expect(result.ok).toBe(false);
  return result.ok ? undefined : result.failure.issues[0];
}

describe('StringValidator.required()', () => {
  it('speaks a shared rule code', () => {
    expect(ValidationCodes).toContain('required');
  });

  it("fails '' with code required and message 'is required'", () => {
    expect(issueOf(string().required().validate(''))).toEqual({
      path: [],
      message: 'is required',
      code: 'required',
    });
  });

  it('fails a whitespace-only string with code required', () => {
    for (const value of [' ', '   ', '\t', '\n', ' \t\n ']) {
      expect(issueOf(string().required().validate(value))?.code).toBe('required');
    }
  });

  it('passes a non-blank string and keeps the value untrimmed', () => {
    expect(string().required().validate('a')).toEqual({ ok: true, value: 'a' });
    expect(string().required().validate(' a ')).toEqual({ ok: true, value: ' a ' });
  });

  it('reports required, not the email format, for an empty email', () => {
    expect(issueOf(email().required().validate(''))?.code).toBe('required');
    expect(issueOf(email().required().validate('nope'))?.code).toBe('email');
    expect(email().required().validate('a@b.co').ok).toBe(true);
  });

  it('uses the given message', () => {
    expect(issueOf(string().required('Name is required').validate(''))).toEqual({
      path: [],
      message: 'Name is required',
      code: 'required',
    });
  });

  it('keeps the chained rules after it, so an empty value reads required and a short one reads min', () => {
    const name = string().required().min(3);
    expect(issueOf(name.validate(''))?.code).toBe('required');
    expect(issueOf(name.validate('ab'))?.code).toBe('min');
    expect(name.validate('abc').ok).toBe(true);
  });

  it('still fails a non-string with the type code', () => {
    expect(issueOf(string().required().validate(42))?.code).toBe('type');
    expect(issueOf(string().required().validate(null))?.code).toBe('type');
    expect(issueOf(string().required().validate(undefined))?.code).toBe('type');
  });

  it('carries the field path inside an object', () => {
    const result = object({ name: string().required() }).validate({ name: '  ' });
    expect(result.ok).toBe(false);
    expect(result.ok ? undefined : result.failure.issues[0]).toEqual({
      path: ['name'],
      message: 'is required',
      code: 'required',
    });
  });

  it('composes with optional(): undefined passes, a blank string still fails', () => {
    const maybe = string().required().optional();
    expect(maybe.validate(undefined)).toEqual({ ok: true, value: undefined });
    expect(maybe.validate('  ').ok).toBe(false);
  });
});
