/**
 * Phone number normalisation.
 *
 * Kept out of actions.ts because a 'use server' module may only export async
 * functions — every export there becomes a callable server action, and a sync
 * helper is not one.
 *
 * Nigerian numbers are written 0803 000 0000 in ordinary life; Supabase wants
 * E.164. Members should type what they know, not what the API wants.
 */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  if (/^\+\d{10,15}$/.test(digits)) return digits;
  if (/^0\d{10}$/.test(digits)) return `+234${digits.slice(1)}`;
  if (/^234\d{10}$/.test(digits)) return `+${digits}`;
  return null;
}
