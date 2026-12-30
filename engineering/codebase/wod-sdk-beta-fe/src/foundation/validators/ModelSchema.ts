// Schemas of a declared contract model: the model is written first and the schema is held to it, member by member.

import { object, type ObjectShape } from './Composites';
import type { Validator } from './Validator';

/** One validator per member of a model, its optional members included, so a schema cannot forget one. */
export type ModelShape<TModel extends object> = {
  readonly [K in keyof TModel]-?: Validator<TModel[K], unknown>;
};

/** Builds the schema of a contract model; members the model does not declare are dropped. */
export function modelSchema<TModel extends object>(shape: ModelShape<TModel>): Validator<TModel, unknown> {
  return object(shape as unknown as ObjectShape) as unknown as Validator<TModel, unknown>;
}

/** Accepts a member a service may leave out; `null` reads as left out. */
export function optionalMember<TValue>(schema: Validator<TValue, unknown>): Validator<TValue | undefined, unknown> {
  return schema
    .nullable()
    .optional()
    .transform((value) => value ?? undefined);
}
