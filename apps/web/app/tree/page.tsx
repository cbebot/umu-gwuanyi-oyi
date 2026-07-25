import Link from 'next/link';
import { readIndex, viewerStanding } from '../lineage-db';
import { PersonCard } from './person-card';
import { UliDivider } from '../design/uli';
import { SiteFooter } from '../site-footer';
import { placeLine } from '../place';

export const metadata = {
  title: 'The family — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

/**
 * DYNAMIC, deliberately.
 *
 * Which people a viewer may see is decided by their session, not at build time.
 * Pre-rendering this would bake every living member into static HTML with no
 * viewer present — the database would still be locked down and the website
 * would have walked straight around it.
 */
export const dynamic = 'force-dynamic';

export default async function TreePage() {
  const view = await readIndex();
  const standing = await viewerStanding();
  const byGeneration = view.byGeneration();
  const root = view.founder();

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
            {placeLine}
          </p>
          <h1
            style={{
              fontSize: 'var(--fontSize-display)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            The family
          </h1>
          {root && (
            <p
              style={{
                marginBlockStart: 'var(--space-4)',
                fontSize: 'var(--fontSize-body-lg)',
                color: 'var(--ink-secondary)',
                maxWidth: 'var(--container-prose)',
              }}
            >
              Everyone begins with {root.display}, who founded Amama. Touch any name to see that
              person, their household, and their line back to him.
            </p>
          )}

          {/* Say plainly what is being withheld. A tree that is quietly short
              looks broken; one that explains itself invites the reader in. */}
          {!standing.signedIn && (
            <div
              style={{
                marginBlockStart: 'var(--space-5)',
                padding: 'var(--space-5)',
                background: 'var(--surface-raised)',
                border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                borderInlineStart: 'var(--borderWidth-thick) solid var(--border-accent)',
                borderRadius: 'var(--radius-md)',
                maxWidth: 'var(--container-prose)',
              }}
            >
              <p style={{ color: 'var(--ink-primary)' }}>
                You are seeing {standing.visible}{' '}
                {standing.visible === 1 ? 'person' : 'people'} — the founding generations and those
                long departed.
              </p>
              <p
                style={{
                  marginBlockStart: 'var(--space-2)',
                  color: 'var(--ink-muted)',
                  fontSize: 'var(--fontSize-small)',
                }}
              >
                The living members of the kindred are not shown to anyone who has not been verified
                by the elders. This is not the interface hiding them — the database itself does not
                return them.
              </p>
            </div>
          )}
          <UliDivider />
        </header>

        {[...byGeneration].map(([generation, members]) => (
          <section key={generation} style={{ marginBlockStart: 'var(--space-12)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 'var(--space-3)',
                flexWrap: 'wrap',
              }}
            >
              <h2 style={{ fontSize: 'var(--fontSize-title)', color: 'var(--ink-primary)' }}>
                Generation {generation}
              </h2>
              <span style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
                {members.length === 1 ? '1 person' : `${members.length} people`}
              </span>
            </div>

            <ol
              style={{
                listStyle: 'none',
                margin: 'var(--space-4) 0 0',
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 18rem), 1fr))',
                gap: 'var(--space-2)',
              }}
            >
              {members.map((p) => (
                <li key={p.id}>
                  <PersonCard person={p} showGeneration={false} />
                </li>
              ))}
            </ol>
          </section>
        ))}

        {view.people.length === 0 && (
          <p
            style={{
              marginBlockStart: 'var(--space-10)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Nothing is available to show. If the database is not configured, the record cannot be
            read — see the README for setup.
          </p>
        )}

        <section style={{ marginBlockStart: 'var(--space-16)' }}>
          <UliDivider />
          <p
            style={{
              marginBlockStart: 'var(--space-6)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            If someone is missing, bring their name — that is how the record stays alive.{' '}
            <Link href="/going-home" style={{ color: 'var(--ink-accent)' }}>
              Going home
            </Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
