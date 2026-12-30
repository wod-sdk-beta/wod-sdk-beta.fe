/** Defines the sections of an account menu, in display order. */
export const AccountMenuSection = {
  /** Refers to who is signed in. */
  Identity: 'identity',
  /** Refers to the organization switcher. */
  Organizations: 'organizations',
  /** Refers to the caller's own rows. */
  Items: 'items',
  /** Refers to the colour-mode rows. */
  Appearance: 'appearance',
  /** Refers to the interface-language rows. */
  Languages: 'languages',
  /** Refers to the running services' versions. */
  Versions: 'versions',
  /** Refers to the sign-out row. */
  SignOut: 'signOut',
} as const;

export type AccountMenuSection = (typeof AccountMenuSection)[keyof typeof AccountMenuSection];
