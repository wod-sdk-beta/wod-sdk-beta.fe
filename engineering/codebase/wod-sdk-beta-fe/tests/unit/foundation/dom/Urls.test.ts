import { expect, it } from 'vitest';
import { UrlExtensions as U } from '@src/foundation/dom';
it('allows explicit web navigation and relative destinations under an SSR-safe parser', () => {
  for (const value of ['/path?q=1', '../relative', '#section', 'https://site.test/a', 'mailto:a@b.test', 'tel:+123']) {
    expect(U.safeNavigation(value)).toBe(value);
  }
});
it('keeps a query whose parameter is named like an HTML reference', () => {
  for (const value of [
    '/list?kind=a&tab=all',
    'https://site.test/a?x=1&newline=2&colon=3',
    'https://site.test/a?x=1&amp=2',
    '/a?x=&#section',
  ]) {
    expect(U.safeNavigation(value)).toBe(value);
    expect(U.safeResource(value)).toBe(value);
  }
});
it('rejects a reference written without its semicolon where HTML still decodes it', () => {
  for (const value of ['javascript&#58alert(1)', 'java&#x0Ascript:alert(1)', 'java&Tab;script:alert(1)']) {
    expect(U.safeNavigation(value), value).toBeUndefined();
  }
});
it('rejects executable schemes including control and HTML-reference obfuscation', () => {
  for (const value of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'javascript&colon;alert(1)',
    'java&#x73;cript:alert(1)',
    'javascript&amp;colon;alert(1)',
    'data:text/html,hi',
    'vbscript:bad',
    null,
  ]) {
    expect(U.safeNavigation(value)).toBeUndefined();
    expect(U.safeResource(value)).toBeUndefined();
  }
});
it('keeps embedded-resource schemes narrower than navigation', () => {
  expect(U.safeResource('mailto:a@b.test')).toBeUndefined();
  expect(U.safeResource('blob:https://site.test/id')).toBe('blob:https://site.test/id');
});
it('keeps only an absolute web address with a host and no credentials, normalized', () => {
  expect(U.safeWeb(' https://Site.test/a b ')).toBe('https://site.test/a%20b');
  expect(U.safeWeb('HTTP://site.test')).toBe('http://site.test/');
  for (const value of [
    '//site.test',
    '/path',
    'https:site.test',
    'https://',
    'https://user@site.test',
    'https://:secret@site.test',
    'javascript:alert(1)',
    'mailto:a@b.test',
    'data:text/html,hi',
    '',
    null,
    1,
  ])
    expect(U.safeWeb(value), String(value)).toBeUndefined();
});
