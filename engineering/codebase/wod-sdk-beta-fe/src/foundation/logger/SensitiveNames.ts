/** The name fragments of a credential; a key or parameter that contains one is masked. */
export const SensitiveNameFragments: ReadonlyArray<string> = Object.freeze([
  'token',
  'secret',
  'password',
  'passwd',
  'authorization',
  'apikey',
  'cookie',
  'credential',
  'session',
  'otp',
  'signature',
  'ticket',
]);

/** Lower-cases a name and drops `-` and `_`, so `X-Api-Key` and `apiKey` compare equal. */
function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[-_]/gu, '');
}

/** The fragments, matched inside a name. */
const Fragments: ReadonlySet<string> = new Set(SensitiveNameFragments);

/** @internal Checks a name against a list: a credential fragment matches inside it, else whole. */
export function matchesName(name: string, entries: ReadonlyArray<string>): boolean {
  const normalized = normalizeName(name);
  return entries.some((entry) => {
    const part = normalizeName(entry);
    if (part === '') return false;
    return Fragments.has(part) ? normalized.includes(part) : normalized === part;
  });
}
