import { problemResponse } from './ProblemResponse';

/** One request a fake `fetch` received. */
export interface FakeRequest {
  readonly method: string;
  /** A relative request stands on `http://localhost`. */
  readonly url: URL;
  readonly headers: Headers;
  /** Parsed JSON; text that is not JSON as sent; any other body, such as a `FormData`, as it is; else `undefined`. */
  readonly body: unknown;
  readonly signal: AbortSignal | null;
}

/** What a fake `fetch` answers a request with; a `Response` is cloned for each request. */
export type FakeAnswer = Response | ((request: FakeRequest) => Response | Promise<Response>);

/** Answers by `METHOD /path`, or in the order the requests come, the last one repeating. */
export type FakeAnswers = Readonly<Record<string, FakeAnswer>> | ReadonlyArray<FakeAnswer>;

/** How a fake `fetch` reads a request. */
export interface FakeFetchOptions {
  /** The leading part of each path the `METHOD /path` keys leave out, such as `/api/account`. */
  readonly basePath?: string;
}

/** A `fetch` answering from a script, with what it was asked. */
export interface FakeFetch {
  readonly fetch: typeof globalThis.fetch;
  /** Every request received, oldest first. */
  readonly requests: ReadonlyArray<FakeRequest>;
}

/** Builds a `fetch` answering from `answers`; a request with no answer gets a 404 problem. */
export function createFakeFetch(answers: FakeAnswers, options: FakeFetchOptions = {}): FakeFetch {
  const requests: Array<FakeRequest> = [];

  function answerFor(request: FakeRequest, index: number): FakeAnswer | undefined {
    if (isSequence(answers)) return answers[Math.min(index, answers.length - 1)];
    const { pathname } = request.url;
    const base = options.basePath ?? '';
    return answers[`${request.method} ${pathname.startsWith(base) ? pathname.slice(base.length) : pathname}`];
  }

  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = await readRequest(input, init);
    const index = requests.push(request) - 1;
    request.signal?.throwIfAborted();
    const answer = answerFor(request, index);
    if (!answer) return problemResponse(404, `No answer for ${request.method} ${request.url.pathname}`);
    return abortable(typeof answer === 'function' ? answer(request) : answer.clone(), request.signal);
  };

  return { fetch, requests };
}

function isSequence(answers: FakeAnswers): answers is ReadonlyArray<FakeAnswer> {
  return Array.isArray(answers);
}

async function readRequest(input: RequestInfo | URL, init: RequestInit | undefined): Promise<FakeRequest> {
  const request = typeof input === 'object' && 'clone' in input ? input : null;
  const body = init?.body ?? (request ? await request.clone().text() : null);
  return {
    method: (init?.method ?? request?.method ?? 'GET').toUpperCase(),
    url: new URL(request ? request.url : String(input), 'http://localhost'),
    headers: new Headers(init?.headers ?? request?.headers),
    body: readBody(body),
    signal: init?.signal ?? request?.signal ?? null,
  };
}

function readBody(body: unknown): unknown {
  if (body === null || body === '') return undefined;
  if (typeof body !== 'string') return body;
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return body;
  }
}

/** The answer, or the signal's reason as soon as it aborts, as `fetch` rejects. */
function abortable(answer: Response | Promise<Response>, signal: AbortSignal | null): Promise<Response> {
  if (!signal) return Promise.resolve(answer);
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(answer)
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', abort));
  });
}
