import Link from 'next/link';
import type { Person } from '../lineage';

/**
 * A person, as a card.
 *
 * This is read by a professor and by someone who cannot read English, by a man
 * with means and by a man without. So: no jargon, no status, no wealth signals.
 * Every person gets the same card. The only things that distinguish one from
 * another are the things the kindred itself recognises — rank among brothers,
 * a title held, whether they are living or gone.
 *
 * Where there is no photograph there is a mark bearing the initial, never a
 * broken avatar and never a grey silhouette. Nobody appears as an absence.
 */

function initial(p: Person): string {
  const source = p.given ?? p.lineage ?? p.display;
  return [...source.trim()][0]?.toUpperCase() ?? '·';
}

export function PersonCard({
  person,
  highlight = false,
  showGeneration = true,
}: {
  person: Person;
  highlight?: boolean;
  showGeneration?: boolean;
}) {
  const late = person.lifeStatus === 'late';
  const living = person.lifeStatus === 'living';

  return (
    <Link
      href={`/tree/${person.id}`}
      style={{
        display: 'flex',
        gap: 'var(--space-3)',
        alignItems: 'center',
        padding: 'var(--person-card-padding)',
        minHeight: 'var(--touch-target-min)',
        background: highlight ? 'var(--surface-accent-subtle)' : 'var(--surface-raised)',
        border: `var(--person-card-border-width) solid ${
          highlight ? 'var(--border-accent)' : 'var(--border-subtle)'
        }`,
        borderRadius: 'var(--person-card-radius)',
        textDecoration: 'none',
        color: 'inherit',
        transition: 'border-color var(--duration-fast) var(--easing-standard)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flex: 'none',
          width: 'var(--space-10)',
          height: 'var(--space-10)',
          display: 'grid',
          placeItems: 'center',
          borderRadius: 'var(--radius-full)',
          background: 'var(--surface-sunken)',
          border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
          fontFamily: 'var(--fontFamily-display)',
          fontSize: 'var(--fontSize-body-lg)',
          color: 'var(--ink-secondary)',
        }}
      >
        {initial(person)}
      </span>

      <span style={{ minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            fontFamily: 'var(--fontFamily-display)',
            fontSize: 'var(--fontSize-title-sm)',
            lineHeight: 'var(--lineHeight-name)',
            color: 'var(--ink-primary)',
          }}
        >
          {person.display}
        </span>

        <span
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
            alignItems: 'center',
            marginBlockStart: 'var(--space-1)',
            fontSize: 'var(--fontSize-caption)',
            color: 'var(--ink-muted)',
          }}
        >
          {showGeneration && <span>Generation {person.generation}</span>}

          {person.birthOrderLabel && (
            <span style={{ textTransform: 'lowercase' }}>{person.birthOrderLabel}</span>
          )}

          {person.titles.map((t) => (
            <span
              key={t}
              style={{
                padding: 'var(--elder-badge-padding-y) var(--elder-badge-padding-x)',
                borderRadius: 'var(--elder-badge-radius)',
                background: 'var(--accent-muted)',
                color: 'var(--ink-accent)',
                letterSpacing: 'var(--elder-badge-letter-spacing)',
                textTransform: 'uppercase',
              }}
            >
              {t}
            </span>
          ))}

          {/* Living and late are marked with a word as well as a colour: an
              elder reading this should never have to know what a green dot
              means, and a colour alone fails anyone who cannot see it.

              A "living" inherited from 2015 and never confirmed since is shown
              as such. Eleven years have passed and people die every year;
              telling a family their father is alive when they buried him is not
              a small error. */}
          {(living || late) && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              <span
                aria-hidden="true"
                style={{
                  width: 'var(--space-2)',
                  height: 'var(--space-2)',
                  borderRadius: 'var(--radius-full)',
                  background: living ? 'var(--living-indicator)' : 'var(--late-indicator)',
                }}
              />
              <span style={{ color: living ? 'var(--living-indicator)' : 'var(--late-indicator)' }}>
                {living ? 'Living' : 'Late'}
              </span>
              {living && person.lifeStatusFrom2015 && (
                <span style={{ color: 'var(--ink-muted)' }}>in 2015 — not confirmed since</span>
              )}
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
