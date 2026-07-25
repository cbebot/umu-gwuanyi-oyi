import { UliDivider } from '../design/uli';

/**
 * The colophon.
 *
 * In book-making a colophon sits at the back and names the hands that made the
 * volume — the printer, the typographer, the press. It is centuries old and
 * entirely dignified, which is exactly why the studio credit belongs here and
 * not anywhere in front of the family's record.
 *
 * Part II §14 sets the tone rule for this page: restraint. No superlatives, no
 * selling. The facts carry it. A prospective client who finds this has already
 * seen the whole platform — that is the argument, not the line below it.
 */
export function Colophon() {
  return (
    <footer
      style={{
        marginBlockStart: 'var(--space-24)',
        paddingBlockStart: 'var(--space-8)',
      }}
    >
      <UliDivider />
      <div
        style={{
          marginBlockStart: 'var(--space-8)',
          display: 'grid',
          gap: 'var(--space-3)',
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
          Colophon
        </p>
        <p style={{ color: 'var(--ink-secondary)' }}>
          Designed and built by{' '}
          <a
            href="https://studio.henryonyx.com"
            rel="noopener"
            style={{ color: 'var(--ink-accent)' }}
          >
            Henry Onyx Studio
          </a>
          , the software practice of Henry Onyx Limited. The names are set in{' '}
          <strong>Oyi Display</strong>, a typeface drawn for this kindred and for no one else —
          monolinear, in the logic of uli, the linear art of Igbo women — carrying the full Igbo
          diacritic set including the stacked tone marks. Ornament drawn from uli also. Built in the
          open, on the kindred&rsquo;s own terms.
        </p>
        <p style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
          The studio designs and builds websites, applications and design systems, for communities
          and for businesses.
        </p>
      </div>
    </footer>
  );
}
