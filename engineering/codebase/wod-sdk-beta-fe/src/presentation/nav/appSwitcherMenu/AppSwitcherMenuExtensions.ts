/** Extends `appSwitcherMenu/` with the destination check its menu applies to every href. */
export const AppSwitcherMenuExtensions = {
  /** Returns the href as a plain absolute HTTPS URL, else `null`. */
  toSafeHref(href: string): string | null {
    try {
      /* Credentials, a query or a fragment could carry a token into another app's address bar, so each one rejects. */
      const url = new URL(href);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
      return `${url.origin}${url.pathname}`;
    } catch {
      return null;
    }
  },
} as const;
