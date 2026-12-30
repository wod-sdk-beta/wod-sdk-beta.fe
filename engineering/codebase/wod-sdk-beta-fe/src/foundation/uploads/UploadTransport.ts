// The transport seam the queue requires; how bytes reach a server is the consumer's choice.

/** Provides the per-attempt handles a transport receives — cancellation in, progress out. */
export interface UploadTransportContext {
  /** Aborts this attempt. A transport MUST honour it and reject with an `AbortError` (or let `fetch`/`xhr` do so). */
  readonly signal: AbortSignal;

  /** Reports the bytes sent; `totalBytes` is the transport's own total, omitted when unknown. */
  readonly onProgress: (bytesUploaded: number, totalBytes?: number) => void;
}

/** Defines how a file is sent. The single seam a consumer implements to plug any backend into the queue. */
export interface UploadTransport<TResult = unknown> {
  /** Sends one file once per attempt; reject to fail, with `AbortError` when `context.signal` fires. */
  readonly upload: (file: File, context: UploadTransportContext) => Promise<TResult>;
}

/** A transport failure with an HTTP status, which drives the retry decision; any numeric `status` does too. */
export class UploadHttpError extends Error {
  /** The HTTP status of the failed response (`0` when the request never got one). */
  readonly status: number;

  /** The raw response body, when the transport captured one — useful for surfacing a server-side reason. */
  readonly body?: string;

  /** Creates an error for a non-2xx (or network-level) upload response. */
  constructor(status: number, message?: string, body?: string) {
    super(message ?? `Upload failed with status ${status}`);
    this.name = 'UploadHttpError';
    this.status = status;
    if (body !== undefined) this.body = body;
  }
}
