import type { ApiFailure } from './ApiFailure';
import { HttpMethod } from './HttpMethod';
import { HttpStatus } from './HttpStatus';

/** Defines the antiforgery token a cookie-authenticated client echoes on unsafe requests. */
export interface ApiAntiforgeryOptions {
  /** The readable cookie the server issues the token in; `XSRF-TOKEN` by default. */
  readonly cookieName?: string;
  /** The header the token is echoed in; `X-XSRF-TOKEN` by default. */
  readonly headerName?: string;
  /** Supplies the token instead of the cookie, such as a BFF `csrfToken`; `null` sends no header. */
  readonly getToken?: () => string | null;
  /** A safe path that reissues the token; a write rejected for a stale one reads it and retries once. */
  readonly refreshPath?: string;
  /** Recognizes the server's rejection; by default a 400 whose problem `code` names it. */
  readonly isRejection?: (failure: ApiFailure) => boolean;
}

/** The defaults of the backend SDK's SPA antiforgery. */
export const AntiforgeryDefaults = {
  /** The cookie of the token. */
  cookieName: 'XSRF-TOKEN',
  /** The header of the token. */
  headerName: 'X-XSRF-TOKEN',
  /** The problem `code` of a rejected token. */
  rejectionCode: 'AntiforgeryValidationFailed',
} as const;

/** The methods that carry the token. */
const UnsafeMethods: ReadonlySet<string> = new Set([
  HttpMethod.Post,
  HttpMethod.Put,
  HttpMethod.Patch,
  HttpMethod.Delete,
]);

/** Extends requests with the antiforgery token echo. */
export const AntiforgeryExtensions = {
  /** Checks whether a method changes state and must echo the token. */
  isUnsafe(method: string | undefined): boolean {
    return UnsafeMethods.has((method ?? HttpMethod.Get).toUpperCase());
  },

  /** Reads the token from its cookie; `null` without a document or before one is issued. */
  readToken(cookieName: string = AntiforgeryDefaults.cookieName): string | null {
    if (typeof document === 'undefined') return null;
    for (const part of document.cookie.split(';')) {
      const separator = part.indexOf('=');
      if (separator < 0 || part.slice(0, separator).trim() !== cookieName) continue;
      const value = part.slice(separator + 1).trim();
      try {
        return value ? decodeURIComponent(value) : null;
      } catch {
        return value || null;
      }
    }
    return null;
  },

  /** Recognizes the backend SDK's rejection: a 400 whose problem `code` names it. */
  isRejection(failure: ApiFailure): boolean {
    return failure.status === HttpStatus.BadRequest && failure.problem?.['code'] === AntiforgeryDefaults.rejectionCode;
  },
} as const;
