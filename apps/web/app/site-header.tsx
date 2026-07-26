import Link from 'next/link';
import { supabase } from './supabase';

/**
 * The header.
 *
 * Small, quiet, and the same on every page. Its one job beyond navigation is to
 * show standing honestly: a member who has signed in but not been verified sees
 * that said, rather than wondering why the family looks so small.
 */
export async function SiteHeader() {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();

  let verified = false;
  if (user) {
    const { data } = await db.from('member').select('is_verified').eq('id', user.id).maybeSingle();
    verified = Boolean(data?.is_verified);
  }

  return (
    <header
      style={{
        borderBlockEnd: 'var(--borderWidth-hairline) solid var(--border-subtle)',
        background: 'var(--surface-base)',
      }}
    >
      <nav
        style={{
          maxWidth: 'var(--container-wide)',
          margin: '0 auto',
          padding: 'var(--space-3) var(--space-5)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-5)',
          flexWrap: 'wrap',
        }}
      >
        <Link
          href="/"
          style={{
            fontFamily: 'var(--fontFamily-display)',
            fontSize: 'var(--fontSize-title-sm)',
            color: 'var(--ink-primary)',
            textDecoration: 'none',
            marginInlineEnd: 'auto',
          }}
        >
          Umu Gwuanyi Oyi
        </Link>

        {([
          ['/tree', 'The family'],
          ['/relate', 'How are we related'],
          ['/going-home', 'Going home'],
        ] as const).map(([href, label]) => (
          <Link
            key={href}
            href={href}
            style={{
              fontSize: 'var(--fontSize-small)',
              color: 'var(--ink-secondary)',
              textDecoration: 'none',
              minHeight: 'var(--touch-target-min)',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            {label}
          </Link>
        ))}

        <Link
          href={user ? '/you' : '/sign-in'}
          style={{
            fontSize: 'var(--fontSize-small)',
            color: user && !verified ? 'var(--ink-muted)' : 'var(--ink-accent)',
            textDecoration: 'none',
            minHeight: 'var(--touch-target-min)',
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          {user ? (verified ? 'You' : 'You — not yet verified') : 'Sign in'}
        </Link>
      </nav>
    </header>
  );
}
