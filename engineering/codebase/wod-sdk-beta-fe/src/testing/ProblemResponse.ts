/** What a problem answer carries beside its status and detail. */
export interface ProblemResponseOptions {
  /** Extra members of the body, such as `errors` or `code`; one named `title` replaces the title. */
  readonly members?: Readonly<Record<string, unknown>>;
  /** Headers beside the content type, such as `Retry-After`. */
  readonly headers?: Readonly<Record<string, string>>;
}

/** Builds the `application/problem+json` answer of a failed request. */
export function problemResponse(status: number, detail: string, options: ProblemResponseOptions = {}): Response {
  return new Response(JSON.stringify({ title: 'Failed', status, detail, ...options.members }), {
    status,
    headers: { 'Content-Type': 'application/problem+json', ...options.headers },
  });
}
