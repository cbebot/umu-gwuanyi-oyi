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

export const LineageFile = z.object({
  persons: z.array(PersonInput).default([]),
  unions: z.array(UnionInput).default([]),
  houses: z.array(HouseInput).default([]),
  children: z.array(ChildInput).default([]),
});

export type LineageData = z.infer<typeof LineageFile>;
