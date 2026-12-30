import { readMember } from '../errors/ErrorLike';

/** Defines the `ClipboardItem` constructor, narrowed to the one overload used here. */
export type ClipboardItemConstructor = new (items: Record<string, Blob>) => ClipboardItem;

/** Returns `navigator.clipboard` where it is usable; `undefined` under SSR. */
function clipboardApi(): Clipboard | undefined {
  try {
    if (typeof navigator === 'undefined') return undefined;
    const clipboard = readMember(navigator, 'clipboard');
    if (typeof clipboard !== 'object' || clipboard === null) return undefined;
    return clipboard as Clipboard;
  } catch {
    return undefined;
  }
}

/** Defines a Clipboard API method. */
export const ClipboardMethodName = {
  /** Refers to the plain-text write, present in every engine with a clipboard. */
  WriteText: 'writeText',

  /** Refers to the `ClipboardItem` write, for images and several formats. */
  Write: 'write',

  /** Refers to the plain-text read. */
  ReadText: 'readText',

  /** Refers to the `ClipboardItem` read. */
  Read: 'read',
} as const;

export type ClipboardMethodName = (typeof ClipboardMethodName)[keyof typeof ClipboardMethodName];

/**
 * Returns a Clipboard API method bound to the clipboard, or `undefined` where the engine lacks it.
 *
 * @param name The method to resolve.
 */
export function clipboardMethod<TName extends ClipboardMethodName>(name: TName): Clipboard[TName] | undefined {
  const clipboard = clipboardApi();
  if (clipboard === undefined) return undefined;

  const method = readMember(clipboard, name);
  if (typeof method !== 'function') return undefined;

  try {
    return (method as (...args: Array<unknown>) => unknown).bind(clipboard) as Clipboard[TName];
  } catch {
    return undefined;
  }
}

/** Returns the `ClipboardItem` constructor; Node and older Safari lack it. */
export function clipboardItemConstructor(): ClipboardItemConstructor | undefined {
  try {
    const constructor = readMember(globalThis, 'ClipboardItem');
    if (typeof constructor !== 'function') return undefined;
    return constructor as ClipboardItemConstructor;
  } catch {
    return undefined;
  }
}

/** Checks whether `writeText` exists; this does not predict whether the permission is granted. */
export function canCopy(): boolean {
  return clipboardMethod(ClipboardMethodName.WriteText) !== undefined;
}

/** Checks whether multi-format copying exists: `write` plus a `ClipboardItem` constructor. */
export function canCopyItems(): boolean {
  return clipboardMethod(ClipboardMethodName.Write) !== undefined && clipboardItemConstructor() !== undefined;
}

/**
 * Checks whether `readText` exists; `false` under SSR.
 *
 * @remarks For what the user just pasted, read `event.clipboardData` on `paste` instead: no permission needed.
 */
export function canReadClipboard(): boolean {
  return clipboardMethod(ClipboardMethodName.ReadText) !== undefined;
}

/** Checks whether `document.execCommand` exists, the one write of an insecure context. */
export function canLegacyCopy(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    return typeof readMember(document, 'execCommand') === 'function';
  } catch {
    return false;
  }
}
