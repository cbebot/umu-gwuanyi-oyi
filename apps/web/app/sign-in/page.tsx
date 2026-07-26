import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabase } from '../supabase';
import { SignInForm } from './form';
import { UliDivider } from '../design/uli';
import { SiteFooter } from '../site-footer';
import { place } from '../place';

export const metadata = {
  title: 'Sign in — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function SignInPage() {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (user) redirect('/you');

  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-narrow)',
          margin: '0 auto',
          padding: 'var(--space-12) var(--space-5) var(--space-16)',
        }}
      >
        <p
          style={{
            fontSize: 'var(--fontSize-caption)',
            letterSpacing: 'var(--letterSpacing-label)',
            textTransform: 'uppercase',
            color: 'var(--ink-muted)',
          }}
        >
          {place.kindred}
        </p>
        <h1
          style={{
            fontSize: 'var(--fontSize-display)',
            lineHeight: 'var(--lineHeight-name)',
            marginBlockStart: 'var(--space-2)',
          }}
        >
          Sign in
        </h1>
        <UliDivider />

        <p
          style={{
            marginBlock: 'var(--space-6)',
            fontSize: 'var(--fontSize-body-lg)',
            color: 'var(--ink-secondary)',
          }}
        >
          There is no password to remember. Give a phone number or an email address and a code will
          be sent to it.
        </p>

        <SignInForm />

        {/* Say the honest thing up front, so nobody signs in expecting the
            whole family and finds the same short tree they saw before. */}
        <div
          style={{
            marginBlockStart: 'var(--space-10)',
            padding: 'var(--space-5)',
            background: 'var(--surface-raised)',
            border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <p
            style={{
              fontSize: 'var(--fontSize-caption)',
              letterSpacing: 'var(--letterSpacing-label)',
              textTransform: 'uppercase',
              color: 'var(--ink-muted)',
            }}
          >
            What signing in does, and does not do
          </p>
          <p style={{ marginBlockStart: 'var(--space-3)', color: 'var(--ink-secondary)' }}>
            Signing in proves you hold that phone or that email. It does not prove who you are in
            this family, so it does not yet open the record.
          </p>
          <p style={{ marginBlockStart: 'var(--space-3)', color: 'var(--ink-secondary)' }}>
            The kindred verifies its own. An elder and the head of your branch confirm your place in
            the line, and the living members of the family become visible to you then — not before.
          </p>
        </div>

        <p style={{ marginBlockStart: 'var(--space-8)' }}>
          <Link href="/tree" style={{ color: 'var(--ink-accent)' }}>
            Look at the family without signing in
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
