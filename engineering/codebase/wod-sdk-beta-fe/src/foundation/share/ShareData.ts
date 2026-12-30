/** Defines a Web Share payload; the platform refuses one with no member set. */
export interface ShareData {
  /** The title; many targets ignore it. */
  readonly title?: string;

  /** The body text. */
  readonly text?: string;

  /** The URL, which most targets render and the clipboard fallback prefers. */
  readonly url?: string;

  /** Files to share; support is narrow, so gate on `canShare`. */
  readonly files?: ReadonlyArray<File>;
}

/** Defines the mutable payload `navigator.share` takes, holding the set members only. */
export interface NativeSharePayload {
  /** See {@link ShareData.title}. */
  title?: string;

  /** See {@link ShareData.text}. */
  text?: string;

  /** See {@link ShareData.url}. */
  url?: string;

  /** A mutable copy, which the DOM dictionary requires. */
  files?: Array<File>;
}

/** Copies a payload into the shape the native API takes, omitting unset members. */
export function toNativeSharePayload(data: ShareData): NativeSharePayload {
  const payload: NativeSharePayload = {};
  if (data.title !== undefined) payload.title = data.title;
  if (data.text !== undefined) payload.text = data.text;
  if (data.url !== undefined) payload.url = data.url;
  if (data.files !== undefined) payload.files = [...data.files];
  return payload;
}

/** Picks the text to copy instead of sharing: `url`, else `text`, else `title`; blank members are skipped. */
export function shareFallbackText(data: ShareData): string | undefined {
  for (const candidate of [data.url, data.text, data.title]) {
    if (candidate !== undefined && candidate.trim() !== '') return candidate;
  }
  return undefined;
}
