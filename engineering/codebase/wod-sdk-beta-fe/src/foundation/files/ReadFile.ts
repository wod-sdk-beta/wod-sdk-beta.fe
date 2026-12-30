/** Runs one `FileReader` read as a promise that always settles, rejecting with an `Error`. */
function readWith<T extends string | ArrayBuffer>(blob: Blob, start: (reader: FileReader) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result as T);
    reader.onerror = () => reject(reader.error ?? new Error('File read failed'));
    reader.onabort = () => reject(new Error('File read aborted'));

    try {
      start(reader);
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

/** Reads a blob as text, UTF-8 unless `encoding` names another, which `Blob.text()` cannot. */
export function readFileAsText(blob: Blob, encoding?: string): Promise<string> {
  return readWith<string>(blob, (reader) => reader.readAsText(blob, encoding));
}

/** Reads a blob as a `data:` URL. */
export function readFileAsDataUrl(blob: Blob): Promise<string> {
  return readWith<string>(blob, (reader) => reader.readAsDataURL(blob));
}

/** Reads a blob as an `ArrayBuffer`. */
export function readFileAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  return readWith<ArrayBuffer>(blob, (reader) => reader.readAsArrayBuffer(blob));
}
