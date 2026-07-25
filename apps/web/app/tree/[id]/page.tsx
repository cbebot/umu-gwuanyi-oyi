import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  people,
  getPerson,
  lineToFounder,
  childrenById,
  householdsOf,
  updatesFor,
  ORDINALS,
  type Person,
} from '../../lineage';
import { Compound } from '../compound';
import { PersonCard } from '../person-card';
import { UliDivider, GenerationMark } from '../../design/uli';
import { SiteFooter } from '../../site-footer';

export function generateStaticParams() {
  return people.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = getPerson(id);
  return {
    title: p ? `${p.display} — Umu Gwuanyi Oyi` : 'Umu Gwuanyi Oyi',
    // The lineage is a family's private inheritance, not public information.
    robots: { index: false, follow: false },
  };
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: 'var(--fontSize-caption)',
        letterSpacing: 'var(--letterSpacing-label)',
        textTransform: 'uppercase',
        color: 'var(--ink-muted)',
      }}
    >
      {children}
    </p>
  );
}

/** The walk upward to the founder — the emotional heart of the product. */
function TheLine({ person, line }: { person: Person; line: Person[] }) {
  const up = line.slice(1); // everyone above this person
  if (!up.length) return null;

  return (
    <section style={{ marginBlockStart: 'var(--space-12)' }}>
      <h2 style={{ fontSize: 'var(--fontSize-title)' }}>The line</h2>
      <p
        style={{
          marginBlockStart: 'var(--space-2)',
          color: 'var(--ink-muted)',
          maxWidth: 'var(--container-prose)',
        }}
      >
        From {person.display} upward to the founder of Amama. Every name here is a father of the
        one before it.
      </p>

      <ol
        style={{
          listStyle: 'none',
          margin: 'var(--space-6) 0 0',
          padding: 0,
          display: 'grid',
          gap: 0,
        }}
      >
        {line.map((p, i) => {
          const isSelf = i === 0;
          const isLast = i === line.length - 1;
          return (
            <li key={p.id} style={{ display: 'flex', gap: 'var(--space-4)' }}>
              {/* The unbroken line: one stroke down the page, a mark per
                  generation. It never breaks between the child and the founder. */}
              <div
                style={{
                  flex: 'none',
                  width: 'var(--space-8)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  color: isSelf ? 'var(--lineage-line-active)' : 'var(--generation-mark)',
                }}
              >
                <GenerationMark size={28} filled={isSelf} />
                {!isLast && (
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

              <div style={{ paddingBlockEnd: isLast ? 0 : 'var(--space-6)', minWidth: 0 }}>
                <Label>
                  Generation {p.generation}
                  {p.isFounder ? ' · Founder of Amama' : ''}
                </Label>
                {isSelf ? (
                  <p
                    style={{
                      fontFamily: 'var(--fontFamily-display)',
                      fontSize: 'var(--fontSize-title)',
                      lineHeight: 'var(--lineHeight-name)',
                      color: 'var(--ink-accent)',
                    }}
                  >
                    {p.display}
                  </p>
                ) : (
                  <Link
                    href={`/tree/${p.id}`}
                    style={{
                      fontFamily: 'var(--fontFamily-display)',
                      fontSize: 'var(--fontSize-title)',
                      lineHeight: 'var(--lineHeight-name)',
                      color: 'var(--ink-primary)',
                      textDecoration: 'none',
                    }}
                  >
                    {p.display}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <p
        style={{
          marginBlockStart: 'var(--space-6)',
          padding: 'var(--space-5)',
          background: 'var(--surface-accent-subtle)',
          borderInlineStart: 'var(--borderWidth-thick) solid var(--border-accent)',
          borderRadius: 'var(--radius-md)',
          fontFamily: 'var(--fontFamily-display)',
          fontSize: 'var(--fontSize-title-sm)',
          lineHeight: 'var(--lineHeight-snug)',
          maxWidth: 'var(--container-prose)',
        }}
      >
        {person.isFounder
          ? 'Areji Amoke founded Amama. Every name in this record descends from him.'
          : `${person.display} is the ${ORDINALS[person.generation] ?? `${person.generation}th`} generation from Areji Amoke, founder of Amama.`}
      </p>
    </section>
  );
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const person = getPerson(id);
  if (!person) notFound();

  const line = lineToFounder(person.id);
  const father = person.fatherId ? getPerson(person.fatherId) : undefined;
  const siblings = father ? childrenById(father.id).filter((s) => s.id !== person.id) : [];
  const children = childrenById(person.id);
  const changes = updatesFor(person.id);

  return (
    <>
      <main
        style={{
          maxWidth: 'var(--container-wide)',
          margin: '0 auto',
          padding: 'var(--space-8) var(--space-5) var(--space-16)',
        }}
      >
        <nav style={{ marginBlockEnd: 'var(--space-6)' }}>
          <Link
            href="/tree"
            style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-accent)' }}
          >
            ← The whole family
          </Link>
        </nav>

        <header>
          <Label>
            Generation {person.generation}
            {person.birthOrderLabel ? ` · ${person.birthOrderLabel.toLowerCase()}` : ''}
          </Label>
          <h1
            style={{
              fontSize: 'var(--fontSize-name)',
              lineHeight: 'var(--lineHeight-name)',
              letterSpacing: 'var(--letterSpacing-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            {person.display}
          </h1>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-3)',
              alignItems: 'center',
              marginBlockStart: 'var(--space-3)',
              fontSize: 'var(--fontSize-small)',
            }}
          >
            {person.lifeStatus !== 'unknown' && (
              <span
                style={{
                  color:
                    person.lifeStatus === 'living'
                      ? 'var(--living-indicator)'
                      : 'var(--late-indicator)',
                }}
              >
                {person.lifeStatus === 'living' ? 'Living' : 'Late'}
              </span>
            )}
            {person.lifeStatus === 'living' && person.lifeStatusFrom2015 && (
              <span style={{ color: 'var(--ink-muted)' }}>
                as recorded in 2015, not confirmed since
              </span>
            )}
            {person.titles.map((t) => (
              <span key={t} style={{ color: 'var(--ink-accent)' }}>
                {t}
              </span>
            ))}
            {person.occupation && (
              <span style={{ color: 'var(--ink-muted)' }}>{person.occupation}</span>
            )}
          </div>
          <UliDivider />
        </header>

        {father && (
          <section style={{ marginBlockStart: 'var(--space-8)' }}>
            <Label>Father</Label>
            <div style={{ marginBlockStart: 'var(--space-2)', maxWidth: '28rem' }}>
              <PersonCard person={father} />
            </div>

            {person.otherFathers.length > 0 && (
              <div style={{ marginBlockStart: 'var(--space-5)' }}>
                <Label>Also fathered by</Label>
                <p
                  style={{
                    color: 'var(--ink-muted)',
                    fontSize: 'var(--fontSize-small)',
                    maxWidth: 'var(--container-prose)',
                    marginBlock: 'var(--space-1)',
                  }}
                >
                  A man who stood in a father&rsquo;s place. The record holds both, and neither
                  replaces the other.
                </p>
                <div style={{ marginBlockStart: 'var(--space-2)', maxWidth: '28rem' }}>
                  {person.otherFathers.map((f) => {
                    const p = f.id ? getPerson(f.id) : undefined;
                    return p ? <PersonCard key={p.id} person={p} /> : null;
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        <Compound person={person} />

        {/* Only when there is no compound to show them in. Where a man has
            households, his children belong under the mother who bore them, and
            listing them flat again would repeat every name on the page. */}
        {children.length > 0 && householdsOf(person.id).length === 0 && (
          <section style={{ marginBlockStart: 'var(--space-12)' }}>
            <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Children</h2>
            <ol
              style={{
                listStyle: 'none',
                margin: 'var(--space-4) 0 0',
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 17rem), 1fr))',
                gap: 'var(--space-2)',
              }}
            >
              {children.map((c) => (
                <li key={c.id}>
                  <PersonCard person={c} showGeneration={false} />
                </li>
              ))}
            </ol>
          </section>
        )}

        {siblings.length > 0 && (
          <section style={{ marginBlockStart: 'var(--space-12)' }}>
            <h2 style={{ fontSize: 'var(--fontSize-title)' }}>
              {person.sex === 'female' ? 'Her' : 'His'} brothers and sisters
            </h2>
            <p style={{ marginBlockStart: 'var(--space-2)', color: 'var(--ink-muted)' }}>
              Children of {father?.display}.
            </p>
            <ol
              style={{
                listStyle: 'none',
                margin: 'var(--space-4) 0 0',
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 17rem), 1fr))',
                gap: 'var(--space-2)',
              }}
            >
              {siblings.map((s) => (
                <li key={s.id}>
                  <PersonCard person={s} showGeneration={false} />
                </li>
              ))}
            </ol>
          </section>
        )}

        <TheLine person={person} line={line} />

        {changes.length > 0 && (
          <section style={{ marginBlockStart: 'var(--space-12)' }}>
            <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Recorded since 2015</h2>
            <ol
              style={{
                listStyle: 'none',
                margin: 'var(--space-4) 0 0',
                padding: 0,
                display: 'grid',
                gap: 'var(--space-4)',
                maxWidth: 'var(--container-prose)',
              }}
            >
              {changes.map((u, i) => (
                <li
                  key={i}
                  style={{
                    padding: 'var(--space-5)',
                    background: 'var(--surface-memorial)',
                    borderInlineStart: 'var(--borderWidth-thick) solid var(--memorial-frame)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  {u.note && <p style={{ color: 'var(--ink-primary)' }}>{u.note}</p>}
                  <p
                    style={{
                      marginBlockStart: 'var(--space-2)',
                      fontSize: 'var(--fontSize-small)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {u.recordedOn ? `Recorded ${u.recordedOn}` : 'Recorded since 2015'}
                    {u.dataSource ? ` · ${u.dataSource}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {(person.notes || person.dataSource) && (
          <section style={{ marginBlockStart: 'var(--space-12)' }}>
            <h2 style={{ fontSize: 'var(--fontSize-title)' }}>What the record says</h2>
            {person.notes && (
              <p
                style={{
                  marginBlockStart: 'var(--space-3)',
                  maxWidth: 'var(--container-prose)',
                  color: 'var(--ink-secondary)',
                }}
              >
                {person.notes}
              </p>
            )}
            {person.dataSource && (
              <p
                style={{
                  marginBlockStart: 'var(--space-3)',
                  fontSize: 'var(--fontSize-small)',
                  color: 'var(--ink-muted)',
                }}
              >
                Source: {person.dataSource}
              </p>
            )}
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
