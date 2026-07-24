/**
 * Reads design/tokens.json and resolves it into flat, usable maps.
 *
 * Token references are written `{color.indigo.700}` and resolved against the
 * primitive tier. A reference that does not resolve is an error, not a silent
 * empty string — a component rendering with a blank colour is far harder to
 * notice than a build that refuses to finish.
 */
import { readFileSync } from 'node:fs';

export const TOKENS_PATH = 'design/tokens.json';

export type Theme = 'light' | 'dark';

type Json = { [k: string]: unknown };

export interface TokenFile {
  primitive: Json;
  semantic: Record<Theme, Json> & Json;
  component: Json;
}

export function readTokens(path = TOKENS_PATH): TokenFile {
  return JSON.parse(readFileSync(path, 'utf8')) as TokenFile;
}

/** Keys starting with `$` are documentation for humans, not tokens. */
const isMeta = (k: string) => k.startsWith('$');

/** Flatten nested objects to `a-b-c` keys, dropping `$comment` entries. */
export function flatten(obj: Json, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (isMeta(k)) continue;
    const key = prefix ? `${prefix}-${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flatten(v as Json, key));
    } else if (typeof v === 'string') {
      out[key] = v;
    }
  }
  return out;
}

/** Look up a dotted path such as `color.indigo.700` in the primitive tier. */
function lookup(primitive: Json, dotted: string): string | undefined {
  let node: unknown = primitive;
  for (const part of dotted.split('.')) {
    if (node == null || typeof node !== 'object') return undefined;
    node = (node as Json)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

const REF = /^\{([A-Za-z0-9_.-]+)\}$/;

/** Resolve `{a.b.c}` references against the primitive tier. */
export function resolve(value: string, primitive: Json, where: string): string {
  const m = REF.exec(value.trim());
  if (!m) return value;
  const found = lookup(primitive, m[1]!);
  if (found === undefined) {
    throw new Error(`${where}: token reference {${m[1]}} does not resolve`);
  }
  return found;
}

export interface ResolvedTokens {
  primitives: Record<string, string>;
  themes: Record<Theme, Record<string, string>>;
  component: Record<string, string>;
}

export function resolveAll(file: TokenFile = readTokens()): ResolvedTokens {
  const primitives = flatten(file.primitive);

  const themes = {} as Record<Theme, Record<string, string>>;
  for (const theme of ['light', 'dark'] as const) {
    const flat = flatten(file.semantic[theme]);
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(flat)) {
      out[k] = resolve(v, file.primitive, `semantic.${theme}.${k}`);
    }
    themes[theme] = out;
  }

  const component: Record<string, string> = {};
  for (const [k, v] of Object.entries(flatten(file.component))) {
    component[k] = resolve(v, file.primitive, `component.${k}`);
  }

  return { primitives, themes, component };
}

/**
 * Every semantic name must exist in BOTH themes. A name present in one and
 * missing from the other is how a theme ends up with an invisible element that
 * nobody notices until a member reports it.
 */
export function themeParity(t: ResolvedTokens): { onlyLight: string[]; onlyDark: string[] } {
  const light = new Set(Object.keys(t.themes.light));
  const dark = new Set(Object.keys(t.themes.dark));
  return {
    onlyLight: [...light].filter((k) => !dark.has(k)).sort(),
    onlyDark: [...dark].filter((k) => !light.has(k)).sort(),
  };
}
