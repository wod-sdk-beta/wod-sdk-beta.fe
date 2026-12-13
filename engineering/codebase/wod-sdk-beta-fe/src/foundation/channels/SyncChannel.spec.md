# Sync channel lifetime contract

- Storage transport delivers each event's captured payload, including bursts before listeners run.
- Malformed envelopes are ignored. Closing an endpoint prevents future delivery or sending.
- Resetting a memory hub closes every endpoint; old handles cannot communicate with replacement peers.

Regression coverage: [runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts) and
[runtime hooks](../../../tests/unit/foundation/browser/RuntimeLifetimes.dom.test.ts).
