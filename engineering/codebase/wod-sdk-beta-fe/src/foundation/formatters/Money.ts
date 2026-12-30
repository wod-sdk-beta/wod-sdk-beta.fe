/** Micro-dollars in one dollar. */
const MicroUsdPerUsd = 1_000_000;

/** A sum below this is shown with four decimals (dollars). */
const TinyUsd = 0.01;

/** Writes a cost in micro-dollars short, as `$0.0041` or `$1.25`; `write` adds the currency. */
export function formatMicroUsd(microUsd: number, write: (amount: string) => string = (amount) => `$${amount}`): string {
  const dollars = Math.abs(microUsd) / MicroUsdPerUsd;
  if (dollars === 0) return write('0');
  const amount = dollars.toFixed(dollars < TinyUsd ? 4 : dollars < 1 ? 3 : 2);
  // Before the currency, and never on an amount that rounds to zero.
  const sign = microUsd < 0 && Number(amount) > 0 ? '-' : '';
  return sign + write(amount);
}
