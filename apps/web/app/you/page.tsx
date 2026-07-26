import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabase } from '../supabase';
import { readIndex } from '../lineage-db';
import { signOut } from '../sign-in/actions';
import { UliDivider, GenerationMark } from '../design/uli';
import { SiteFooter } from '../site-footer';
import { place } from '../place';

export const metadata = {
  title: 'Your standing — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/**
 * Where a signed-in member lands.
 *
 * Its job is to say plainly where they stand, because the honest answer for a
 * new account is "signed in, not yet verified, and therefore seeing what a
 * stranger sees". Leaving them to work that out from a short tree would read as
 * a broken site rather than as a deliberate protection.
 */
export default async function YouPage() {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/sign-in');

  const { data: member } = await db
    .from('member')
    .select('role, is_verified, person_id')
    .eq('id', user.id)
    .maybeSingle();

  const view = await readIndex();
  const linked = member?.person_id ? view.get(member.person_id) : undefined;
  const verified = Boolean(member?.is_verified);
  const elder = verified && ['elder', 'admin', 'developer'].includes(member?.role ?? '');
  const contact = user.phone ?? user.email ?? 'your account';

  const steps: Array<{
    done: boolean;
    title: string;
    detail: string;
    action?: { href: string; label: string };
  }> = [
    {
      done: true,
      title: 'You have signed in',
      detail: `This account holds ${contact}. That is proven.`,
    },
    {
      done: Boolean(member?.person_id),
      title: 'Your place in the record',
      detail: linked
        ? `You are recorded as ${linked.display}, of the ${ordinal(linked.generation)} generation from Areji Amoke.`
        : 'Nobody in the record is attached to this account yet. Most members are already in the line — the next step is finding yourself in it rather than being added again.',
      action: linked ? undefined : { href: '/claim', label: 'Find yourself in the record' },
    },
    {
      done: verified,
      title: 'Confirmed by the kindred',
      detail: verified
        ? 'An elder has confirmed your place. The living members of the family are visible to you.'
        : 'No algorithm can confirm who someone is in a family — the family can. An elder and the head of your branch confirm it, and the record opens to you then.',
    },
  ];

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
            {place.kindred}
          </p>
          <h1
            style={{
              fontSize: 'var(--fontSize-display)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            {linked ? linked.display : 'Where you stand'}
          </h1>
          <p
            style={{
              marginBlockStart: 'var(--space-3)',
              fontSize: 'var(--fontSize-body-lg)',
              color: verified ? 'var(--living-indicator)' : 'var(--ink-muted)',
            }}
          >
            {verified
              ? elder
                ? 'Verified — and recorded as an elder of the kindred.'
                : 'Verified member of Umu Gwuanyi Oyi.'
              : 'Signed in, not yet verified.'}
          </p>
          <UliDivider />
        </header>

        <ol style={{ listStyle: 'none', margin: 'var(--space-8) 0 0', padding: 0 }}>
          {steps.map((step, i) => {
            const last = i === steps.length - 1;
            return (
              <li key={step.title} style={{ display: 'flex', gap: 'var(--space-4)' }}>
                <div
                  style={{
                    flex: 'none',
                    width: 'var(--space-8)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    color: step.done ? 'var(--living-indicator)' : 'var(--border-default)',
                  }}
                >
                  <GenerationMark size={28} filled={step.done} />
                  {!last && (
                    <span
                      aria-hidden="true"
                      style={{
                        flex: 1,
                        width: 'var(--tree-line-width)',
                        background: 'var(--lineage-line)',
                        minHeight: 'var(--space-6)',
                      }}
                    />
                  )}
                </div>
                <div
                  style={{
                    paddingBlockEnd: last ? 0 : 'var(--space-8)',
                    maxWidth: 'var(--container-prose)',
                  }}
                >
                  <p
                    style={{
                      fontFamily: 'var(--fontFamily-display)',
                      fontSize: 'var(--fontSize-title-sm)',
                      lineHeight: 'var(--lineHeight-name)',
                      color: step.done ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    }}
                  >
                    {step.title}
                  </p>
                  <p style={{ marginBlockStart: 'var(--space-2)', color: 'var(--ink-secondary)' }}>
                    {step.detail}
                  </p>
                  {step.action && (
                    // The one step a member can act on themselves. Given a
                    // button rather than a sentence with a link buried in it,
                    // because this is the whole reason most people are here.
                    <Link
                      href={step.action.href}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        marginBlockStart: 'var(--space-4)',
                        minHeight: 'var(--touch-target-elder)',
                        paddingInline: 'var(--space-6)',
                        background: 'var(--accent-default)',
                        color: 'var(--ink-on-accent)',
                        borderRadius: 'var(--radius-md)',
                        textDecoration: 'none',
                        fontSize: 'var(--fontSize-body-lg)',
                      }}
                    >
                      {step.action.label}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <section style={{ marginBlockStart: 'var(--space-12)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>What you can do now</h2>
          <ul
            style={{
              margin: 'var(--space-4) 0 0',
              paddingInlineStart: 'var(--space-5)',
              display: 'grid',
              gap: 'var(--space-3)',
              maxWidth: 'var(--container-prose)',
              color: 'var(--ink-secondary)',
            }}
          >
            <li>
              <Link href="/tree" style={{ color: 'var(--ink-accent)' }}>
                Walk the family
              </Link>{' '}
              — {verified ? 'the whole record.' : 'the founding generations, until you are verified.'}
            </li>
            <li>
              <Link href="/relate" style={{ color: 'var(--ink-accent)' }}>
                Work out how two people are related
              </Link>
            </li>
            <li>
              <Link href="/going-home" style={{ color: 'var(--ink-accent)' }}>
                Find your way home to Amama
              </Link>
            </li>
            {elder && (
              <li>
                <Link href="/admin" style={{ color: 'var(--ink-accent)' }}>
                  What the record still needs
                </Link>{' '}
                — the elders&rsquo; questions.
              </li>
            )}
          </ul>
        </section>

        <form action={signOut} style={{ marginBlockStart: 'var(--space-12)' }}>
          <button
            type="submit"
            style={{
              minHeight: 'var(--touch-target-min)',
              paddingInline: 'var(--space-6)',
              background: 'transparent',
              color: 'var(--ink-secondary)',
              border: 'var(--borderWidth-hairline) solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            Sign out
          </button>
        </form>
      </main>
      <SiteFooter />
    </>
  );
}

const ORDINALS = [
  '',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
];
function ordinal(n: number): string {
  return ORDINALS[n] ?? `${n}th`;
}
