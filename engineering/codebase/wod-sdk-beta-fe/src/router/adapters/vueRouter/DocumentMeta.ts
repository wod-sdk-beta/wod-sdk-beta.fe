import type { Router } from 'vue-router';

import type { RouteMeta } from './RouteConfig';
import { deepestHandleValue, resolveHandleValue } from './RouteHandles';

const MetaTagName = 'meta';
const NameAttribute = 'name';
const PropertyAttribute = 'property';
const ContentAttribute = 'content';
const DescriptionName = 'description';

/* `og:` keys are written as `property`, which scrapers require; all others as `name`. */
const OpenGraphPrefix = 'og:';

/** The head attribute a meta key is addressed by. */
type MetaAttribute = typeof NameAttribute | typeof PropertyAttribute;

/** Resolves the attribute a meta key is written under — `og:*` is `property`, the rest `name`. */
function attributeFor(key: string): MetaAttribute {
  return key.startsWith(OpenGraphPrefix) ? PropertyAttribute : NameAttribute;
}

/** Finds a `<meta>` tag by its attribute + key. */
function findMetaTag(attribute: MetaAttribute, key: string): HTMLMetaElement | null {
  return document.head.querySelector<HTMLMetaElement>(`${MetaTagName}[${attribute}="${key}"]`);
}

/** Upserts (or clears) a single `<meta>` tag, addressed by its attribute + key. */
function setMetaTag(attribute: MetaAttribute, key: string, content: string | null | undefined): void {
  let tag = findMetaTag(attribute, key);
  if (content == null) {
    tag?.removeAttribute(ContentAttribute);
    return;
  }
  if (!tag) {
    tag = document.createElement(MetaTagName);
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute(ContentAttribute, content);
}

/** The identity a managed tag is tracked by — the attribute is part of it, since one key can move between them. */
function tagId(attribute: MetaAttribute, key: string): string {
  return `${attribute}|${key}`;
}

/**
 * Syncs `<meta>` tags to the deepest matched `handle.meta`, over the page's own; no-op without a `document`.
 * @remarks A resolver returning `undefined` falls through to the next shallowest match.
 */
export function installDocumentMeta(router: Router): () => void {
  if (typeof document === 'undefined') return () => {};

  // Tags written by earlier navigations, cleared when the next route omits them.
  let managed: ReadonlyMap<string, { attribute: MetaAttribute; key: string }> = new Map();
  // What the page itself said in each tag before a route first wrote it, put back on a route that names none.
  const originals = new Map<string, string | null>();

  /** Writes a tag the routes take over, or gives it back when `content` is `undefined`. */
  const write = (attribute: MetaAttribute, key: string, content: string | undefined): void => {
    const id = tagId(attribute, key);
    if (!originals.has(id)) originals.set(id, findMetaTag(attribute, key)?.getAttribute(ContentAttribute) ?? null);
    setMetaTag(attribute, key, content ?? originals.get(id));
  };

  return router.afterEach((to, _from, failure) => {
    if (failure) return;
    const meta: RouteMeta | undefined = deepestHandleValue(to, (handle) => resolveHandleValue(handle.meta, to));

    const next = new Map<string, { attribute: MetaAttribute; key: string }>([
      [tagId(NameAttribute, DescriptionName), { attribute: NameAttribute, key: DescriptionName }],
    ]);
    for (const key of Object.keys(meta ?? {})) {
      next.set(tagId(attributeFor(key), key), { attribute: attributeFor(key), key });
    }

    for (const [id, tag] of managed) {
      if (!next.has(id)) write(tag.attribute, tag.key, undefined);
    }
    managed = next;

    write(NameAttribute, DescriptionName, meta?.description);
    for (const [key, content] of Object.entries(meta ?? {})) {
      if (key !== DescriptionName) write(attributeFor(key), key, content);
    }
  });
}
