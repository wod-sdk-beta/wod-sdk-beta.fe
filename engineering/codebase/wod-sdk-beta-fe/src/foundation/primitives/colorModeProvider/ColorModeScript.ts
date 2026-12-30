import { ColorModePreference } from '../../styles/enums/ColorMode';

/** The `localStorage` key `ColorModeProvider` persists to by default. */
export const ColorModeStorageKey = 'wod-color-mode';

/** Options for `colorModeScript` — pass the same values the app gives `ColorModeProvider`. */
export interface ColorModeScriptOptions {
  /** The provider's `storageKey`. Default `ColorModeStorageKey`. */
  readonly storageKey?: string;

  /** The provider's `defaultMode`. Default `'system'`. */
  readonly defaultMode?: ColorModePreference;
}

/* JSON is valid JavaScript; escaping `<` keeps a value from closing an inline `<script>` element. */
function literal(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** Returns the pre-paint script that applies the stored colour mode, so a dark app never flashes light. */
export function colorModeScript(options: ColorModeScriptOptions = {}): string {
  const key = literal(options.storageKey ?? ColorModeStorageKey);
  const fallback = literal(options.defaultMode ?? ColorModePreference.System);
  return (
    '(function(){try{' +
    `var s=localStorage.getItem(${key}),d=${fallback},m;` +
    "if(s==='light'||s==='dark')m=s;" +
    "else if(s==='system'||d==='system')m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';" +
    'else m=d;' +
    "var r=document.documentElement;r.classList.toggle('dark',m==='dark');r.style.colorScheme=m;" +
    '}catch(e){}})();'
  );
}
