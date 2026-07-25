import { compoundOf, type Person } from '../lineage';
import { PersonCard } from './person-card';

/**
 * The compound view: one man, his wives as columns, his children under the
 * mother who bore them.
 *
 * This is the view the brief says will astonish the elders, and it is the one
 * Western genealogy tools cannot draw at all — they assume one spouse and one
 * set of children. Here the mother-house is the organising structure, because
 * that is what Igbo social life actually turns on: children of one mother are
 * nwanne, the closest bond there is; children of the same father by different
 * mothers are of the same father's line, which is a different thing and is not
 * flattened into "sibling".
 *
 * Where the record does not say which wife bore a child, that is shown as an
 * open question rather than the child being quietly assigned to a house.
 */
export function Compound({ person }: { person: Person }) {
  const { houses, unplaced } = compoundOf(person.id);
  if (!houses.length && !unplaced.length) return null;

  const first = person.sex === 'female' ? 'her' : 'his';

  return (
    <section style={{ marginBlockStart: 'var(--space-12)' }}>
      <h2 style={{ fontSize: 'var(--fontSize-title)' }}>The compound</h2>
      <p
        style={{
          marginBlockStart: 'var(--space-2)',
          color: 'var(--ink-muted)',
          maxWidth: 'var(--container-prose)',
        }}
      >
        {houses.length > 1
          ? `${person.display} had ${houses.length} wives. Each column is one wife's house, with the children she bore beneath her. Children of one mother are nwanne — the closest bond in the family.`
          : `${person.display} and ${first} household.`}
      </p>

      <div
        style={{
          marginBlockStart: 'var(--space-6)',
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 17rem), 1fr))`,
          gap: 'var(--space-5)',
          alignItems: 'start',
        }}
      >
        {houses.map(({ household, children }) => (
          <div
            key={household.unionId}
            style={{
              border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
            }}
          >
            <header
              style={{
                padding: 'var(--space-4)',
                background: 'var(--surface-sunken)',
                borderBlockEnd: 'var(--borderWidth-uli) solid var(--uli-ornament)',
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
                {household.wifeOrder ? `Wife ${household.wifeOrder}` : 'Wife'}
              </p>
              <p
                style={{
                  fontFamily: 'var(--fontFamily-display)',
                  fontSize: 'var(--fontSize-title-sm)',
                  lineHeight: 'var(--lineHeight-name)',
                  marginBlockStart: 'var(--space-1)',
                }}
              >
                {household.wifeDisplay ?? 'Name not yet received'}
              </p>
              <p
                style={{
                  fontSize: 'var(--fontSize-caption)',
                  color: 'var(--ink-muted)',
                  marginBlockStart: 'var(--space-1)',
                }}
              >
                {children.length === 0
                  ? 'No children recorded'
                  : children.length === 1
                    ? '1 child recorded'
                    : `${children.length} children recorded`}
              </p>
            </header>

            <ol
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 'var(--space-3)',
                display: 'grid',
                gap: 'var(--space-2)',
              }}
            >
              {children.map((c) => (
                <li key={c.id}>
                  <PersonCard person={c} showGeneration={false} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      {unplaced.length > 0 && (
        <div style={{ marginBlockStart: 'var(--space-6)' }}>
          <p
            style={{
              fontSize: 'var(--fontSize-caption)',
              letterSpacing: 'var(--letterSpacing-label)',
              textTransform: 'uppercase',
              color: 'var(--ink-muted)',
            }}
          >
            Mother not recorded
          </p>
          <p
            style={{
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
              marginBlockStart: 'var(--space-1)',
            }}
          >
            The record names these children of {person.display} but does not say which wife bore
            them. If you know, the family would be glad to have it.
          </p>
          <ol
            style={{
              listStyle: 'none',
              margin: 'var(--space-3) 0 0',
              padding: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 17rem), 1fr))',
              gap: 'var(--space-2)',
            }}
          >
            {unplaced.map((c) => (
              <li key={c.id}>
                <PersonCard person={c} showGeneration={false} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
