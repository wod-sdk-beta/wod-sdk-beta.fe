/**
 * Component usage gate: `node scripts/check-usage.mjs [dir ...]`, over `src` and `apps` by default; see `--help`.
 *
 * `vue-tsc` accepts a prop, event or slot no component declares: it falls through to the DOM or renders nothing, so a
 * renamed one breaks silently. This compares every name a template, `h()` or a `(component, props)` call passes with
 * the declarations, read as types: `defineProps`, `defineModel`, `defineEmits`, `defineSlots`, `defineComponent`.
 * Allowed beside them: `class`, `style`, `key`, `ref`, `aria-*`, `data-*`, and what is valid on the native element the
 * attributes reach, except where the component declares it with a prefix: `disabled` beside `isDisabled`.
 * Not seen: a dynamic name, and a spread whose type names no keys.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { parse } from 'vue/compiler-sfc';
import { packageEntries } from '../apps/lib-source-alias.mjs';

/** The kinds of name a component declares. */
const Kind = { Prop: 'prop', Event: 'event', Slot: 'slot' };

/** The former npm names of this package, which some consumers still import. */
const FormerNames = ['@wod-beta/fe', '@wow-two-beta/fe'];

const Help = `Usage: node scripts/check-usage.mjs [dir ...]
  Lists every prop, event and slot that a component of this package is given and does not declare, which vue-tsc
  lets through, as \`file:line Component prop|event|slot name (nearest: ...)\`.
  dir           files or folders with .vue and .ts sources; default this package's src and apps
  Exit          0 when every name is declared, 1 with findings

In a product repository, before a re-pin:
  1. have a clone of this repository at the release to pin (its tag \`fe-v0.0.y\`, or \`main\` for the newest one), with
     \`pnpm install\` run in the package folder
  2. from the product, run the script of that clone over the product's sources:
     node <wod-sdk-beta.fe>/engineering/codebase/wod-sdk-beta-fe/scripts/check-usage.mjs apps/web/src
  3. rename each finding by MIGRATION.md, then re-pin and run the product's own type check
  The names come from the source of that clone, not from the version the product has installed. A component the
  release no longer exports is not checked: the product's type check reports its import.`;

const NodeType = { Element: 1, Text: 2, Comment: 3, Attribute: 6, Directive: 7 };

/** Any native element: which one the attributes reach is known at run time only. */
const AnyTag = '*';

const AlwaysAllowed = /^(?:class|style|key|ref|is|(?:aria|data)-.+)$/;

/** The HTML global attributes; Vue's type adds dead names (`prefix`, `color`) that would hide a renamed prop. */
const GlobalAttributes = [
  ...['accesskey', 'autocapitalize', 'autocorrect', 'autofocus', 'contenteditable', 'dir', 'draggable', 'enterkeyhint'],
  ...['exportparts', 'hidden', 'id', 'inert', 'inputmode', 'itemid', 'itemprop', 'itemref', 'itemscope', 'itemtype'],
  ...['lang', 'nonce', 'part', 'popover', 'role', 'slot', 'spellcheck', 'tabindex', 'title', 'translate'],
];

const Controls = ['input', 'select', 'textarea'];
const Media = ['audio', 'video'];
const Loaded = ['embed', 'iframe', 'image', 'img', 'link', 'object', 'script', 'source', 'track', ...Media];

/** The events only some elements fire; Vue's type allows a listener for each on any element. */
const ElementEvents = new Map([
  ...['beforeinput', 'change', 'input', 'invalid', 'select'].map((name) => [name, Controls]),
  ...['formdata', 'reset', 'submit'].map((name) => [name, ['form']]),
  ...['beforetoggle', 'toggle'].map((name) => [name, ['details', 'dialog']]),
  ...['cancel', 'close'].map((name) => [name, ['dialog']]),
  ...['error', 'load'].map((name) => [name, Loaded]),
  ...['abort', 'canplay', 'canplaythrough', 'durationchange', 'emptied', 'encrypted', 'ended'].map((name) => [
    name,
    Media,
  ]),
  ...['loadeddata', 'loadedmetadata', 'loadstart', 'pause', 'play', 'playing', 'progress'].map((name) => [name, Media]),
  ...['ratechange', 'seeked', 'seeking', 'stalled', 'suspend', 'timeupdate'].map((name) => [name, Media]),
  ...['volumechange', 'waiting'].map((name) => [name, Media]),
]);

const camelize = (name) => name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
const capitalize = (name) => name.charAt(0).toUpperCase() + name.slice(1);
const fold = (name) => name.replaceAll('-', '').toLowerCase();
const isHandler = (name) => /^on[^a-z]/.test(name);
/** The event of a handler key, without the listener options Vue reads off its end: `onScrollPassive` is `scroll`. */
const eventOf = (handler) =>
  (handler.charAt(2).toLowerCase() + handler.slice(3)).replace(/(?:Once|Passive|Capture)+$/, '');

