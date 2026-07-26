import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabase } from '../supabase';
import { ClaimForm } from './form';
import { UliDivider } from '../design/uli';
import { SiteFooter } from '../site-footer';
import { place } from '../place';

export const metadata = {
  title: 'Find yourself in the record — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/**
 * Finding yourself in the record.
 *
 * The framing of this page matters more than its markup. Almost nobody arriving
 * here is a new person — they are already written down, on a page an uncle
 * typed in 2015. So this is not a sign-up form with the word "claim" on it. It
 * is the act of pointing at a line in a book and saying: that one is me.
 */
export default async function ClaimPage() {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/sign-in');

  const { data: member } = await db
    .from('member')
    .select('person_id, is_verified')
    .eq('id', user.id)
    .maybeSingle();

  // Already attached — there is nothing to claim.
  if (member?.person_id) redirect('/you');

  // An existing claim already with the elders. Showing the search again would
  // invite them to start over and quietly withdraw the claim they are waiting on.
  const { data: pending } = await db
    .from('membership_claim')
    .select('status, challenge_score, challenge_total, created_at')
    .eq('member_id', user.id)
    .in('status', ['awaiting_review'])
    .maybeSingle();

  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-default)',
          margin: '0 auto',
          padding: 'var(--space-8) var(--space-5) var(--space-16)',
        }}
      >
        <header>
          <p
            style={{
              fontSize: 'var(--fontSize-caption)',
              letterSpacing: 'var(--letterSpacing-label)',
              textTransform: 'uppercase',
              color: 'var(--ink-muted)',
            }}
          >
            {place.kindred} &middot; {place.village}
          </p>
          <h1
            style={{
              fontSize: 'var(--fontSize-display)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            Find yourself in the record
          </h1>
          <p
            style={{
              marginBlockStart: 'var(--space-3)',
              fontSize: 'var(--fontSize-body-lg)',
              color: 'var(--ink-secondary)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            You are almost certainly already here. The kindred wrote its line down in 2015, and 265
            people are in it. This is not about adding you — it is about joining your account to
            the place that is already yours.
          </p>
          <UliDivider />
        </header>

        <div style={{ marginBlockStart: 'var(--space-8)' }}>
          {pending ? (
            <section style={{ display: 'grid', gap: 'var(--space-4)', maxWidth: 'var(--container-prose)' }}>
              <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Your claim is already with the family</h2>
              <p style={{ color: 'var(--ink-secondary)' }}>
                You sent it on{' '}
                {new Date(String(pending.created_at)).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
                . It is waiting on the head of your branch and on an elder — two people, because no
                one person should be able to decide this alone.
              </p>
              <p style={{ color: 'var(--ink-secondary)' }}>
                Nothing more is needed from you. If it is taking long, the surest way forward is to
                ask at home; this platform cannot hurry the family, and should not pretend to.
              </p>
              <p>
                <Link href="/you" style={{ color: 'var(--ink-accent)' }}>
                  Back to where you stand
                </Link>
              </p>
            </section>
          ) : (
            <ClaimForm />
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
