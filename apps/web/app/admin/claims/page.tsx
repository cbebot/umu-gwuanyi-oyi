import Link from 'next/link';
import { supabase } from '../../supabase';
import { UliDivider } from '../../design/uli';
import { SiteFooter } from '../../site-footer';
import { place } from '../../place';
import { ReviewButtons } from './review';

export const metadata = {
  title: 'Claims awaiting the family — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

// Names living people and what strangers have said about them. Never static.
export const dynamic = 'force-dynamic';

/**
 * The claims waiting on the family.
 *
 * Two confirmations settle a claim: the head of the branch and an elder. This
 * page shows a reviewer everything the platform knows, and is careful about the
 * order it shows it in — the claimant's own sentence comes first, because a
 * reviewer who knows the family will usually decide on that alone, and the
 * challenge score comes last with an explicit note that it decides nothing.
 *
 * Putting the score at the top would invite it to be read as a verdict, and it
 * is not one. It is a number about how much somebody remembers.
 */
export default async function ClaimsPage() {
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();

  let role = '';
  let verified = false;
  if (user) {
    const { data } = await db
      .from('member')
      .select('role, is_verified')
      .eq('id', user.id)
      .maybeSingle();
    role = data?.role ?? '';
    verified = Boolean(data?.is_verified);
  }

  const canElder = verified && ['elder', 'admin', 'developer'].includes(role);
  const canBranch = verified && ['family_head', 'elder', 'admin', 'developer'].includes(role);
  if (!canBranch && !canElder) return <Locked signedIn={Boolean(user)} />;

  // RLS decides what comes back: claim_read_own lets a reviewer see every
  // claim, and an ordinary member only their own. This query is the same one
  // either way — the policy, not the code, does the gating.
  const { data: claims } = await db
    .from('membership_claim')
    .select(
      'id, person_id, stated_relationship, challenge_score, challenge_total, created_at, branch_approved_by, elder_approved_by',
    )
    .eq('status', 'awaiting_review')
    .order('created_at', { ascending: true });

  const rows = claims ?? [];

  // Resolve the claimed people in one round trip rather than per row.
  const ids = [...new Set(rows.map((r) => r.person_id))];
  const { data: people } = ids.length
    ? await db.from('person').select('id, display_name, generation_number').in('id', ids)
    : { data: [] };
  const byId = new Map((people ?? []).map((p) => [p.id, p]));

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
            {place.kindred} &middot; For the elders
          </p>
          <h1
            style={{
              fontSize: 'var(--fontSize-display)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            Who says they are ours
          </h1>
          <p
            style={{
              marginBlockStart: 'var(--space-3)',
              color: 'var(--ink-secondary)',
              maxWidth: 'var(--container-prose)',
              fontSize: 'var(--fontSize-body-lg)',
            }}
          >
            Each of these is somebody asking to be joined to a place in the record. Two
            confirmations open it — yours and one other, never the same person twice.
          </p>
          <UliDivider />
        </header>

        {rows.length === 0 ? (
          <p style={{ marginBlockStart: 'var(--space-8)', color: 'var(--ink-secondary)' }}>
            Nobody is waiting. When somebody finds themselves in the record, they will appear here.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 'var(--space-8) 0 0', padding: 0, display: 'grid', gap: 'var(--space-5)' }}>
            {rows.map((c) => {
              const person = byId.get(c.person_id);
              return (
                <li
                  key={c.id}
                  style={{
                    padding: 'var(--space-5)',
                    background: 'var(--surface-raised)',
                    border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    display: 'grid',
                    gap: 'var(--space-4)',
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontFamily: 'var(--fontFamily-display)',
                        fontSize: 'var(--fontSize-title-sm)',
                        lineHeight: 'var(--lineHeight-name)',
                      }}
                    >
                      Somebody says they are {person?.display_name ?? 'a person in the record'}
                    </p>
                    <p
                      style={{
                        marginBlockStart: 'var(--space-1)',
                        fontSize: 'var(--fontSize-small)',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      asked on{' '}
                      {new Date(String(c.created_at)).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  {c.stated_relationship && (
                    // First, and on purpose. A reviewer who knows the family
                    // usually decides on this sentence alone.
                    <blockquote
                      style={{
                        margin: 0,
                        paddingInlineStart: 'var(--space-4)',
                        borderInlineStart: 'var(--borderWidth-thick) solid var(--lineage-line)',
                        fontSize: 'var(--fontSize-body-lg)',
                      }}
                    >
                      &ldquo;{c.stated_relationship}&rdquo;
                    </blockquote>
                  )}

                  <p style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-secondary)' }}>
                    {c.branch_approved_by ? 'The branch has confirmed. ' : ''}
                    {c.elder_approved_by ? 'An elder has confirmed. ' : ''}
                    {!c.branch_approved_by && !c.elder_approved_by
                      ? 'Nobody has confirmed yet.'
                      : 'One more confirmation opens the record to them.'}
                  </p>

                  <ReviewButtons
                    claimId={c.id}
                    canBranch={canBranch}
                    canElder={canElder}
                    branchDone={Boolean(c.branch_approved_by)}
                    elderDone={Boolean(c.elder_approved_by)}
                  />

                  {/* Last, and hedged, because it is evidence and not a verdict. */}
                  <p style={{ fontSize: 'var(--fontSize-caption)', color: 'var(--ink-muted)' }}>
                    They answered {c.challenge_score ?? 0} of {c.challenge_total ?? 0} questions
                    about the household. This decides nothing — an old member may remember little,
                    and a stranger with a copy of the 2015 document may remember a great deal.
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        <p style={{ marginBlockStart: 'var(--space-10)' }}>
          <Link href="/admin" style={{ color: 'var(--ink-accent)' }}>
            What the record still needs
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

/** What somebody without standing sees. Same shape as the elders' dashboard. */
function Locked({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-prose)',
          margin: '0 auto',
          padding: 'var(--space-16) var(--space-5)',
        }}
      >
        <h1 style={{ fontSize: 'var(--fontSize-title)' }}>This page is for the elders</h1>
        <p style={{ marginBlockStart: 'var(--space-4)', color: 'var(--ink-secondary)' }}>
          It shows people asking to be joined to their place in the record, which is the family&rsquo;s
          business to settle.
          {signedIn
            ? ' Your account is not recorded as an elder or as the head of a branch. If it should be, an elder can grant it.'
            : ' Sign in as a verified elder to open it.'}
        </p>
        <p style={{ marginBlockStart: 'var(--space-6)' }}>
          <Link href={signedIn ? '/you' : '/sign-in'} style={{ color: 'var(--ink-accent)' }}>
            {signedIn ? 'Back to where you stand' : 'Sign in'}
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
