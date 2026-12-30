// The default engine adapter over `@tanstack/vue-form`, an optional peer, with the full contract.

import type { FormEngine } from '../../AppForm';

import { useAppForm } from './UseAppForm';

export { useAppForm };
export type { TanstackFormEngine } from './UseAppForm';
export type { TanstackFormOverlay, TanstackOverlayState } from './TanstackFormOverlay';

/** The tanstack adapter as a `FormEngine` — compile-time proof it satisfies the module contract. */
export const tanstackFormEngine = { useAppForm } satisfies FormEngine;
