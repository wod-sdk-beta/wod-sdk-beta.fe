import { PermissionQueryState, queryPermission } from '../device/Permissions';

/** Defines which half of the clipboard a permission query is about. */
export const ClipboardPermissionMode = {
  /** Refers to reading the clipboard. */
  Read: 'read',

  /** Refers to writing the clipboard. */
  Write: 'write',
} as const;

export type ClipboardPermissionMode = (typeof ClipboardPermissionMode)[keyof typeof ClipboardPermissionMode];

/** The Permissions API name behind each mode; not every engine implements them. */
const PermissionNames: Readonly<Record<ClipboardPermissionMode, string>> = {
  [ClipboardPermissionMode.Read]: 'clipboard-read',
  [ClipboardPermissionMode.Write]: 'clipboard-write',
};

/**
 * Reads the recorded permission for clipboard reading or writing; never rejects.
 *
 * @param mode Which half of the clipboard to ask about.
 * @remarks `unsupported` means unknown, not denied: the clipboard may work where the query does not.
 */
export async function getClipboardPermission(mode: ClipboardPermissionMode): Promise<PermissionQueryState> {
  const name = PermissionNames[mode];
  if (name === undefined) return PermissionQueryState.Unsupported;
  return queryPermission(name);
}
