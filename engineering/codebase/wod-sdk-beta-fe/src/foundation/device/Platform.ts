/** Matches the platform string of an Apple device. */
const ApplePlatformPattern = /mac|iphone|ipad|ipod/i;

/** Matches Android; tested before Linux, which its user agent also names. */
const AndroidPattern = /android/i;

/** Matches Windows by its real tokens: a bare `win` would also match `Darwin`. */
const WindowsPattern = /windows|win32|win64|wow64/i;

/** Matches desktop Linux, X11 and ChromeOS. */
const LinuxPattern = /linux|x11|cros|chrom(?:e|ium) ?os/i;

/** Defines the OS family. */
export const Platform = {
  /** Refers to macOS, iOS and iPadOS. */
  Apple: 'apple',
  /** Refers to a Windows desktop. */
  Windows: 'windows',
  /** Refers to Android phones and tablets. */
  Android: 'android',
  /** Refers to desktop Linux, X11 and ChromeOS, all keyed by Ctrl. */
  Linux: 'linux',
  /** Refers to anything else, SSR and a stripped user agent included. */
  Unknown: 'unknown',
} as const;

export type Platform = (typeof Platform)[keyof typeof Platform];

/** Reads `userAgentData.platform`, else `navigator.platform`, else the user agent; `''` under SSR. */
function readPlatformSource(): string {
  try {
    if (typeof navigator === 'undefined') return '';
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    return nav.userAgentData?.platform || nav.platform || nav.userAgent || '';
  } catch {
    // A throwing `navigator` getter reads as no information.
    return '';
  }
}

/** Checks for an Apple platform, the one that maps `mod` to Command; `hint` replaces the detected string. */
export function isApplePlatform(hint?: string): boolean {
  return ApplePlatformPattern.test(hint ?? readPlatformSource());
}

/**
 * Identifies the OS family; never throws.
 *
 * @param hint The string to match instead of the environment's: a user agent or a platform name.
 * @remarks For wording and key symbols only; never gate a feature on it, as the string is easily spoofed.
 */
export function getPlatform(hint?: string): Platform {
  const source = hint ?? readPlatformSource();

  if (isApplePlatform(source)) return Platform.Apple;
  if (AndroidPattern.test(source)) return Platform.Android;
  if (WindowsPattern.test(source)) return Platform.Windows;
  if (LinuxPattern.test(source)) return Platform.Linux;
  return Platform.Unknown;
}
