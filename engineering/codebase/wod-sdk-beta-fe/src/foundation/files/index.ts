// Client-side file handling: `accept` matching, file names, reads and downloads. No Vue.

export {
  type FileLike,
  type MatchesAcceptTypeOptions,
  parseAcceptTokens,
  matchesAccept,
  matchesAcceptType,
} from './Accept';

export { ExtensionTokenPolicy } from './ExtensionTokenPolicy';

export { type SafeFileNameOptions, fileExtension, fileBaseName, safeFileName } from './FileName';

export { readFileAsText, readFileAsDataUrl, readFileAsArrayBuffer } from './ReadFile';

export { downloadBlob, downloadText, downloadJson } from './DownloadFile';
