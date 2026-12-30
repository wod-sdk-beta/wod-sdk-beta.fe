import { describe, expect, it } from 'vitest';
import { decodeSystemStatus } from '@src/foundation/system';

/* The wire shapes of `GET api/system/status`: bare from the SDK endpoint, under `data` from a wrapping host. */

const built = { service: 'console', status: 'ok', version: '1.4.2+3f9c2ab' };

describe('decodeSystemStatus', () => {
  it.each([
    ['bare', (body: object) => body],
    ['under data', (body: object) => ({ data: body })],
  ])('reads a status written %s', (_shape, wrap) => {
    const full = { ...built, commit: '3f9c2ab', builtAt: '2026-10-15T08:30:00+00:00' };
    expect(decodeSystemStatus(wrap(full))).toEqual({ ok: true, value: full });
  });

  it('leaves out a commit and a build time the host does not know', () => {
    const decoded = decodeSystemStatus({ ...built, commit: null, builtAt: null });
    expect(decoded.ok && Object.keys(decoded.value)).toEqual(['service', 'status', 'version']);
    expect(decodeSystemStatus(built)).toEqual({ ok: true, value: built });
  });

  it("keeps a host's own facts on the status, a fact named data among them", () => {
    const facts = { ...built, localRig: false, data: 'seeded' };
    expect(decodeSystemStatus(facts)).toEqual({ ok: true, value: facts });
  });

  it.each([
    ['nothing', undefined],
    ['text', 'ok'],
    ['a list', [built]],
    ['an empty envelope', { data: null }],
    ['no service', { status: 'ok', version: '1' }],
    ['no status', { service: 'console', version: '1' }],
    ['no version', { service: 'console', status: 'ok' }],
    ['a numeric version', { ...built, version: 1 }],
    ['a numeric commit', { ...built, commit: 1 }],
    ['a numeric build time', { ...built, builtAt: 1 }],
  ])('refuses %s as a protocol failure', (_name, body) => {
    const decoded = decodeSystemStatus(body);
    expect(!decoded.ok && decoded.failure.code).toBe('protocol');
  });
});
