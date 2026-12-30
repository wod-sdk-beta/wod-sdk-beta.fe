/** A picker's v-model payload: one choice or none, or the chosen set while `TMultiple` is `true`. */
export type ChoiceValue<T, TMultiple extends boolean = false> = TMultiple extends true ? ReadonlyArray<T> : T | null;
