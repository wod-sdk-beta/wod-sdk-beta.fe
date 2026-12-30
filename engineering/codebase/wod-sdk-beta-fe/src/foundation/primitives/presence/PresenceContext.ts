import type { InjectionKey } from 'vue';

/** Carries whether the enclosing `Presence`, and every one around it, is present: false while its content leaves. */
export const PresenceKey: InjectionKey<() => boolean> = Symbol('Presence');
