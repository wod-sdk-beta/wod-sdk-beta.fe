/** Reads and compares the version strings a `VersionPill` shows. */
export const VersionPillExtensions = {
  /** @internal Matches the `v` a numbered release may start with. */
  PrefixRegex: /^v(?=\d)/u,

  /** @internal Matches a numbered release. */
  NumberedRegex: /^\d/u,

  /** Returns the release part of a version: `0.15.4+abc1234` gives `0.15.4`. */
  release(version: string): string {
    return version.trim().split('+')[0] ?? '';
  },

  /** Returns the pill's text: a numbered release as `v0.15.4`, a named build such as `dev` as it is. */
  display(version: string): string {
    const release = VersionPillExtensions.release(version).replace(VersionPillExtensions.PrefixRegex, '');
    return VersionPillExtensions.NumberedRegex.test(release) ? `v${release}` : release;
  },

  /** Returns whether the host serves another release than this tab loaded; never while either is unknown. */
  isStale(version: string, runningVersion: string | null | undefined): boolean {
    if (runningVersion === null || runningVersion === undefined) return false;
    const loaded = VersionPillExtensions.display(version);
    const running = VersionPillExtensions.display(runningVersion);
    return loaded !== '' && running !== '' && running !== loaded;
  },
} as const;
