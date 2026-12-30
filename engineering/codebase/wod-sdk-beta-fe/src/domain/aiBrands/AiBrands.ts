/** Defines the AI brands that have a mark, in display order. */
export const AiBrand = {
  /** Refers to Claude. */
  Claude: 'claude',
  /** Refers to Anthropic. */
  Anthropic: 'anthropic',
  /** Refers to OpenAI. */
  OpenAi: 'openai',
  /** Refers to ChatGPT. */
  ChatGpt: 'chatgpt',
  /** Refers to Gemini. */
  Gemini: 'gemini',
  /** Refers to Google. */
  Google: 'google',
  /** Refers to Meta. */
  Meta: 'meta',
  /** Refers to Mistral. */
  Mistral: 'mistral',
  /** Refers to DeepSeek. */
  DeepSeek: 'deepseek',
  /** Refers to Qwen. */
  Qwen: 'qwen',
  /** Refers to Grok. */
  Grok: 'grok',
  /** Refers to xAI. */
  Xai: 'xai',
  /** Refers to Groq. */
  Groq: 'groq',
  /** Refers to Ollama. */
  Ollama: 'ollama',
  /** Refers to OpenRouter. */
  OpenRouter: 'openrouter',
  /** Refers to Cohere. */
  Cohere: 'cohere',
  /** Refers to Perplexity. */
  Perplexity: 'perplexity',
  /** Refers to Azure. */
  Azure: 'azure',
} as const;

export type AiBrand = (typeof AiBrand)[keyof typeof AiBrand];

/** Every brand id, in display order. */
export const AiBrandIds: ReadonlyArray<AiBrand> = Object.freeze(Object.values(AiBrand));

/** The brand's display name, as its owner writes it. */
export const AiBrandNames: Readonly<Record<AiBrand, string>> = Object.freeze({
  [AiBrand.Claude]: 'Claude',
  [AiBrand.Anthropic]: 'Anthropic',
  [AiBrand.OpenAi]: 'OpenAI',
  [AiBrand.ChatGpt]: 'ChatGPT',
  [AiBrand.Gemini]: 'Gemini',
  [AiBrand.Google]: 'Google',
  [AiBrand.Meta]: 'Meta',
  [AiBrand.Mistral]: 'Mistral',
  [AiBrand.DeepSeek]: 'DeepSeek',
  [AiBrand.Qwen]: 'Qwen',
  [AiBrand.Grok]: 'Grok',
  [AiBrand.Xai]: 'xAI',
  [AiBrand.Groq]: 'Groq',
  [AiBrand.Ollama]: 'Ollama',
  [AiBrand.OpenRouter]: 'OpenRouter',
  [AiBrand.Cohere]: 'Cohere',
  [AiBrand.Perplexity]: 'Perplexity',
  [AiBrand.Azure]: 'Azure',
});

/** Defines one drawn variant of a mark. */
export interface AiBrandMarkArt {
  /** The `viewBox` of the mark. */
  readonly viewBox: string;

  /** The inner SVG markup; gradient ids carry the `aiBrandIdToken` placeholder. */
  readonly markup: string;
}

/** Defines the marks of one brand. */
export interface AiBrandMarkEntry {
  /** The full-color mark; `null` where the source has none, and `mono` is drawn. */
  readonly color: AiBrandMarkArt | null;

  /** The single-color mark; it paints with `currentColor`. */
  readonly mono: AiBrandMarkArt;
}

/** Defines what names a model, either part of which may be missing. */
export interface AiBrandSource {
  /** The operator's provider key (`anthropic`, `openai`, `groq`…). */
  readonly provider?: string | null;

  /** The model id (`claude-haiku-5-5`, `gpt-4.1-mini`, `anthropic/claude-sonnet-4`…). */
  readonly model?: string | null;
}

/** Lower-cases a model id without its gateway path and its Bedrock region and vendor prefix. */
function normalizeModel(model: string): string {
  const id = model.trim().toLowerCase();
  return id
    .slice(id.lastIndexOf('/') + 1)
    .replace(/^(?:[a-z]{2,6}\.)?(?:anthropic|meta|mistral|cohere|deepseek|amazon|ai21)\./, '');
}

/** The families by the id's leading word, so `gptq-int4` never matches `gpt`. */
const ModelFamilies: ReadonlyArray<readonly [RegExp, AiBrand]> = [
  [/^claude(?:$|[-._\d])/, AiBrand.Claude],
  [/^gemini(?:$|[-._\d])/, AiBrand.Gemini],
  [/^(?:gpt|chatgpt)(?:$|[-._\d])/, AiBrand.OpenAi],
  [/^o[134](?:$|-)/, AiBrand.OpenAi],
  [/^llama(?:$|[-._\d])/, AiBrand.Meta],
  [/^(?:mistral|mixtral|codestral)(?:$|[-._\d])/, AiBrand.Mistral],
  [/^deepseek(?:$|[-._\d])/, AiBrand.DeepSeek],
  [/^qwen/, AiBrand.Qwen],
  [/^grok(?:$|[-._\d])/, AiBrand.Grok],
];

/** The brands of provider keys, plus Google's `vertex`; a `Map`, so `constructor` is no key. */
const ProviderAliases: ReadonlyMap<string, AiBrand> = new Map<string, AiBrand>([
  ...AiBrandIds.map((id): [string, AiBrand] => [id, id]),
  ['vertex', AiBrand.Google],
]);

/**
 * Returns the brand behind a model, by its family and then the provider key; `null` when unknown.
 *
 * @remarks The model leads: a provider key is the operator's label and may host other models.
 */
export function resolveAiBrand(source: AiBrandSource): AiBrand | null {
  const model = source.model?.trim();
  if (model) {
    const name = normalizeModel(model);
    for (const [family, brand] of ModelFamilies) if (family.test(name)) return brand;
  }
  const provider = source.provider?.trim().toLowerCase();
  return provider ? (ProviderAliases.get(provider) ?? null) : null;
}

/** Upper-cases the first letter. */
const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** Joins neighbouring number tokens with `joiner` and capitalizes the other words. */
function wordsOf(tokens: ReadonlyArray<string>, joiner: string): Array<string> {
  const words: Array<string> = [];
  let digits: Array<string> = [];
  const flush = (): void => {
    if (digits.length > 0) words.push(digits.join(joiner));
    digits = [];
  };
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      digits.push(token);
      continue;
    }
    flush();
    words.push(/^\d+(?:\.\d+)+$/.test(token) ? token : capitalize(token));
  }
  flush();
  return words;
}

/**
 * Writes a model id as a person reads it: `claude-haiku-5-5` gives `Claude Haiku 5.5`.
 *
 * @remarks A trailing date stamp and a Bedrock suffix are dropped; an unknown id comes back as it is.
 */
export function aiModelLabel(model: string | null | undefined): string {
  if (!model) return '';
  const name = normalizeModel(model)
    .replace(/-v\d+:\d+$/, '')
    .replace(/(?:-\d{8}|@\d{8}|-\d{4}-\d{2}-\d{2})$/, '');

  const gpt = /^gpt-(\d[\w.]*)(?:-(.+))?$/.exec(name);
  if (gpt) return `GPT-${gpt[1]}${gpt[2] ? ` ${gpt[2].replaceAll('-', ' ')}` : ''}`;

  const tokens = name.split('-');
  if (tokens.length > 1 && tokens[0] === 'claude') return ['Claude', ...wordsOf(tokens.slice(1), '.')].join(' ');
  if (tokens.length > 1 && tokens[0] === 'gemini') return ['Gemini', ...wordsOf(tokens.slice(1), '-')].join(' ');
  return model;
}
