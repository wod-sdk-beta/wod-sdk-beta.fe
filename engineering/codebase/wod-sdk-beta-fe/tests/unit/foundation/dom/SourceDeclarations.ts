import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { parse } from 'vue/compiler-sfc';

/*
 * What the source guards read: each file's script through the TypeScript parser, its slots through the SFC parser.
 * A guard hands `readDeclarations` a sample of its own as well, so a rule that stops catching anything fails.
 */

/** Defines a source file by its path under `src/` and its text. */
export interface SourceText {
  readonly path: string;
  readonly code: string;
}

/** Defines an `as const` set of strings, or a second `const` name for one. */
export interface ConstSet {
  readonly path: string;
  readonly name: string;
  readonly isExported: boolean;
  /** A type of the same name sits beside it. */
  readonly isTyped: boolean;
  /** Every value is one word: no class list, CSS expression or sentence. */
  readonly isWordSet: boolean;
  readonly values: ReadonlyArray<string>;
}

/** Defines a top-level `type` alias. */
export interface AliasDeclaration {
  readonly path: string;
  readonly name: string;
  readonly isExported: boolean;
  readonly type: ts.TypeNode;
}

/** Defines a member of a props interface or an exported options type. */
export interface PublicMember {
  readonly path: string;
  readonly owner: string;
  readonly isProps: boolean;
  readonly name: string;
  readonly doc: string;
  readonly type: ts.TypeNode | undefined;
}

/** Defines a slot an SFC declares or renders. */
export interface SlotName {
  readonly path: string;
  readonly name: string;
}

/** Defines the declarations of a set of source files. */
export interface Declarations {
  readonly consts: ReadonlyArray<ConstSet>;
  readonly aliases: ReadonlyArray<AliasDeclaration>;
  readonly members: ReadonlyArray<PublicMember>;
  readonly slots: ReadonlyArray<SlotName>;
  /** The strings a type admits, or `undefined` when it is not a closed set of strings. */
  valuesOf(type: ts.TypeNode, path: string): ReadonlyArray<string> | undefined;
}

const Root = fileURLToPath(new URL('../../../../src/', import.meta.url));

