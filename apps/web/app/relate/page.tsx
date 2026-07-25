import Link from 'next/link';
import { describeRelationship } from '@uoy/kinship';
import { readIndex } from '../lineage-db';
import { relationshipPath, pickList, corpusOf } from './lca';
import { UliDivider, GenerationMark } from '../design/uli';
import { SiteFooter } from '../site-footer';

export const metadata = {
  title: 'How are we related — Umu Gwuanyi Oyi',
  robots: { index: false, follow: false },
};

// Dynamic: the names on offer depend on who is asking.
export const dynamic = 'force-dynamic';

/**
 * How are we related.
 *
 * The flagship of the whole platform: any two people in the record, and the
 * exact relationship between them, in the three registers the brief requires —
 * the plain path, the English term, and the word the elders actually use.
 *
 * Built as a plain form with native selects and no JavaScript at all. The
 * answer is computed on the server and arrives as HTML. A member on a cheap
 * phone at the edge of a network gets the answer; nothing has to load first.
 */

function Register({
  label,
  value,
  emphasis = false,
  lang,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
  lang?: string;
}) {
  return (
    <div>
      <p
        style={{
          fontSize: 'var(--fontSize-caption)',
          letterSpacing: 'var(--letterSpacing-label)',
          textTransform: 'uppercase',
          color: 'var(--ink-muted)',
        }}
      >
        {label}
      </p>
      <p
        lang={lang}
        style={{
          marginBlockStart: 'var(--space-1)',
          fontFamily: 'var(--fontFamily-display)',
          fontSize: emphasis ? 'var(--fontSize-title-lg)' : 'var(--fontSize-title-sm)',
          lineHeight: 'var(--lineHeight-name)',
          color: emphasis ? 'var(--ink-accent)' : 'var(--ink-primary)',
        }}
      >
        {value}
      </p>
    </div>
  );
}

