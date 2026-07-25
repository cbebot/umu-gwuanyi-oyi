import { generations, founder, childrenById, people } from '../lineage';
import { PersonCard } from './person-card';
import { UliDivider } from '../design/uli';
import { SiteFooter } from '../site-footer';
import { describe } from '../lineage-stats';
import { placeLine } from '../place';

export const metadata = {
  title: 'The family — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

/**
 * The generation river: the family read downward, one generation at a time.
 *
 * Rendered entirely on the server, so the browser receives markup and no data.
 * That matters more here than anywhere — this is the page a member opens on a
 * cheap phone over a weak network, and it must arrive.
 */
export default function TreePage() {
  const byGeneration = generations();
  const root = founder();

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
          <p
            style={{
              marginBlockStart: 'var(--space-4)',
              fontSize: 'var(--fontSize-body-lg)',
              color: 'var(--ink-secondary)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Everyone begins with {root.display}, who founded Amama. Each generation below is his
            children&rsquo;s children. Touch any name to see that person, their household, and their
            line back to him.
          </p>
          <p
            style={{
              marginBlockStart: 'var(--space-3)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            {describe()}. The record is not complete — many are still to be added.
          </p>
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
              <h2
                style={{
                  fontSize: 'var(--fontSize-title)',
                  color: 'var(--ink-primary)',
                }}
              >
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

        <section style={{ marginBlockStart: 'var(--space-16)' }}>
          <UliDivider />
          <p
            style={{
              marginBlockStart: 'var(--space-6)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            {people.length} people are recorded so far, and {childrenById(root.id).length} lines run
            from {root.display}. If someone is missing, bring their name — that is how the record
            stays alive.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
