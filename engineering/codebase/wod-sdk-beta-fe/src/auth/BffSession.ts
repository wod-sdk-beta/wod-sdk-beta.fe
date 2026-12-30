import { ApiFailureCode, ApiFailureFactory, ReturnUrlExtensions, type ApiFailure } from '../foundation/http';
import { ResultExtensions, type Result } from '../foundation/results';
import { isRecord } from '../foundation/results/IsRecord';

/** Defines the signed-in person a BFF session names. */
export interface BffPerson {
  /** The stable subject id — the identity key, never the display name. */
  readonly sub: string;
  readonly name: string | null;
  /** The ID token's `picture` link, `null` without one or without the `profile` scope. */
  readonly picture: string | null;
  readonly email: string | null;
  readonly phoneNumber: string | null;
}

/** Defines the organization the session acts in, and the person's role there. */
export interface BffOrganization {
  readonly id: string;
  /** The organization's display name (the token's `org_name`); `null` when the token names none. */
  readonly name: string | null;
  /** The organization's handle (the token's `org_slug`), as it appears in a link; `null` when the token names none. */
  readonly slug: string | null;
  readonly role: string;
}

/** Defines the user a BFF session resolves to; the CSRF token stays with the strategy. */
export interface BffUser {
  readonly person: BffPerson;
  /** `null` for a person acting in no organization. */
  readonly organization: BffOrganization | null;
  readonly permissions: ReadonlyArray<string>;
  /** When the session ends (ISO 8601); `null` when the server sent none that parses. */
  readonly expiresAt: string | null;
}

/** Defines one decoded `GET {prefix}/session` response. */
export interface BffSessionSnapshot {
  /** `null` while signed out. */
  readonly user: BffUser | null;
  /** The token unsafe requests echo; `null` while signed out. */
  readonly csrfToken: string | null;
}

/** Defines one decoded `POST {prefix}/sign-out` response. */
export interface BffSignOut {
  /** Where the page navigates to end the identity provider's session. */
  readonly endSessionUrl: string;
}

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';
/** Reads an optional text field; anything but text reads as absent. */
const optionalText = (value: unknown): string | null => (typeof value === 'string' ? value : null);
/** Trimmed non-blank text, else `null`. */
const optionalLabel = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
const protocol = (): ApiFailure => ApiFailureFactory.create(ApiFailureCode.Protocol);

/** Decodes the session response; a payload that breaks the contract is a `protocol` failure. */
export function decodeBffSession(value: unknown): Result<BffSessionSnapshot, ApiFailure> {
  if (!isRecord(value) || typeof value['isAuthenticated'] !== 'boolean') return ResultExtensions.fail(protocol());
  if (!value['isAuthenticated']) return ResultExtensions.ok({ user: null, csrfToken: null });

  const person = value['person'];
  const organization = value['organization'];
  const permissions = value['permissions'] ?? [];
  const expiresAt = value['expiresAt'];
  if (!isRecord(person) || !isText(person['sub']) || !isText(value['csrfToken'])) {
    return ResultExtensions.fail(protocol());
  }
  if (organization != null && (!isRecord(organization) || !isText(organization['id']))) {
    return ResultExtensions.fail(protocol());
  }
  if (!Array.isArray(permissions) || !permissions.every(isText)) return ResultExtensions.fail(protocol());

  return ResultExtensions.ok({
    csrfToken: value['csrfToken'],
    user: {
      person: {
        sub: person['sub'],
        name: optionalText(person['name']),
        picture: optionalLabel(person['picture']),
        email: optionalText(person['email']),
        phoneNumber: optionalText(person['phoneNumber']),
      },
      organization: isRecord(organization)
        ? {
            id: organization['id'] as string,
            name: optionalLabel(organization['name']),
            slug: optionalLabel(organization['slug']),
            role: optionalText(organization['role']) ?? '',
          }
        : null,
      permissions: Object.freeze([...(permissions as Array<string>)]),
      expiresAt: typeof expiresAt === 'string' && Number.isFinite(Date.parse(expiresAt)) ? expiresAt : null,
    },
  });
}

const NavigableProtocols: ReadonlySet<string> = new Set(['https:', 'http:']);

/** Whether a page may navigate to `url` to end the provider session: a local path, or an absolute http(s) URL. */
function isNavigable(url: string): boolean {
  if (url.startsWith('/')) return ReturnUrlExtensions.isLocal(url);
  try {
    return NavigableProtocols.has(new URL(url).protocol);
  } catch {
    return false;
  }
}

/** Decodes the logout response; an end-session URL the page may not navigate to is a `protocol` failure. */
export function decodeBffSignOut(value: unknown): Result<BffSignOut, ApiFailure> {
  if (!isRecord(value) || !isText(value['endSessionUrl']) || !isNavigable(value['endSessionUrl'])) {
    return ResultExtensions.fail(protocol());
  }
  return ResultExtensions.ok({ endSessionUrl: value['endSessionUrl'] });
}

/** Extends a {@link BffUser} with the checks a screen and a bridge need. */
export const BffSessionExtensions = {
  /** Whether the user holds `permission`; `false` while signed out. */
  hasPermission(user: BffUser | null | undefined, permission: string): boolean {
    return user?.permissions.includes(permission) ?? false;
  },

  /** The user-and-organization key for `createAuthBridge({ getIdentity })`. */
  identity(user: BffUser): string {
    return `${user.person.sub}\u0000${user.organization?.id ?? ''}`;
  },

  /** The session end as epoch milliseconds; `null` when the server sent none that parses. */
  expiresAtMs(user: BffUser): number | null {
    return user.expiresAt === null ? null : Date.parse(user.expiresAt);
  },
} as const;
