# Testing

Test helpers for an app or a domain package built on the SDK.

Public import: `import { createFakeFetch } from '@wod-sdk-beta/fe/testing';`.

The entry imports no test runner, so it works under Vitest, Jest or Node's own.

## `createFakeFetch(answers, options?)`

Returns `{ fetch, requests }`: a `fetch` answering from a script, and every request it received.

- `answers` as a record is keyed by `METHOD /path`. The query string is not part of the key; an answer reads it from
  `request.url.searchParams`. `options.basePath` is left out of every path, such as `/api/account`.
- `answers` as an array answers in order, the last one repeating.
- An answer is a `Response`, cloned for each request, or a function of the request.
- A request with no answer gets a 404 problem naming its method and path.
- An aborted request rejects with the signal's reason, also while its answer is pending.
- `request.body` is parsed JSON, the text when it is not JSON, else the body as sent; `undefined` for none.

## `problemResponse(status, detail, options?)`

An `application/problem+json` answer titled `Failed`. `options.members` adds body members, such as `errors`;
`options.headers` adds headers, such as `Retry-After`.

## `pickOption(trigger, label)`

Picks from the SDK's pickers as a person does: clicks the trigger unless it is open, clicks the option read as `label`,
and waits for a single-choice list to leave the document. A multiple-choice list stays open.

- `trigger` is the picker's button; `label` is the option's whole spoken text.
- The list is the one the trigger's `aria-controls` names, so two open pickers do not mix.
- It throws, naming the options it saw, when there is no such option, and when the option is disabled.
- It needs a component mounted into the document and real timers.

## `stubIntersectionObserver()`

Replaces `IntersectionObserver` with one that reports nothing on its own.

- `watching()` counts the observers still watching an element.
- `fire(isIntersecting?)` reports every watched element, `true` by default.
- `restore()` puts the platform's observer back.

## `spokenText(element)`

The text a screen reader reads: without the `aria-hidden` parts, single-spaced.

## Tests

`tests/unit/testing/`.