function sourceFiles(target) {
  if (statSync(target).isFile()) return [target];
  return readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory())
      return ['node_modules', 'dist', '.git'].includes(entry.name) ? [] : sourceFiles(path.join(target, entry.name));
    return /\.(?:vue|tsx?)$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [path.join(target, entry.name)] : [];
  });
}

/** The identifiers in a piece of template source, member names and strings left out. */
const identifiersIn = (source = '') =>
  source.replace(/(['"`]).*?\1|\.\s*[\w$]+/g, ' ').match(/[A-Za-z_$][\w$]*/g) ?? [];

/**
 * Reads an SFC as one TypeScript module: both script blocks, then as statements the template expressions whose type the
 * check needs, `expressionCount` of them. Each template element keeps what it passes in `bindings`.
 */
function readSfc(file) {
  const { descriptor } = parse(readFileSync(file, 'utf8'), { filename: file, sourceMap: false });
  const lines = [];
  let code = '';
  for (const block of [descriptor.script, descriptor.scriptSetup]) {
    if (!block) continue;
    code += `${block.content}\n`;
    block.content.split('\n').forEach((_, index) => lines.push(block.loc.start.line + index));
  }
  const { generic } = descriptor.scriptSetup?.attrs ?? {};
  if (generic) {
    const [holder] = ts.createSourceFile('generic.ts', `type G<${generic}> = 0;`, ts.ScriptTarget.Latest).statements;
    for (const { name } of holder.typeParameters) code += `type ${name.text} = any;\n`;
  }
  if (!/^\s*export default\b/m.test(code)) code += 'export default {} as unknown;\n';

  let expressionCount = 0;
  /** Appends an expression and returns its index, or nothing when it reads a name of an inner template scope. */
  const typed = (source, scope) => {
    if (!source || identifiersIn(source).some((name) => scope.has(name))) return undefined;
    code += `void (${source}\n);\n`;
    return expressionCount++;
  };

  const elements = [];
  function read(node, outer) {
    const directives = node.props.filter((prop) => prop.type === NodeType.Directive);
    const scope = new Set(outer);
    for (const { name, exp } of directives)
      if (name === 'for' || name === 'slot')
        for (const each of identifiersIn(name === 'for' ? exp.loc.source.split(/\s(?:in|of)\s/)[0] : exp?.loc.source))
          scope.add(each);

    const bindings = [];
    const add = (type, name, loc, more) => bindings.push({ type, name, line: loc.start.line, ...more });
    for (const prop of node.props) {
      if (prop.type === NodeType.Attribute) {
        add('attribute', prop.name, prop.loc, { value: prop.value?.content });
        continue;
      }
      if (prop.arg && !prop.arg.isStatic) continue;
      const name = prop.arg?.content;
      const source = prop.exp?.loc.source;
      if (prop.name === 'bind' && name)
        add('bound', name, prop.loc, { source, typed: ['is', 'as'].includes(name) ? typed(source, scope) : undefined });
      else if (prop.name === 'bind') add('spread', undefined, prop.loc, { typed: typed(source, scope) });
      else if (prop.name === 'on' && name)
        add('listener', name, prop.loc, { isCapture: prop.modifiers.some(({ content }) => content === 'capture') });
      else if (prop.name === 'on') add('listeners', undefined, prop.loc, { typed: typed(source, scope) });
      else if (prop.name === 'model') add('model', name ?? 'modelValue', prop.loc);
      else if (prop.name === 'slot') add('slot', name ?? 'default', prop.loc);
    }

    const element = { tag: node.tag, line: node.loc.start.line, bindings, children: [], hasDefaultContent: false };
    element.isBranch = directives.some(({ name }) => name === 'else' || name === 'else-if');
    for (const child of node.children) {
      const slot = child.tag === 'template' && child.props.find((prop) => prop.name === 'slot');
      if (slot && (!slot.arg || slot.arg.isStatic)) add('slot', slot.arg?.content ?? 'default', slot.loc);
      const isBlank = child.type === NodeType.Comment || (child.type === NodeType.Text && !child.content.trim());
      if (!slot && !isBlank) element.hasDefaultContent = true;
      if (child.type === NodeType.Element) element.children.push(read(child, scope));
    }
    elements.push(element);
    return element;
  }
  const nodes = descriptor.template?.ast?.children ?? [];
  const roots = nodes.filter((node) => node.type === NodeType.Element).map((node) => read(node, new Set()));
  return { code, lines, elements, roots, expressionCount };
}

/** Builds the program over the package and `files`; every `X.vue` is read as the module `X.vue.ts`. */
function createProgram(root, files) {
  const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const entries = new Map();
  for (const { specifier, source } of packageEntries(root))
    for (const name of [manifest.name, ...FormerNames])
      entries.set(name + specifier.slice(manifest.name.length), path.join(root, source));

  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    noEmit: true,
    types: [],
  };
  const host = ts.createCompilerHost(options, true);
  const { getSourceFile, fileExists } = host;

  /* The attribute types of every native element, reached through a module of their own. */
  const nativeFile = path.join(root, 'src', '__native.ts');
  const nativeCode = "export type Native = import('vue').IntrinsicElementAttributes;";

  const sfcs = new Map();
  /** The SFC behind a file name of the program, or nothing for any other file. */
  const sfcOf = (name) => {
    if (!name.endsWith('.vue.ts')) return undefined;
    if (!sfcs.has(name)) sfcs.set(name, readSfc(name.slice(0, -3)));
    return sfcs.get(name);
  };
  host.fileExists = (name) => fileExists(name.endsWith('.vue.ts') ? name.slice(0, -3) : name);
  host.getSourceFile = (name, ...rest) => {
    const code = name === nativeFile ? nativeCode : sfcOf(name)?.code;
    return code === undefined ? getSourceFile(name, ...rest) : ts.createSourceFile(name, code, options.target, true);
  };

  const cache = ts.createModuleResolutionCache(root, (name) => name, options);
  const onDisk = (base) =>
    [base, `${base}.ts`, `${base}.tsx`, base.replace(/\.js$/, '.ts'), path.join(base, 'index.ts')].find(
      (name) => /\.(?:vue|tsx?)$/.test(name) && existsSync(name),
    );
  function resolve(specifier, from) {
    const isOwn = from.startsWith(`${root}/`);
    let found = entries.get(specifier);
    if (specifier.startsWith('.')) found = onDisk(path.resolve(path.dirname(from), specifier));
    if (isOwn && specifier.startsWith('@src/')) found = onDisk(path.join(root, 'src', specifier.slice(5)));
    if (found?.endsWith('.vue')) return { resolvedFileName: `${found}.ts`, extension: ts.Extension.Ts };
    if (found) return { resolvedFileName: found, extension: path.extname(found) };
    /* The icon types are heavy and name no prop; a consumer's other packages say nothing about this one. */
    if (specifier === 'lucide-vue-next' || (!isOwn && specifier !== 'vue')) return undefined;
    return ts.resolveModuleName(specifier, path.join(root, 'package.json'), options, host, cache).resolvedModule;
  }
  host.resolveModuleNameLiterals = (literals, from) =>
    literals.map(({ text }) => ({
      resolvedModule: from.includes('/node_modules/')
        ? ts.resolveModuleName(text, from, options, host, cache).resolvedModule
        : resolve(text, from),
    }));

  const names = files.map((file) => (file.endsWith('.vue') ? `${file}.ts` : file));
  const program = ts.createProgram({ rootNames: [nativeFile, ...entries.values(), ...names], options, host });
  return { program, sfcOf, nativeFile };
}

/** The nearest declared name by its words or its spelling, one of the same kind first; nothing when none is near. */
function nearestName(declared, kind, name) {
  const wordsOf = (each) =>
    camelize(each)
      .replace(/^(?:is|has|can|show|hide)(?=[A-Z])/, '')
      .split(/[^A-Za-z]|(?=[A-Z])/)
      .map((word) => word.toLowerCase());
  const words = wordsOf(name);
  let best;
  for (const each of Object.values(Kind))
    for (const candidate of declared[each]) {
      const others = wordsOf(candidate);
      const shared = words.filter((word) => others.includes(word)).length;
      const spelling = 1 - distance(fold(name), fold(candidate)) / Math.max(name.length, candidate.length);
      const likeness = Math.max((2 * shared) / (words.length + others.length), spelling);
      const score = likeness + spelling / 10 + (each === kind ? 0.2 : 0);
      if (score > (best?.score ?? 0.7)) best = { score, label: each === kind ? candidate : `${each} ${candidate}` };
    }
  return best?.label;
}

/** The Levenshtein distance of two words. */
function distance(from, to) {
  let row = Array.from({ length: to.length + 1 }, (_, index) => index);
  for (let i = 1; i <= from.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= to.length; j += 1)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1));
    row = next;
  }
  return row[to.length];
}

