// The zero-dependency house engine, kept small: a form needing more moves to the tanstack adapter.

import type { FormEngine } from '../../AppForm';

import { useAppForm } from './UseAppForm';

export { useAppForm };
export type { HouseFormEngine } from './HouseFormCore';

/** The house adapter as a `FormEngine` — compile-time proof it satisfies the module contract. */
export const houseFormEngine = { useAppForm } satisfies FormEngine;
