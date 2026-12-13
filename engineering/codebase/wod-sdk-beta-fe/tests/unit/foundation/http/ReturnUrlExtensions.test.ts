import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReturnUrlExtensions } from '@src/foundation/http';

describe('ReturnUrlExtensions.isLocal', () => {
  it('accepts root-relative paths with a query and a hash', () => {
    for (const target of ['/', '/a', '/a/b', '/a?b=1', '/a#c', '/a?b=1#c', '/a b']) {
      expect(ReturnUrlExtensions.isLocal(target), target).toBe(true);
    }
  });

  it('rejects other origins and smuggling characters', () => {
    const rejected = [
      '//evil.com',
      '/\\evil',
      'https://x',
      'a',
      '',
      '/a\tb',
      '/a\nb',
      '/a\u0000',
      '/a\u007f',
      '/a\\b',
      '/a\u001f',
      '/a\r',
    ];
    for (const target of rejected) {
      expect(ReturnUrlExtensions.isLocal(target), JSON.stringify(target)).toBe(false);
    }
  });
});

describe('ReturnUrlExtensions.current', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the path, search and hash', () => {
    vi.stubGlobal('window', { location: { pathname: '/x', search: '?y=1', hash: '#z' } });
    expect(ReturnUrlExtensions.current()).toBe('/x?y=1#z');
  });

  it('reads a bare path without a search or a hash', () => {
    vi.stubGlobal('window', { location: { pathname: '/x', search: '', hash: '' } });
    expect(ReturnUrlExtensions.current()).toBe('/x');
  });

  it('is the root without a browser', () => {
    expect(ReturnUrlExtensions.current()).toBe('/');
  });
});
