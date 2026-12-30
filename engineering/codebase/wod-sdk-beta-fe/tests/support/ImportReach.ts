import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/** The module specifiers a file loads at runtime — type-only statements are erased. */
function runtimeImports(file: string): Array<string> {
  const statements = readFileSync(file, 'utf8').matchAll(/^(?:import|export)\b(?!\s+type\b)[^;]*?\bfrom\s+'([^']+)'/gm);
  return Array.from(statements, (statement) => statement[1]!);
}

/** The source file a relative specifier names. */
function sourceOf(target: string): string {
  if (existsSync(`${target}.ts`)) return `${target}.ts`;
  return statSync(target).isDirectory() ? join(target, 'index.ts') : target;
}

/** Every file and bare package a source module reaches, tree-shaking aside. */
export function reach(entry: string): { files: Array<string>; packages: Array<string> } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string): void => {
    if (files.has(file)) return;
    files.add(file);
    for (const specifier of runtimeImports(file)) {
      if (!specifier.startsWith('.')) packages.add(specifier);
      else visit(sourceOf(resolve(dirname(file), specifier)));
    }
  };
  visit(entry);
  return { files: [...files], packages: [...packages] };
}
