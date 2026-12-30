/** Represents one interface language an `AccountMenu` offers. */
export interface AccountMenuLocale {
  /** The locale tag the `locale` model holds — `uz`, `ru`, `en-GB`; also the row's `lang`. */
  readonly value: string;

  /** The language's own name in its own language — `O‘zbekcha`, `Русский`, `English`. */
  readonly label: string;
}

/** Represents one organization the signed-in person belongs to. */
export interface AccountMenuOrganization {
  /** The stable identity the `organization` model holds. */
  readonly id: string;

  /** The organization name, already translated. */
  readonly label: string;

  /** One muted line beside the name — the person's role there, already translated. */
  readonly description?: string;
}

/** Represents one running service whose version the menu reports. */
export interface AccountMenuVersion {
  /** The service name, already translated — `Catalogue`, `API`. */
  readonly label: string;

  /** The running version — `0.1.3`, or the caller's translated placeholder while it loads. */
  readonly version: string;

  /** The commit the service was built from; the menu shows its first seven characters. */
  readonly commit?: string;
}
