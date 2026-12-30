import { describe, expect, it } from 'vitest';
import { problemResponse, spokenText } from '@src/testing';

describe('spokenText', () => {
  it('reads the text without what aria-hidden takes from it, single-spaced', () => {
    const element = document.createElement('div');
    element.innerHTML = '<span>Week </span>\n  <span aria-hidden="true">*</span> <b>one</b>';

    expect(spokenText(element)).toBe('Week one');
    element.setAttribute('aria-hidden', 'true');
    expect(spokenText(element)).toBe('');
  });
});

describe('problemResponse', () => {
  it('answers a problem with its members and headers', async () => {
    const response = problemResponse(429, 'Slow down', {
      members: { code: 'Busy', title: 'Busy' },
      headers: { 'Retry-After': '5' },
    });

    expect([response.status, response.headers.get('Content-Type'), response.headers.get('Retry-After')]).toEqual([
      429,
      'application/problem+json',
      '5',
    ]);
    await expect(response.json()).resolves.toEqual({ title: 'Busy', status: 429, detail: 'Slow down', code: 'Busy' });
  });
});
