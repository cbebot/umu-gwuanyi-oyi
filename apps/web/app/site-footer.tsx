import { UliDivider } from './design/uli';

/**
 * The site footer. The copy is the short version specified in Part II §14, kept
 * in its stated tone: plain, factual, no selling.
 *
 * The studio is named once, quietly, and links out. It is not repeated on the
 * tree, the ancestor walk, or a memorial page — those belong entirely to the
 * family, and putting a maker's mark on them would be a different kind of
 * platform than the one this is.
 */
export function SiteFooter() {
  return (
    <footer
      style={{
        marginBlockStart: 'var(--space-24)',
        padding: 'var(--space-8) var(--space-5) var(--space-16)',
        background: 'var(--surface-sunken)',
      }}
    >
      <div style={{ maxWidth: 'var(--container-default)', margin: '0 auto' }}>
        <UliDivider />
        <div
          style={{
            marginBlockStart: 'var(--space-6)',
            display: 'grid',
            gap: 'var(--space-3)',
            maxWidth: 'var(--container-prose)',
          }}
        >
          <p style={{ color: 'var(--ink-secondary)' }}>
            Built by <strong>Onah Chukwuemeka Henry</strong>, a son of Umu Gwuanyi Oyi and founder
            of Henry Onyx Limited. Built for the kindred, and given to it — so that what six
            generations carried is not lost in the seventh.
          </p>
          <p style={{ fontSize: 'var(--fontSize-small)', color: 'var(--ink-muted)' }}>
            The record belongs to Umu Gwuanyi Oyi.{' '}
            <a href="/about" style={{ color: 'var(--ink-accent)' }}>
              About this platform
            </a>{' '}
            ·{' '}
            <a
              href="https://studio.henryonyx.com"
              rel="noopener"
              style={{ color: 'var(--ink-accent)' }}
            >
              Henry Onyx Studio
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
