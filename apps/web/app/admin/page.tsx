import Link from 'next/link';
import { gapsByKind, gapSummary, findGaps } from '../gaps';
import { readIndex, readHouseholds } from '../lineage-db';
import { supabase } from '../supabase';
import { journeyHome, place } from '../place';
import { UliDivider } from '../design/uli';
import { SiteFooter } from '../site-footer';

export const metadata = {
  title: 'Elders — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

// Dynamic, and gated. This page lists the family's open questions by name; it
// must never be pre-rendered and must never be served to a stranger.
export const dynamic = 'force-dynamic';

/**
 * The elders' dashboard.
 *
 * Everything the record does not yet know, in one place, with the person most
 * likely to know it named beside each question. The point is not to display a
 * completeness figure — it is to make the next phone call obvious.
 *
 * The questions are COMPUTED from the record, so this list maintains itself: a
 * gap closes the moment the answer is entered, and a new one appears the moment
 * a person is added without a life status. Nothing here is a hand-written to-do
 * that will drift out of date.
 *
 * Answers persist to `question_answer` and `community_setting` (migration
 * 0009), which are elder-writable and audited. Until the database is connected,
 * this reads live and the answer fields are disabled rather than pretending to
 * save — a form that silently discards an elder's testimony would be worse than
 * no form.
 */

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div
      style={{
        padding: 'var(--space-5)',
        background: 'var(--surface-raised)',
        border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      <p
        style={{
          fontFamily: 'var(--fontFamily-display)',
          fontSize: 'var(--fontSize-title-lg)',
          lineHeight: 'var(--lineHeight-name)',
        }}
      >
        {value}
      </p>
      <p
        style={{
          marginBlockStart: 'var(--space-1)',
          fontSize: 'var(--fontSize-caption)',
          letterSpacing: 'var(--letterSpacing-label)',
          textTransform: 'uppercase',
          color: 'var(--ink-muted)',
        }}
      >
        {label}
      </p>
    </div>
  );
}

export default async function AdminPage() {
  // Who is asking. The elders' dashboard names living people and the gaps in
  // their records, so it is closed to everyone else.
  const db = await supabase();
  const {
    data: { user },
  } = await db.auth.getUser();

  let isElder = false;
  if (user) {
    const { data } = await db.from('member').select('role, is_verified').eq('id', user.id).maybeSingle();
    isElder = Boolean(data && data.is_verified && ['elder', 'admin', 'developer'].includes(data.role));
  }

  if (!isElder) return <Locked signedIn={Boolean(user)} />;

  const view = await readIndex();
  const households = (
    await Promise.all(view.people.map((p) => readHouseholds(p.id)))
  ).flat();
  const source = { people: view.people, households };

  const summary = gapSummary(source);
  const grouped = gapsByKind(source);
  const all = findGaps(source);
  const unanswered = journeyHome.filter((s) => !s.supplied);
  const withSomeoneToAsk = all.filter((g) => g.askWho).length;

  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-wide)',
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
            {place.kindred} · For the elders
          </p>
          <h1
            style={{
              fontSize: 'var(--fontSize-display)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            What the record still needs
          </h1>
          <p
            style={{
              marginBlockStart: 'var(--space-4)',
              fontSize: 'var(--fontSize-body-lg)',
              color: 'var(--ink-secondary)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Every question below is worked out from the record itself, and beside each one is the
            person most likely to know the answer. Close a gap and it leaves this list on its own.
          </p>
          <UliDivider />
        </header>

        <section
          style={{
            marginBlockStart: 'var(--space-8)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))',
            gap: 'var(--space-3)',
          }}
        >
          <Stat value={String(summary.total)} label="Questions open" />
          <Stat value={`${Math.round(summary.completeness * 100)}%`} label="Record complete" />
          <Stat value={String(withSomeoneToAsk)} label="Have someone to ask" />
          <Stat value={String(unanswered.length)} label="Way home unanswered" />
        </section>

        {/* The way home: the questions only the family can answer, and the ones
            a traveller depends on. Kept at the top because someone may be on a
            road right now. */}
        <section style={{ marginBlockStart: 'var(--space-12)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>The way home</h2>
          <p
            style={{
              marginBlockStart: 'var(--space-2)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            A map brings a traveller as far as Ede-Oballa. These answers carry them the rest of the
            way, and they appear on{' '}
            <Link href="/going-home" style={{ color: 'var(--ink-accent)' }}>
              Going home
            </Link>{' '}
            the moment they are given.
          </p>

          <ol
            style={{
              listStyle: 'none',
              margin: 'var(--space-5) 0 0',
              padding: 0,
              display: 'grid',
              gap: 'var(--space-4)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            {unanswered.map((stage) => (
              <li
                key={stage.step}
                style={{
                  padding: 'var(--space-5)',
                  background: 'var(--surface-raised)',
                  border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                  borderInlineStart: 'var(--borderWidth-thick) solid var(--border-accent)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <p
                  style={{
                    fontFamily: 'var(--fontFamily-display)',
                    fontSize: 'var(--fontSize-title-sm)',
                    lineHeight: 'var(--lineHeight-name)',
                  }}
                >
                  {stage.step}
                </p>
                <p
                  style={{
                    marginBlockStart: 'var(--space-2)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {stage.detail}
                </p>
                <AnswerBox placeholder="Type the answer here" />
              </li>
            ))}
          </ol>
        </section>

        {/* The computed gaps. */}
        <section style={{ marginBlockStart: 'var(--space-12)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Questions about people</h2>
          <p
            style={{
              marginBlockStart: 'var(--space-2)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Grouped by what is missing, most important first. The record does not guess: where it
            does not know whether someone is living, it asks rather than assuming.
          </p>

          {grouped.map(({ kind, label, gaps }) => (
            <div key={kind} style={{ marginBlockStart: 'var(--space-8)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 'var(--space-3)',
                  flexWrap: 'wrap',
                }}
              >
                <h3 style={{ fontSize: 'var(--fontSize-title-sm)', fontFamily: 'var(--fontFamily-display)' }}>
                  {label}
                </h3>
                <span style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
                  {gaps.length === 1 ? '1 question' : `${gaps.length} questions`}
                </span>
              </div>

              <ol
                style={{
                  listStyle: 'none',
                  margin: 'var(--space-3) 0 0',
                  padding: 0,
                  display: 'grid',
                  gap: 'var(--space-2)',
                }}
              >
                {gaps.slice(0, 12).map((g) => (
                  <li
                    key={g.id}
                    style={{
                      padding: 'var(--space-4)',
                      background: 'var(--surface-raised)',
                      border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <p style={{ color: 'var(--ink-primary)' }}>{g.question}</p>
                    <p
                      style={{
                        marginBlockStart: 'var(--space-2)',
                        fontSize: 'var(--fontSize-small)',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {g.askWho ? (
                        <>
                          Ask{' '}
                          <Link
                            href={`/tree/${g.askWhoId}`}
                            style={{ color: 'var(--ink-accent)' }}
                          >
                            {g.askWho}
                          </Link>
                          {g.askWhy ? ` — ${g.askWhy}` : ''}
                        </>
                      ) : (
                        'Nobody in the record is an obvious person to ask.'
                      )}
                      {g.subjectId && (
                        <>
                          {' · '}
                          <Link href={`/tree/${g.subjectId}`} style={{ color: 'var(--ink-accent)' }}>
                            see their record
                          </Link>
                        </>
                      )}
                    </p>
                  </li>
                ))}
              </ol>

              {gaps.length > 12 && (
                <p
                  style={{
                    marginBlockStart: 'var(--space-3)',
                    fontSize: 'var(--fontSize-small)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  and {gaps.length - 12} more of the same kind.
                </p>
              )}
            </div>
          ))}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

/**
 * The answer field.
 *
 * Disabled until the database is connected. A form that accepted an elder's
 * testimony and quietly dropped it would be worse than no form at all — they
 * would believe the record had been corrected when it had not.
 */
function AnswerBox({ placeholder }: { placeholder: string }) {
  return (
    <div style={{ marginBlockStart: 'var(--space-4)' }}>
      <textarea
        placeholder={placeholder}
        disabled
        rows={2}
        style={{
          width: '100%',
          padding: 'var(--space-3)',
          font: 'inherit',
          color: 'var(--ink-primary)',
          background: 'var(--surface-sunken)',
          border: 'var(--borderWidth-hairline) solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
          resize: 'vertical',
        }}
      />
      <p
        style={{
          marginBlockStart: 'var(--space-2)',
          fontSize: 'var(--fontSize-caption)',
          color: 'var(--ink-muted)',
        }}
      >
        Saving is switched off until the platform&rsquo;s database is connected. Answers given here
        would not be kept, so the field is closed rather than losing what you write.
      </p>
    </div>
  );
}

/**
 * What a non-elder sees.
 *
 * The dashboard lists living people by name alongside the gaps in their
 * records, so it is closed to everyone else — and it says so plainly rather
 * than pretending the page does not exist. Being told "this is for the elders"
 * is respectful; a blank 404 is not.
 */
function Locked({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-default)',
          margin: '0 auto',
          padding: 'var(--space-16) var(--space-5)',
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
          This page is for the elders
        </h1>
        <UliDivider />
        <p
          style={{
            marginBlockStart: 'var(--space-6)',
            fontSize: 'var(--fontSize-body-lg)',
            color: 'var(--ink-secondary)',
            maxWidth: 'var(--container-prose)',
          }}
        >
          It lists the family&rsquo;s open questions, and it names living people while doing so.
          {signedIn
            ? ' Your account is not recorded as an elder of the kindred. If it should be, an elder can grant it.'
            : ' Sign in as a verified elder to open it.'}
        </p>
        <p
          style={{
            marginBlockStart: 'var(--space-6)',
            color: 'var(--ink-muted)',
            maxWidth: 'var(--container-prose)',
          }}
        >
          Nothing is being hidden by the interface — the database itself does not return this
          record to an account without standing.
        </p>
        <p
          style={{
            marginBlockStart: 'var(--space-8)',
            display: 'flex',
            gap: 'var(--space-6)',
            flexWrap: 'wrap',
          }}
        >
          <Link href="/admin/claims" style={{ color: 'var(--ink-accent)' }}>
            Who says they are ours
          </Link>
          <Link href="/tree" style={{ color: 'var(--ink-accent)' }}>
            Back to the family
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
