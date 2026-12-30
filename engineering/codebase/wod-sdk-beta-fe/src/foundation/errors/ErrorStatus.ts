import { readMember } from './ErrorLike';

/** Reads the numeric HTTP `status` a caught value carries; `0` with none, which a retry policy treats as transient. */
export function readErrorStatus(error: unknown): number {
  const status = readMember(error, 'status');
  return typeof status === 'number' && Number.isFinite(status) ? status : 0;
}
