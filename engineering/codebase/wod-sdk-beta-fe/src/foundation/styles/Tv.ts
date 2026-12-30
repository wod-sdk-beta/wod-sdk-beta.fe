import { tv as createVariants, type TV } from 'tailwind-variants';

export type { VariantProps } from 'tailwind-variants';

/**
 * Creates a variant class resolver; the engine stays behind this one name.
 * @remarks Marked free of side effects, so a bundler drops the class tables a product never reads.
 */
/* @__NO_SIDE_EFFECTS__ */
export const tv = ((options: never, config: never) => createVariants(options, config)) as TV;

/** Defines a compile-time proof that two types are the same: `true` when they are, `never` when they differ. */
export type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
