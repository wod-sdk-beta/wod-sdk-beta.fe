# Humanizers that take their words

Ages, spans, measured durations, short counts and costs. None reads a locale or a clock: each takes the words, the
zone and "now" from its caller.

Public import: `@wod-sdk-beta/fe/foundation/formatters`.

## Ages and spans

| Function         | Writes                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------- |
| `formatAge`      | How long ago, from completed minutes to calendar years; `justNow` and `today` name a moment |
| `formatAgo`      | The same as a time past (`3 days ago`); a moment stands alone                               |
| `formatShortAge` | One span unit: `5 min`, `3 h`, `45 d`                                                       |
| `formatSpan`     | Minutes in their largest unit; the minutes past an hour only when asked                     |
| `formatElapsed`  | The length between two stated values, seconds under a minute; `0` when reversed             |

- A value is read as `instantOf` reads it. A missing or unreadable one yields `undefined`.
- A time still ahead reads as this moment.

## Durations, counts and costs

- `formatDuration` is the fixed `1h 3m` form. `formatLatency` (`850ms`, `1.8s`) and `formatMeasuredDuration`
  (`4m 0s`, `1h 0m`, zeroes kept) take the caller's unit words. The unit is picked after rounding, so 999.6 ms is
  `1.0s` and 59.96 s is `1m 0s`.
- `formatTimecode` writes a media position in seconds: `12:34`, or `1:02:03` from an hour on.
- `formatShortCount` writes `186`, `1.4k`, `12k`; the caller writes the unit.
- `formatMicroUsd` takes micro-dollars: four decimals below one cent (`$0.0041`), three below a dollar, else two.
  A negative sum has its sign before the currency (`-$1.25`).

## Words of a code

- `codeToWords('rate_limited')` is `rate limited`; `toSentence` gives a message a capital and a closing stop.

## Text

- `truncate` counts the ellipsis in `maxLength`; `slugify` strips diacritics and edge punctuation.
- `initials` takes the first `max - 1` words and the last. Neither it nor `truncate` cuts an emoji in half.
- `maskString` shows the last characters, or the first with `side: Align.Start`; a fraction or a negative `visible`
  masks everything, as does a text no longer than it.
- `formatBytes` moves to the next unit when rounding reaches the base: `999_960` is `1 MB`.
