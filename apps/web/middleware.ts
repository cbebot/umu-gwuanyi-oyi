import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Keeps the session alive.
 *
 * Supabase access tokens are short-lived. A server component can read cookies
 * but cannot set them, so without this the refreshed token would be thrown away
 * on every render and a member would be silently signed out mid-visit — which,
 * because RLS follows the session, would look like the family tree suddenly
 * shrinking rather than like a login problem.
 *
 * getUser() is called deliberately rather than getSession(): it verifies the
 * token with the auth server instead of trusting whatever the cookie claims.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and the font, which need no session.
    '/((?!_next/static|_next/image|favicon.ico|fonts/).*)',
  ],
};