/**
 * Checks the component usage in `dirs` against the package at `root`.
 * @param {{ root: string, dirs: ReadonlyArray<string> }} input `dirs` resolve from `root`; a file is allowed too
 * @returns {{ files: number, usages: number, findings: object[] }}
 */
export function checkUsage({ root, dirs }) {
  const files = [...new Set(dirs.flatMap((dir) => sourceFiles(path.resolve(root, dir))))];
  const { program, sfcOf, nativeFile } = createProgram(root, files);
  const checker = program.getTypeChecker();
  const isPackageFile = (file) => file.startsWith(`${root}/`) && !file.includes('/node_modules/');

  /* --- types --- */

  const partsOf = (type) => (type.isUnion() ? type.types.flatMap(partsOf) : [type]);

  /** Whether a member comes from Vue's own attribute types, which the native elements answer for. */
  const isNativeMember = (symbol) =>
    !!symbol.declarations?.length &&
    symbol.declarations.every((node) => /@vue\/runtime-(?:dom|core)\//.test(node.getSourceFile().fileName));

  /** The members of a type over every part of a union; `isOpen` when it takes names it does not list. */
  function membersOf(type) {
    const members = new Map();
    let isOpen = false;
    for (const part of partsOf(type)) {
      if (part.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) isOpen = true;
      if (!(part.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection))) continue;
      for (const symbol of checker.getPropertiesOfType(part))
        if (!isNativeMember(symbol)) members.set(symbol.name, symbol);
      if (checker.getIndexInfosOfType(part).length) isOpen = true;
    }
    return { members, isOpen };
  }

  /** The type of an expression as a template reads it: a top-level ref by its value. */
  function typeAt(node) {
    const type = checker.getTypeAtLocation(node);
    const value = /Ref$/.test(type.symbol?.name ?? '') && checker.getPropertyOfType(type, 'value');
    return value ? checker.getTypeOfSymbol(value) : type;
  }

  /** The instance type a `defineComponent` value constructs. */
  function instanceOf(type) {
    const instance = type.getConstructSignatures()[0]?.getReturnType();
    return instance && checker.getPropertyOfType(instance, '$props') ? instance : undefined;
  }

  /** The symbol behind an import or a re-export. */
  const originOf = (symbol) =>
    symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  const symbolAt = (node) => originOf(checker.getSymbolAtLocation(node));

  /* --- native elements --- */

  const nativeType = checker.getTypeAtLocation(program.getSourceFile(nativeFile).statements[0]);
  const nativeTags = new Map(checker.getPropertiesOfType(nativeType).map((symbol) => [symbol.name, symbol]));
  const nativeEvents = new Set();
  const booleanAttributes = new Set();
  const attributeCache = new Map();

  /** The attributes valid on a tag, folded to one spelling. */
  function attributesOf(tag) {
    if (attributeCache.has(tag)) return attributeCache.get(tag);
    const names = new Set(GlobalAttributes);
    for (const symbol of checker.getPropertiesOfType(checker.getTypeOfSymbol(nativeTags.get(tag)))) {
      if (partsOf(checker.getTypeOfSymbol(symbol)).some((part) => part.flags & ts.TypeFlags.BooleanLike))
        booleanAttributes.add(fold(symbol.name));
      if (isHandler(symbol.name)) nativeEvents.add(fold(eventOf(symbol.name)));
      else if (symbol.declarations?.some((node) => node.parent.name?.text !== 'HTMLAttributes'))
        names.add(fold(symbol.name));
    }
    attributeCache.set(tag, names);
    return names;
  }

  function isNativeName(kind, name, tag) {
    if (tag === AnyTag || !nativeTags.has(tag))
      return [...nativeTags.keys()].some((each) => isNativeName(kind, name, each));
    const attributes = attributesOf(tag);
    if (kind === Kind.Prop) return attributes.has(fold(name));
    return ElementEvents.get(fold(name))?.includes(tag) ?? nativeEvents.has(fold(name));
  }

  /* --- what a name in a module stands for --- */

  const bindingCache = new Map();
  /** The top-level names of a module, each with its name node and the expression or body it comes from. */
  function bindingsOf(sourceFile) {
    if (bindingCache.has(sourceFile)) return bindingCache.get(sourceFile);
    const bindings = new Map();
    const add = (name, value) => {
      if (ts.isIdentifier(name)) bindings.set(name.text, { name, value });
      else for (const element of name.elements) if (element.name) add(element.name, value);
    };
    for (const node of sourceFile.statements) {
      if (ts.isVariableStatement(node))
        for (const declaration of node.declarationList.declarations) add(declaration.name, declaration.initializer);
      if (ts.isFunctionDeclaration(node) && node.name) add(node.name, node.body);
      const clause = ts.isImportDeclaration(node) ? node.importClause : undefined;
      if (clause?.name) add(clause.name);
      if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings))
        for (const element of clause.namedBindings.elements) add(element.name);
    }
    bindingCache.set(sourceFile, bindings);
    return bindings;
  }

  /** Walks an expression and, through the names it reads, the bindings behind it; stops where `visit` returns true. */
  function trace(node, sourceFile, visit, seen = new Set()) {
    const { parent } = node;
    if ((ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent)) && parent.name === node)
      return false;
    if (visit(node)) return true;
    if (ts.isIdentifier(node)) {
      const value = seen.has(node.text) ? undefined : bindingsOf(sourceFile).get(node.text)?.value;
      if (!value) return false;
      seen.add(node.text);
      return trace(value, sourceFile, visit, seen);
    }
    return !!ts.forEachChild(node, (child) => trace(child, sourceFile, visit, seen) || undefined);
  }

  const attrsReaders = new Map();
  /** Whether a call hands out the fallthrough attributes: `useAttrs`, or a package function that calls it. */
  function readsAttrs(node) {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) return false;
    const symbol = symbolAt(node.expression);
    if (!symbol || symbol.name === 'useAttrs') return !!symbol;
    if (!attrsReaders.has(symbol)) {
      attrsReaders.set(symbol, false);
      const body = symbol.valueDeclaration?.body;
      const search = (child) => readsAttrs(child) || !!ts.forEachChild(child, (each) => search(each) || undefined);
      attrsReaders.set(symbol, !!body && isPackageFile(body.getSourceFile().fileName) && search(body));
    }
    return attrsReaders.get(symbol);
  }

  const carriesAttrs = (node, sourceFile) =>
    trace(node, sourceFile, (each) => (ts.isIdentifier(each) && each.text === '$attrs') || readsAttrs(each));

  /** The prop a node reads: `props.name`, or in a template the bare name. */
  function propAt(node, contract) {
    if (ts.isPropertyAccessExpression(node) && node.expression.getText() === 'props') return node.name.text;
    return ts.isIdentifier(node) && contract?.props.has(node.text) ? node.text : undefined;
  }

  /** The typed template expression a binding carries. */
  function expressionOf(binding, sourceFile) {
    if (binding?.typed === undefined) return undefined;
    const { expressionCount } = sfcOf(sourceFile.fileName);
    return sourceFile.statements.at(binding.typed - expressionCount).expression.expression.expression;
  }

  /* --- components --- */

  /** The package components an expression names: an SFC, a `defineComponent` value or a functional component. */
  function componentsAt(node) {
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return componentsAt(node.expression);
    return ts.isIdentifier(node) || ts.isPropertyAccessExpression(node) ? componentsOf(symbolAt(node)) : [];
  }

  function componentsOf(symbol) {
    const declaration = symbol?.valueDeclaration ?? symbol?.declarations?.[0];
    if (declaration && ts.isBindingElement(declaration)) {
      /* `const { Button } = actions`, where `actions` is a namespace import. */
      const { initializer } = declaration.parent.parent;
      const name = (declaration.propertyName ?? declaration.name).getText();
      const member = initializer && checker.getPropertyOfType(checker.getTypeAtLocation(initializer), name);
      return member && originOf(member) !== symbol ? componentsOf(originOf(member)) : [];
    }
    const file = declaration?.getSourceFile().fileName;
    if (!file || !isPackageFile(file)) return [];
    if (symbol.name === 'default' && sfcOf(file)) return [{ key: file, sfc: file }];
    if (!ts.isVariableDeclaration(declaration)) return [];
    if (declaration.initializer && ts.isIdentifier(declaration.initializer))
      return componentsAt(declaration.initializer);
    const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
    const instance = instanceOf(type);
    const isFunctional =
      type.aliasSymbol?.name === 'FunctionalComponent' || type.symbol?.name === 'FunctionalComponent';
    return instance || isFunctional ? [{ key: declaration, name: symbol.name, instance, functional: type }] : [];
  }

  /** The components a template tag names, the SFC itself included. */
  function componentsOfTag(tag, sourceFile) {
    if (nativeTags.has(tag)) return [];
    const bindings = bindingsOf(sourceFile);
    const name = [tag, camelize(tag), capitalize(camelize(tag))].find((each) => bindings.has(each));
    if (name) return componentsAt(bindings.get(name).name);
    const { fileName } = sourceFile;
    const isSelf = path.basename(fileName, '.vue.ts') === capitalize(camelize(tag));
    return isSelf && isPackageFile(fileName) ? [{ key: fileName, sfc: fileName }] : [];
  }

  /** What an `:is` or `:as` value renders: components, native tags, or `AnyTag` when its type is open. */
  function renderedBy(node, sourceFile, contract) {
    if (ts.isConditionalExpression(node))
      return [node.whenTrue, node.whenFalse].flatMap((each) => renderedBy(each, sourceFile, contract));
    const components = componentsAt(node);
    if (components.length) return components.map((component) => ({ component }));
    const prop = propAt(node, contract);
    const fallback = contract?.defaults.get(prop);
    if (fallback) return renderedBy(fallback, sourceFile, contract);
    const type = prop ? checker.getTypeOfSymbol(contract.props.get(prop)) : typeAt(node);
    const tags = partsOf(type)
      .filter((part) => !(part.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)))
      .map((part) => ({ tag: part.isStringLiteral() ? part.value : AnyTag }));
    return tags.length ? tags : [{ tag: AnyTag }];
  }

  /** What the `as` an element is given renders; `asChild` renders whatever the slot holds, once a caller sets it. */
  function renderedAs(element, sourceFile, contract) {
    const find = (...names) => element.bindings.find(({ name }) => names.includes(name));
    const asChild = find('as-child', 'asChild');
    const isOffByDefault = contract?.defaults.get('asChild')?.kind !== ts.SyntaxKind.TrueKeyword;
    const isCallersChoice = /^(?:props\.)?asChild$/.test(asChild?.source ?? '') && isOffByDefault;
    if (asChild && !isCallersChoice) return [{ tag: AnyTag }];
    const as = find('as');
    if (!as) return undefined;
    if (as.type === 'attribute') return [{ tag: as.value }];
    const expression = expressionOf(as, sourceFile);
    return expression ? renderedBy(expression, sourceFile, contract) : [{ tag: AnyTag }];
  }

  /** Where the attributes set on a template element land. */
  function targetsAt(element, sourceFile, contract) {
    const { tag } = element;
    if (['template', 'Transition', 'KeepAlive'].includes(tag))
      return rootTargets(element.children, sourceFile, contract);
    if (['slot', 'Teleport'].includes(tag)) return [];
    if (nativeTags.has(tag)) return [{ tag }];
    if (tag === 'component') {
      const expression = expressionOf(
        element.bindings.find(({ name }) => name === 'is'),
        sourceFile,
      );
      return expression ? renderedBy(expression, sourceFile, contract) : [{ tag: AnyTag }];
    }
    const components = componentsOfTag(tag, sourceFile);
    const as = renderedAs(element, sourceFile, contract);
    return components.length ? components.map((component) => ({ component, as })) : [{ tag: AnyTag }];
  }

  /** The targets of a single root with its `v-else` branches; Vue drops the attributes of several roots. */
  function rootTargets(roots, sourceFile, contract) {
    if (roots.filter(({ isBranch }) => !isBranch).length > 1) return [];
    return roots.flatMap((element) => targetsAt(element, sourceFile, contract));
  }

  /* --- contracts --- */

  const contracts = new Map();

  /** What a component declares, and the `targets` its other attributes land on. */
  function contractOf(component) {
    if (contracts.has(component.key)) return contracts.get(component.key);
    const contract = {
      name: component.name ?? path.basename(component.sfc, '.vue.ts'),
      props: new Map(),
      defaults: new Map(),
      declared: { [Kind.Prop]: new Set(), [Kind.Event]: new Set(), [Kind.Slot]: new Set() },
      /** The kinds that take any name. */
      open: new Set(),
      targets: [],
      /** The targets of the elements that spread something out of a prop, by that prop. */
      spreads: new Map(),
    };
    contracts.set(component.key, contract);
    if (component.sfc) readSfcContract(contract, program.getSourceFile(component.sfc));
    else if (component.instance) readInstance(contract, component.instance);
    else declare(contract, Kind.Prop, functionalProps(component.functional));
    for (const name of contract.declared.prop) if (isHandler(name)) contract.declared.event.add(eventOf(name));
    return contract;
  }

  const functionalProps = (type) => checker.getTypeOfSymbol(type.getCallSignatures()[0].getParameters()[0]);

  function declare(contract, kind, type) {
    const { members, isOpen } = membersOf(type);
    for (const [name, symbol] of members) {
      contract.declared[kind].add(kind === Kind.Slot ? name : camelize(name));
      if (kind === Kind.Prop) contract.props.set(name, symbol);
    }
    if (isOpen) contract.open.add(kind);
    if (kind !== Kind.Event) return;
    for (const signature of type.getCallSignatures())
      for (const part of partsOf(checker.getTypeOfSymbol(signature.getParameters()[0])))
        if (part.isStringLiteral()) contract.declared.event.add(camelize(part.value));
  }

  /** Reads a `defineComponent` value; its render function decides where the attributes go. */
  function readInstance(contract, instance) {
    const typeOf = (name) => checker.getTypeOfSymbol(checker.getPropertyOfType(instance, name));
    declare(contract, Kind.Prop, typeOf('$props'));
    declare(contract, Kind.Slot, typeOf('$slots'));
    contract.targets.push({ tag: AnyTag });
  }

  function readSfcContract(contract, sourceFile) {
    const sfc = sfcOf(sourceFile.fileName);
    let inheritsAttrs = true;
    const declareTyped =
      (kind) =>
      ({ typeArguments }) =>
        typeArguments && declare(contract, kind, checker.getTypeFromTypeNode(typeArguments[0]));
    const macros = new Map([
      ['defineProps', declareTyped(Kind.Prop)],
      ['defineEmits', declareTyped(Kind.Event)],
      ['defineSlots', declareTyped(Kind.Slot)],
      [
        'defineModel',
        ({ arguments: [name] }) => {
          const model = name && ts.isStringLiteral(name) ? name.text : 'modelValue';
          contract.declared.prop.add(model);
          contract.declared.event.add(`update:${model}`);
        },
      ],
      [
        'withDefaults',
        ({ arguments: [, defaults] }) => {
          for (const { name, initializer } of defaults.properties ?? [])
            if (initializer) contract.defaults.set(name.getText(), initializer);
        },
      ],
      [
        'defineOptions',
        ({ arguments: [options] }) => {
          for (const { name, initializer } of options.properties)
            if (name?.getText() === 'inheritAttrs') inheritsAttrs = initializer.kind !== ts.SyntaxKind.FalseKeyword;
        },
      ],
    ]);
    const visit = (node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) macros.get(node.expression.text)?.(node);
      if (ts.isExportAssignment(node)) {
        const instance = instanceOf(checker.getTypeAtLocation(node.expression));
        if (instance) readInstance(contract, instance);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);

    for (const { tag, bindings } of sfc.elements) {
      if (tag !== 'slot') continue;
      const name = bindings.find((binding) => binding.name === 'name');
      if (name?.type === 'bound') contract.open.add(Kind.Slot);
      else contract.declared.slot.add(name?.value ?? 'default');
    }
    if (inheritsAttrs) contract.targets.push(...rootTargets(sfc.roots, sourceFile, contract));
    for (const element of sfc.elements)
      for (const binding of element.bindings) {
        if (binding.type === 'spread') readSpread(contract, element, expressionOf(binding, sourceFile), sourceFile);
        if (binding.type === 'bound') readHandedAttrs(contract, element, binding, sourceFile);
      }
  }

  /** Records an element that spreads the attributes, or an object a prop brought. */
  function readSpread(contract, element, expression, sourceFile) {
    if (!expression) return;
    const targets = targetsAt(element, sourceFile, contract);
    if (carriesAttrs(expression, sourceFile)) contract.targets.push(...targets);
    trace(expression, sourceFile, (node) => {
      const prop = propAt(node, contract);
      if (prop) contract.spreads.set(prop, [...(contract.spreads.get(prop) ?? []), ...targets]);
      return false;
    });
  }

  /** Follows attributes handed on inside an object, `:control="control"`, to where the inner component spreads it. */
  function readHandedAttrs(contract, element, { name, source }, sourceFile) {
    const value = bindingsOf(sourceFile).get(source)?.value;
    if (!value || !carriesAttrs(value, sourceFile)) return;
    for (const { component } of targetsAt(element, sourceFile, contract))
      if (component) contract.targets.push(...(contractOf(component).spreads.get(camelize(name)) ?? []));
  }

  /* --- the check --- */

  const findings = [];
  let usages = 0;

  /** Whether a native boolean attribute would bypass the prop that declares it: `disabled` beside `isDisabled`. */
  function bypassesProp(name, { declared }) {
    if (!isNativeName(Kind.Prop, name, AnyTag) || !booleanAttributes.has(fold(name))) return false;
    return [...declared.prop].some((prop) => fold(prop.replace(/^(?:is|has|can|show)(?=[A-Z])/, '')) === fold(name));
  }

  /** Whether a component takes a name: declared, or valid where its attributes land. */
  function accepts(component, kind, name, as, seen = new Set()) {
    const contract = contractOf(component);
    if (contract.open.has(kind) || contract.declared[kind].has(kind === Kind.Slot ? name : camelize(name))) return true;
    if (kind === Kind.Slot || seen.has(contract)) return false;
    if (kind === Kind.Prop && bypassesProp(name, contract)) return false;
    seen.add(contract);
    return (as ?? contract.targets).some((target) =>
      target.component ? accepts(target.component, kind, name, target.as, seen) : isNativeName(kind, name, target.tag),
    );
  }

  function report({ file, line, components, as }, kind, name) {
    if (kind === Kind.Prop && AlwaysAllowed.test(name)) return;
    if (kind === Kind.Event && /^(?:vue:|vnode)/i.test(name)) return;
    if (components.some((component) => accepts(component, kind, name, as))) return;
    const { name: component, declared } = contractOf(components[0]);
    findings.push({ file, line, component, kind, name, nearest: nearestName(declared, kind, name) });
  }

  /** A capturing listener hears an event of any element inside. */
  function reportListener(usage, name, isCapture) {
    report(isCapture ? { ...usage, as: [{ tag: AnyTag }] } : usage, Kind.Event, name);
  }

  /** Reports a key of a props object: a handler is an event. */
  function reportKey(usage, name) {
    const key = camelize(name);
    if (isHandler(key)) reportListener(usage, eventOf(key), /Capture(?:Once|Passive)*$/.test(key));
    else report(usage, Kind.Prop, name);
  }

  /** The keys an object expression passes, each with its node when it is written there. */
  function keysOf(node, sourceFile, contract) {
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node))
      return keysOf(node.expression, sourceFile, contract);
    if (ts.isConditionalExpression(node))
      return [node.whenTrue, node.whenFalse].flatMap((each) => keysOf(each, sourceFile, contract));
    if (ts.isObjectLiteralExpression(node))
      return node.properties.flatMap((property) => {
        if (ts.isSpreadAssignment(property)) return keysOf(property.expression, sourceFile, contract);
        if (!ts.isComputedPropertyName(property.name)) return [{ name: property.name.text, node: property }];
        const key = checker.getTypeAtLocation(property.name.expression);
        return key.isStringLiteral() ? [{ name: key.value, node: property }] : [];
      });
    const symbol = ts.isIdentifier(node) && contract?.props.get(node.text);
    const type = symbol ? checker.getTypeOfSymbol(symbol) : typeAt(node);
    return [...membersOf(type).members.keys()].map((name) => ({ name }));
  }

  function checkTemplate(file, sourceFile) {
    const own = isPackageFile(file) ? contractOf({ key: sourceFile.fileName, sfc: sourceFile.fileName }) : undefined;
    for (const element of sfcOf(sourceFile.fileName).elements) {
      const targets =
        element.tag === 'component'
          ? targetsAt(element, sourceFile, own)
          : componentsOfTag(element.tag, sourceFile).map((component) => ({ component }));
      if (!targets.length || targets.some(({ component }) => !component)) continue;
      usages += 1;
      const components = targets.map(({ component }) => component);
      const as = renderedAs(element, sourceFile, own);
      for (const binding of element.bindings) {
        const { type, name, line } = binding;
        const usage = { file, line, components, as };
        const expression = expressionOf(binding, sourceFile);
        if (type === 'attribute' || type === 'bound') reportKey(usage, name);
        else if (type === 'listener') reportListener(usage, name, binding.isCapture);
        else if (type === 'slot') report(usage, Kind.Slot, name);
        else if (type === 'model') {
          report(usage, Kind.Prop, name);
          report(usage, Kind.Event, `update:${name}`);
        } else if (expression)
          for (const key of keysOf(expression, sourceFile, own))
            if (type === 'spread') reportKey(usage, key.name);
            else report(usage, Kind.Event, key.name);
      }
      const isNamed = element.bindings.some(({ type, name }) => type === 'slot' && name === 'default');
      if (element.hasDefaultContent && !isNamed) report({ file, line: element.line, components }, Kind.Slot, 'default');
    }
  }

  /** The `(component, props, slots)` arguments of `h()` and of any call that names the second one `props`. */
  function componentCall(node) {
    const index = node.arguments.findIndex((argument, at) => {
      const props = node.arguments[at + 1];
      return ts.isIdentifier(argument) && props && ts.isObjectLiteralExpression(props) && componentsAt(argument).length;
    });
    if (index < 0) return undefined;
    const isH = node.expression.getText() === 'h';
    const parameter = isH ? undefined : checker.getResolvedSignature(node)?.getParameters()[index + 1];
    if (!isH && parameter?.name !== 'props') return undefined;
    const [component, props, slots] = node.arguments.slice(index);
    return { components: componentsAt(component), props, slots: isH ? slots : undefined };
  }

  function checkCalls(file, sourceFile) {
    const lines = sfcOf(sourceFile.fileName)?.lines;
    const lineAt = (node) => {
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
      return lines ? lines[line] : line + 1;
    };
    const visit = (node) => {
      const call = ts.isCallExpression(node) && componentCall(node);
      if (call) {
        usages += 1;
        const { components, props, slots } = call;
        const usageAt = (each) => ({ file, line: lineAt(each), components });
        for (const key of keysOf(props, sourceFile)) reportKey(usageAt(key.node ?? props), key.name);
        if (slots && ts.isObjectLiteralExpression(slots))
          for (const key of keysOf(slots, sourceFile)) report(usageAt(key.node ?? slots), Kind.Slot, key.name);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  for (const file of files) {
    const sourceFile = program.getSourceFile(file.endsWith('.vue') ? `${file}.ts` : file);
    if (sfcOf(sourceFile.fileName)) checkTemplate(file, sourceFile);
    checkCalls(file, sourceFile);
  }
  findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { files: files.length, usages, findings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.some((argument) => argument === '--help' || argument === '-h')) {
    console.log(Help);
    process.exit(0);
  }
  const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const dirs = process.argv.slice(2).map((dir) => path.resolve(dir));
  const { files, usages, findings } = checkUsage({ root, dirs: dirs.length ? dirs : ['src', 'apps'] });
  for (const { file, line, component, kind, name, nearest } of findings)
    console.error(
      `${path.relative(process.cwd(), file)}:${line} ${component} ${kind} ${name}${nearest ? ` (nearest: ${nearest})` : ''}`,
    );
  if (findings.length) {
    console.error(`\ncheck-usage: ${findings.length} names no component declares, in ${usages} usages.`);
    process.exit(1);
  }
  console.log(`check-usage: ${usages} component usages in ${files} files pass declared names only.`);
}
