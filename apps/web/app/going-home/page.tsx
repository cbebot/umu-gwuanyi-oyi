import Link from 'next/link';
import { UliDivider, GenerationMark } from '../design/uli';
import { SiteFooter } from '../site-footer';
import {
  place,
  placeAddress,
  journeyHome,
  mapsSearchUrl,
  mapsDirectionsUrl,
  mapsQuery,
} from '../place';

export const metadata = {
  title: 'Going home — Umu Gwuanyi Oyi',
  description: 'How to reach Amama, in Owere Ede-Oballa, Nsukka Local Government Area, Enugu State.',
};

/**
 * Going home.
 *
 * Written for a member who has never been to the village, or who left as a
 * child and no longer remembers the way. Many of the kindred are in Lagos,
 * Abuja or abroad, and some have only ever heard the name of the place.
 *
 * Two rules govern this page:
 *
 * 1. Never promise a precision the record does not have. A mapping application
 *    can find Ede-Oballa; it cannot reliably pin Amama. Saying otherwise would
 *    strand somebody on a road at night, which is worse than saying "ask here".
 * 2. The last mile is asked for, not searched for. So the page names what to
 *    ask by — and where the family has not yet supplied that, it says so
 *    plainly rather than inventing a landmark.
 */
export default function GoingHomePage() {
  const supplied = journeyHome.filter((s) => s.supplied).length;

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
            Going home
          </h1>
          <p
            style={{
              marginBlockStart: 'var(--space-4)',
              fontSize: 'var(--fontSize-body-lg)',
              color: 'var(--ink-secondary)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            If you have never been, or you left as a child and no longer remember the way, this page
            will take you there.
          </p>
          <UliDivider />
        </header>

        {/* The address, in full and in order. This is the thing to read out to a
            driver, or to write on a parcel. */}
        <section style={{ marginBlockStart: 'var(--space-10)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Where home is</h2>
          <div
            style={{
              marginBlockStart: 'var(--space-4)',
              padding: 'var(--space-6)',
              background: 'var(--surface-raised)',
              border: 'var(--borderWidth-hairline) solid var(--border-subtle)',
              borderInlineStart: 'var(--borderWidth-thick) solid var(--border-accent)',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 'var(--space-2)' }}>
              {[
                ['Village', place.village],
                ['Community', place.community],
                ['Local Government Area', place.lga],
                ['State', place.state],
                ['Country', place.country],
              ].map(([label, value]) => (
                <li
                  key={label}
                  style={{
                    display: 'flex',
                    gap: 'var(--space-3)',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                  }}
                >
                  <span
                    style={{
                      minWidth: '11rem',
                      fontSize: 'var(--fontSize-caption)',
                      letterSpacing: 'var(--letterSpacing-label)',
                      textTransform: 'uppercase',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {label}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--fontFamily-display)',
                      fontSize: 'var(--fontSize-title-sm)',
                      lineHeight: 'var(--lineHeight-name)',
                    }}
                  >
                    {value}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <p
            style={{
              marginBlockStart: 'var(--space-3)',
              fontSize: 'var(--fontSize-small)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            Written out in one line: {placeAddress}.
          </p>
        </section>

        {/* Two large, unmissable actions. Sized for a thumb on a cheap phone. */}
        <section style={{ marginBlockStart: 'var(--space-10)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Open it in a map</h2>
          <p
            style={{
              marginBlockStart: 'var(--space-2)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            These open <strong>{mapsQuery}</strong> — the town. A map will bring you that far
            reliably. Amama sits inside the community and is not pinned on public maps, so the last
            part of the journey is asked for, not searched for. The stages below say what to ask.
          </p>
          <div
            style={{
              marginBlockStart: 'var(--space-4)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-3)',
            }}
          >
            <a
              href={mapsDirectionsUrl()}
              rel="noopener"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: 'var(--touch-target-elder)',
                paddingInline: 'var(--space-6)',
                background: 'var(--accent-default)',
                color: 'var(--ink-on-accent)',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                fontSize: 'var(--fontSize-body-lg)',
              }}
            >
              Directions from where I am
            </a>
            <a
              href={mapsSearchUrl()}
              rel="noopener"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: 'var(--touch-target-elder)',
                paddingInline: 'var(--space-6)',
                border: 'var(--borderWidth-thick) solid var(--border-accent)',
                color: 'var(--ink-accent)',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                fontSize: 'var(--fontSize-body-lg)',
              }}
            >
              Show me on a map
            </a>
          </div>
        </section>

        {/* The journey, staged. */}
        <section style={{ marginBlockStart: 'var(--space-12)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>The journey, stage by stage</h2>
          <p
            style={{
              marginBlockStart: 'var(--space-2)',
              color: 'var(--ink-muted)',
              maxWidth: 'var(--container-prose)',
            }}
          >
            {supplied} of {journeyHome.length} stages are recorded. The last ones need the family to
            fill them in — a landmark everybody knows, and whom to ask for on arrival.
          </p>

          <ol style={{ listStyle: 'none', margin: 'var(--space-6) 0 0', padding: 0 }}>
            {journeyHome.map((stage, i) => {
              const last = i === journeyHome.length - 1;
              return (
                <li key={stage.step} style={{ display: 'flex', gap: 'var(--space-4)' }}>
                  <div
                    style={{
                      flex: 'none',
                      width: 'var(--space-8)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      color: stage.supplied ? 'var(--generation-mark)' : 'var(--border-default)',
                    }}
                  >
                    <GenerationMark size={28} filled={stage.supplied} />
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
                      }}
                    >
                      {stage.step}
                    </p>
                    <p style={{ marginBlockStart: 'var(--space-2)', color: 'var(--ink-secondary)' }}>
                      {stage.detail}
                    </p>
                    {!stage.supplied && (
                      <p
                        style={{
                          marginBlockStart: 'var(--space-2)',
                          padding: 'var(--space-3)',
                          border: 'var(--borderWidth-hairline) dashed var(--border-default)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: 'var(--fontSize-small)',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        Not yet recorded. If you know the way, tell the family and it will be added
                        here — nothing has been guessed at.
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section style={{ marginBlockStart: 'var(--space-12)' }}>
          <h2 style={{ fontSize: 'var(--fontSize-title)' }}>Before you travel</h2>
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
              Tell someone at home you are coming. Arriving unannounced in a village you have never
              seen is harder than it needs to be.
            </li>
            <li>
              Save this page before you set out. It works with no network once it has been opened.
            </li>
            <li>
              Know your own line. Being able to say whose son or daughter you are will place you
              faster than any address —{' '}
              <Link href="/tree" style={{ color: 'var(--ink-accent)' }}>
                find your name in the family
              </Link>
              .
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
