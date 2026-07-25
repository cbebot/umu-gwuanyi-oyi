import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * The database, read as the person actually looking.
 *
 * This is the whole point of the RLS work: every query runs with the viewer's
 * own session, so Postgres decides what they may see. A stranger gets the
 * founding generations and nothing else; a verified member gets the family.
 *
 * Two rules hold here and are worth stating plainly, because breaking either
 * would quietly undo the protection:
 *
 * 1. NEVER use the service-role key in anything a page renders. It bypasses
 *    RLS entirely. It belongs only in scripts run by a developer, and it is
 *    read from the environment nowhere in this directory.
 *
 * 2. NEVER pre-render a page that shows member data. Static generation happens
 *    once, at build time, with no viewer — so it would bake private rows into
 *    HTML that anyone could fetch, which is exactly the hole RLS exists to
 *    close. Pages under /tree are dynamic for that reason, not by accident.
 */
export async function supabase() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          // A server component cannot set cookies; the middleware refreshes the
          // session instead. Swallowing here is correct, not a shortcut.
          try {
            for (const { name, value, options } of list) store.set(name, value, options);
          } catch {
            /* read-only render context */
          }
        },
      },
    },
  );
}

export function isConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
