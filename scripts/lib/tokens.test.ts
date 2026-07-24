import { describe, it, expect } from 'vitest';
import { resolveAll, themeParity, readTokens, flatten } from './tokens';
import { contrast, luminance, ratio, AA_NORMAL, AA_LARGE, AAA_NORMAL, NON_TEXT } from './contrast';

const t = resolveAll();
const THEMES = ['light', 'dark'] as const;

describe('token system integrity', () => {
  it('resolves every semantic reference in both themes', () => {
    for (const theme of THEMES) {
      for (const [k, v] of Object.entries(t.themes[theme])) {
        expect(v, `${theme}.${k} should not still be a reference`).not.toMatch(/^\{.*\}$/);
      }
    }
  });

  it('defines every semantic name in BOTH themes', () => {
    // A name in one theme and not the other is how an element ends up
    // invisible in dark mode and nobody notices until a member reports it.
    const { onlyLight, onlyDark } = themeParity(t);
    expect({ onlyLight, onlyDark }).toEqual({ onlyLight: [], onlyDark: [] });
  });

  it('resolves every component token', () => {
    for (const [k, v] of Object.entries(t.component)) {
      expect(v, `component.${k}`).not.toMatch(/^\{.*\}$/);
    }
  });

  it('keeps colour ramps complete and ordered light-to-dark', () => {
    const raw = readTokens();
    const ramps = (raw.primitive as { color: Record<string, Record<string, string>> }).color;
    for (const [name, ramp] of Object.entries(ramps)) {
      if (name === 'pure') continue;
      const steps = Object.keys(ramp)
        .filter((k) => !k.startsWith('$'))
        .map(Number)
        .sort((a, b) => a - b);
      expect(steps, `${name} ramp`).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
      // Each step must be darker than the one before it, or the ramp is not a ramp.
      for (let i = 1; i < steps.length; i++) {
        const prev = ramp[String(steps[i - 1])]!;
        const cur = ramp[String(steps[i])]!;
        expect(
          luminance(cur),
          `${name}-${steps[i]} should be darker than ${name}-${steps[i - 1]}`,
        ).toBeLessThan(luminance(prev));
      }
    }
  });

  it('uses no hard-coded hex outside the primitive tier', () => {
    const raw = readTokens();
    const outside = {
      ...flatten(raw.semantic as Record<string, unknown>),
      ...flatten(raw.component as Record<string, unknown>),
    };
    const offenders = Object.entries(outside).filter(([, v]) => /^#[0-9a-fA-F]{3,8}$/.test(v));
    expect(offenders).toEqual([]);
  });
});

describe('the specimen page agrees with the build', () => {
  it('computes contrast identically to the app copy', async () => {
    // apps/web keeps a small standalone copy so the app never depends on the
    // build tooling. Two implementations of the same formula is exactly how
    // they drift, so pin them together.
    const app = await import('../../apps/web/app/design/contrast');
    // Sampled from the resolved tokens rather than written as literals: real
    // product colours make a better test, and the no-hex lint rule is right to
    // refuse hex anywhere outside design/tokens.json.
    const samples: Array<[string, string]> = THEMES.flatMap((theme) =>
      (
        [
          ['ink-primary', 'surface-base'],
          ['ink-accent', 'surface-raised'],
          ['lineage-line', 'surface-sunken'],
        ] as const
      ).map(([fg, bg]) => [t.themes[theme][fg]!, t.themes[theme][bg]!] as [string, string]),
    );
    for (const [a, b] of samples) {
      expect(app.contrastRatio(a, b)).toBeCloseTo(contrast(a, b), 10);
      expect(app.luminance(a)).toBeCloseTo(luminance(a), 10);
    }
  });
});

/**
 * Every pairing the product actually puts on screen. Adding a component means
 * adding its pairing here — that is the point: contrast is proven, not assumed.
 */
const TEXT_PAIRS: Array<[fg: string, bg: string, label: string]> = [
  ['ink-primary', 'surface-base', 'body text on the page'],
  ['ink-primary', 'surface-raised', 'body text on a card'],
  ['ink-secondary', 'surface-base', 'secondary text'],
  ['ink-secondary', 'surface-raised', 'secondary text on a card'],
  ['ink-muted', 'surface-base', 'muted text'],
  ['ink-muted', 'surface-raised', 'muted text on a card'],
  ['ink-primary', 'surface-sunken', 'text on a sunken panel'],
  ['ink-primary', 'surface-memorial', 'text on a memorial card'],
  ['ink-inverse', 'surface-inverse', 'inverted text'],
  ['ink-accent', 'surface-base', 'accent text'],
  ['ink-accent', 'surface-raised', 'accent text on a card'],
  ['ink-on-accent', 'accent-default', 'label on an accent button'],
  ['state-danger', 'surface-base', 'danger text'],
  ['state-danger', 'state-danger-subtle', 'danger text on its own tint'],
  ['state-success', 'surface-base', 'success text'],
  ['state-success', 'state-success-subtle', 'success text on its own tint'],
  ['state-warning', 'surface-base', 'warning text'],
  ['state-info', 'surface-base', 'info text'],
  ['living-indicator', 'surface-base', 'living marker'],
  ['late-indicator', 'surface-base', 'late marker'],
];

/** Non-text: UI boundaries and graphical objects. WCAG 1.4.11 wants 3:1. */
const NON_TEXT_PAIRS: Array<[fg: string, bg: string, label: string]> = [
  ['border-strong', 'surface-base', 'strong border'],
  ['border-accent', 'surface-base', 'accent border'],
  ['lineage-line', 'surface-base', 'the lineage line'],
  ['lineage-line-active', 'surface-base', 'the active lineage line'],
  ['generation-mark', 'surface-base', 'a generation mark'],
  ['focus-ring', 'surface-base', 'focus ring on the page'],
  ['focus-ring', 'surface-raised', 'focus ring on a card'],
  ['accent-default', 'surface-base', 'accent fill'],
];

/** Body text must clear AAA — this is read by elders and by children. */
const BODY_TEXT = new Set(['body text on the page', 'body text on a card']);

describe.each(THEMES)('contrast in the %s theme', (theme) => {
  const c = (name: string) => {
    const v = t.themes[theme][name];
    if (!v) throw new Error(`semantic token ${name} missing in ${theme}`);
    return v;
  };

  it.each(TEXT_PAIRS)('%s on %s (%s) clears AA', (fg, bg, label) => {
    const r = contrast(c(fg), c(bg));
    const need = BODY_TEXT.has(label) ? AAA_NORMAL : AA_NORMAL;
    expect(r, `${label}: ${c(fg)} on ${c(bg)} is ${ratio(c(fg), c(bg))}`).toBeGreaterThanOrEqual(
      need,
    );
  });

  it.each(NON_TEXT_PAIRS)('%s on %s (%s) clears 3:1', (fg, bg) => {
    const r = contrast(c(fg), c(bg));
    expect(r, `${c(fg)} on ${c(bg)} is ${ratio(c(fg), c(bg))}`).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it('sets ancestor names at AAA against every surface they appear on', () => {
    // The name is the most important text in the product. It never sits at a
    // merely-passing ratio.
    for (const surface of ['surface-base', 'surface-raised', 'surface-memorial']) {
      const r = contrast(c('ink-primary'), c(surface));
      expect(r, `name on ${surface} is ${ratio(c('ink-primary'), c(surface))}`).toBeGreaterThanOrEqual(
        AAA_NORMAL,
      );
    }
  });

  it('keeps large display text at least at AA-large', () => {
    const r = contrast(c('ink-secondary'), c('surface-base'));
    expect(r).toBeGreaterThanOrEqual(AA_LARGE);
  });
});
