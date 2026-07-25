import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { place, placeLine, placeAddress, mapsQuery, journeyHome } from './place';

/**
 * The kindred's home was misstated once, in several places at once, and was
 * only caught because a member of the family read it. These pin it down.
 */

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.next' || entry === 'generated') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) sourceFiles(full, out);
    else if (/\.(tsx?|md)$/.test(entry)) out.push(full);
  }
  return out;
}

describe('where home is', () => {
  it('is Amama, Owere Ede-Oballa, Nsukka LGA, Enugu State', () => {
    expect(place).toEqual({
      kindred: 'Umu Gwuanyi Oyi',
      village: 'Amama',
      community: 'Owere Ede-Oballa',
      lga: 'Nsukka',
      state: 'Enugu State',
      country: 'Nigeria',
    });
    expect(placeLine).toBe('Amama · Owere Ede-Oballa · Nsukka · Enugu State');
    expect(placeAddress).toBe('Amama, Owere Ede-Oballa, Nsukka LGA, Enugu State, Nigeria');
  });

  it('never names Oyi as a place anywhere in the app', () => {
    // "Oyi" is a name in the lineage — Ugwuanyi Oyi — and the typefaces are
    // named for the kindred. It is not a local government area, and it must
    // never be written as one again.
    const offenders: string[] = [];
    // place.ts and this file discuss the mistake on purpose, so they are the
    // two places allowed to name it.
    const allowed = /place\.(ts|test\.ts)$/;
    // "Oyi Display" and "Oyi Text" are the typefaces, named for the kindred.
    const typeface = '(?!\\s+(Display|Text|Sans))';
    const patterns = [
      new RegExp(`Oyi${typeface}\\s*[,·]\\s*Enugu`, 'i'),
      new RegExp(`\\bin Oyi\\b${typeface}`, 'i'),
      /Oyi\s+Local Government/i,
      /Oyi\s+LGA/i,
      /Oyi\s+State/i,
    ];

    for (const file of sourceFiles('app')) {
      if (allowed.test(file)) continue;
      const text = readFileSync(file, 'utf8');
      for (const pattern of patterns) {
        if (pattern.test(text)) offenders.push(`${file} matches ${pattern}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('points a map at a town that can actually be found', () => {
    // Amama is not reliably pinned on public maps. Sending someone to a
    // coordinate that does not exist is worse than telling them where to ask.
    expect(mapsQuery).toContain('Ede-Oballa');
    expect(mapsQuery).toContain('Nsukka');
    expect(mapsQuery).not.toContain('Amama');
  });

  it('marks the stages the family has not yet supplied', () => {
    // The last mile is asked for, not searched for — and an invented landmark
    // is worse than an honest gap.
    const unsupplied = journeyHome.filter((s) => !s.supplied);
    expect(unsupplied.length).toBeGreaterThan(0);
    for (const stage of journeyHome) {
      expect(stage.detail.length).toBeGreaterThan(20);
    }
  });
});