export default async function RelatePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a: aId, b: bId } = await searchParams;

  // The picker offers only the people this viewer may see, because that is the
  // only set it is given. A stranger cannot enumerate the family from here.
  const view = await readIndex();
  const corpus = corpusOf(view.people);
  const options = pickList(corpus);

  const a = aId ? corpus.get(aId) : undefined;
  const b = bId ? corpus.get(bId) : undefined;
  const path = a && b ? relationshipPath(a.id, b.id, corpus) : null;
  const result = path ? describeRelationship(path) : null;
  const samePerson = a && b && a.id === b.id;

  // The marriage note is shown only where it could actually bear on a decision:
  // two living people. Attaching it to a comparison of two ancestors would be
  // noise, and noise is how a sober safeguard turns into a joke.
  const showMarriageNote =
    result && !samePerson && a?.lifeStatus === 'living' && b?.lifeStatus === 'living';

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
            Umu Gwuanyi Oyi
          </p>
          <h1
            style={{
              fontSize: 'var(--fontSize-display)',
              lineHeight: 'var(--lineHeight-name)',
              marginBlockStart: 'var(--space-2)',
            }}
          >
            How are we related?
          </h1>
          <p
            style={{
              marginBlockStart: 'var(--space-4)',
              fontSize: 'var(--fontSize-body-lg)',
              color: 'var(--ink-secondary)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Choose two people and the record will say exactly how they stand to one another — in
            plain words, in English, and in the word the elders use.
          </p>
          <UliDivider />
        </header>

        <form
          method="get"
          style={{
            marginBlockStart: 'var(--space-8)',
            display: 'grid',
            gap: 'var(--space-4)',
          }}
        >
          {(
            [
              ['a', 'First person', aId],
              ['b', 'Second person', bId],
            ] as const
          ).map(([name, label, current]) => (
            <label key={name} style={{ display: 'grid', gap: 'var(--space-2)' }}>
              <span
                style={{
                  fontSize: 'var(--fontSize-caption)',
                  letterSpacing: 'var(--letterSpacing-label)',
                  textTransform: 'uppercase',
                  color: 'var(--ink-muted)',
                }}
              >
                {label}
              </span>
              <select
                name={name}
                defaultValue={current ?? ''}
                style={{
                  minHeight: 'var(--touch-target-elder)',
                  padding: 'var(--space-3)',
                  font: 'inherit',
                  fontSize: 'var(--fontSize-body-lg)',
                  color: 'var(--ink-primary)',
                  background: 'var(--surface-raised)',
                  border: 'var(--borderWidth-hairline) solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <option value="">Choose a name…</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ))}

          <div>
            <button
              type="submit"
              style={{
                minHeight: 'var(--touch-target-elder)',
                paddingInline: 'var(--space-8)',
                background: 'var(--accent-default)',
                color: 'var(--ink-on-accent)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--fontSize-body-lg)',
              }}
            >
              Show the relationship
            </button>
          </div>
        </form>

        {samePerson && a && (
          <p
            style={{
              marginBlockStart: 'var(--space-8)',
              padding: 'var(--space-5)',
              background: 'var(--surface-sunken)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--ink-secondary)',
            }}
          >
            That is the same person — {a.display}.
          </p>
        )}

        {result && a && b && !samePerson && (
          <section style={{ marginBlockStart: 'var(--space-10)' }}>
            <p
              style={{
                fontSize: 'var(--fontSize-body-lg)',
                color: 'var(--ink-secondary)',
                maxWidth: 'var(--container-prose)',
              }}
            >
              To <strong>{a.display}</strong>, {b.display} is
            </p>

            <div
              style={{
                marginBlockStart: 'var(--space-5)',
                padding: 'var(--space-6)',
                background: 'var(--surface-raised)',
                border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
                borderInlineStart: 'var(--borderWidth-thick) solid var(--border-accent)',
                borderRadius: 'var(--radius-lg)',
                display: 'grid',
                gap: 'var(--space-5)',
              }}
            >
              <Register label="In Igbo" value={result.igbo} emphasis lang="ig" />
              <Register label="In English" value={result.english} />
              <Register label="In plain words" value={result.plainPath} />
            </div>

            {/* Where they meet. */}
            {result.commonAncestor.id && (
              <div
                style={{
                  marginBlockStart: 'var(--space-6)',
                  display: 'flex',
                  gap: 'var(--space-4)',
                  alignItems: 'flex-start',
                }}
              >
                <span style={{ flex: 'none', color: 'var(--generation-mark)' }}>
                  <GenerationMark size={32} filled />
                </span>
                <div>
                  <p
                    style={{
                      fontSize: 'var(--fontSize-caption)',
                      letterSpacing: 'var(--letterSpacing-label)',
                      textTransform: 'uppercase',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    Where the two lines meet
                  </p>
                  <p
                    style={{
                      fontFamily: 'var(--fontFamily-display)',
                      fontSize: 'var(--fontSize-title)',
                      lineHeight: 'var(--lineHeight-name)',
                      marginBlockStart: 'var(--space-1)',
                    }}
                  >
                    <Link
                      href={`/tree/${result.commonAncestor.id}`}
                      style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}
                    >
                      {result.commonAncestor.name}
                    </Link>
                  </p>
                  <p style={{ color: 'var(--ink-muted)', marginBlockStart: 'var(--space-1)' }}>
                    Generation {result.commonAncestor.generation}. Both descend from him
                    {result.degree > 0 ? ` — ${result.degree} step${result.degree === 1 ? '' : 's'} apart` : ''}
                    {result.generationGap !== 0
                      ? `, ${Math.abs(result.generationGap)} generation${
                          Math.abs(result.generationGap) === 1 ? '' : 's'
                        } ${result.generationGap > 0 ? 'above' : 'below'}`
                      : ', in the same generation'}
                    .
                  </p>
                </div>
              </div>
            )}

            {/* Sibling kind, spelled out. The distinction the whole schema exists
                to preserve, so it is stated rather than left to be inferred. */}
            {result.siblingKind !== 'none' && (
              <p
                style={{
                  marginBlockStart: 'var(--space-6)',
                  padding: 'var(--space-4)',
                  background: 'var(--surface-accent-subtle)',
                  borderRadius: 'var(--radius-md)',
                  maxWidth: 'var(--container-prose)',
                }}
              >
                {result.siblingKind === 'full'
                  ? 'They are nwanne — of one mother, and of one father. In this family that is the closest bond there is.'
                  : result.siblingKind === 'paternal_half'
                    ? 'They are nwanna — of one father, but of different mothers, so of different houses within the same compound.'
                    : result.siblingKind === 'maternal_half'
                      ? 'They share a mother but not a father.'
                      : 'They share a father. The record does not say whether they also share a mother.'}
              </p>
            )}

            {/* The marriage note. Sober, quiet, never a badge or a joke. */}
            {showMarriageNote && result.marriageAdvisory.tooClose && (
              <div
                style={{
                  marginBlockStart: 'var(--space-8)',
                  padding: 'var(--space-5)',
                  border: 'var(--borderWidth-hairline) solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  maxWidth: 'var(--container-prose)',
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
                  A matter of custom
                </p>
                <p style={{ marginBlockStart: 'var(--space-2)', color: 'var(--ink-secondary)' }}>
                  {result.marriageAdvisory.reason}
                </p>
                <p
                  style={{
                    marginBlockStart: 'var(--space-2)',
                    fontSize: 'var(--fontSize-small)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  This is what the record shows, not a ruling. Such questions belong with the
                  elders.
                </p>
              </div>
            )}

            <p style={{ marginBlockStart: 'var(--space-8)', display: 'flex', gap: 'var(--space-5)', flexWrap: 'wrap' }}>
              <Link href={`/tree/${a.id}`} style={{ color: 'var(--ink-accent)' }}>
                {a.display}
              </Link>
              <Link href={`/tree/${b.id}`} style={{ color: 'var(--ink-accent)' }}>
                {b.display}
              </Link>
            </p>
          </section>
        )}

        {!result && !samePerson && (
          <p
            style={{
              marginBlockStart: 'var(--space-8)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Everyone in the record descends from Areji Amoke, so there is always an answer.
          </p>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
