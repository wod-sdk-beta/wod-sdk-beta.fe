import { matchesAccept } from '../../../foundation/files';
import { UploadRejectionReason } from '../../../foundation/uploads';

/** Defines why the picker refused a file. */
export const FileRejectionReason = {
  ...UploadRejectionReason,
  /** Refers to a file past the greatest count. */
  Count: 'count',
} as const;

export type FileRejectionReason = (typeof FileRejectionReason)[keyof typeof FileRejectionReason];

/** Defines one refused file. */
export interface FileRejection {
  readonly file: File;
  readonly reason: FileRejectionReason;
}

/** Defines what the picker accepts; a limit left out does not apply. */
export interface FileLimits {
  /** The `accept` token list. */
  readonly accept?: string;

  /** The greatest size of one file, in bytes. */
  readonly maxSize?: number;

  /** The greatest number of accepted files. */
  readonly maxFiles?: number;
}

/** Splits picked files into those within the limits and those refused, both in the reader's order. */
export function partitionFiles(
  files: Iterable<File>,
  { accept, maxSize = Infinity, maxFiles = Infinity }: FileLimits,
): [accepted: ReadonlyArray<File>, rejected: ReadonlyArray<FileRejection>] {
  const accepted: Array<File> = [];
  const rejected: Array<FileRejection> = [];
  for (const file of files) {
    if (!matchesAccept(file, accept)) rejected.push({ file, reason: FileRejectionReason.Type });
    else if (file.size > maxSize) rejected.push({ file, reason: FileRejectionReason.Size });
    else if (accepted.length >= maxFiles) rejected.push({ file, reason: FileRejectionReason.Count });
    else accepted.push(file);
  }
  return [accepted, rejected];
}
