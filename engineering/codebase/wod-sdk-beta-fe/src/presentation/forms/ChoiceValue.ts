/**
 * A picker's v-model payload: one choice or none while `TMultiple` is `false`, the chosen set while it is `true`.
 * `isMultiple` is fixed for a component's lifetime; a runtime switch is unspecified, so change the component's `key`
 * to remount it. A non-literal `:is-multiple="flag"` (type `boolean`) gives the union `T | null | ReadonlyArray<T>`,
 * so the handler narrows it.
 */
export type ChoiceValue<T, TMultiple extends boolean = false> = TMultiple extends true ? ReadonlyArray<T> : T | null;
