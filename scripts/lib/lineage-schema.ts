import { z } from 'zod';

export const PersonInput = z.object({
  id: z.string().min(1),
  given: z.string().optional(),
  lineage: z.string().optional(),
  other: z.array(z.string()).optional(),
  display: z.string().optional(),
  sex: z.enum(['male', 'female', 'unknown']).default('unknown'),
  lifeStatus: z.enum(['living', 'late', 'unknown']).default('unknown'),
  birthYear: z.number().int().optional(),
  isFounder: z.boolean().optional(),
  titles: z.array(z.object({ title: z.string(), note: z.string().optional() })).optional(),
  occupation: z.string().optional(),
  currentCity: z.string().optional(),
  currentCountry: z.string().optional(),
  biography: z.string().optional(),
  dataSource: z.string().optional(),
  notes: z.string().optional(),
});

export const UnionInput = z.object({
  id: z.string().min(1),
  husband: z.string().min(1),
  wife: z.string().optional(),
  wifeDisplay: z.string().optional(),
  wifeMaiden: z.string().optional(),
  wifeOrder: z.number().int().optional(),
  marriageType: z.enum(['traditional', 'church', 'court', 'unknown']).default('unknown'),
  notes: z.string().optional(),
});

export const HouseInput = z.object({
  id: z.string().min(1),
  union: z.string().min(1),
  name: z.string().optional(),
  order: z.number().int().optional(),
});

export const ChildInput = z.object({
  child: z.string().min(1),
  father: z.string().optional(),
  mother: z.string().optional(),
  house: z.string().optional(),
  birthOrder: z.number().int().optional(),
  birthOrderLabel: z.string().optional(),
  parentage: z.enum(['biological', 'adopted', 'fostered']).default('biological'),
});

/**
 * A change to someone already in the record.
 *
 * The 2015 files are a historical document and are never edited to reflect
 * later events — doing so would make them lie about what the informants
 * actually said. A death, a title taken, a move abroad: each is recorded here
 * instead, dated and sourced, and applied on top of the transcription.
 *
 * This is the same principle as the audit log, pushed up into the data
 * pipeline: the original is preserved, the change is attributable, and the
 * current truth is the two read together.
 */
export const UpdateInput = z.object({
  person: z.string().min(1),
  set: z
    .object({
      lifeStatus: z.enum(['living', 'late', 'unknown']).optional(),
      deathYear: z.number().int().optional(),
      birthYear: z.number().int().optional(),
      occupation: z.string().optional(),
      currentCity: z.string().optional(),
      currentCountry: z.string().optional(),
      biography: z.string().optional(),
    })
    .refine((s) => Object.keys(s).length > 0, { message: 'an update must change something' }),
  /** Why, in the family's words. Shown on the person's page. */
  note: z.string().optional(),
  recordedOn: z.string().optional(),
  dataSource: z.string().optional(),
});

export const LineageFile = z.object({
  persons: z.array(PersonInput).default([]),
  unions: z.array(UnionInput).default([]),
  houses: z.array(HouseInput).default([]),
  children: z.array(ChildInput).default([]),
  updates: z.array(UpdateInput).default([]),
});

export type LineageData = z.infer<typeof LineageFile>;

/**
 * A lineage payload where the defaulted collections may be absent.
 *
 * Zod fills these in when parsing a file, but a caller building a payload by
 * hand — a test, a fixture — should not have to spell out every empty array
 * each time the format grows a new one.
 */
export type LineageDataLike = Omit<LineageData, 'updates'> & {
  updates?: LineageData['updates'];
};