export function readSources(): Array<SourceText> {
  return readdirSync(Root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(vue|ts)$/u.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((file) => ({ path: relative(Root, file), code: readFileSync(file, 'utf8') }));
}

const PropsName = /Props$/u;
const OptionsName = /(?:Options|Settings|Config|Policy|Init|Params)$/u;

interface Shape {
  readonly path: string;
  readonly name: string;
  readonly isExported: boolean;
  readonly node: ts.InterfaceDeclaration | ts.TypeNode;
  readonly file: ts.SourceFile;
}

interface RawConst {
  readonly path: string;
  readonly name: string;
  readonly isExported: boolean;
  readonly value: ts.Expression;
}

function isExported(node: ts.Statement): boolean {
  return ts.canHaveModifiers(node) && !!ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
}

/** The literal behind `as const` and `satisfies`, or a bare name. */
function constantOf(initializer: ts.Expression): ts.Expression | undefined {
  let node = initializer;
  if (ts.isSatisfiesExpression(node)) node = node.expression;
  if (ts.isIdentifier(node)) return node;
  if (!ts.isAsExpression(node) || node.type.getText() !== 'const') return undefined;
  return ts.isSatisfiesExpression(node.expression) ? node.expression.expression : node.expression;
}

/** The declaration a name means in `path`: the file's own, else the exported one. */
function lookup<T extends { path: string; isExported: boolean }>(
  all: ReadonlyMap<string, ReadonlyArray<T>>,
  name: string,
  path: string,
): T | undefined {
  const found = all.get(name) ?? [];
  return found.find((entry) => entry.path === path) ?? found.find((entry) => entry.isExported) ?? found[0];
}

function index<T extends { name: string }>(entries: ReadonlyArray<T>): Map<string, Array<T>> {
  const byName = new Map<string, Array<T>>();
  for (const entry of entries) byName.set(entry.name, [...(byName.get(entry.name) ?? []), entry]);
  return byName;
}

export function readDeclarations(sources: ReadonlyArray<SourceText>): Declarations {
  const rawConsts: Array<RawConst> = [];
  const aliases: Array<AliasDeclaration> = [];
  const shapes: Array<Shape> = [];
  const slots: Array<SlotName> = [];

  for (const { path, code } of sources) {
    let script = code;
    if (path.endsWith('.vue')) {
      const { descriptor } = parse(code, { filename: path });
      script = [descriptor.script?.content, descriptor.scriptSetup?.content].filter(Boolean).join('\n');
      const template = (descriptor.template?.content ?? '').replace(/<!--[\s\S]*?-->/gu, '');
      for (const tag of template.matchAll(/<slot\b((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>/gu)) {
        const name = /(?<![:\w-])name="([^"]*)"/u.exec(tag[1]!)?.[1];
        if (name) slots.push({ path, name });
      }
    }
    const file = ts.createSourceFile(`${path}.ts`, script, ts.ScriptTarget.Latest, true);
    const readSlots = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && node.expression.getText() === 'defineSlots') {
        const type = node.typeArguments?.[0];
        if (type && ts.isTypeLiteralNode(type))
          for (const member of type.members)
            if (member.name) slots.push({ path, name: member.name.getText().replace(/['"]/gu, '') });
      }
      ts.forEachChild(node, readSlots);
    };
    readSlots(file);

    for (const node of file.statements) {
      if (ts.isVariableStatement(node))
        for (const declaration of node.declarationList.declarations) {
          const value = declaration.initializer && constantOf(declaration.initializer);
          if (value) rawConsts.push({ path, name: declaration.name.getText(), isExported: isExported(node), value });
        }
      if (ts.isTypeAliasDeclaration(node)) {
        const name = node.name.text;
        aliases.push({ path, name, isExported: isExported(node), type: node.type });
        shapes.push({ path, name, isExported: isExported(node), node: node.type, file });
      }
      if (ts.isInterfaceDeclaration(node))
        shapes.push({ path, name: node.name.text, isExported: isExported(node), node, file });
    }
  }

  const constsByName = index(rawConsts);
  const aliasesByName = index(aliases);
  const shapesByName = index(shapes);
  const resolved = new Map<RawConst, ReadonlyMap<string, string> | undefined>();

  /** The key-to-string entries of a const, or `undefined` when a value is anything else. */
  function entriesOf(raw: RawConst): ReadonlyMap<string, string> | undefined {
    if (resolved.has(raw)) return resolved.get(raw);
    resolved.set(raw, undefined);
    const found = (name: string): ReadonlyMap<string, string> | undefined => {
      const other = lookup(constsByName, name, raw.path);
      return other && entriesOf(other);
    };
    let entries: Map<string, string> | undefined = new Map();
    if (ts.isIdentifier(raw.value)) {
      const other = found(raw.value.text);
      entries = other && new Map(other);
    } else if (ts.isObjectLiteralExpression(raw.value)) {
      for (const property of raw.value.properties) {
        if (ts.isSpreadAssignment(property) && ts.isIdentifier(property.expression)) {
          const spread = found(property.expression.text);
          if (!spread) entries = undefined;
          else for (const [key, value] of spread) entries?.set(key, value);
          continue;
        }
        const value = ts.isPropertyAssignment(property) ? property.initializer : undefined;
        const text =
          value && ts.isStringLiteralLike(value)
            ? value.text
            : value && ts.isPropertyAccessExpression(value)
              ? found(value.expression.getText())?.get(value.name.text)
              : undefined;
        if (text === undefined) entries = undefined;
        else entries?.set(property.name!.getText().replace(/['"]/gu, ''), text);
      }
    } else entries = undefined;
    const result = entries && entries.size > 0 ? entries : undefined;
    resolved.set(raw, result);
    return result;
  }

  function valuesOf(
    type: ts.TypeNode,
    path: string,
    seen: ReadonlySet<ts.TypeNode> = new Set(),
  ): ReadonlyArray<string> | undefined {
    const next = (node: ts.TypeNode, at = path) => valuesOf(node, at, new Set([...seen, type]));
    const constValues = (name: string) => {
      const raw = lookup(constsByName, name, path);
      const entries = raw && entriesOf(raw);
      return entries && [...entries.values()];
    };
    if (seen.has(type)) return undefined;
    if (ts.isParenthesizedTypeNode(type)) return next(type.type);
    if (type.kind === ts.SyntaxKind.UndefinedKeyword) return [];
    if (ts.isLiteralTypeNode(type)) {
      if (type.literal.kind === ts.SyntaxKind.NullKeyword) return [];
      return ts.isStringLiteral(type.literal) ? [type.literal.text] : undefined;
    }
    if (ts.isUnionTypeNode(type)) {
      const parts = type.types.map((part) => next(part));
      return parts.every((part) => part !== undefined) ? [...new Set(parts.flat() as Array<string>)] : undefined;
    }
    if (ts.isTypeQueryNode(type) && ts.isQualifiedName(type.exprName)) {
      const raw = lookup(constsByName, type.exprName.left.getText(), path);
      const value = raw && entriesOf(raw)?.get(type.exprName.right.text);
      return value === undefined ? undefined : [value];
    }
    if (ts.isIndexedAccessTypeNode(type)) {
      let object = type.objectType;
      while (ts.isParenthesizedTypeNode(object)) object = object.type;
      if (!ts.isTypeQueryNode(object)) return undefined;
      const name = object.exprName.getText();
      if (type.indexType.getText() === `keyof typeof ${name}`) return constValues(name);
      const raw = lookup(constsByName, name, path);
      if (type.indexType.kind !== ts.SyntaxKind.NumberKeyword || !raw || !ts.isArrayLiteralExpression(raw.value))
        return undefined;
      const elements = raw.value.elements.map((element) => (ts.isStringLiteral(element) ? element.text : undefined));
      return elements.every((element) => element !== undefined) ? (elements as Array<string>) : undefined;
    }
    if (ts.isTypeReferenceNode(type)) {
      const name = type.typeName.getText();
      const [first, second] = type.typeArguments ?? [];
      if (name === 'NonNullable' && first) return next(first);
      if ((name === 'Extract' || name === 'Exclude') && first && second) {
        const [from, by] = [next(first), next(second)];
        return from && by && from.filter((value) => by.includes(value) === (name === 'Extract'));
      }
      const alias = lookup(aliasesByName, name, path);
      return alias && next(alias.type, alias.path);
    }
    return undefined;
  }

  const consts = rawConsts.flatMap((raw) => {
    const entries = entriesOf(raw);
    if (!entries) return [];
    const values = [...entries.values()];
    return [
      {
        path: raw.path,
        name: raw.name,
        isExported: raw.isExported,
        isTyped: aliases.some((alias) => alias.path === raw.path && alias.name === raw.name),
        isWordSet: values.every((value) => value.length === 1 || !/\s/u.test(value)),
        values,
      },
    ];
  });

  /* Props interfaces, exported options types, and the bases either one extends. */
  const publicShapes = new Set(
    shapes.filter((shape) => PropsName.test(shape.name) || (shape.isExported && OptionsName.test(shape.name))),
  );
  for (const shape of publicShapes) {
    if (!('heritageClauses' in shape.node)) continue;
    for (const clause of (shape.node as ts.InterfaceDeclaration).heritageClauses ?? []) {
      for (const base of clause.types) {
        const found = lookup(shapesByName, base.expression.getText(), shape.path);
        if (found) publicShapes.add(found);
      }
    }
  }

  const members: Array<PublicMember> = [];
  for (const shape of publicShapes) {
    const read = (node: ts.Node, prefix: string): void => {
      if (ts.isPropertySignature(node)) {
        const name = node.name.getText().replace(/['"]/gu, '');
        const doc = (ts.getLeadingCommentRanges(shape.file.text, node.pos) ?? [])
          .map((range) => shape.file.text.slice(range.pos, range.end))
          .join(' ');
        const isProps = PropsName.test(shape.name);
        members.push({ path: shape.path, owner: `${shape.name}${prefix}`, isProps, name, doc, type: node.type });
        if (node.type) read(node.type, `${prefix}.${name}`);
        return;
      }
      if (ts.isFunctionTypeNode(node)) return;
      ts.forEachChild(node, (child) => read(child, prefix));
    };
    read(shape.node, '');
  }

  return { consts, aliases, members, slots, valuesOf: (type, path) => valuesOf(type, path) };
}
