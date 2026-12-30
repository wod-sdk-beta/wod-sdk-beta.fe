/** Defines the build environment. */
export const Environment = {
  /** Refers to a local development build. */
  Development: 'development',
  /** Refers to a production build. */
  Production: 'production',
  /** Refers to a test build. */
  Test: 'test',
} as const;

export type Environment = (typeof Environment)[keyof typeof Environment];

// The literal `'production'` stays inline so a consumer's bundler folds it and drops dev branches.

/** Whether this is not a production build. */
export const IsDevelopment = process.env.NODE_ENV !== 'production';

/** Whether this is a production build. */
export const IsProduction = !IsDevelopment;
