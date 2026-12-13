/** Extends return URLs with the same-origin rule every sign-in redirect and route restore applies. */
export const ReturnUrlExtensions = {
  /** Whether `target` is a same-origin root-relative path; rejects `//host`, `\`, control characters, absolute URLs. */
  isLocal(target: string): boolean {
    return (
      target.startsWith('/') &&
      !target.startsWith('//') &&
      ![...target].some((character) => {
        const code = character.charCodeAt(0);
        return character === '\\' || code < 0x20 || code === 0x7f;
      })
    );
  },

  /** Reads the browser location as `pathname + search + hash`; a bare `/` without a browser. */
  current(): string {
    if (typeof window === 'undefined') return '/';
    const { pathname, search, hash } = window.location;
    return pathname + search + hash;
  },
} as const;
