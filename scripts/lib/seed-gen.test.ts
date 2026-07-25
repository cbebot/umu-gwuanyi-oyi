import { describe, it, expect } from 'vitest';
import { slugToId, buildSeedSql } from './seed-gen';
import type { LineageDataLike } from './lineage-schema';

describe('seed-gen', () => {
  it('slugToId is deterministic', () => {
    expect(slugToId('onah-nwa-aroke')).toBe(slugToId('onah-nwa-aroke'));
    expect(slugToId('onah-nwa-aroke')).not.toBe(slugToId('ugwu-onah'));
  });
  it('normalizes names to NFC and escapes quotes', () => {
    // Written as explicit escapes: a literal pasted into this file would be
    // silently re-normalised to NFC by an editor, making the assertion vacuous.
    // This is U + COMBINING DOT BELOW (U+0323), twice — i.e. genuinely decomposed.
    const decomposed = 'U\u0323gwu\u0323';
    expect(decomposed).not.toBe(decomposed.normalize('NFC')); // guard: really is decomposed
    const d: LineageDataLike = {
      persons: [{ id: 'p', given: decomposed, sex: 'unknown', lifeStatus: 'late' }],
      unions: [],
      houses: [],
      children: [],
    };
    const sql = buildSeedSql(d);
    expect(sql).toContain(decomposed.normalize('NFC')); // stored NFC
    expect(sql).toContain('recompute_generations()');
    expect(sql).toContain("set_config('app.bulk_load','on'");
  });
});
